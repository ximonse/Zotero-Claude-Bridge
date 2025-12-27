import { localClient } from "./localClient.js";
import { webApiClient } from "./webApiClient.js";
import { hasApiKey } from "./config.js";
import { runPdfSearch } from "./pdfSearch.js";
import type {
  ZoteroAnnotation,
  ZoteroAttachment,
  ZoteroCollection,
  ZoteroFulltext,
  ZoteroItem,
  ZoteroNote
} from "../../shared/src/types.js";
import type { ToolName } from "../../shared/src/tools.js";

function isLocalUnavailable(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  const message = error.message.toLowerCase();
  return (
    message.includes("econnrefused") ||
    message.includes("failed to fetch") ||
    message.includes("connect") ||
    message.includes("econnreset") ||
    message.includes("socket hang up")
  );
}

async function callLocalOrWeb<T>(localCall: () => Promise<T>, webCall: () => Promise<T>): Promise<T> {
  try {
    return await localCall();
  } catch (error) {
    if (hasApiKey && isLocalUnavailable(error)) {
      return await webCall();
    }
    throw error;
  }
}

export async function handleToolCall(name: ToolName, args: Record<string, unknown>): Promise<
  | ZoteroCollection[]
  | ZoteroItem[]
  | ZoteroItem
  | ZoteroNote[]
  | ZoteroAnnotation[]
  | ZoteroAttachment[]
  | ZoteroFulltext
  | Record<string, unknown>
> {
  switch (name) {
    case "zotero_list_collections":
      return callLocalOrWeb(
        () => localClient.listCollections(args),
        () => webApiClient.listCollections(args)
      );
    case "zotero_list_items":
      return callLocalOrWeb(
        () => localClient.listItems(args),
        () => webApiClient.listItems(args)
      );
    case "zotero_get_item":
      return callLocalOrWeb(
        () => localClient.getItem(args),
        () => webApiClient.getItem(args)
      );
    case "zotero_get_item_children":
      return callLocalOrWeb(
        () => localClient.getItemChildren(args),
        () => webApiClient.getItemChildren(args)
      );
    case "zotero_search_items":
      {
        const searchArgs = { qmode: "everything", ...args };
        return callLocalOrWeb(
          () => localClient.searchItems(searchArgs),
          () => webApiClient.searchItems(searchArgs)
        );
      }
    case "zotero_get_notes":
      return callLocalOrWeb(
        () => localClient.getNotes(args),
        () => webApiClient.getNotes(args)
      );
    case "zotero_get_annotations":
      return callLocalOrWeb(
        () => localClient.getAnnotations(args),
        () => webApiClient.getAnnotations(args)
      );
    case "zotero_get_fulltext":
      return callLocalOrWeb(
        () => localClient.getFulltext(args),
        () => webApiClient.getFulltext(args)
      );
    case "zotero_get_attachments":
      return callLocalOrWeb(
        () => localClient.getAttachments(args),
        () => webApiClient.getAttachments(args)
      );
    case "zotero_search_pdf_local":
      {
        const searchArgs = { ...args } as Record<string, unknown>;
        const paths = Array.isArray(searchArgs.paths) ? searchArgs.paths : [];
        if (paths.length === 0) {
          const itemKey = typeof searchArgs.itemKey === "string" ? searchArgs.itemKey : "";
          if (!itemKey) {
            throw new Error("zotero_search_pdf_local requires paths or itemKey.");
          }
          const attachments = await localClient.getAttachments({
            itemKey,
            libraryID: searchArgs.libraryID,
            download: true
          });
          const attachmentPaths = (attachments as ZoteroAttachment[])
            .map((attachment) => attachment.localPath)
            .filter((value): value is string => Boolean(value));
          if (attachmentPaths.length === 0) {
            throw new Error("No localPath attachments found for itemKey.");
          }
          searchArgs.paths = attachmentPaths;
        }
        return runPdfSearch(searchArgs);
      }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
