# Smoke Test

## 1) Ping the local bridge
```powershell
$token = "CHANGE_ME_TOKEN"
Invoke-WebRequest -Uri "http://127.0.0.1:23119/bridge/ping" -Headers @{"X-Zotero-Bridge-Token"=$token} | Select-Object -ExpandProperty Content
```
Expected: `{ "ok": true }`

## 2) Grab a selected item key in Zotero
Tools -> Developer -> Run JavaScript:

```
var item = Zotero.getActiveZoteroPane().getSelectedItems()[0];
item.key;
```

## 3) Fetch attachments for that item
```powershell
$itemKey = "PASTE_KEY"
Invoke-WebRequest -Uri "http://127.0.0.1:23119/bridge/item/attachments?itemKey=$itemKey&download=1" -Headers @{"X-Zotero-Bridge-Token"=$token} | Select-Object -ExpandProperty Content
```
Look for `localPath` entries.

## 4) Local PDF search with CLI
```powershell
python C:\Users\ximon\Kodprojekt\zotero-bridge\pdf-search\search_cli.py --paths C:\path\file.pdf --query '"learning" AND method' --include-zotero-html
```

## 5) Local PDF search via MCP tool
Call `zotero_search_pdf_local` with `itemKey` and a `query`.
