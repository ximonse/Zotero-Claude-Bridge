var { Services } = ChromeUtils.import("resource://gre/modules/Services.jsm");

var ZoteroBridge;

function startup({ rootURI }) {
  Services.console.logStringMessage("Zotero Bridge: startup");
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

    const register = () => {
      try {
        ZoteroBridge.registerBridge();
        Services.console.logStringMessage("Zotero Bridge: endpoints registered");
      } catch (error) {
        Services.console.logStringMessage(
          "Zotero Bridge: failed to register endpoints (" +
            (error && error.message ? error.message : error) +
            ")"
        );
      }
    };

    if (
      typeof Zotero !== "undefined" &&
      Zotero.initializationPromise &&
      typeof Zotero.initializationPromise.then === "function"
    ) {
      Zotero.initializationPromise.then(register);
    } else {
      register();
    }
  } else {
    Services.console.logStringMessage("Zotero Bridge: registerBridge not found");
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
