# Zotero Bridge Vision and Plan

## Vision
Build a local-first bridge that gives Claude safe, structured access to a users Zotero library: read, search, and summarize PDFs and notes with deep citation links, while enabling controlled writes (tags, notes, annotations) when the read path is stable.

## Goals
- Local-first access with full control over local PDFs, highlights, notes, and annotations.
- Hybrid fallback to Zotero Web API when the desktop app is not running.
- Consistent tool schema for Claude Desktop and soul-canvas.
- Safe writes with conflict awareness and clear provenance.
- Minimal friction to run locally and keep in sync.
- Fast local PDF search using the_pdf_extractor core to reduce token usage.

## Non-goals (for now)
- No direct writes to Zotero SQLite. Read-only access only if ever used.
- No large-scale reorganization or batch refactors in v1.
- No remote hosting or multi-tenant service.

## Primary use cases
- Search across titles, metadata, notes, and fulltext.
- Fetch notes and highlights with links back to PDFs.
- Summarize results with citations and page references.
- Create or update tags and notes after read path is verified.

## Architecture overview
Local-first hybrid design:
- Zotero plugin exposes a localhost API via the Connector HTTP server.
- MCP server exposes tools for Claude and prefers local plugin, then falls back to Web API.
- Soul-canvas uses the same MCP tools through a thin adapter.

## Components
1) zotero-plugin (local)
- Runs inside Zotero 7.
- Uses Zotero JS API for items, notes, annotations, attachments.
- Exposes endpoints like /bridge/items, /bridge/notes, /bridge/fulltext.
- Token-protected and bound to 127.0.0.1.

2) mcp-server (local)
- Provides tools to Claude Desktop and soul-canvas.
- Local-first routing: try plugin first, fall back to Web API.
- Caches with Last-Modified-Version / If-Modified-Since-Version.
 - Optional local PDF search runner for attachments (the_pdf_extractor core).

3) Web API fallback
- Read metadata, tags, notes, fulltext, attachments.
- Useful when Zotero is not running or for remote access.

4) shared types
- Single source of truth for Item, Note, Annotation, Attachment DTOs.

## Security model
- Local endpoints only on 127.0.0.1.
- Token in headers for all local plugin calls.
- API key stored in local env config for Web API.
- Audit log of tool calls (optional but recommended).

## Requirements
- Zotero 7 desktop installed and synced (Zotero Storage or WebDAV).
- A Zotero Web API key (read now, write later).
- Node.js LTS for mcp-server (TS build).
- Claude Desktop with MCP configured to run local server.

## Phased plan
Phase 0: Scaffold and spec
- Repo structure (mcp-server, zotero-plugin, shared, docs).
- Shared types and tool schema draft.

Phase 1: Read-first local plugin
- Endpoints: ping, list items, get item, children, notes, annotations, attachments, fulltext.
- Implement Zotero JS API calls and DTO mapping.

Phase 2: MCP server read tools
- Map tools to local endpoints.
- Add Web API fallback for all read tools.
- Add basic caching headers and pagination.

Phase 3: Claude Desktop integration
- Provide MCP config and smoke tests.
- Document usage and example prompts.

Phase 4: Write support (after read stability)
- Tools: add/remove tags, create/update note, create/update annotation.
- Use JS API saveTx for local writes.
- Add Web API write fallback with version checks.

Phase 5: Soul-canvas adapter
- Import results as nodes with zotero:// links.
- Search UI and summary flow.

## Success criteria
- Claude can list, search, and read notes/fulltext reliably.
- Results include stable Zotero links for traceability.
- Local write operations are safe and conflict-aware.
- Same tool schema works in Claude Desktop and soul-canvas.

## Risks and mitigations
- Zotero API changes: isolate mapping in plugin layer.
- Sync conflicts: enforce If-Unmodified-Since-Version on writes.
- Performance: page through items and cache versions.

## Open questions
- Final tool schema names and parameters.
- Where to store token and API key (env file vs OS keychain).
- How to expose PDF page anchors consistently.
