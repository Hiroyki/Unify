'use strict';
// Runs inside every service (webview). Its only job: tell Unify when one of the page's
// notifications is clicked, so Unify can come to the front and open that service.
// Exposes nothing else to the page.
const { contextBridge, ipcRenderer, webFrame } = require('electron');

contextBridge.exposeInMainWorld('__unifyBridge', {
  notificationClicked: () => ipcRenderer.sendToHost('notification-click'),
});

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
