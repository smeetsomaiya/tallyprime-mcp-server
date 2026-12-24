#!/usr/bin/env node
/**
 * Keeps the version in manifest.json (.mcpb bundle), .claude-plugin/plugin.json
 * (Claude Code plugin) and server.json (MCP Registry) the same as package.json.
 *
 * Usage:
 *   node scripts/sync-version.mjs          copy package.json's version into the other files
 *   node scripts/sync-version.mjs --check  fail if any of them has a different version
 *
 * `npm version patch|minor|major` runs this for you (see "version" in package.json).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const FILES = ['manifest.json', '.claude-plugin/plugin.json', 'server.json'];
const check = process.argv.includes('--check');

const readJson = (file) => JSON.parse(readFileSync(join(root, file), 'utf8'));
const { version } = readJson('package.json');
/** The file's own version, plus the version of each package that server.json lists. */
const versionsIn = (json) => [json.version, ...(json.packages ?? []).map((p) => p.version)];
const matches = (json) => versionsIn(json).every((v) => v === version);

let mismatched = 0;
for (const file of FILES) {
  const json = readJson(file);
  const found = versionsIn(json).join(', ');
  if (matches(json)) {
    console.log(`${file}: ${version}`);
    continue;
  }
  if (check) {
    console.error(`${file} has version ${found}, but package.json has ${version}. Run: node scripts/sync-version.mjs`);
    mismatched++;
  } else {
    console.log(`${file}: ${found} -> ${version}`);
    // Change only the "version" lines, so the rest of the file keeps its layout.
    const text = readFileSync(join(root, file), 'utf8');
    const updated = text.replace(json.packages ? /("version"\s*:\s*)"[^"]*"/g : /("version"\s*:\s*)"[^"]*"/, `$1"${version}"`);
    if (!matches(JSON.parse(updated))) {
      console.error(`Couldn't update the version in ${file}. Change it by hand.`);
      process.exit(1);
    }
    writeFileSync(join(root, file), updated);
  }
}
process.exit(mismatched ? 1 : 0);
