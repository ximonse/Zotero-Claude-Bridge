# Plugin Setup (Zotero 7)

## Option A: Standard install (XPI, recommended)
### 1) Build the XPI
Run this from the repo root (or use full paths):

```
cd C:\Users\ximon\Kodprojekt\zotero-bridge
.\build-xpi.ps1
```

This creates `dist\zotero-bridge.xpi`.

### 2) Install in Zotero
1. Open Zotero.
2. Go to Tools -> Add-ons.
3. Click the gear icon -> Install Add-on From File...
4. Pick `dist\zotero-bridge.xpi`.
5. Restart Zotero.

### 3) Get the token from Zotero
Open Tools -> Developer -> Run JavaScript and run:

```
Zotero.Prefs.get("extensions.zoteroBridge.token", true);
```

Copy the printed token.

### 4) Set environment variables for MCP server
Set `ZOTERO_BRIDGE_TOKEN` to the token you chose.

PowerShell (current session only):

```
$env:ZOTERO_BRIDGE_TOKEN = "PASTE_TOKEN_HERE"
```

PowerShell (persist for new terminals):

```
setx ZOTERO_BRIDGE_TOKEN "PASTE_TOKEN_HERE"
```

Restart the MCP server after setting the variable.

---

## Option B: Dev install (proxy file)
### Quick setup (one-time)
Run the helper script from PowerShell. It will:
- create a token
- write token.txt in the plugin folder
- set ZOTERO_BRIDGE_TOKEN
- create the Zotero extension proxy file in your Zotero profile (folder with prefs.js)

```
cd C:\Users\ximon\Kodprojekt\zotero-bridge
.\setup.ps1
```

### Manual setup (if you prefer)
#### 1) Create a token in Zotero
Open Zotero and run this in Tools -> Developer -> Run JavaScript:

```
Zotero.Prefs.set("extensions.zoteroBridge.token", "CHANGE_ME_TOKEN", true);
```

Important: Paste only the single line above in the Zotero console (do not paste the ``` lines).
If you see `TypeError: "" is not a function`, you likely pasted the backticks.

#### 2) Create extension proxy file
1. Find your Zotero profile directory (the folder that contains `prefs.js`).
   - On Windows it is under `C:\Users\ximon\AppData\Roaming\Zotero\Profiles\...`
   - Do not add an extra `\Zotero\` folder (this is a common mistake).
2. Do not change the "Base Directory for Linked Attachments" (baskatalog). That can break linked PDFs.
3. Open (or create) the `extensions` folder inside the profile directory.
4. Create a file named `zotero-bridge@local` (no extension).
5. Put this single line in the file:

```
C:\Users\ximon\Kodprojekt\zotero-bridge\zotero-plugin
```

#### 3) Restart Zotero
(Optional) start Zotero with `-purgecaches` once if it does not load immediately.

#### 4) Set environment variables for MCP server
Set `ZOTERO_BRIDGE_TOKEN` to the token you chose.

## Profile directory tip
If you are unsure, run this in PowerShell to find the active profile:

```
Get-ChildItem "$env:APPDATA\Zotero\Profiles" -Recurse -Filter prefs.js | Select-Object -First 1
```
