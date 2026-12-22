#!/usr/bin/env node
/**
 * Static site build for ztqing.github.io (pure Node ESM, no bundler).
 *
 * Pipeline: validate data/*.yml -> compute visible sections -> render both
 * language pages, the 404 document and all assets in memory -> only then
 * replace dist/.
 * A validation or render error exits non-zero without touching dist/.
 * Output is deterministic: no timestamps, randomness or environment values.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAndValidate, getVisibleSections } from './lib/data.mjs';
import { renderPage, SITE_ORIGIN } from '../src/templates/page.mjs';
import { renderNotFound } from '../src/templates/not-found.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist');

/** Source -> output mapping for everything outside public/ and the HTML pages. */
const FIXED_ASSETS = [
  ['src/css/tokens.css', 'assets/css/tokens.css'],
  ['src/css/base.css', 'assets/css/base.css'],
  ['src/css/profile.css', 'assets/css/profile.css'],
  ['src/js/theme.js', 'assets/js/theme.js'],
  ['src/js/language.js', 'assets/js/language.js'],
  ['src/js/news.js', 'assets/js/news.js'],
  ['src/js/to-top.js', 'assets/js/to-top.js'],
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

  // Everything below is read and rendered in memory before dist/ is touched.
  const bootScript = await readText('src/js/theme-boot.js');
  if (bootScript.trim() === '') throw new Error('src/js/theme-boot.js is empty');
  if (/<\/script/i.test(bootScript)) throw new Error('src/js/theme-boot.js must not contain a closing script tag');

  const outputs = new Map();
  const add = (relativePath, content) => {
    if (outputs.has(relativePath)) throw new Error(`duplicate output path: ${relativePath}`);
    outputs.set(relativePath, content);
  };

  add('index.html', renderPage({ lang: 'en', data, visibleSections, bootScript }));
  add('zh/index.html', renderPage({ lang: 'zh', data, visibleSections, bootScript }));
  add('404.html', renderNotFound({ data, bootScript }));

  for (const [source, target] of FIXED_ASSETS) {
    add(target, await readText(source));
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
