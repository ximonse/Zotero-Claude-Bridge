export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

export const toolDefinitions: ToolDefinition[] = [
  {
    name: "zotero_list_collections",
    description: "List collections in a library. Optionally filter by parent collection key.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        parentKey: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 100 },
        start: { type: "integer", minimum: 0 }
      },
      additionalProperties: false
    }
  },
  {
    name: "zotero_list_items",
    description: "List items in a library or collection.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        collectionKey: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 100 },
        start: { type: "integer", minimum: 0 },
        includeTrashed: { type: "boolean" }
      },
      additionalProperties: false
    }
  },
  {
    name: "zotero_get_item",
    description: "Get a single item by key.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        itemKey: { type: "string" }
      },
      required: ["itemKey"],
      additionalProperties: false
    }
  },
  {
    name: "zotero_get_item_children",
    description: "Get child items for a parent item (notes, attachments, annotations).",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        itemKey: { type: "string" }
      },
      required: ["itemKey"],
      additionalProperties: false
    }
  },
  {
    name: "zotero_search_items",
    description: "Search items by query, tag, or type. Supports fulltext when available.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        q: { type: "string" },
        qmode: { type: "string", enum: ["titleCreatorYear", "everything"] },
        tag: { type: "string" },
        itemType: { type: "string" },
        limit: { type: "integer", minimum: 1, maximum: 100 },
        start: { type: "integer", minimum: 0 }
      },
      required: ["q"],
      additionalProperties: false
    }
  },
  {
    name: "zotero_get_notes",
    description: "Get note items for a parent item.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        itemKey: { type: "string" }
      },
      required: ["itemKey"],
      additionalProperties: false
    }
  },
  {
    name: "zotero_get_annotations",
    description: "Get annotation items for a parent item or attachment.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        itemKey: { type: "string" }
      },
      required: ["itemKey"],
      additionalProperties: false
    }
  },
  {
    name: "zotero_get_fulltext",
    description: "Get fulltext for an item, if available.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        itemKey: { type: "string" }
      },
      required: ["itemKey"],
      additionalProperties: false
    }
  },
  {
    name: "zotero_get_attachments",
    description: "Get attachment items for a parent item.",
    inputSchema: {
      type: "object",
      properties: {
        libraryID: { type: "string" },
        itemKey: { type: "string" },
        download: { type: "boolean" }
      },
      required: ["itemKey"],
      additionalProperties: false
    }
  },
  {
    name: "zotero_search_pdf_local",
    description: "Search local PDF files using the_pdf_extractor core (boolean, proximity, or citations). Provide paths or an itemKey.",
    inputSchema: {
      type: "object",
      properties: {
        paths: { type: "array", items: { type: "string" } },
        itemKey: { type: "string" },
        libraryID: { type: "string" },
        query: { type: "string" },
        proximityTerm1: { type: "string" },
        proximityTerm2: { type: "string" },
        proximityDistance: { type: "integer", minimum: 1, maximum: 50 },
        contextBefore: { type: "integer", minimum: 0, maximum: 5 },
        contextAfter: { type: "integer", minimum: 0, maximum: 5 },
        citationsText: { type: "string" },
        includeZoteroHtml: { type: "boolean" }
      },
      additionalProperties: false
    }
  }
];

export type ToolName = typeof toolDefinitions[number]["name"];
