# Plugin Setup (Zotero 7)

## 1) Create a token
Open Zotero and run this in Tools -> Developer -> Run JavaScript:

```
Zotero.Prefs.set("extensions.zoteroBridge.token", "CHANGE_ME_TOKEN", true);
```

Note: Paste only the line above in the Zotero console (no Markdown backticks).
If you see `TypeError: "" is not a function`, you likely pasted backticks.

## 2) Create extension proxy file
1. In Zotero: Preferences -> Advanced -> Files and Folders -> Show Data Directory.
2. Open (or create) the `extensions` folder.
3. Create a file named `zotero-bridge@local` (no extension).
4. Put this single line in the file:

```
C:\Users\ximon\Kodprojekt\zotero-bridge\zotero-plugin
```

## 3) Restart Zotero
(Optional) start Zotero with `-purgecaches` once if it does not load immediately.

## 4) Set environment variables for MCP server
Set `ZOTERO_BRIDGE_TOKEN` to the token you chose.
