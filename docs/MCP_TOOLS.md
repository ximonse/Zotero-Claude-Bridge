# MCP Tools

Tool names are stable and shared across Claude Desktop and soul-canvas.

## Tools (read-first)
- zotero_list_collections
- zotero_list_items
- zotero_get_item
- zotero_get_item_children
- zotero_search_items
- zotero_get_notes
- zotero_get_annotations
- zotero_get_fulltext
- zotero_get_attachments
- zotero_search_pdf_local

Notes:
- zotero_search_pdf_local accepts either explicit paths or an itemKey (local plugin required).
- zotero_get_attachments accepts download=true to try fetching missing attachment files.

See shared/src/tools.ts for input schemas.
