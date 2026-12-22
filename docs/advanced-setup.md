# Advanced setup

Most people should use one of the installs in the [README](../README.md#installation-guide). This page covers the other ways to run the server.

- [Run from the source code](#run-from-the-source-code)
- [Claude Desktop, manual config](#claude-desktop-manual-config)
- [HTTP mode](#http-mode)

---

## Run from the source code

Use this if you want the latest code from `main`, or plan to change it. To just run the server, `npx -y tallyprime-mcp-server` is simpler.

1. **Install Node.js 20 or later** from [nodejs.org](https://nodejs.org/) (LTS version). Check it in a terminal with `node --version`; it should print `v20` or higher.
2. **Download the code.** On the [repo page](https://github.com/smeetsomaiya/tallyprime-mcp-server), click the green **Code** button, then **Download ZIP**, and extract it. Or run `git clone https://github.com/smeetsomaiya/tallyprime-mcp-server`.
3. **Open a terminal in that folder.** On Windows, open the folder in File Explorer, click the address bar, type `cmd` and press **Enter**.
4. **Install the packages** (once):

   ```
   npm install
   ```

5. **Check the install:**

   ```
   npm run list-tools
   ```

   This prints the 24 tools. It doesn't contact Tally, so it works even with Tally closed. To check Tally itself, use the browser check in the [README](../README.md#before-you-start-turn-on-tallys-xml-server).

Then point your AI app at `mcpServer.js` in this folder, as in the sections below.

### Tally address and port

The server reads two settings, `TALLY_URL` (default `http://localhost`) and `TALLY_PORT` (default `9000`). If the defaults are right, you don't need to set anything.

The best place to set them is in your AI app's config, as the examples on this page do. You can also create a file named `.env` in the project folder:

```env
TALLY_URL=http://192.168.1.20
TALLY_PORT=9000
```

The server reads `.env` from the folder it is started in. Apps like Claude Desktop often start it from a different folder, so for those, set the values in the app's config instead.

---

## Claude Desktop, manual config

Most people should use the `.mcpb`. A manual config is for running the server from npm or from a source folder instead.

1. Open Claude Desktop's config: **Settings**, then **Developer**, then **Edit Config**. This opens `claude_desktop_config.json`.
2. Add a `tallyprime` entry inside `mcpServers`. To run it from npm (needs Node.js 20 or later):

   ```json
   {
     "mcpServers": {
       "tallyprime": {
         "command": "npx",
         "args": ["-y", "tallyprime-mcp-server"],
         "env": {
           "TALLY_URL": "http://localhost",
           "TALLY_PORT": "9000"
         }
       }
     }
   }
   ```

   If Claude Desktop on Windows can't find `npx`, use `"command": "cmd"` with `"args": ["/c", "npx", "-y", "tallyprime-mcp-server"]`.

   To run it from a source folder instead, use the full path to Node.js (on Windows `where node`, on Mac `which node`) as `command`, and the full path to `mcpServer.js` as the only item in `args`. Write every backslash in a Windows path as `\\`, for example `"C:\\Users\\YourName\\Documents\\tallyprime-mcp-server\\mcpServer.js"`.

   If the file already has an `mcpServers` block, add `tallyprime` inside it rather than making a second one.
3. Quit Claude Desktop completely and reopen it. Ask *"Is Tally running?"*

---

## HTTP mode

For apps that can't start a program on your computer, such as web-based AI tools, you can run the server as a web service instead.

> **Warning:** HTTP mode has no login. Anyone who can reach the address can read your books and use `create_company`. Keep it on your own computer or a trusted network, and don't put it on the internet without adding your own sign-in in front of it.

From the source folder, run:

```
npm start
```

This starts the server on port `3001`. Point your app at:

```
http://your-computer-address:3001/mcp
```

Optional settings (in the environment or `.env`):

```env
PORT=3001        # HTTP port, default 3001
HOST=0.0.0.0     # address to listen on; 0.0.0.0 means every network on this computer
```

Set `HOST=127.0.0.1` so that only programs on this same computer can reach it. On localhost the server also turns on DNS rebinding protection.

The endpoint is stateless: each request gets a fresh server. It serves newer clients (MCP spec 2026-07-28) and older ones (2025 spec revisions) on the same URL.

To reach it from a cloud-hosted app, you'd need to host it somewhere or use a tunnel such as [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/) or [ngrok](https://ngrok.com/). Read the warning above first.
