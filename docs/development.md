# Developer guide

How the code is laid out, how to add a tool, and how to ship a release. To get the code running, see [Run from the source code](advanced-setup.md#run-from-the-source-code).

---

## Layout

```
tallyprime-mcp-server/
├── mcpServer.js              # MCP server: stdio (default) and Streamable HTTP (--http)
├── index.js                  # CLI entry point (npm run list-tools)
├── commands/
│   └── tools.js              # The "tools" command that lists every tool
├── lib/
│   └── tools.js              # Loads every tool listed in tools/paths.js
├── tools/
│   ├── paths.js              # Registry: the tool files that are active
│   └── tallyprime/
│       └── tally-xml/        # One file per tool, each exports an apiTool object
├── manifest.json             # MCP Bundle (.mcpb) manifest for Claude Desktop
├── scripts/
│   └── build-mcpb.mjs        # npm run bundle: builds dist/*.mcpb
├── .claude-plugin/           # Claude Code plugin and marketplace files
├── .mcp.json                 # How the Claude Code plugin starts the server
├── Dockerfile                # Runs the server over stdio in a container
└── docs/                     # These docs
```

Each tool file exports one `apiTool` object with two keys:

- `function`: an async function that builds the XML request, sends it to `TALLY_URL:TALLY_PORT`, and returns the response.
- `definition`: the MCP tool schema (name, description, parameters) that the AI sees.

Only the files listed in `tools/paths.js` are loaded. A tool file that isn't listed there is ignored.

---

## Adding a tool

1. Create a file in `tools/tallyprime/tally-xml/`, following any existing tool.
2. Export an `apiTool` object with `function` and `definition`.
3. Add its path to `tools/paths.js`.
4. Run `npm run list-tools` to check that it loads.
5. Add it to [docs/tools.md](tools.md) and update the tool count in the README.

Read the connection from the environment. Never hardcode it:

```js
const tallyURL = process.env.TALLY_URL || 'http://localhost';
const tallyPort = process.env.TALLY_PORT || '9000';
```

---

## Building the .mcpb bundle

```
npm install
npm run bundle
```

This writes `dist/tallyprime-mcp-server-<version>.mcpb`. The script:

1. Updates `manifest.json` with the version from `package.json` and the tool list from `tools/paths.js`, so the bundle stays current when you add a tool.
2. Copies only the runtime files into `dist/bundle/` and installs production dependencies there.
3. Validates the manifest and packs the bundle with the official [`mcpb`](https://github.com/anthropics/mcpb) CLI.

The Tally address and port in Claude Desktop's settings come from `user_config` in `manifest.json` and reach the server as `TALLY_URL` and `TALLY_PORT`.

---

## Claude Code plugin files

The plugin is the repo root:

- `.claude-plugin/plugin.json`: the plugin's name, version, icon and the Tally address and port settings (`userConfig`).
- `.mcp.json`: starts `node ${CLAUDE_PLUGIN_ROOT}/mcpServer.js` and passes the settings in as `TALLY_URL` and `TALLY_PORT`.
- `.claude-plugin/marketplace.json`: lists the plugin so people can add this repo as a marketplace.

Check the files with `claude plugin validate .`.

---

## Release checklist

1. Bump the version in `package.json` and `.claude-plugin/plugin.json` (Claude Code keeps users on the version it says). The server reads its own version from `package.json`.
2. Run `npm run bundle`. It copies the version into `manifest.json`.
3. Commit and tag the release (for example `v1.1.0`).
4. Run `npm publish` so `npx` users get the new version. The `files` list in `package.json` decides what goes into the npm package.
5. Create a GitHub Release and attach the `.mcpb` from `dist/`.
