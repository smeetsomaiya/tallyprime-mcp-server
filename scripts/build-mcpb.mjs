#!/usr/bin/env node
/**
 * Builds dist/tallyprime-mcp-server-<version>.mcpb, an MCP Bundle that
 * Claude Desktop installs with a double-click.
 *
 * Steps:
 *  1. Sync manifest.json with package.json (version) and tools/paths.js (tool list).
 *  2. Copy only the runtime files into a clean staging folder.
 *  3. Install production dependencies there (npm ci --omit=dev).
 *  4. Validate the manifest and pack the folder with the mcpb CLI.
 *
 * Usage: npm run bundle
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { discoverTools } from '../lib/tools.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const distDir = join(root, 'dist');
const stageDir = join(distDir, 'bundle');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const mcpbCli = join(root, 'node_modules', '@anthropic-ai', 'mcpb', 'dist', 'cli', 'cli.js');

// Files and folders the server needs at runtime. Everything else stays out of the bundle.
const RUNTIME_FILES = ['manifest.json', 'mcpServer.js', 'lib', 'tools', 'package.json', 'package-lock.json', 'LICENSE', 'README.md'];

function run(cmd, args, cwd) {
  execFileSync(cmd, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });
}

// 1. Keep manifest.json in step with the code.
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const manifestPath = join(root, 'manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const tools = await discoverTools();
manifest.version = pkg.version;
manifest.tools = tools.map((t) => ({
  name: t.definition.function.name,
  description: t.definition.function.description,
}));
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
console.log(`manifest.json: version ${manifest.version}, ${manifest.tools.length} tools`);

if (!existsSync(mcpbCli)) {
  console.error('The mcpb CLI is missing. Run `npm install` first.');
  process.exit(1);
}

// 2. Fresh staging folder.
rmSync(stageDir, { recursive: true, force: true });
mkdirSync(stageDir, { recursive: true });
for (const entry of RUNTIME_FILES) {
  cpSync(join(root, entry), join(stageDir, entry), { recursive: true });
}

// 3. Production dependencies only.
run(npm, ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], stageDir);

// 4. Validate and pack.
const output = join(distDir, `${manifest.name}-${manifest.version}.mcpb`);
rmSync(output, { force: true });
run(process.execPath, [mcpbCli, 'validate', join(stageDir, 'manifest.json')], root);
run(process.execPath, [mcpbCli, 'pack', stageDir, output], root);
console.log(`\nBundle ready: ${output}`);
