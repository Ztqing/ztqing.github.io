#!/usr/bin/env node
/**
 * Static site build for ztqing.github.io (pure Node ESM, no bundler).
 *
 * Pipeline: validate data/*.yml -> compute visible sections -> render both
 * language pages, the 404 document and all assets in memory -> only then
 * replace dist/.
 * A validation or render error exits non-zero without touching dist/.
 * Output is deterministic: no timestamps, randomness or environment values.
 * Every CSS/JS asset URL carries a `?v=<hash>` query: the first 8 hex digits
 * of the SHA-256 of that file's UTF-8 content, so a deploy that changes a
 * stylesheet or script also changes its URL while unchanged builds stay
 * byte-identical.
 *
 * Project metrics (npm versions/downloads, GitHub releases or prefixed tags)
 * are read only from the local stats cache written by scripts/fetch-stats.mjs
 * (`.cache/stats.json`, overridable with STATS_CACHE_PATH). The build never
 * touches the network: a missing or malformed cache simply omits the stat
 * line, fetchedAt timestamps never reach the output, and the cache itself is
 * never copied to dist/.
 */
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAndValidate, getVisibleSections } from './lib/data.mjs';
import { publishedStats, versionSource } from './lib/stats.mjs';
import { renderPage, SITE_ORIGIN } from '../src/templates/page.mjs';
import { renderNotFound } from '../src/templates/not-found.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');

/**
 * Source -> output mapping for every built CSS/JS asset outside public/ and
 * the HTML pages. The vendor entries are managed by `npm run sync-folio` and
 * mirrored into dist/assets/ so the versioned URLs match the local paths.
 * theme-boot.js is not listed: it is inlined into each HTML document instead.
 */
const FIXED_ASSETS = [
  ['src/css/vendor/tokens.css', 'assets/css/tokens.css'],
  ['src/css/vendor/base.css', 'assets/css/base.css'],
  ['src/css/vendor/card-row.css', 'assets/css/card-row.css'],
  ['src/css/vendor/card-grid.css', 'assets/css/card-grid.css'],
  ['src/css/profile.css', 'assets/css/profile.css'],
  ['src/js/vendor/theme.js', 'assets/js/theme.js'],
  ['src/js/vendor/nav.js', 'assets/js/nav.js'],
  ['src/js/vendor/to-top.js', 'assets/js/to-top.js'],
  ['src/js/vendor/language.js', 'assets/js/language.js'],
  ['src/js/news.js', 'assets/js/news.js'],
];

/**
 * Read a UTF-8 source file relative to the repository root with a precise error.
 * @param {string} relativePath
 * @returns {Promise<string>}
 */
async function readText(relativePath) {
  try {
    return await fs.readFile(path.join(rootDir, relativePath), 'utf8');
  } catch (error) {
    throw new Error(`cannot read ${relativePath}: ${error.message}`);
  }
}

/**
 * Read the optional local project stats cache. Never writes the cache and never
 * touches the network: a missing file is silently ignored, while unreadable
 * or malformed content only produces a warning so the build still succeeds
 * without stat lines.
 *
 * @returns {Promise<unknown>} Parsed cache document, or undefined when unavailable.
 */
async function readStatsCache() {
  const cachePath = process.env.STATS_CACHE_PATH || path.join(rootDir, '.cache/stats.json');
  let source;
  try {
    source = await fs.readFile(cachePath, 'utf8');
  } catch (error) {
    if (!error || error.code !== 'ENOENT') {
      console.warn(`warning: stats cache unavailable (${error && error.message ? error.message : String(error)}); project stats are omitted`);
    }
    return undefined;
  }
  try {
    return JSON.parse(source);
  } catch (error) {
    console.warn(`warning: stats cache is not valid JSON (${error.message}); project stats are omitted`);
    return undefined;
  }
}

/**
 * Recursively collect every regular file under public/ as raw bytes.
 * `.DS_Store` is skipped; relative paths use forward slashes.
 *
 * @param {string} directory Absolute directory to scan.
 * @param {string} [relativeDir] Path of `directory` relative to public/.
 * @returns {Promise<{relative: string, bytes: Buffer}[]>}
 */
async function readPublicFiles(directory = path.join(rootDir, 'public'), relativeDir = '') {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const names = entries.map((entry) => entry.name).filter((name) => name !== '.DS_Store').sort();
  const byName = new Map(entries.map((entry) => [entry.name, entry]));
  const files = [];
  for (const name of names) {
    const entry = byName.get(name);
    const relative = relativeDir ? `${relativeDir}/${name}` : name;
    const absolute = path.join(directory, name);
    if (entry.isDirectory()) {
      files.push(...await readPublicFiles(absolute, relative));
    } else if (entry.isFile()) {
      files.push({ relative, bytes: await fs.readFile(absolute) });
    }
  }
  return files;
}

