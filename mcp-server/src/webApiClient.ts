import { config, hasApiKey, requireLibraryId } from "./config.js";
import { buildQuery, fetchJson } from "./http.js";
import {
  addOpenPdfLink,
  mapAnnotation,
  mapAttachment,
  mapCollection,
  mapItem,
  mapNote
} from "./mappers.js";
import type {
  ZoteroAnnotation,
  ZoteroAttachment,
  ZoteroCollection,
  ZoteroFulltext,
  ZoteroItem,
  ZoteroNote
} from "../../shared/src/types.js";

function libraryPath(libraryID?: string): string {
  const id = libraryID || requireLibraryId();
  return config.libraryType === "group" ? `groups/${id}` : `users/${id}`;
}

function buildUrl(path: string, params?: Record<string, unknown>): string {
  const base = config.apiBaseUrl.endsWith("/") ? config.apiBaseUrl.slice(0, -1) : config.apiBaseUrl;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const query = params ? buildQuery(params) : "";
  return `${base}${normalizedPath}${query}`;
}

function buildHeaders(): Record<string, string> {
  if (!hasApiKey) {
    throw new Error("ZOTERO_API_KEY is required for Web API fallback.");
  }

  return {
    "Zotero-API-Key": config.apiKey,
    "Zotero-API-Version": config.apiVersion
  };
}

async function apiGet<T>(path: string, params?: Record<string, unknown>): Promise<T> {
  const url = buildUrl(path, params);
  return fetchJson<T>(url, { headers: buildHeaders() });
}

function mapItems(items: any[]): ZoteroItem[] {
  return items.map(mapItem);
}

function mapNotes(items: any[]): ZoteroNote[] {
  return items.filter((item) => item.data?.itemType === "note").map(mapNote);
}

function mapAnnotations(items: any[]): ZoteroAnnotation[] {
  return items.filter((item) => item.data?.itemType === "annotation").map(mapAnnotation);
}

function mapAttachments(items: any[]): ZoteroAttachment[] {
  return items.filter((item) => item.data?.itemType === "attachment").map(mapAttachment);
}

export const webApiClient = {
  listCollections: async (params: Record<string, unknown>): Promise<ZoteroCollection[]> => {
    const { parentKey, libraryID, ...rest } = params;
    const data = await apiGet<any[]>(`${libraryPath(String(libraryID ?? ""))}/collections`, rest);
    const collections = data.map(mapCollection);
    if (parentKey) {
      return collections.filter((collection) => collection.parentCollection === parentKey);
    }
    return collections;
  },
  listItems: async (params: Record<string, unknown>): Promise<ZoteroItem[]> => {
    const { collectionKey, libraryID, ...rest } = params;
    const path = collectionKey
      ? `${libraryPath(String(libraryID ?? ""))}/collections/${collectionKey}/items`
      : `${libraryPath(String(libraryID ?? ""))}/items`;
    const includeTrashed = rest.includeTrashed ? 1 : undefined;
    const query = { ...rest, includeTrashed };
    delete (query as Record<string, unknown>).includeTrashed;
    const data = await apiGet<any[]>(path, query);
    return mapItems(data);
  },
  getItem: async (params: Record<string, unknown>): Promise<ZoteroItem> => {
    const itemKey = String(params.itemKey ?? "");
    const libraryID = String(params.libraryID ?? "");
    const data = await apiGet<any>(`${libraryPath(libraryID)}/items/${itemKey}`);
    return mapItem(data);
  },
  getItemChildren: async (params: Record<string, unknown>): Promise<ZoteroItem[]> => {
    const itemKey = String(params.itemKey ?? "");
    const libraryID = String(params.libraryID ?? "");
    const data = await apiGet<any[]>(`${libraryPath(libraryID)}/items/${itemKey}/children`);
    return mapItems(data);
  },
  searchItems: async (params: Record<string, unknown>): Promise<ZoteroItem[]> => {
    const { libraryID, ...rest } = params;
    const data = await apiGet<any[]>(`${libraryPath(String(libraryID ?? ""))}/items`, rest);
    return mapItems(data);
  },
  getNotes: async (params: Record<string, unknown>): Promise<ZoteroNote[]> => {
    const itemKey = String(params.itemKey ?? "");
    const libraryID = String(params.libraryID ?? "");
    const data = await apiGet<any[]>(`${libraryPath(libraryID)}/items/${itemKey}/children`);
    return mapNotes(data);
  },
  getAnnotations: async (params: Record<string, unknown>): Promise<ZoteroAnnotation[]> => {
    const itemKey = String(params.itemKey ?? "");
    const libraryID = String(params.libraryID ?? "");
    const data = await apiGet<any[]>(`${libraryPath(libraryID)}/items/${itemKey}/children`);
    return mapAnnotations(data);
  },
  getFulltext: async (params: Record<string, unknown>): Promise<ZoteroFulltext> => {
    const itemKey = String(params.itemKey ?? "");
    const libraryID = String(params.libraryID ?? "");
    const data = await apiGet<any>(`${libraryPath(libraryID)}/items/${itemKey}/fulltext`);
    return {
      itemKey,
      content: data.content,
      indexedPages: data.indexedPages,
      indexedChars: data.indexedChars,
      version: data.version
    };
  },
  getAttachments: async (params: Record<string, unknown>): Promise<ZoteroAttachment[]> => {
    const itemKey = String(params.itemKey ?? "");
    const libraryID = String(params.libraryID ?? "");
    const data = await apiGet<any[]>(`${libraryPath(libraryID)}/items/${itemKey}/children`);
    return mapAttachments(data);
  },
  addOpenPdfLinkToItem: async (item: ZoteroItem, attachmentKey?: string): Promise<ZoteroItem> => {
    return addOpenPdfLink(item, attachmentKey);
  }
};
