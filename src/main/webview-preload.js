'use strict';
// Runs inside every service (webview). Its only job: tell Unify when one of the page's
// notifications is clicked, so Unify can come to the front and open that service.
// Exposes nothing else to the page.
const { contextBridge, ipcRenderer, webFrame } = require('electron');

contextBridge.exposeInMainWorld('__unifyBridge', {
  notificationClicked: () => ipcRenderer.sendToHost('notification-click'),
});

// Embedded services cannot safely use passkeys until Unify has trusted code signing.
// Reject only WebAuthn requests so sites fall back to password or another sign-in method.
function disableWebAuthn() {
  try { delete window.PublicKeyCredential; } catch (e) {}
  try { Object.defineProperty(window, 'PublicKeyCredential', { value: undefined, configurable: true }); } catch (e) {}
  const creds = navigator.credentials;
  if (!creds) return;
  for (const name of ['get', 'create']) {
    const original = creds[name] && creds[name].bind(creds);
    if (!original) continue;
    creds[name] = (options) =>
      options && options.publicKey
        ? Promise.reject(new DOMException('WebAuthn is not available in Unify.', 'NotAllowedError'))
        : original(options);
  }
}
if (typeof contextBridge.executeInMainWorld === 'function') {
  contextBridge.executeInMainWorld({ func: disableWebAuthn });
} else {
  webFrame.executeJavaScript(`(${disableWebAuthn.toString()})();`);
}

// Wrap the page's Notification constructor (in the page's own world) so every
// notification it creates reports its click back to us. Behaviour is otherwise unchanged.
webFrame.executeJavaScript(`(() => {
  const Native = window.Notification;
  if (!Native || Native.__unify) return;
  class UnifyNotification extends Native {
    constructor(title, options) {
      super(title, options);
      this.addEventListener('click', () => {
        try { window.__unifyBridge.notificationClicked(); } catch (e) {}
      });
    }
  }
  Object.defineProperty(UnifyNotification, '__unify', { value: true });
  window.Notification = UnifyNotification;
})();`);
