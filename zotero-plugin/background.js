/* Zotero Bridge WebExtension entry point */

try {
  importScripts("src/bridge.js");
  if (typeof ZoteroBridge !== "undefined" && ZoteroBridge.registerBridge) {
    ZoteroBridge.registerBridge();
  }
} catch (error) {
  if (typeof Zotero !== "undefined" && Zotero.debug) {
    Zotero.debug(`Zotero Bridge: background init failed (${error && error.message ? error.message : error})`);
  }
}
