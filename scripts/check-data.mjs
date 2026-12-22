#!/usr/bin/env node
/**
 * Validate the data/*.yml contracts. Prints errors, warnings and a summary.
 * Exit code 0 means every contract passed; 1 means at least one error.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadAndValidate, formatSummary } from './lib/data.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const { data, errors, warnings } = loadAndValidate(rootDir);

for (const warning of warnings) {
  console.warn(`warning: ${warning}`);
}

if (errors.length > 0) {
  for (const error of errors) {
    console.error(error);
  }
  console.error(`Data check failed: ${errors.length} error(s).`);
  process.exitCode = 1;
} else {
  console.log(formatSummary(data));
}
