#!/usr/bin/env node
/**
 * Starts the MCP server over stdio and checks that it answers `initialize`
 * and lists every tool in tools/paths.js. Tally doesn't need to be running.
 *
 * Usage:
 *   npm test                                  test the server in this folder
 *   node scripts/smoke-test.mjs path/to/mcpServer.js   test another copy (for example the npm package)
 */
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { toolPaths } from '../tools/paths.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const serverPath = resolve(process.argv[2] || join(root, 'mcpServer.js'));
const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'inherit'] });
const timer = setTimeout(() => fail('timed out after 20 seconds'), 20_000);
const pending = new Map();
let buffer = '';

function fail(message) {
  console.error(`Smoke test failed: ${message}`);
  child.kill();
  process.exit(1);
}

child.on('exit', (code) => {
  if (pending.size) fail(`server exited early with code ${code}`);
});

child.stdout.on('data', (chunk) => {
  buffer += chunk;
  let newline;
  while ((newline = buffer.indexOf('\n')) >= 0) {
    const line = buffer.slice(0, newline).trim();
    buffer = buffer.slice(newline + 1);
    if (!line) continue;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      fail(`server wrote something that isn't JSON on stdout: ${line.slice(0, 200)}`);
    }
    const resolver = pending.get(message.id);
    if (resolver) {
      pending.delete(message.id);
      resolver(message);
    }
  }
});

let nextId = 1;
function request(method, params) {
  const id = nextId++;
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  return new Promise((done) => pending.set(id, done));
}

const init = await request('initialize', {
  protocolVersion: '2025-06-18',
  capabilities: {},
  clientInfo: { name: 'smoke-test', version: '0.0.0' },
});
if (init.error) fail(`initialize returned an error: ${JSON.stringify(init.error)}`);
if (init.result.serverInfo?.version !== version) {
  fail(`server reports version ${init.result.serverInfo?.version}, package.json has ${version}`);
}
child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');

const list = await request('tools/list', {});
if (list.error) fail(`tools/list returned an error: ${JSON.stringify(list.error)}`);
const names = list.result.tools.map((t) => t.name);
if (names.length !== toolPaths.length) {
  fail(`server lists ${names.length} tools, tools/paths.js has ${toolPaths.length}`);
}

clearTimeout(timer);
child.kill();
console.log(`Smoke test passed: ${serverPath} is version ${version} and lists ${names.length} tools.`);
