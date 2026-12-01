'use strict';
// Runs at document start in every frame of a service with the ad blocker on, before the
// page's own scripts. It fetches the uBlock-style scriptlets for this page synchronously
// and runs them in the page's world right away. YouTube's ad removal (set-constant on
// ytInitialPlayerResponse.adPlacements, JSON/fetch pruning) only works when it is in place
// before YouTube's inline scripts run; Ghostery's own preload asks over async IPC, which
// arrives too late. Ghostery's preload still handles the element-hiding CSS.
const { ipcRenderer, webFrame } = require('electron');

if (/^https?:/i.test(location.href)) {
  let scripts = [];
  try {
    scripts = ipcRenderer.sendSync('adblock:scriptlets', location.href) || [];
  } catch { /* blocker not ready: page loads without scriptlets */ }
  // Each scriptlet runs in its own function scope: several declare the same helpers
  // (class JSONPath, …) at top level and would otherwise collide in the page's global scope.
  for (const code of scripts) webFrame.executeJavaScript(`(function () {\n${code}\n})();`).catch(() => {});
}
