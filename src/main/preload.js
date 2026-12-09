'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('unify', {
  platform: process.platform,
  loadConfig: () => ipcRenderer.invoke('config:load'),
  saveConfig: (cfg) => ipcRenderer.send('config:save', cfg),
  serviceMenu: (info) => ipcRenderer.invoke('service:menu', info),
  clearData: (id) => ipcRenderer.invoke('service:clear', id),
  extensionsReady: (id) => ipcRenderer.invoke('extensions:ready', id),
  setUnread: (total, overlay) => ipcRenderer.send('unread', total, overlay),
  setAppIcon: (dataUrl) => ipcRenderer.send('app-icon', dataUrl),
  setTheme: (theme) => ipcRenderer.send('theme', theme),
  showWindow: () => ipcRenderer.send('show-window'),
  ramReport: () => ipcRenderer.send('ram-report'),
  onCmd: (fn) => ipcRenderer.on('cmd', (_e, ...args) => fn(...args)),
});
