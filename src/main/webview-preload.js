'use strict';
// Runs inside every service (webview). It tells Unify when one of the page's notifications
// is clicked (so Unify can come to the front and open that service) and passes on the
// unread count the page reports through the Badging API. Exposes nothing else to the page.
const { contextBridge, ipcRenderer, webFrame } = require('electron');

contextBridge.exposeInMainWorld('__unifyBridge', {
  notificationClicked: () => ipcRenderer.sendToHost('notification-click'),
  // n: a count (0 clears), or null for "something new" without a number.
  appBadge: (n) => {
    const count = n === null ? null : Math.floor(Number(n));
    if (count === null || (Number.isFinite(count) && count >= 0)) ipcRenderer.sendToHost('app-badge', count);
  },
});

// Runs in the page's own world before any of its scripts.
function pageHooks() {
  // Embedded services cannot safely use passkeys until Unify has trusted code signing.
  // Reject only WebAuthn requests so sites fall back to password or another sign-in method.
  // Not on YouTube: it never asks for passkeys itself (sign-in is on accounts.google.com), and
  // a Chrome without PublicKeyCredential looks like a bot to its player checks.
  const keepWebAuthn = /(^|\.)youtube\.com$/i.test(location.hostname);
  if (!keepWebAuthn) {
    try { delete window.PublicKeyCredential; } catch (e) {}
    try { Object.defineProperty(window, 'PublicKeyCredential', { value: undefined, configurable: true }); } catch (e) {}
  }
  const creds = !keepWebAuthn && navigator.credentials;
  if (creds) {
    for (const name of ['get', 'create']) {
      const original = creds[name] && creds[name].bind(creds);
      if (!original) continue;
      creds[name] = (options) =>
        options && options.publicKey
          ? Promise.reject(new DOMException('WebAuthn is not available in Unify.', 'NotAllowedError'))
          : original(options);
    }
  }

  // Badging API: Telegram (and other web apps) report their unread count with
  // navigator.setAppBadge() instead of the page title. Send it to Unify's sidebar instead of
  // the OS: Electron would otherwise put one service's count on the whole app (macOS Dock),
  // overwriting Unify's own total.
  const bridge = () => window.__unifyBridge;
  try {
    Object.defineProperty(Navigator.prototype, 'setAppBadge', {
      configurable: true,
      writable: true,
      value: function setAppBadge(contents) {
        try { bridge().appBadge(contents === undefined ? null : contents); } catch (e) {}
        return Promise.resolve();
      },
    });
    Object.defineProperty(Navigator.prototype, 'clearAppBadge', {
      configurable: true,
      writable: true,
      value: function clearAppBadge() {
        try { bridge().appBadge(0); } catch (e) {}
        return Promise.resolve();
      },
    });
  } catch (e) {}

  // Wrap the page's Notification constructor so every notification it creates reports its
  // click back to Unify. Behaviour is otherwise unchanged.
  const Native = window.Notification;
  if (Native && !Native.__unify) {
    class UnifyNotification extends Native {
      constructor(title, options) {
        super(title, options);
        this.addEventListener('click', () => {
          try { bridge().notificationClicked(); } catch (e) {}
        });
      }
    }
    Object.defineProperty(UnifyNotification, '__unify', { value: true });
    window.Notification = UnifyNotification;
  }
}

if (typeof contextBridge.executeInMainWorld === 'function') {
  contextBridge.executeInMainWorld({ func: pageHooks });
} else {
  webFrame.executeJavaScript(`(${pageHooks.toString()})();`);
}
