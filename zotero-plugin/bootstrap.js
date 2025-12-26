var { Services } = ChromeUtils.import("resource://gre/modules/Services.jsm");

var ZoteroBridge;

function startup({ rootURI }) {
  Services.scriptloader.loadSubScript(rootURI + "src/bridge.js", this);
  ZoteroBridge = this.ZoteroBridge;
  if (ZoteroBridge && ZoteroBridge.registerBridge) {
    try {
      const rootPath = Services.io
        .newURI(rootURI)
        .QueryInterface(Components.interfaces.nsIFileURL)
        .file.path;
      if (ZoteroBridge.setRootPath) {
        ZoteroBridge.setRootPath(rootPath);
      }
    } catch (error) {}
    ZoteroBridge.registerBridge();
  }
}

function shutdown() {
  if (ZoteroBridge && ZoteroBridge.unregisterBridge) {
    ZoteroBridge.unregisterBridge();
  }
  ZoteroBridge = undefined;
}

function install() {}

function uninstall() {}
