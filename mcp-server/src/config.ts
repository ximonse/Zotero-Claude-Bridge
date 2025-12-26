export type LibraryType = "user" | "group";

export const config = {
  localBaseUrl: process.env.ZOTERO_BRIDGE_URL ?? "http://127.0.0.1:23119/bridge",
  localToken: process.env.ZOTERO_BRIDGE_TOKEN ?? "",
  apiBaseUrl: "https://api.zotero.org",
  apiKey: process.env.ZOTERO_API_KEY ?? "",
  libraryType: (process.env.ZOTERO_LIBRARY_TYPE as LibraryType) ?? "user",
  libraryId: process.env.ZOTERO_LIBRARY_ID ?? process.env.ZOTERO_USER_ID ?? "",
  apiVersion: "3"
};

export const hasLocalToken = config.localToken.length > 0;
export const hasApiKey = config.apiKey.length > 0;

export function requireLibraryId(): string {
  if (!config.libraryId) {
    throw new Error("ZOTERO_LIBRARY_ID is required for Web API fallback.");
  }
  return config.libraryId;
}
