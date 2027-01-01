# TallyPrime MCP

[![Downloads](https://img.shields.io/github/downloads/smeetsomaiya/tallyprime-mcp-server/total?label=downloads)](https://github.com/smeetsomaiya/tallyprime-mcp-server/releases) [![npm downloads](https://img.shields.io/npm/d18m/tallyprime-mcp-server?label=npm%20downloads)](https://www.npmjs.com/package/tallyprime-mcp-server) [![Latest release](https://img.shields.io/github/v/release/smeetsomaiya/tallyprime-mcp-server)](https://github.com/smeetsomaiya/tallyprime-mcp-server/releases/latest)

**Website:** [tallyprimemcp.com](https://tallyprimemcp.com)

Ask Claude, ChatGPT or Codex about your live TallyPrime books in plain English. Query ledgers, pull vouchers and run reports, with no exports and no copy-paste.

This is an unofficial, community-built project. It is not made, endorsed or supported by Tally Solutions.

Built by [Smeet Somaiya](https://github.com/smeetsomaiya) · MIT License

---

## What you can ask

- *"What is the closing balance of my Sundry Debtors ledger for FY 2024-25?"*
- *"Show me all sales vouchers for April where the amount exceeds ₹1 lakh."*
- *"Which bills are still outstanding from customers?"*
- *"Which customers have bills overdue by more than 90 days, and how much in total?"*
- *"Which companies are currently loaded in Tally?"*

The AI picks the right tool, fills in the details and explains Tally's answer for you.

**Docs:** [Tool reference (all 24 tools)](docs/tools.md) · [Advanced setup](docs/advanced-setup.md) · [Developer guide](docs/development.md)

---

## Before you start: turn on Tally's XML server

You only need to switch on one setting in Tally, once. It lets TallyPrime MCP connect to Tally, on this computer or another one on your office network.

1. Open TallyPrime and press **F1** (Help), then **Settings**.
2. Go to **Connectivity**, then **Client/Server configuration**.
3. Set **TallyPrime acts as** to `Server`.
4. Set **Port** to `9000`, or another port you prefer.
5. Press **Enter** to save.

To check it, open a browser on the same computer and go to `http://localhost:9000`. You should see a short message from Tally, not a "can't connect" error.

Avoid the Educational version of TallyPrime. Its date limits make the AI get incomplete or wrong data.

---

## Installation guide

Pick the app you use.

### Claude Desktop (easiest)

Works on Windows and Mac. You don't need Node.js, a terminal or any config files.

1. Open the [latest release](https://github.com/smeetsomaiya/tallyprime-mcp-server/releases/latest) and download the file ending in `.mcpb`.
2. Double-click it. Claude Desktop opens an install window. Click **Install**.
3. Check the two settings:
   - **Tally address:** keep `http://localhost` if Tally runs on this computer. If it runs on another computer on your network, enter that computer's address, like `http://192.168.1.20`.
   - **Tally port:** keep `9000` unless you changed it in Tally.
4. Open a new chat and ask *"Is Tally running?"*

To change the address or port later, open Claude Desktop's settings, go to **Extensions**, and open **TallyPrime**.

### ChatGPT desktop and Codex

ChatGPT desktop, Codex and the Codex IDE extension share one setup, so adding the server once covers all three.

1. **Install Node.js** (one time):
   - Go to [nodejs.org](https://nodejs.org/) and download the LTS version.
   - **Windows:** double-click the `.msi` and click **Next** through the screens. Leave the box for "Automatically install the necessary tools" unticked.
   - **Mac:** run the `.pkg`.
   - Restart ChatGPT or Codex.
2. **Add the server** in the ChatGPT desktop app:
   - Open **Settings**, then **MCP servers**, then **Add server**.
   - **Name:** `tallyprime`
   - **Type:** STDIO
   - **Command:** `npx`
   - **Arguments:** `-y tallyprime-mcp-server`
   - Save, then select **Restart**.
   - If it can't find `npx` on Windows, use the command `cmd` with the arguments `/c npx -y tallyprime-mcp-server`.
3. Ask *"Is Tally running?"*

This uses Tally at `http://localhost` on port `9000`. If Tally runs on another computer, or on another port, set the address in the config file instead. Open `config.toml` in the `.codex` folder in your home folder (on Windows `%USERPROFILE%\.codex\config.toml`, on Mac `~/.codex/config.toml`; create it if it doesn't exist) and add:

```toml
[mcp_servers.tallyprime]
command = "npx"
args = ["-y", "tallyprime-mcp-server"]

[mcp_servers.tallyprime.env]
TALLY_URL = "http://192.168.1.20"
TALLY_PORT = "9000"
```

Codex users who work in a terminal can do the same in one command:

```
codex mcp add tallyprime --env TALLY_URL=http://localhost --env TALLY_PORT=9000 -- npx -y tallyprime-mcp-server
```

### Claude Code (plugin)

For Claude Code, or Cowork on your own computer. You need Node.js 20 or later (step 1 above).

```
/plugin marketplace add smeetsomaiya/tallyprime-mcp-server
/plugin install tallyprime-mcp-server@smeetsomaiya
```

Claude Code asks for the same two settings, **Tally address** and **Tally port**. To change them later, run `/plugin configure tallyprime-mcp-server@smeetsomaiya`.

Plugins with local servers don't run in regular Claude chat on claude.ai or in the Claude Desktop chat. For Claude Desktop, use the `.mcpb` above.

### Other apps

Any MCP client that can start a local server can run this one with Node.js 20 or later: use the command `npx` with the arguments `-y tallyprime-mcp-server`, and set `TALLY_URL` and `TALLY_PORT` if Tally isn't at `http://localhost:9000`. If an app on Windows can't find `npx`, use the command `cmd` with the arguments `/c npx -y tallyprime-mcp-server`.

Running from the source code, a manual Claude Desktop config and HTTP mode for web-based apps are covered in [Advanced setup](docs/advanced-setup.md).

---

## Troubleshooting

- **"Is Tally running?" says no:** make sure TallyPrime is open with a company loaded, and the XML server is on (see [Before you start](#before-you-start-turn-on-tallys-xml-server)). The browser check at `http://localhost:9000` should work.
- **Tally is on another computer:** use that computer's address in the settings, and make sure its firewall lets your computer reach the Tally port.
- **A ledger, company or stock item isn't found:** names must match Tally exactly, including spaces and capitals. Ask the AI to list them first.

Still stuck? [Open an issue](https://github.com/smeetsomaiya/tallyprime-mcp-server/issues) and describe what you asked and what you saw.

---

## Your data

- The server runs on your own computer and only talks to TallyPrime at the address and port you set.
- Nothing else is contacted. There is no telemetry or analytics.
- Your question and Tally's answer go to the AI app you use, the same as anything else you type there.
- Never changes your existing entries. One optional tool, `create_company`, can add a new company.

---

## Contributing

Pull requests are welcome. Useful areas: new reports (trial balance, P&L, balance sheet, GST, stock summary), write operations for vouchers and masters, turning Tally's XML into clean JSON, and clearer error messages. For larger changes, open an issue first.

Start with the [developer guide](docs/development.md).

You're free to fork this project and build on it, commercially too. If you do, please keep the credit to the original work.

---

## Credits

Original author: [Smeet Somaiya](https://github.com/smeetsomaiya). Initial tool scaffolding came from the [Postman Agent Generator](https://postman.com/explore/agent-generator); every tool has since been rewritten, fixed and documented by hand.

## License

MIT. See [LICENSE](LICENSE).
