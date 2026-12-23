#!/usr/bin/env node
/**
 * Sync the managed folio-design base assets into this repository.
 *
 * Usage:
 *   npm run sync-folio                 # sync the tag recorded in folio.json
 *   npm run sync-folio -- <tag>        # sync <tag> and write it back to folio.json
 *
 * An omitted argument, an empty string or a whitespace-only argument all fall
 * back to the tag currently recorded in folio.json, so a workflow expression
 * that interpolates to "" is harmless. A non-empty tag is validated strictly.
 *
 * Zero added dependencies: only Node 20+ built-ins (global fetch, node:fs,
 * node:path, node:url). The repository root is resolved from this script's
 * own location, never from process.cwd().
 *
 * Two-phase contract:
 * 1. Read and validate folio.json, then download every mapped source into
 *    memory and check HTTP 200 and a non-blank body. Any failure throws before
 *    a single local file (including folio.json) is touched.
 * 2. Only after every source has been accepted, prepend the managed-file
 *    header, create parent directories and write the targets (then folio.json
 *    when the requested tag differs).
 *
 * The second phase itself is a sequence of writes rather than one atomic
 * transaction; validation and network errors can never reach it.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');
const configPath = path.join(rootDir, 'folio.json');
const RAW_BASE = 'https://raw.githubusercontent.com';
const FETCH_TIMEOUT_MS = 30_000;

/** Safe relative POSIX path: no absolute path, no backslash, no `.`/`..`. */
const SAFE_PATH = /^[A-Za-z0-9._/-]+$/;
/** GitHub `owner/name` pair with the characters GitHub actually permits. */
const REPO_PATTERN = /^[A-Za-z0-9._-]+\/[A-Za-z0-9._-]+$/;
/** Git ref characters we accept; combined with the ref rules in validateTag(). */
const TAG_PATTERN = /^[A-Za-z0-9._/-]+$/;

/**
 * Throw a descriptive error when `condition` is false.
 * @param {unknown} condition
 * @param {string} message
 */
function assert(condition, message) {
  if (!condition) throw new Error(message);
}

/**
 * Validate a repository-relative POSIX path (file or directory).
 * Rejects absolute paths, backslashes, empty/`.`/`..` segments, duplicate
 * slashes and characters outside a conservative whitelist.
 *
 * @param {unknown} value Candidate path.
 * @param {string} label Field name used in error messages.
 * @returns {string} The validated path.
 */
function validateRelativePath(value, label) {
  assert(typeof value === 'string' && value !== '', `${label} must be a non-empty string`);
  assert(!value.startsWith('/'), `${label} must be a relative path: ${value}`);
  assert(!value.includes('\\'), `${label} must use forward slashes: ${value}`);
  assert(SAFE_PATH.test(value), `${label} contains unsupported characters: ${value}`);
  assert(!value.endsWith('/'), `${label} must point to a file or directory, not end with "/": ${value}`);
  for (const segment of value.split('/')) {
    assert(segment !== '' && segment !== '.' && segment !== '..', `${label} contains an unsafe path segment: ${value}`);
  }
  return value;
}

/**
 * Validate a git tag / ref name passed on the command line or in folio.json.
 * Accepts names such as `folio-design/v1.2.0` and rejects whitespace, URL
 * metacharacters and the git check-ref-format hazards (`..`, `@{`, `//`,
 * leading/trailing slash, leading dash, trailing dot, `.lock` suffix).
 *
 * @param {unknown} value Candidate tag.
 * @param {string} label Field name used in error messages.
 * @returns {string} The validated tag.
 */
function validateTag(value, label) {
  assert(typeof value === 'string' && value !== '', `${label} must be a non-empty string`);
  assert(value.length <= 200, `${label} is longer than 200 characters`);
  assert(TAG_PATTERN.test(value), `${label} contains unsupported characters: ${value}`);
  assert(!value.startsWith('-'), `${label} must not start with "-": ${value}`);
  assert(!value.startsWith('/') && !value.endsWith('/'), `${label} must not start or end with "/": ${value}`);
  assert(!value.endsWith('.'), `${label} must not end with ".": ${value}`);
  assert(!value.includes('..'), `${label} must not contain "..": ${value}`);
  assert(!value.includes('//'), `${label} must not contain "//": ${value}`);
  assert(!value.includes('@{'), `${label} must not contain "@{": ${value}`);
  assert(!value.endsWith('.lock') && !value.includes('.lock/'), `${label} must not contain a ".lock" suffix: ${value}`);
  return value;
}

