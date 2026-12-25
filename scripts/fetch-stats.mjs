#!/usr/bin/env node
/**
 * Fetch multi-source project metrics independently of the build.
 *
 * Reads the top-level project list in data/projects.yml, collects every
 * declared version source (`npm_package`, `github_release` or
 * `github_tag_prefix`) plus npm download totals, and writes the local stats
 * cache (default `.cache/stats.json`, overridable with STATS_CACHE_PATH).
 * GitHub requests use GITHUB_TOKEN when present. The cache is an ignored build
 * input, not a deploy artifact. Any manifest, cache or network failure is
 * reported and the previous cache is preserved; the command still exits 0 so
 * an offline build is never blocked by metrics.
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load, JSON_SCHEMA } from 'js-yaml';
import { fetchStats } from './lib/stats.mjs';

/**
 * Run one fetch pass.
 *
 * @param {{root?: string, cachePath?: string, now?: Date, request?: typeof fetch, timeoutMs?: number, githubToken?: string}} [options]
 * @returns {Promise<{ok: boolean, updated: Record<string, object>, outcomes: Record<string, any>, written: boolean, error?: string}>}
 */
export async function run({
  root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'),
  cachePath = process.env.STATS_CACHE_PATH || '',
  now = new Date(),
  request = globalThis.fetch,
  timeoutMs = 3000,
  githubToken = process.env.GITHUB_TOKEN,
} = {}) {
  const logs = [];
  const log = (message) => {
    logs.push(message);
    console.error(message);
  };
  try {
    const manifest = load(readFileSync(path.join(root, 'data/projects.yml'), 'utf8'), { schema: JSON_SCHEMA });
    if (!Array.isArray(manifest)) throw new Error('data/projects.yml must be a top-level list');
    return await fetchStats({
      manifests: manifest,
      cachePath: cachePath || path.join(root, '.cache/stats.json'),
      now,
      request,
      timeoutMs,
      log,
      githubToken,
    });
  } catch (error) {
    log(`[stats] Manifest/cache read failed; existing cache preserved: ${error.message}`);
    return { ok: false, updated: {}, outcomes: {}, written: false, error: error.message };
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const result = await run();
  if (result.written) console.log('[stats] Cache committed atomically (field failures may be retained from the previous snapshot).');
  else console.log('[stats] No cache update committed; offline check and build may continue.');
}
