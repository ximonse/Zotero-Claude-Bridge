# MCP Setup (Claude Desktop + Soul Canvas)

Status: verified working (Zotero 7.0.30 + Claude Desktop 1.0.2339).

This guide assumes:
- The Zotero plugin is installed and `/bridge/ping` works.
- You already have a `ZOTERO_BRIDGE_TOKEN` that matches Zotero.

---

## A) Build the MCP server (one-time)
PowerShell:
```
cd C:\Users\ximon\Kodprojekt\zotero-bridge\mcp-server
npm install
npm run build
```

This creates: `C:\Users\ximon\Kodprojekt\zotero-bridge\mcp-server\dist\mcp-server\src\index.js`

---

## B) Claude Desktop (Windows)
Edit (create if missing):
`C:\Users\ximon\AppData\Roaming\Claude\claude_desktop_config.json`

Add this block (merge into existing JSON if needed). Use the full Node path to avoid PATH issues:
```
{
  "mcpServers": {
    "zotero-bridge": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Users\\ximon\\Kodprojekt\\zotero-bridge\\mcp-server\\dist\\mcp-server\\src\\index.js"
      ],
      "env": {
        "ZOTERO_BRIDGE_TOKEN": "PASTE_TOKEN_HERE",
        "ZOTERO_BRIDGE_URL": "http://127.0.0.1:23119/bridge"
      }
    }
  }
}
```

Restart Claude Desktop.

Quick check (in Claude):
Ask it to list tools or call `zotero_list_collections`.

If Claude says "unauthorized", the token is mismatched. Update `ZOTERO_BRIDGE_TOKEN` and restart Claude.

---

## C) Soul Canvas (optional)
Soul Canvas currently spawns a global `zotero-mcp` install. To use this repo instead,
I can add an environment override like:

```
ZOTERO_MCP_PATH=C:\Users\ximon\Kodprojekt\zotero-bridge\mcp-server\dist\mcp-server\src\index.js
```

Tell me if you want me to wire that in now.