/**
 * Validate `owner/name` (single slash, no traversal segments).
 * @param {unknown} value
 * @returns {string}
 */
function validateRepo(value) {
  assert(typeof value === 'string' && REPO_PATTERN.test(value), `folio.json "repo" must be "owner/name": ${String(value)}`);
  const [owner, name] = value.split('/');
  assert(owner !== '.' && owner !== '..' && name !== '.' && name !== '..', `folio.json "repo" contains an unsafe segment: ${value}`);
  return value;
}

/**
 * Validate the parsed folio.json document and return a normalised copy.
 * The schema is exact: only `repo`, `tag`, `basePath` and `files` are allowed.
 *
 * @param {unknown} raw Parsed JSON value.
 * @returns {{repo: string, tag: string, basePath: string, files: Record<string, string>}}
 */
function validateConfig(raw) {
  assert(raw !== null && typeof raw === 'object' && !Array.isArray(raw), 'folio.json must contain a JSON object');
  const allowedKeys = ['repo', 'tag', 'basePath', 'files'];
  const actualKeys = Object.keys(raw);
  for (const key of actualKeys) {
    assert(allowedKeys.includes(key), `folio.json has an unknown key: ${key}`);
  }
  for (const key of allowedKeys) {
    assert(Object.prototype.hasOwnProperty.call(raw, key), `folio.json is missing required key: ${key}`);
  }

  const repo = validateRepo(raw.repo);
  const tag = validateTag(raw.tag, 'folio.json "tag"');
  const basePath = validateRelativePath(raw.basePath, 'folio.json "basePath"');

  const files = raw.files;
  assert(files !== null && typeof files === 'object' && !Array.isArray(files), 'folio.json "files" must be an object');
  const sources = Object.keys(files);
  assert(sources.length > 0, 'folio.json "files" must map at least one source');
  const targets = new Set();
  for (const source of sources) {
    validateRelativePath(source, `folio.json files key "${source}"`);
    assert(/\.(?:css|js)$/.test(source), `folio.json files key must be a .css or .js source: ${source}`);
    const target = validateRelativePath(files[source], `folio.json target for "${source}"`);
    assert(/\.(?:css|js)$/.test(target), `folio.json target for "${source}" must be a .css or .js file: ${target}`);
    assert(!targets.has(target), `folio.json maps more than one source to the same target: ${target}`);
    // Defence in depth: the resolved absolute path must stay inside the repo.
    const absoluteTarget = path.resolve(rootDir, target);
    const relativeToRoot = path.relative(rootDir, absoluteTarget);
    assert(relativeToRoot !== '' && !relativeToRoot.startsWith('..') && !path.isAbsolute(relativeToRoot),
      `folio.json target escapes the repository: ${target}`);
    targets.add(target);
  }

  return { repo, tag, basePath, files: Object.fromEntries(sources.map((source) => [source, files[source]])) };
}

/**
 * Download one source file as UTF-8 text.
 * Rejects network errors, any status other than exactly 200, and blank bodies.
 *
 * @param {string} url Absolute raw.githubusercontent.com URL.
 * @returns {Promise<string>}
 */
