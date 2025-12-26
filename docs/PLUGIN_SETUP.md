# Plugin Setup (Zotero 7)

## 1) Create a token
Open Zotero and run this in Tools -> Developer -> Run JavaScript:

```
Zotero.Prefs.set("extensions.zoteroBridge.token", "CHANGE_ME_TOKEN", true);
```

Important: Paste only the single line above in the Zotero console (do not paste the ``` lines).
If you see `TypeError: "" is not a function`, you likely pasted the backticks.

## 2) Create extension proxy file
1. In Zotero: Preferences -> Advanced -> Files and Folders -> Show Data Directory.
2. Do not change the \"Base Directory for Linked Attachments\" (baskatalog). That can break linked PDFs.
3. Open (or create) the `extensions` folder.
4. Create a file named `zotero-bridge@local` (no extension).
5. Put this single line in the file:

```
C:\Users\ximon\Kodprojekt\zotero-bridge\zotero-plugin
```

## 3) Restart Zotero
(Optional) start Zotero with `-purgecaches` once if it does not load immediately.

## 4) Set environment variables for MCP server
Set `ZOTERO_BRIDGE_TOKEN` to the token you chose.
