import { config, hasLocalToken } from "./config.js";
import { buildQuery, fetchJson } from "./http.js";
import type {
  ZoteroAnnotation,
  ZoteroAttachment,
  ZoteroCollection,
  ZoteroFulltext,
  ZoteroItem,
  ZoteroNote
} from "../../shared/src/types.js";

function buildUrl(path: string, params?: Record<string, unknown>): string {
  const base = config.localBaseUrl.endsWith("/") ? config.localBaseUrl.slice(0, -1) : config.localBaseUrl;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const query = params ? buildQuery(params) : "";
  return `${base}${normalizedPath}${query}`;
}

async function localGet<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  const headers: Record<string, string> = {};
  if (hasLocalToken) {
    headers["X-Zotero-Bridge-Token"] = config.localToken;
  }

  const url = buildUrl(path, params);
  return fetchJson<T>(url, { headers });
}

export const localClient = {
  ping: async (): Promise<{ ok: boolean }> => localGet("/ping"),
  listCollections: async (params: Record<string, unknown>): Promise<ZoteroCollection[]> =>
    localGet("/collections", params),
  listItems: async (params: Record<string, unknown>): Promise<ZoteroItem[]> =>
    localGet("/items", params),
  getItem: async (params: Record<string, unknown>): Promise<ZoteroItem> =>
    localGet("/item", params),
  getItemChildren: async (params: Record<string, unknown>): Promise<ZoteroItem[]> =>
    localGet("/item/children", params),
  searchItems: async (params: Record<string, unknown>): Promise<ZoteroItem[]> =>
    localGet("/search", params),
  getNotes: async (params: Record<string, unknown>): Promise<ZoteroNote[]> =>
    localGet("/item/notes", params),
  getAnnotations: async (params: Record<string, unknown>): Promise<ZoteroAnnotation[]> =>
    localGet("/item/annotations", params),
  getFulltext: async (params: Record<string, unknown>): Promise<ZoteroFulltext> =>
    localGet("/item/fulltext", params),
  getAttachments: async (params: Record<string, unknown>): Promise<ZoteroAttachment[]> =>
    localGet("/item/attachments", params)
};
