#!/usr/bin/env node
/**
 * Keeps the version in manifest.json (.mcpb bundle) and
 * .claude-plugin/plugin.json (Claude Code plugin) the same as package.json.
 *
 * Usage:
 *   node scripts/sync-version.mjs          copy package.json's version into both files
 *   node scripts/sync-version.mjs --check  fail if either file has a different version
 *
 * `npm version patch|minor|major` runs this for you (see "version" in package.json).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['manifest.json', '.claude-plugin/plugin.json'];
const check = process.argv.includes('--check');

const readJson = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const { version } = readJson('package.json');

let mismatched = 0;
for (const file of FILES) {
  const json = readJson(file);
  if (json.version === version) {
    console.log(`${file}: ${version}`);
    continue;
  }
  if (check) {
    console.error(`${file} has version ${json.version}, but package.json has ${version}. Run: node scripts/sync-version.mjs`);
    mismatched++;
  } else {
    console.log(`${file}: ${json.version} -> ${version}`);
    // Change only the top-level "version" line, so the rest of the file keeps its layout.
    const text = readFileSync(join(root, file), 'utf8');
    const updated = text.replace(/("version"\s*:\s*)"[^"]*"/, `$1"${version}"`);
    if (JSON.parse(updated).version !== version) {
      console.error(`Couldn't update the version in ${file}. Change it by hand.`);
      process.exit(1);
    }
    writeFileSync(join(root, file), updated);
  }
}
process.exit(mismatched ? 1 : 0);
