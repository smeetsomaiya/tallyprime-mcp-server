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

## Checks

`npm test` starts the server and checks that it lists every tool in `tools/paths.js`. Tally doesn't need to be running.

Every push and pull request runs [`.github/workflows/release.yml`](../.github/workflows/release.yml), which checks that:

- the versions in `manifest.json` and `.claude-plugin/plugin.json` match `package.json`
- the server starts and lists every tool
- the npm package works on its own, with only the files in the `files` list
- the `.mcpb` bundle builds

---

## Releasing

`package.json` holds the version. A push to `main` with a version that isn't on npm yet releases it.

1. Bump the version. This also updates `manifest.json`, `.claude-plugin/plugin.json` and `server.json`, then commits:
   ```
   npm version patch     # 1.1.0 -> 1.1.1, for fixes
   npm version minor     # 1.1.0 -> 1.2.0, for new tools or features
   ```
2. Push to `main`: `git push origin main`.

The workflow then:

1. Runs the checks above.
2. Publishes to npm through [trusted publishing](https://docs.npmjs.com/trusted-publishers), with provenance, so there's no npm token to keep.
3. Builds the `.mcpb` and creates the GitHub Release `vX.Y.Z` with the bundle attached and the commits since the last release as notes. You can edit the notes on GitHub afterwards.
4. Updates the server's listing in the [official MCP Registry](https://registry.modelcontextprotocol.io), using `server.json`.

Claude Code plugin users get the new version from `main` straight away.

A push that doesn't change the version only runs the checks. If a release fails partway, fix the cause and run the workflow again from the Actions tab (**Run workflow**): it skips whatever already went out.

`npm version` creates a local tag too. You don't need to push it, since the workflow creates the tag on GitHub.

### One-time npm setup

On [npmjs.com](https://www.npmjs.com/package/tallyprime-mcp-server/access), under the package's **Settings**, add a **Trusted Publisher** for GitHub Actions:

- Organization or user: `smeetsomaiya`
- Repository: `tallyprime-mcp-server`
- Workflow filename: `release.yml`
- Environment name: leave empty
- Allowed actions: tick **npm publish**. With only **npm stage publish**, each release waits on npmjs.com until you approve it with 2FA, and the workflow's `npm publish` step fails.

npm expires a new trusted publisher if nothing publishes through it within 2 days, so add it shortly before the next release.

---

## Traffic stats

GitHub deletes traffic stats after 14 days, so [`.github/workflows/traffic.yml`](../.github/workflows/traffic.yml) saves them every day, along with stars, release downloads and npm downloads, to CSV files on the [`traffic-data`](https://github.com/smeetsomaiya/tallyprime-mcp-server/tree/traffic-data) branch. Each run saves all 14 days, so daily views and clones survive a failed run as long as you fix it within two weeks. The files are signed with GitHub attestations; that branch's README shows how to verify them. Don't edit the branch by hand, or the signatures stop matching.

It needs a repository secret called `TRAFFIC_ACTION_TOKEN`: a [fine-grained token](https://github.com/settings/personal-access-tokens/new) with access to only this repository and one permission, **Administration: Read-only**. If the workflow fails with a 401, the token has expired: create a new one and update the secret.

GitHub turns off scheduled workflows in public repositories after 60 days without activity. If that happens, turn it back on from the Actions tab.
