import type {
  ZoteroAnnotation,
  ZoteroAttachment,
  ZoteroCollection,
  ZoteroItem,
  ZoteroLink,
  ZoteroNote
} from "../../shared/src/types.js";
import { config } from "./config.js";

function parseYear(value?: string): string | undefined {
  if (!value) {
    return undefined;
  }
  const match = value.match(/\b(\d{4})\b/);
  return match ? match[1] : undefined;
}

function buildSelectLink(key: string): ZoteroLink {
  if (config.libraryType === "group") {
    return {
      type: "select",
      url: `zotero://select/groups/${config.libraryId}/items/${key}`
    };
  }
  return {
    type: "select",
    url: `zotero://select/library/items/${key}`
  };
}

function buildOpenPdfLink(key: string): ZoteroLink {
  if (config.libraryType === "group") {
    return {
      type: "open-pdf",
      url: `zotero://open-pdf/groups/${config.libraryId}/items/${key}`
    };
  }
  return {
    type: "open-pdf",
    url: `zotero://open-pdf/library/items/${key}`
  };
}

export function mapCollection(apiCollection: any): ZoteroCollection {
  const data = apiCollection.data ?? {};
  return {
    key: apiCollection.key,
    libraryID: String(apiCollection.library?.id ?? config.libraryId ?? ""),
    name: data.name ?? "",
    parentCollection: data.parentCollection ?? undefined
  };
}

export function mapItem(apiItem: any): ZoteroItem {
  const data = apiItem.data ?? {};
  const creators = Array.isArray(data.creators)
    ? data.creators
        .map((creator: any) => creator.name || [creator.firstName, creator.lastName].filter(Boolean).join(" "))
        .filter((name: string) => name.length > 0)
    : undefined;

  const tags = Array.isArray(data.tags)
    ? data.tags.map((tag: any) => tag.tag).filter((tag: string) => tag.length > 0)
    : undefined;

  return {
    key: apiItem.key,
    libraryID: String(apiItem.library?.id ?? config.libraryId ?? ""),
    itemType: data.itemType ?? "",
    title: data.title ?? undefined,
    creators,
    year: parseYear(data.date),
    tags,
    links: [buildSelectLink(apiItem.key)],
    parentItem: data.parentItem ?? undefined,
    dateModified: data.dateModified ?? undefined,
    abstractNote: data.abstractNote ?? undefined
  };
}

export function mapNote(apiItem: any): ZoteroNote {
  const data = apiItem.data ?? {};
  return {
    key: apiItem.key,
    parentItem: data.parentItem ?? "",
    html: data.note ?? undefined,
    text: data.note ? stripHtml(String(data.note)) : undefined,
    dateModified: data.dateModified ?? undefined
  };
}

export function mapAnnotation(apiItem: any): ZoteroAnnotation {
  const data = apiItem.data ?? {};
  const pageLabel = typeof data.annotationPageLabel === "string" ? data.annotationPageLabel : undefined;
  const pageNumber = pageLabel && /^\\d+$/.test(pageLabel) ? Number(pageLabel) : undefined;
  return {
    key: apiItem.key,
    parentItem: data.parentItem ?? "",
    color: data.annotationColor ?? undefined,
    page: pageNumber,
    pageLabel: pageLabel,
    position: data.annotationPosition ?? undefined,
    text: data.annotationText ?? undefined,
    comment: data.annotationComment ?? undefined,
    author: data.annotationAuthorName ?? undefined,
    dateModified: data.dateModified ?? undefined
  };
}

export function mapAttachment(apiItem: any): ZoteroAttachment {
  const data = apiItem.data ?? {};
  return {
    key: apiItem.key,
    parentItem: data.parentItem ?? "",
    filename: data.filename ?? undefined,
    mimeType: data.contentType ?? undefined,
    md5: data.md5 ?? undefined,
    linkMode: data.linkMode ?? undefined
  };
}

export function addOpenPdfLink(item: ZoteroItem, attachmentKey?: string): ZoteroItem {
  if (!attachmentKey) {
    return item;
  }
  const links = item.links ? [...item.links] : [buildSelectLink(item.key)];
  links.push(buildOpenPdfLink(attachmentKey));
  return { ...item, links };
}

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}
