# Plugin Setup (Zotero 7)

This guide tells you exactly what to paste **in Zotero** vs **in PowerShell**.

- Zotero console = Tools -> Developer -> Run JavaScript
- PowerShell = a terminal window

---

## Option A: Standard install (XPI, recommended)
### 1) Build the XPI (PowerShell)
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
5. **Restart Zotero**.

### 3) Create a token (Zotero: Run JavaScript)
Paste this into the Zotero JavaScript console and run it:

```
Zotero.Prefs.set("extensions.zoteroBridge.token", Zotero.Utilities.randomString(32), true);
Zotero.Prefs.get("extensions.zoteroBridge.token", true);
```

Copy the printed token.

### 4) Set the token for the MCP server (PowerShell)
Current session only:

```
$env:ZOTERO_BRIDGE_TOKEN = "PASTE_TOKEN_HERE"
```

Persist for new terminals:

```
setx ZOTERO_BRIDGE_TOKEN "PASTE_TOKEN_HERE"
```

If you used `setx`, open a **new** PowerShell window after.

### 5) Verify the plugin is loaded (Zotero: Run JavaScript)
Paste this into the Zotero console:

```
Object.keys(Zotero.Server.Endpoints).filter(k => k.startsWith("/bridge"))
```

Expected output: a list like `[/bridge/ping, /bridge/items, ...]`.
If the list is empty, the plugin is not loaded (restart Zotero or re-install the XPI).

### 6) Ping test (PowerShell)
Zotero must be running.

```
Invoke-RestMethod -Uri "http://127.0.0.1:23119/bridge/ping" `
  -Headers @{ "X-Zotero-Bridge-Token" = $env:ZOTERO_BRIDGE_TOKEN }
```

Expected response:

```
@{ok=True}
```

---

## Option B: Dev install (proxy file)
### Quick setup (PowerShell)
Run the helper script from PowerShell. It will:
- create a token
- write token.txt in the plugin folder
- set ZOTERO_BRIDGE_TOKEN
- create the Zotero extension proxy file in your **profile directory** (the folder with `prefs.js`)

```
cd C:\Users\ximon\Kodprojekt\zotero-bridge
.\setup.ps1
```

Then restart Zotero and continue with steps 5?6 above.

### Manual setup (if you prefer)
#### 1) Create a token (Zotero: Run JavaScript)

```
Zotero.Prefs.set("extensions.zoteroBridge.token", "CHANGE_ME_TOKEN", true);
```

Important: Paste only the single line above in the Zotero console (do not paste the ``` lines).
If you see `TypeError: "" is not a function`, you pasted the backticks.

#### 2) Create extension proxy file
1. Find your Zotero profile directory (the folder that contains `prefs.js`).
   - On Windows it is under `C:\Users\ximon\AppData\Roaming\Zotero\Profiles\...`
   - Do **not** add an extra `\Zotero\` folder (common mistake).
2. Do not change the "Base Directory for Linked Attachments" (baskatalog). That can break linked PDFs.
3. Open (or create) the `extensions` folder inside the profile directory.
4. Create a file named `zotero-bridge@local` (no extension).
5. Put this single line in the file:

```
C:\Users\ximon\Kodprojekt\zotero-bridge\zotero-plugin
```

#### 3) Restart Zotero
(Optional) start Zotero with `-purgecaches` once if it does not load immediately.

#### 4) Set environment variables for MCP server (PowerShell)
Set `ZOTERO_BRIDGE_TOKEN` to the token you chose (see step 4 above).

---

## Troubleshooting
- `404` on `/bridge/ping`: plugin not loaded. Restart Zotero, confirm Add-on is enabled, or re-install the XPI.
- `401` on `/bridge/ping`: token mismatch. Re-run step 3 in Zotero and step 4 in PowerShell.
- Parser errors in PowerShell: you pasted **Zotero JavaScript** into PowerShell. Use Tools -> Developer -> Run JavaScript.
- Add-on install error “applications.zotero.update_url not provided” or “Invalid XPI”: rebuild the XPI from this repo (`.\build-xpi.ps1`) and reinstall the new `dist\zotero-bridge.xpi`.
- Error “invalid filename … /src/bridge.js”: rebuild the XPI with the latest `build-xpi.ps1` and reinstall.

## Profile directory tip
If you are unsure, run this in PowerShell to find the active profile:

```
Get-ChildItem "$env:APPDATA\Zotero\Profiles" -Recurse -Filter prefs.js | Select-Object -First 1
```
