#!/usr/bin/env node

import { readFileSync } from 'node:fs';
import dotenv from 'dotenv';
import { McpServer, createMcpHandler, fromJsonSchema } from '@modelcontextprotocol/server';
import { serveStdio } from '@modelcontextprotocol/server/stdio';
import { createMcpExpressApp } from '@modelcontextprotocol/express';
import { toNodeHandler } from '@modelcontextprotocol/node';
import { discoverTools } from './lib/tools.js';

// quiet: dotenv 17+ prints a banner by default, which would corrupt the stdio protocol stream.
dotenv.config({ quiet: true });

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const SERVER_INFO = { name: 'tallyprime-mcp-server', version };

function toText(result) {
  return typeof result === 'string' ? result : JSON.stringify(result, null, 2);
}

/**
 * Builds a fresh McpServer with every Tally tool registered.
 * The same factory serves stdio and HTTP, and both protocol eras
 * (2025-era clients and 2026-07-28 clients).
 */
function createServerFactory(tools) {
  return () => {
    const server = new McpServer(SERVER_INFO, { capabilities: { tools: {} } });

    for (const tool of tools) {
      const fn = tool.definition?.function;
      if (!fn) continue;

      server.registerTool(
        fn.name,
        {
          description: fn.description,
          // Tool files keep plain JSON Schema; fromJsonSchema lets the SDK validate arguments against it.
          inputSchema: fromJsonSchema(fn.parameters || { type: 'object', properties: {} }),
        },
        async (args) => {
          const result = await tool.function(args || {});
          return { content: [{ type: 'text', text: toText(result) }] };
        }
      );
    }

    return server;
  };
}

function runStdio(tools) {
  const handle = serveStdio(createServerFactory(tools), {
    onerror: (error) => console.error('[MCP] stdio error:', error),
  });
  process.on('SIGINT', async () => {
    await handle.close();
    process.exit(0);
  });
}

function runHttp(tools, port, host) {
  // createMcpExpressApp adds DNS rebinding protection automatically when bound to localhost.
  const app = createMcpExpressApp({ host });

  // Stateless: a fresh server per request. 2026-07-28 clients get the modern path,
  // 2025-era clients get the SDK's stateless fallback from the same factory.
  const handler = createMcpHandler(createServerFactory(tools), {
    onerror: (error) => console.error('[MCP] http error:', error),
  });
  const nodeHandler = toNodeHandler(handler);

  app.all('/mcp', (req, res) => nodeHandler(req, res, req.body));

  process.on('SIGINT', async () => {
    await handler.close().catch(() => {});
    process.exit(0);
  });

  app.listen(port, host, () => {
    console.log(`[MCP] Streamable HTTP server listening on http://${host}:${port}/mcp`);
  });
}

async function run() {
  const tools = await discoverTools();
  const args = process.argv.slice(2);

  if (args.includes('--http')) {
    runHttp(tools, parseInt(process.env.PORT || '3001', 10), process.env.HOST || '0.0.0.0');
  } else {
    runStdio(tools);
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
