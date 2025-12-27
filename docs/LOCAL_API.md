# Local Plugin API (draft)

All endpoints are served from the Connector HTTP server on 127.0.0.1 and require:
- Header: X-Zotero-Bridge-Token: <token>

Base path: /bridge

## Endpoints
- GET /bridge/ping
  - Response: { "ok": true }

- GET /bridge/collections
  - Query: libraryID?, parentKey?, limit?, start?
  - Response: ZoteroCollection[]

- GET /bridge/items
  - Query: libraryID?, collectionKey?, limit?, start?, includeTrashed?
  - Response: ZoteroItem[]

- GET /bridge/item
  - Query: itemKey, libraryID?
  - Response: ZoteroItem

- GET /bridge/item/children
  - Query: itemKey, libraryID?
  - Response: ZoteroItem[]

- GET /bridge/search
  - Query: q, qmode?, tag?, itemType?, limit?, start?
  - Response: ZoteroItem[]

- GET /bridge/item/notes
  - Query: itemKey, libraryID?
  - Response: ZoteroNote[]

- GET /bridge/item/annotations
  - Query: itemKey, libraryID?
  - Response: ZoteroAnnotation[]

- GET /bridge/item/fulltext
  - Query: itemKey, libraryID?
  - Response: ZoteroFulltext

- GET /bridge/item/attachments
  - Query: itemKey, libraryID?, download?
  - Response: ZoteroAttachment[]

## Notes
- The plugin maps Zotero JS API objects to shared DTOs in shared/src/types.ts.
- Annotations are Zotero items with itemType=annotation.
- Attachments should include localPath when available to enable local PDF search.
- Use download=1 to attempt to fetch missing attachment files before returning localPath.
