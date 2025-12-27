/*
  Zotero 7 plugin bridge.
  This registers local endpoints on the Connector HTTP server.
*/

const BRIDGE_PREFIX = "/bridge";
const registeredEndpoints = new Set();
let tokenFilePath = null;

function generateToken() {
  if (Zotero.Utilities && Zotero.Utilities.randomString) {
    return Zotero.Utilities.randomString(32);
  }
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let token = "";
  for (let i = 0; i < 32; i += 1) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

function jsonResponse(status, body) {
  return [status, "application/json", JSON.stringify(body)];
}

function setRootPath(rootPath) {
  if (!rootPath) {
    return;
  }
  let normalized = rootPath;
  if (!normalized.endsWith("\\") && !normalized.endsWith("/")) {
    normalized += "\\";
  }
  tokenFilePath = `${normalized}token.txt`;
}

async function getToken() {
  let prefToken = Zotero.Prefs.get("extensions.zoteroBridge.token", true);
  if (!tokenFilePath || !Zotero.File || !Zotero.File.getContentsAsync) {
    if (!prefToken) {
      prefToken = generateToken();
      Zotero.Prefs.set("extensions.zoteroBridge.token", prefToken, true);
      Zotero.debug(`Zotero Bridge: generated token ${prefToken}`);
    }
    return prefToken || "";
  }
  try {
    const content = await Zotero.File.getContentsAsync(tokenFilePath);
    const fileToken = String(content || "").trim();
    if (fileToken) {
      return fileToken;
    }
  } catch (error) {
    // ignore
  }
  if (!prefToken) {
    prefToken = generateToken();
    Zotero.Prefs.set("extensions.zoteroBridge.token", prefToken, true);
    Zotero.debug(`Zotero Bridge: generated token ${prefToken}`);
  }
  return prefToken || "";
}

function getHeaderToken(request) {
  if (!request || !request.headers) {
    return "";
  }

  const headers = request.headers;
  const keys = ["x-zotero-bridge-token", "X-Zotero-Bridge-Token", "X-ZOTERO-BRIDGE-TOKEN"];

  for (const key of keys) {
    if (headers[key]) {
      return headers[key];
    }
  }

  if (typeof headers.get === "function") {
    for (const key of keys) {
      const value = headers.get(key);
      if (value) {
        return value;
      }
    }
  }

  return "";
}

async function ensureToken(request) {
  try {
    const token = getHeaderToken(request);
    if (!token) {
      return false;
    }
    const expected = await getToken();
    return Boolean(expected && token === expected);
  } catch (error) {
    Zotero.debug(`Zotero Bridge: token check failed (${error && error.message ? error.message : error})`);
    return false;
  }
}

async function requireToken(request) {
  if (!(await ensureToken(request))) {
    return jsonResponse(401, { error: "unauthorized" });
  }
  return null;
}

function parseQuery(request) {
  if (request && request.searchParams && typeof request.searchParams.entries === "function") {
    const params = {};
    for (const [key, value] of request.searchParams.entries()) {
      params[key] = value;
    }
    return params;
  }

  if (request && request.query && typeof request.query === "object") {
    return request.query;
  }

  const raw =
    request.queryString ||
    (typeof request.url === "string" ? request.url.split("?")[1] : "") ||
    (typeof request.path === "string" ? request.path.split("?")[1] : "") ||
    "";

  const params = {};
  if (!raw) {
    return params;
  }

  for (const part of raw.split("&")) {
    if (!part) {
      continue;
    }
    const [key, value] = part.split("=");
    const decodedKey = decodeURIComponent(key || "");
    const decodedValue = decodeURIComponent(value || "");
    params[decodedKey] = decodedValue;
  }

  return params;
}

function toInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function resolveLibraryId(query) {
  const raw = query.libraryID;
  const id = toInt(raw, NaN);
  if (!Number.isNaN(id)) {
    return id;
  }
  return Zotero.Libraries.userLibraryID;
}

function parseYear(value) {
  if (!value) {
    return undefined;
  }
  const match = String(value).match(/\b(\d{4})\b/);
  return match ? match[1] : undefined;
}

function stripHtml(html) {
  return String(html || "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function isGroupLibrary(libraryId) {
  const library = Zotero.Libraries.get(libraryId);
  return library && library.libraryType === "group";
}

function getGroupId(libraryId) {
  const library = Zotero.Libraries.get(libraryId);
  if (library && library.groupID) {
    return library.groupID;
  }
  return libraryId;
}

function buildSelectLink(libraryId, key) {
  if (isGroupLibrary(libraryId)) {
    return {
      type: "select",
      url: `zotero://select/groups/${getGroupId(libraryId)}/items/${key}`
    };
  }
  return {
    type: "select",
    url: `zotero://select/library/items/${key}`
  };
}

function buildOpenPdfLink(libraryId, key) {
  if (isGroupLibrary(libraryId)) {
    return {
      type: "open-pdf",
      url: `zotero://open-pdf/groups/${getGroupId(libraryId)}/items/${key}`
    };
  }
  return {
    type: "open-pdf",
    url: `zotero://open-pdf/library/items/${key}`
  };
}

async function getItemsByIds(ids) {
  if (!ids || ids.length === 0) {
    return [];
  }
  if (Zotero.Items.getAsync) {
    return await Zotero.Items.getAsync(ids);
  }
  return ids.map((id) => Zotero.Items.get(id)).filter(Boolean);
}

async function getItemByKey(libraryId, key) {
  if (Zotero.Items.getByLibraryAndKey) {
    return Zotero.Items.getByLibraryAndKey(libraryId, key);
  }
  if (Zotero.Items.getByLibraryAndKeyAsync) {
    return await Zotero.Items.getByLibraryAndKeyAsync(libraryId, key);
  }
  return null;
}

function mapCollection(collection) {
  if (!collection) {
    return null;
  }
  return {
    key: collection.key,
    libraryID: String(collection.libraryID),
    name: collection.name || "",
    parentCollection: collection.parentKey || collection.parentCollection || undefined
  };
}

function mapItem(item, libraryId) {
  if (!item) {
    return null;
  }
  const creatorsRaw = item.getCreators ? item.getCreators() : [];
  const creators = creatorsRaw
    .map((creator) => creator.name || [creator.firstName, creator.lastName].filter(Boolean).join(" "))
    .filter((value) => value && value.length > 0);
  const tagsRaw = item.getTags ? item.getTags() : [];
  const tags = tagsRaw
    .map((tag) => (typeof tag === "string" ? tag : tag.tag))
    .filter((value) => value && value.length > 0);
  const dateValue = item.getField ? item.getField("date") : undefined;
  const title = item.getField ? item.getField("title") : undefined;
  const abstractNote = item.getField ? item.getField("abstractNote") : undefined;
  const links = [buildSelectLink(libraryId, item.key)];

  if (item.isAttachment && item.isAttachment()) {
    links.push(buildOpenPdfLink(libraryId, item.key));
  }

  return {
    key: item.key,
    libraryID: String(libraryId),
    itemType: item.itemType || "",
    title: title || undefined,
    creators: creators.length ? creators : undefined,
    year: parseYear(dateValue),
    tags: tags.length ? tags : undefined,
    links,
    parentItem: item.parentItemKey || item.parentItem || undefined,
    dateModified: item.dateModified || undefined,
    abstractNote: abstractNote || undefined
  };
}

function mapNote(item) {
  if (!item) {
    return null;
  }
  const noteHtml = item.getNote ? item.getNote() : undefined;
  return {
    key: item.key,
    parentItem: item.parentItemKey || item.parentItem || "",
    html: noteHtml || undefined,
    text: noteHtml ? stripHtml(noteHtml) : undefined,
    dateModified: item.dateModified || undefined
  };
}

function mapAnnotation(item) {
  if (!item) {
    return null;
  }
  const getField = item.getField ? item.getField.bind(item) : () => undefined;
  const pageLabel = getField("annotationPageLabel");
  const pageNumber = pageLabel && /^\d+$/.test(pageLabel) ? Number(pageLabel) : undefined;
  return {
    key: item.key,
    parentItem: item.parentItemKey || item.parentItem || "",
    color: getField("annotationColor") || item.annotationColor || undefined,
    page: pageNumber,
    pageLabel: pageLabel || undefined,
    position: getField("annotationPosition") || item.annotationPosition || undefined,
    text: getField("annotationText") || item.annotationText || undefined,
    comment: getField("annotationComment") || item.annotationComment || undefined,
    author: getField("annotationAuthorName") || item.annotationAuthorName || undefined,
    dateModified: item.dateModified || undefined
  };
}

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

async function resolveLocalPath(item, allowDownload) {
  if (!item) {
    return undefined;
  }

  let localPath;
  try {
    if (item.getFilePath) {
      localPath = item.getFilePath();
    }
  } catch (error) {
    localPath = undefined;
  }
  if (isNonEmptyString(localPath)) {
    return localPath;
  }

  const allowAsync = allowDownload || typeof item.getFilePath !== "function";
  if (allowAsync) {
    try {
      if (item.getFilePathAsync) {
        localPath = await item.getFilePathAsync();
      }
    } catch (error) {
      localPath = undefined;
    }
    if (isNonEmptyString(localPath)) {
      return localPath;
    }

    try {
      if (Zotero.Attachments && typeof Zotero.Attachments.getFilePathAsync === "function") {
        localPath = await Zotero.Attachments.getFilePathAsync(item);
      }
    } catch (error) {
      localPath = undefined;
    }
    if (isNonEmptyString(localPath)) {
      return localPath;
    }
  }

  try {
    if (Zotero.Attachments && typeof Zotero.Attachments.getFilePath === "function") {
      localPath = Zotero.Attachments.getFilePath(item);
    }
  } catch (error) {
    localPath = undefined;
  }
  if (isNonEmptyString(localPath)) {
    return localPath;
  }

  try {
    const rawPath = item.attachmentPath || (item.getField ? item.getField("path") : undefined);
    if (isNonEmptyString(rawPath)) {
      if (Zotero.Attachments && typeof Zotero.Attachments.resolveRelativePath === "function") {
        localPath = Zotero.Attachments.resolveRelativePath(rawPath);
      } else {
        localPath = rawPath;
      }
    }
  } catch (error) {
    localPath = undefined;
  }
  if (isNonEmptyString(localPath)) {
    return localPath;
  }

  if (!allowDownload) {
    return undefined;
  }

  try {
    if (Zotero.Sync && Zotero.Sync.Storage && Zotero.Sync.Storage.Local) {
      const localStorage = Zotero.Sync.Storage.Local;
      if (typeof localStorage.downloadFile === "function") {
        await localStorage.downloadFile(item.id || item);
      } else if (typeof localStorage.downloadFileAsync === "function") {
        await localStorage.downloadFileAsync(item.id || item);
      }
    }
  } catch (error) {
    // ignore download errors, we'll just return undefined
  }

  try {
    if (item.getFilePath) {
      localPath = item.getFilePath();
    }
  } catch (error) {
    localPath = undefined;
  }
  if (isNonEmptyString(localPath)) {
    return localPath;
  }

  try {
    if (item.getFilePathAsync) {
      localPath = await item.getFilePathAsync();
    }
  } catch (error) {
    localPath = undefined;
  }
  if (isNonEmptyString(localPath)) {
    return localPath;
  }

  return undefined;
}

async function mapAttachment(item, options = {}) {
  if (!item) {
    return null;
  }
  const allowDownload = options && options.download === true;
  const localPath = await resolveLocalPath(item, allowDownload);

  const getField = item.getField ? item.getField.bind(item) : () => undefined;
  return {
    key: item.key,
    parentItem: item.parentItemKey || item.parentItem || "",
    filename: item.attachmentFilename || getField("title") || undefined,
    mimeType: item.attachmentContentType || getField("contentType") || undefined,
    localPath,
    md5: getField("md5") || undefined,
    linkMode: item.attachmentLinkMode || getField("linkMode") || undefined
  };
}

function registerEndpoint(path, handler) {
  const key = `${BRIDGE_PREFIX}${path}`;
  registeredEndpoints.add(key);

  function BridgeEndpoint() {}
  BridgeEndpoint.prototype = {
    supportedMethods: ["GET"],
    supportedDataTypes: ["application/json"],
    init: async function (request) {
      const tokenError = await requireToken(request);
      if (tokenError) {
        return tokenError;
      }
      try {
        const result = await handler(request);
        return jsonResponse(200, result);
      } catch (error) {
        const message = error && error.message ? error.message : "Unknown error";
        Zotero.debug(`Zotero Bridge: endpoint error (${message})`);
        return jsonResponse(500, { error: message });
      }
    }
  };

  Zotero.Server.Endpoints[key] = BridgeEndpoint;
}

async function listCollections(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const limit = toInt(query.limit, 100);
  const start = toInt(query.start, 0);
  const parentKey = query.parentKey;

  let collections = [];
  if (Zotero.Collections.getByLibrary) {
    collections = Zotero.Collections.getByLibrary(libraryId) || [];
  } else if (Zotero.Collections.getIDsByLibrary) {
    const ids = Zotero.Collections.getIDsByLibrary(libraryId) || [];
    collections = ids.map((id) => Zotero.Collections.get(id)).filter(Boolean);
  }

  let mapped = collections.map(mapCollection).filter(Boolean);
  if (parentKey) {
    mapped = mapped.filter((collection) => collection.parentCollection === parentKey);
  }

  return mapped.slice(start, start + limit);
}

async function listItems(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const limit = toInt(query.limit, 100);
  const start = toInt(query.start, 0);
  const collectionKey = query.collectionKey;

  const search = new Zotero.Search();
  search.libraryID = libraryId;
  if (collectionKey) {
    search.addCondition("collection", "is", collectionKey);
  }

  const itemIds = await search.search();
  const items = await getItemsByIds(itemIds);
  const mapped = items.map((item) => mapItem(item, libraryId)).filter(Boolean);
  return mapped.slice(start, start + limit);
}

async function getItem(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const itemKey = query.itemKey;
  if (!itemKey) {
    throw new Error("itemKey is required");
  }
  const item = await getItemByKey(libraryId, itemKey);
  if (!item) {
    throw new Error("item not found");
  }
  return mapItem(item, libraryId);
}

async function searchItems(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const limit = toInt(query.limit, 100);
  const start = toInt(query.start, 0);
  const q = query.q;
  const tag = query.tag;
  const itemType = query.itemType;

  const search = new Zotero.Search();
  search.libraryID = libraryId;
  if (q) {
    search.addCondition("quicksearch", "contains", q);
  }
  if (tag) {
    search.addCondition("tag", "is", tag);
  }
  if (itemType) {
    search.addCondition("itemType", "is", itemType);
  }

  const itemIds = await search.search();
  const items = await getItemsByIds(itemIds);
  const mapped = items.map((item) => mapItem(item, libraryId)).filter(Boolean);
  return mapped.slice(start, start + limit);
}

async function getItemChildren(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const itemKey = query.itemKey;
  if (!itemKey) {
    throw new Error("itemKey is required");
  }

  const parent = await getItemByKey(libraryId, itemKey);
  if (!parent) {
    throw new Error("item not found");
  }

  if (parent.isNote && parent.isNote()) {
    return [];
  }

  const noteIds = parent.getNotes ? parent.getNotes(false) : [];
  let childIds = [...noteIds];

  if (parent.isAttachment && parent.isAttachment()) {
    const annotationIds = parent.getAnnotations ? parent.getAnnotations(false) : [];
    childIds = childIds.concat(annotationIds);
  } else {
    const attachmentIds = parent.getAttachments ? parent.getAttachments(false) : [];
    childIds = childIds.concat(attachmentIds);
  }
  const items = await getItemsByIds(childIds);
  return items.map((item) => mapItem(item, item.libraryID || libraryId)).filter(Boolean);
}

async function getNotes(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const itemKey = query.itemKey;
  if (!itemKey) {
    throw new Error("itemKey is required");
  }
  const parent = await getItemByKey(libraryId, itemKey);
  if (!parent) {
    throw new Error("item not found");
  }
  if (parent.isNote && parent.isNote()) {
    return [];
  }
  const noteIds = parent.getNotes ? parent.getNotes(false) : [];
  const items = await getItemsByIds(noteIds);
  return items.map(mapNote).filter(Boolean);
}

async function getAnnotations(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const itemKey = query.itemKey;
  if (!itemKey) {
    throw new Error("itemKey is required");
  }
  const item = await getItemByKey(libraryId, itemKey);
  if (!item) {
    throw new Error("item not found");
  }

  let annotationIds = [];
  if (item.getAnnotations && typeof item.getAnnotations === "function") {
    annotationIds = item.getAnnotations(false) || [];
  } else {
    const attachmentIds = item.getAttachments ? item.getAttachments(false) : [];
    const attachments = await getItemsByIds(attachmentIds);
    for (const attachment of attachments) {
      if (attachment.getAnnotations) {
        const ids = attachment.getAnnotations(false) || [];
        annotationIds.push(...ids);
      }
    }
  }

  const items = await getItemsByIds(annotationIds);
  return items.map(mapAnnotation).filter(Boolean);
}

async function getFulltext(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const itemKey = query.itemKey;
  if (!itemKey) {
    throw new Error("itemKey is required");
  }
  const item = await getItemByKey(libraryId, itemKey);
  if (!item) {
    throw new Error("item not found");
  }

  let content = "";
  try {
    if (Zotero.Fulltext && Zotero.Fulltext.getItemText) {
      content = await Zotero.Fulltext.getItemText(item.id);
    } else if (Zotero.Fulltext && Zotero.Fulltext.getItemWords) {
      const words = await Zotero.Fulltext.getItemWords(item.id);
      if (Array.isArray(words)) {
        content = words.join(" ");
      } else if (words && typeof words === "string") {
        content = words;
      }
    }
  } catch (error) {
    content = "";
  }

  return {
    itemKey: item.key,
    content: content || undefined
  };
}

async function getAttachments(request) {
  const query = parseQuery(request);
  const libraryId = resolveLibraryId(query);
  const itemKey = query.itemKey;
  const downloadFlag = String(query.download || "").toLowerCase();
  const allowDownload = downloadFlag === "1" || downloadFlag === "true" || downloadFlag === "yes";
  if (!itemKey) {
    throw new Error("itemKey is required");
  }

  const parent = await getItemByKey(libraryId, itemKey);
  if (!parent) {
    throw new Error("item not found");
  }
  if (parent.isAttachment && parent.isAttachment()) {
    return [];
  }

  const attachmentIds = parent.getAttachments ? parent.getAttachments(false) : [];
  const items = await getItemsByIds(attachmentIds);
  const mapped = await Promise.all(items.map((item) => mapAttachment(item, { download: allowDownload })));
  return mapped.filter(Boolean);
}

function registerBridge() {
  registerEndpoint("/ping", async () => ({ ok: true }));
  registerEndpoint("/collections", listCollections);
  registerEndpoint("/items", listItems);
  registerEndpoint("/item", getItem);
  registerEndpoint("/item/children", getItemChildren);
  registerEndpoint("/search", searchItems);
  registerEndpoint("/item/notes", getNotes);
  registerEndpoint("/item/annotations", getAnnotations);
  registerEndpoint("/item/fulltext", getFulltext);
  registerEndpoint("/item/attachments", getAttachments);
}

function unregisterBridge() {
  for (const key of registeredEndpoints) {
    delete Zotero.Server.Endpoints[key];
  }
  registeredEndpoints.clear();
}

var ZoteroBridge = { registerBridge, unregisterBridge, setRootPath };
