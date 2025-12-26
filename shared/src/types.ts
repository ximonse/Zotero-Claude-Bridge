export interface ZoteroLink {
  type: "select" | "open-pdf";
  url: string;
}

export interface ZoteroCollection {
  key: string;
  libraryID: string;
  name: string;
  parentCollection?: string;
}

export interface ZoteroItem {
  key: string;
  libraryID: string;
  itemType: string;
  title?: string;
  creators?: string[];
  year?: string;
  tags?: string[];
  links?: ZoteroLink[];
  parentItem?: string;
  dateModified?: string;
  abstractNote?: string;
}

export interface ZoteroNote {
  key: string;
  parentItem: string;
  html?: string;
  text?: string;
  dateModified?: string;
}

export interface ZoteroAnnotation {
  key: string;
  parentItem: string;
  color?: string;
  page?: number;
  pageLabel?: string;
  position?: string;
  text?: string;
  comment?: string;
  author?: string;
  dateModified?: string;
}

export interface ZoteroAttachment {
  key: string;
  parentItem: string;
  filename?: string;
  mimeType?: string;
  localPath?: string;
  md5?: string;
  linkMode?: string;
}

export interface ZoteroFulltext {
  itemKey: string;
  content?: string;
  indexedPages?: number;
  indexedChars?: number;
  version?: number;
}