/** Sitemap with both routes and their language alternates; no lastmod on purpose. */
function buildSitemap() {
  const english = `${SITE_ORIGIN}/`;
  const chinese = `${SITE_ORIGIN}/zh/`;
  const alternates = [
    `    <xhtml:link rel="alternate" hreflang="en" href="${english}"/>`,
    `    <xhtml:link rel="alternate" hreflang="zh-CN" href="${chinese}"/>`,
    `    <xhtml:link rel="alternate" hreflang="x-default" href="${english}"/>`,
  ].join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
  <url>
    <loc>${english}</loc>
${alternates}
  </url>
  <url>
    <loc>${chinese}</loc>
${alternates}
  </url>
</urlset>
`;
}

/** robots.txt: allow everything and point crawlers at the sitemap. */
function buildRobots() {
  return `User-agent: *\nAllow: /\n\nSitemap: ${SITE_ORIGIN}/sitemap.xml\n`;
}

async function main() {
  const { data, errors, warnings } = loadAndValidate(rootDir);
  for (const warning of warnings) {
    console.warn(`warning: ${warning}`);
  }
  if (errors.length > 0) {
    for (const error of errors) console.error(error);
    console.error(`[build] failed: data validation failed with ${errors.length} error(s); dist/ was not modified.`);
    process.exitCode = 1;
    return;
  }

  const visibleSections = getVisibleSections(data);

  // Normalize the local cache to the version-source keys declared in
  // data/projects.yml (npm package, owner/repo or github:repo#prefix).
  // publishedStats() drops invalid or unrelated fields, so fetchedAt metadata
  // stays out of the templates and the rendered output.
  const statsKeys = [...new Set(data.projects
    .map((project) => versionSource(project)?.key)
    .filter((key) => typeof key === 'string'))];
  const stats = publishedStats(await readStatsCache(), statsKeys);

  // Everything below is read and rendered in memory before dist/ is touched.
  const bootScript = await readText('src/js/vendor/theme-boot.js');
  if (bootScript.trim() === '') throw new Error('src/js/vendor/theme-boot.js is empty');
  if (/<\/script/i.test(bootScript)) throw new Error('src/js/vendor/theme-boot.js must not contain a closing script tag');

  // Read every fixed CSS/JS asset before rendering: their content hashes are
  // part of the HTML (<link>/<script> URLs) and of the 404 document.
  const fixedAssetContents = [];
  for (const [source, target] of FIXED_ASSETS) {
    fixedAssetContents.push([source, target, await readText(source)]);
  }
  /** @type {Record<string, string>} output-relative path -> 8 hex chars */
  const assetVersions = {};
  for (const [, target, content] of fixedAssetContents) {
    assetVersions[target] = createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 8);
  }

  const outputs = new Map();
  const add = (relativePath, content) => {
    if (outputs.has(relativePath)) throw new Error(`duplicate output path: ${relativePath}`);
    outputs.set(relativePath, content);
  };

  add('index.html', renderPage({ lang: 'en', data, visibleSections, bootScript, assetVersions, stats }));
  add('zh/index.html', renderPage({ lang: 'zh', data, visibleSections, bootScript, assetVersions, stats }));
  add('404.html', renderNotFound({ data, bootScript, assetVersions }));

  for (const [, target, content] of fixedAssetContents) {
    add(target, content);
  }

  let publicFiles;
  try {
    publicFiles = await readPublicFiles();
  } catch (error) {
    throw new Error(`cannot read public/: ${error.message}`);
  }
  for (const file of publicFiles) add(file.relative, file.bytes);

  add('sitemap.xml', buildSitemap());
  add('robots.txt', buildRobots());

  // All inputs rendered successfully: now replace dist/ with the complete output.
  await fs.rm(distDir, { recursive: true, force: true });
  await fs.mkdir(distDir, { recursive: true });
  const outputPaths = [...outputs.keys()].sort();
  for (const relativePath of outputPaths) {
    const targetPath = path.join(distDir, relativePath);
    await fs.mkdir(path.dirname(targetPath), { recursive: true });
    await fs.writeFile(targetPath, outputs.get(relativePath));
  }

  console.log(`[build] wrote ${outputPaths.length} files to dist/ (routes: /, /zh/, /404.html)`);
}

main().catch((error) => {
  console.error(`[build] failed: ${error && error.message ? error.message : String(error)}`);
  process.exitCode = 1;
});
