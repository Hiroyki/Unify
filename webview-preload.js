'use strict';
// Runs inside every service (webview). Its only job: tell Unify when one of the page's
// notifications is clicked, so Unify can come to the front and open that service.
// Exposes nothing else to the page.
const { contextBridge, ipcRenderer, webFrame } = require('electron');

contextBridge.exposeInMainWorld('__unifyBridge', {
  notificationClicked: () => ipcRenderer.sendToHost('notification-click'),
});

// Turn off WebAuthn (passkeys / security keys) inside services. In an embedded app,
// Google and others would otherwise trigger the Windows Security "Insert your security
// key" dialog for an unverified app. Without it, sites fall back to password sign-in.
// Runs synchronously in the page's world, before any page script.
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
