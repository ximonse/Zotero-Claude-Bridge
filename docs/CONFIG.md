# Configuration

## MCP server environment
- ZOTERO_BRIDGE_URL: Base URL for local plugin API. Default: http://127.0.0.1:23119/bridge
- ZOTERO_BRIDGE_TOKEN: Shared secret for local API calls.
- ZOTERO_API_KEY: Zotero Web API key for fallback.
- ZOTERO_LIBRARY_TYPE: user or group. Default: user
- ZOTERO_LIBRARY_ID: User ID or group ID for Web API.
- PDF_SEARCH_PYTHON: Python executable for local PDF search. Default: python
- PDF_SEARCH_CLI: Path to pdf-search/search_cli.py (optional override).
- ZOTERO_BRIDGE_TOKEN: Must match token.txt or Zotero pref (extensions.zoteroBridge.token).

## Notes
- Local plugin is always preferred. Web API is used only when local Zotero is unavailable.
- For group libraries, set both ZOTERO_LIBRARY_TYPE=group and ZOTERO_LIBRARY_ID.
