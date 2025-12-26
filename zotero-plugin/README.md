# Zotero Plugin (skeleton)

This plugin will expose a localhost API via the Connector HTTP server.

## Notes
- Endpoints are registered in src/bridge.js.
- A token is required on every request (header: X-Zotero-Bridge-Token).
- The token is stored in the Zotero pref: extensions.zoteroBridge.token
- The local API uses /bridge/item endpoints with itemKey query parameters.
- bootstrap.js loads src/bridge.js at startup.
- manifest.json declares the Zotero 7 plugin metadata (id: zotero-bridge@local).

## Next steps
- Implement endpoints for items, notes, annotations, attachments, fulltext.
- Add a small bootstrap entry to load registerBridge() at startup.