async function download(url) {
  let response;
  try {
    response = await fetch(url, {
      headers: { accept: 'text/plain, */*', 'user-agent': 'ztqing.github.io-folio-sync' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch (error) {
    const detail = error && error.cause && error.cause.message ? error.cause.message : (error && error.message) || String(error);
    throw new Error(`GET ${url} failed: ${detail}`);
  }
  if (response.status !== 200) {
    throw new Error(`GET ${url} returned HTTP ${response.status} (expected 200)`);
  }
  let text;
  try {
    text = await response.text();
  } catch (error) {
    throw new Error(`GET ${url} body could not be read: ${error && error.message ? error.message : String(error)}`);
  }
  if (text.trim() === '') {
    throw new Error(`GET ${url} returned an empty body`);
  }
  return text;
}

/**
 * Parse the optional CLI tag. No argument, an empty string or a
 * whitespace-only argument all return null so the caller falls back to the
 * tag in folio.json (workflow expressions interpolate to "" when no tag was
 * dispatched). Any non-empty argument is trimmed and validated strictly.
 *
 * @param {string[]} argv Arguments after the script path.
 * @returns {string|null} Requested tag, or null when omitted/blank.
 */
function parseTagArgument(argv) {
  assert(argv.length <= 1, `expected at most one tag argument, received ${argv.length}`);
  if (argv.length === 0) return null;
  const requested = argv[0].trim();
  if (requested === '') return null;
  return validateTag(requested, 'tag argument');
}

/**
 * Serialise folio.json with the repository's canonical formatting: two-space
 * indent, trailing newline, original key order, only `tag` changed.
 *
 * @param {{repo: string, tag: string, basePath: string, files: Record<string, string>}} config
 * @returns {string}
 */
function serializeConfig(config) {
  return `${JSON.stringify({
    repo: config.repo,
    tag: config.tag,
    basePath: config.basePath,
    files: config.files,
  }, null, 2)}\n`;
}

async function main() {
  const requestedTag = parseTagArgument(process.argv.slice(2));

  let rawConfigText;
  try {
    rawConfigText = await fs.readFile(configPath, 'utf8');
  } catch (error) {
    throw new Error(`cannot read folio.json at ${configPath}: ${error.message}`);
  }
  let parsedConfig;
  try {
    parsedConfig = JSON.parse(rawConfigText);
  } catch (error) {
    throw new Error(`folio.json is not valid JSON: ${error.message}`);
  }
  const config = validateConfig(parsedConfig);
  const targetTag = requestedTag ?? config.tag;
  const entries = Object.entries(config.files);

  // ---- Phase 1: everything in memory; no local writes yet. ----
  const settled = await Promise.allSettled(entries.map(async ([source, target]) => {
    const url = `${RAW_BASE}/${config.repo}/${targetTag}/${config.basePath}/${source}`;
    const text = await download(url);
    // Strip a leading UTF-8 BOM if upstream ever ships one, so the managed
    // header is guaranteed to be the first line of the written file.
    const body = text.charCodeAt(0) === 0xFEFF ? text.slice(1) : text;
    const header = `/* Managed by folio-design (${targetTag}). Do not edit directly. */\n`;
    return { source, target, url, content: header + body };
  }));

  const failures = [];
  const results = [];
  settled.forEach((outcome, index) => {
    if (outcome.status === 'fulfilled') {
      results.push(outcome.value);
    } else {
      const source = entries[index][0];
      failures.push(`${source}: ${outcome.reason && outcome.reason.message ? outcome.reason.message : String(outcome.reason)}`);
    }
  });
  if (failures.length > 0) {
    throw new Error(`download/validation failed for ${failures.length} of ${entries.length} file(s); no local file was modified.\n  - ${failures.join('\n  - ')}`);
  }

  // Everything is validated and prepared; only now may the filesystem change.
  const writes = results.map(({ target, content }) => ({
    absolute: path.join(rootDir, ...target.split('/')),
    content,
  }));
  const tagChanged = targetTag !== config.tag;
  const nextConfigText = tagChanged ? serializeConfig({ ...config, tag: targetTag }) : null;

  // ---- Phase 2: write validated contents, then folio.json. ----
  for (const { absolute, content } of writes) {
    await fs.mkdir(path.dirname(absolute), { recursive: true });
    await fs.writeFile(absolute, content, 'utf8');
  }
  if (nextConfigText !== null) {
    await fs.writeFile(configPath, nextConfigText, 'utf8');
  }

  console.log(`[sync-folio] synced ${results.length} file(s) from ${config.repo}@${targetTag} (${config.basePath})`);
  for (const { target, content } of results) {
    console.log(`  ${target} (${Buffer.byteLength(content, 'utf8')} bytes)`);
  }
  console.log(tagChanged
    ? `[sync-folio] folio.json tag updated: ${config.tag} -> ${targetTag}`
    : `[sync-folio] folio.json tag unchanged: ${config.tag}`);
}

main().catch((error) => {
  console.error(`[sync-folio] failed: ${error && error.message ? error.message : String(error)}`);
  process.exitCode = 1;
});
