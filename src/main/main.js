'use strict';
const {
  app, BrowserWindow, ipcMain, Menu, Tray, shell, session, nativeImage, clipboard, screen, dialog,
  webContents, systemPreferences, desktopCapturer, protocol,
} = require('electron');
const path = require('path');
const fs = require('fs');

// Separate profile (for testing): UNIFY_PROFILE=folder npm start
if (process.env.UNIFY_PROFILE) {
  app.setPath('userData', path.resolve(process.env.UNIFY_PROFILE));
} else {
  // Move data from the app's former names so services and logins carry over.
  const appData = app.getPath('appData');
  const newDir = path.join(appData, 'Unify');
  const oldDir = ['Orbit', 'Chitchat', 'Rumpi'].map((n) => path.join(appData, n)).find((d) => fs.existsSync(d));
  if (oldDir && !fs.existsSync(newDir)) {
    try {
      fs.renameSync(oldDir, newDir);
    } catch {
      app.setPath('userData', oldDir); // old folder is in use: keep using it as-is
    }
  }
}

// Stand-in files for blocked ad scripts (see adRedirect below). Registered before the app is
// ready; secure + CORS so pages can load them from scripts and fetch/XHR.
const AD_RES_SCHEME = 'unify-res';
protocol.registerSchemesAsPrivileged([{
  scheme: AD_RES_SCHEME,
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, bypassCSP: true },
}]);

// RAM saving: don't keep a spare renderer process around, and don't keep
// previous pages in memory after navigating (back-forward cache).
app.commandLine.appendSwitch('disable-features', 'SpareRendererForSitePerProcess,BackForwardCache');

// Many web apps (WhatsApp, Google) reject user agents that contain "Electron".
// Present a plain Chrome user agent instead.
const UA = app.userAgentFallback.replace(/\s(Electron|unify)\/\S+/gi, '');
app.userAgentFallback = UA;
const GOOGLE_LOGIN_UA = UA.replace(/\sChrome\/\S+/, '');
const isMac = process.platform === 'darwin';
if (process.platform === 'win32') app.setAppUserModelId('com.unify.app');

let win = null;
let tray = null;
let quitting = false;
let lastTotal = 0;
const DEFAULT_CONFIG = { services: [], activeId: null, dnd: false, hibernateMinutes: 10, theme: 'dark' };

// Started at login: stay in the tray (Windows) or the Dock (macOS) instead of popping a window up.
const startHidden = process.argv.includes('--hidden')
  || (isMac && app.getLoginItemSettings().wasOpenedAtLogin);

// Start at login (installed app only; on by default, switchable from the menu).
function applyLoginItem() {
  if (!app.isPackaged) return;
  const openAtLogin = config.openAtLogin !== false;
  if (isMac) app.setLoginItemSettings({ openAtLogin });
  else app.setLoginItemSettings({ openAtLogin, args: ['--hidden'] });
}

// Title-bar colours per theme (the Windows min/max/close buttons are drawn by the OS;
// on macOS the traffic lights sit at the left of the page-drawn title bar).
const THEMES = {
  dark: { bg: '#000000', overlay: { color: '#000000', symbolColor: '#f5f5f7', height: 40 } },
  light: { bg: '#ffffff', overlay: { color: '#ffffff', symbolColor: '#1d1d1f', height: 40 } },
};
const themeOf = (name) => THEMES[name] || THEMES.dark;
let config = { ...DEFAULT_CONFIG };
const readySessions = new Set();

/* ---------- RAM monitoring ---------- */
function guestFor(id) {
  const storage = session.fromPartition(`persist:svc-${id}`).storagePath;
  return webContents.getAllWebContents().find((wc) =>
    !wc.isDestroyed() && wc.getType() === 'webview' && wc.session.storagePath === storage);
}

function memorySnapshot() {
  const byPid = new Map();
  let totalKB = 0;
  const metrics = app.getAppMetrics();
  for (const m of metrics) {
    byPid.set(m.pid, m.memory.workingSetSize);
    totalKB += m.memory.workingSetSize;
  }
  return { byPid, totalMB: Math.round(totalKB / 1024), count: metrics.length };
}

// null = the service is asleep (has no process).
function serviceMB(id, snap) {
  const wc = guestFor(id);
  if (!wc) return null;
  const kb = snap.byPid.get(wc.getOSProcessId());
  return kb ? Math.round(kb / 1024) : 0;
}

async function showRamReport() {
  const snap = memorySnapshot();
  const lines = config.services.map((s) => {
    const mb = serviceMB(s.id, snap);
    return `${s.name}: ${mb === null ? 'asleep 💤' : `${mb} MB`}${s.keepAwake ? ' (always active)' : ''}`;
  });
  const mins = config.hibernateMinutes;
  await dialog.showMessageBox(win, {
    type: 'info',
    title: 'Memory usage',
    message: `Unify total: ${snap.totalMB} MB (${snap.count} processes)`,
    detail: `${lines.join('\n') || 'No services yet.'}\n\nAuto-sleep: ${mins ? `after ${mins} minutes unused` : 'off'}`,
    buttons: ['OK'],
  });
}

/* ---------- storage ---------- */
const dataFile = (name) => path.join(app.getPath('userData'), name);

function readJson(name, fallback) {
  try {
    // Strip a BOM (Notepad/PowerShell like to add one) so JSON.parse doesn't fail.
    return JSON.parse(fs.readFileSync(dataFile(name), 'utf8').replace(/^﻿/, ''));
  } catch {
    return fallback;
  }
}

function writeJson(name, data) {
  try {
    fs.mkdirSync(app.getPath('userData'), { recursive: true });
    const tmp = dataFile(name + '.tmp');
    // fsync before the rename: after a power cut or a forced shutdown the file is either the
    // old or the new version, never empty (an empty config.json would lose every service).
    const fd = fs.openSync(tmp, 'w');
    try {
      fs.writeSync(fd, JSON.stringify(data, null, 2));
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(tmp, dataFile(name));
  } catch (err) {
    console.error('Failed to save', name, err);
  }
}

// The service list links each service to its login data (persist:svc-<id>). Losing it would
// look like being logged out of everything, so a copy of the last good one is kept.
const validConfig = (c) => !!c && typeof c === 'object' && !Array.isArray(c) && Array.isArray(c.services);
function loadConfigFile() {
  const fix = (c) => ({
    ...c,
    services: c.services.filter((s) => s && typeof s.id === 'string' && /^[a-z0-9]+$/.test(s.id) && typeof s.url === 'string'),
  });
  const main = readJson('config.json', null);
  if (validConfig(main)) {
    writeJson('config.backup.json', main);
    return fix(main);
  }
  const backup = readJson('config.backup.json', null);
  if (fs.existsSync(dataFile('config.json'))) {
    try { fs.copyFileSync(dataFile('config.json'), dataFile('config.broken.json')); } catch { /* best effort */ }
  }
  if (validConfig(backup)) {
    console.error('config.json was unreadable: restored the service list from config.backup.json');
    return fix(backup);
  }
  return {};
}

/* ---------- keeping logins safe ---------- */
// Chromium writes new cookies to disk about every 30 s. An installer that closes Unify to
// update it (or a shutdown) could otherwise lose a login made just before. Flush every
// service's cookies whenever the window is hidden or blurred, and before quitting.
function flushCookies() {
  const all = config.services.map((s) => session.fromPartition(`persist:svc-${s.id}`).cookies.flushStore().catch(() => {}));
  return Promise.race([Promise.all(all), new Promise((r) => setTimeout(r, 3000))]);
}
let flushedForQuit = false;

/* ---------- per-service sessions ---------- */
const PARTITION_RE = /^persist:svc-([a-z0-9]+)$/;

function notificationsAllowed(id) {
  const svc = config.services.find((s) => s.id === id);
  return !config.dnd && !(svc && svc.muted);
}

function setupSession(id) {
  if (readySessions.has(id)) return;
  readySessions.add(id);
  const ses = session.fromPartition(`persist:svc-${id}`);
  ses.setUserAgent(UA);
  // Google sign-in rejects embedded Chromium ("This browser or app may not be secure").
  // On accounts.google.com only, send the user agent without its Chrome/ token and
  // without the client-hint headers; that page then lets the sign-in continue.
  ses.webRequest.onBeforeSendHeaders({ urls: ['https://accounts.google.com/*'] }, (d, cb) => {
    const h = d.requestHeaders;
    for (const k of Object.keys(h)) if (/^sec-ch-ua/i.test(k)) delete h[k];
    h['User-Agent'] = GOOGLE_LOGIN_UA;
    cb({ requestHeaders: h });
  });
  // Grant permission requests (mic/camera for calls, notifications, etc.).
  // macOS also needs the user's OK for Unify itself to use the mic / camera (asked once).
  ses.setPermissionRequestHandler((_wc, perm, cb, details) => {
    // Links to other apps (tg:, zoommtg:, mailto: …) only for known, harmless protocols:
    // never file:, ms-msdt:, search-ms: and the like.
    if (perm === 'openExternal') return cb(isSafeExternal(details && details.externalURL));
    if (!isMac || perm !== 'media') return cb(true);
    const types = (details && details.mediaTypes) || [];
    Promise.all(types.filter((t) => t === 'audio' || t === 'video')
      .map((t) => systemPreferences.askForMediaAccess(t === 'audio' ? 'microphone' : 'camera')))
      .then((ok) => cb(ok.every(Boolean)), () => cb(false));
  });
  // Notifications are checked every time: off when the service is muted or Do Not Disturb is on.
  ses.setPermissionCheckHandler((_wc, perm) => (perm === 'notifications' ? notificationsAllowed(id) : true));
  // Screen sharing in calls (Meet, Teams, Discord, Slack, WhatsApp): Electron refuses
  // getDisplayMedia unless the app picks what to share, so ask which screen or window.
  ses.setDisplayMediaRequestHandler(pickScreenToShare, { useSystemPicker: true });
}

const SAFE_EXTERNAL = new Set(['http:', 'https:', 'mailto:', 'tel:', 'sms:', 'facetime:', 'facetime-audio:',
  'zoommtg:', 'zoomus:', 'msteams:', 'slack:', 'discord:', 'tg:', 'whatsapp:', 'spotify:', 'skype:',
  'webex:', 'notion:', 'figma:', 'linear:']);
const isSafeExternal = (url) => { try { return SAFE_EXTERNAL.has(new URL(url).protocol); } catch { return false; } };

async function pickScreenToShare(request, callback) {
  let done = false;
  const finish = (streams) => { if (!done) { done = true; callback(streams); } };
  try {
    const sources = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } });
    const own = win && win.getMediaSourceId();
    const screens = sources.filter((s) => s.id.startsWith('screen:'));
    const windows = sources.filter((s) => !s.id.startsWith('screen:') && s.id !== own && s.name);
    if (!screens.length && !windows.length) return finish(null);
    const share = (source) => finish({
      video: source,
      ...(request.audioRequested && process.platform === 'win32' ? { audio: 'loopback' } : {}),
    });
    const items = [
      { label: 'Share your screen', enabled: false },
      ...screens.map((s, i) => ({ label: screens.length > 1 ? `Entire Screen ${i + 1}` : 'Entire Screen', click: () => share(s) })),
    ];
    if (windows.length) {
      items.push({ type: 'separator' }, { label: 'Window', enabled: false });
      windows.slice(0, 25).forEach((s) => items.push({ label: s.name.length > 60 ? `${s.name.slice(0, 57)}…` : s.name, click: () => share(s) }));
    }
    items.push({ type: 'separator' }, { label: 'Cancel', click: () => finish(null) });
    const host = request.frame && webContents.fromFrame(request.frame);
    const owner = (host && (BrowserWindow.fromWebContents(host) || (host.hostWebContents && BrowserWindow.fromWebContents(host.hostWebContents)))) || win;
    Menu.buildFromTemplate(items).popup({ window: owner || undefined, callback: () => setTimeout(() => finish(null), 150) });
  } catch (err) {
    console.error('Screen sharing failed', err);
    finish(null);
  }
}

/* ---------- extensions ---------- */
// WAIncognito (hides read receipts / online / typing) is bundled and loaded into
// every WhatsApp service's own session. On by default, switchable per service.
// Its settings live inside WhatsApp itself (the incognito icon in the chat list header).
// In the installed app the folder is unpacked next to app.asar (see build.asarUnpack).
const WAI_DIR = path.join(__dirname, '..', 'extensions', 'waincognito').replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`);
const hostOf = (url) => { try { return new URL(url).hostname; } catch { return ''; } };
const isWhatsApp = (svc) => hostOf(svc.url) === 'web.whatsapp.com';
const wantsIncognito = (svc) => isWhatsApp(svc) && svc.waIncognito !== false;
// Per service, so one slow filter-list download (YouTube) never holds up Telegram or WhatsApp.
const svcReady = new Map(); // service id -> promise of its extensions / ad blocker being in place

async function syncExtensions(svc) {
  const ses = session.fromPartition(`persist:svc-${svc.id}`);
  const api = ses.extensions || ses;
  const loaded = api.getAllExtensions().find((x) => x.path === WAI_DIR);
  if (wantsIncognito(svc) && !loaded) await api.loadExtension(WAI_DIR);
  else if (!wantsIncognito(svc) && loaded) api.removeExtension(loaded.id);
}

/* ---------- ad blocker ---------- */
// uBlock Origin Lite cannot run in Electron (it needs declarativeNetRequest), so ads are
// blocked with Ghostery's adblocker, which uses the same filter lists (EasyList, uBlock filters).
// On by default for YouTube / YouTube Music, switchable per service from its right-click menu.
const AD_DEFAULT_HOST = /(^|\.)youtube\.com$/i;
const wantsAdblock = (svc) => (svc.adblock === undefined ? AD_DEFAULT_HOST.test(hostOf(svc.url)) : !!svc.adblock);
const AD_CACHE_DAYS = 3;
const adPreloads = new Map(); // service id -> registered preload ids
let blockerPromise = null;
let blocker = null; // set once the engine is loaded (the sync scriptlet request can't wait)

// Cosmetic rules (scriptlets and element-hiding CSS) for one page or frame.
function cosmeticsFor(e, url, opts) {
  const { parse } = require('tldts-experimental');
  const { hostname, domain } = parse(url);
  return blocker.getCosmeticsFilters({
    url,
    hostname: hostname || '',
    domain: domain || '',
    getExtendedRules: false,
    callerContext: { frameId: e.frameId, processId: e.processId },
    ...opts,
  });
}

// Scriptlets, asked for synchronously by adblock-preload.js at document start so they run
// before the page's own scripts (YouTube ads are removed this way).
// Setting e.returnValue sends the reply right away, so it is set exactly once.
ipcMain.on('adblock:scriptlets', (e, url) => {
  let result = [];
  if (blocker && /^https?:/i.test(String(url))) {
    try {
      const { active, scripts } = cosmeticsFor(e, url, {
        getBaseRules: false, getInjectionRules: true, getRulesFromHostname: true, getRulesFromDOM: false,
      });
      if (active !== false) result = scripts;
      // Ad-block log for testing: UNIFY_DEBUG_ADBLOCK=1 npm start
      if (process.env.UNIFY_DEBUG_ADBLOCK) console.log(`[adblock] ${scripts.length} scriptlets at document start: ${url.slice(0, 80)}`);
    } catch (err) {
      console.error('Ad blocker scriptlets failed for', url, err);
    }
  }
  e.returnValue = result;
});

// The filter engine is built once, cached on disk and refreshed every few days.
function getBlocker() {
  if (blockerPromise) return blockerPromise;
  blockerPromise = (async () => {
    const { ElectronBlocker } = require('@ghostery/adblocker-electron');
    const cache = dataFile('adblock-engine.bin');
    try {
      if (Date.now() - fs.statSync(cache).mtimeMs < AD_CACHE_DAYS * 864e5) {
        return ElectronBlocker.deserialize(new Uint8Array(fs.readFileSync(cache)));
      }
    } catch { /* no cache or outdated format: download below */ }
    // Time out a stalled download instead of leaving the YouTube service waiting forever.
    const timedFetch = (url, opts) => fetch(url, { ...opts, signal: AbortSignal.timeout(30000) });
    const blocker = await ElectronBlocker.fromPrebuiltAdsAndTracking(timedFetch);
    try { fs.writeFileSync(cache, blocker.serialize()); } catch { /* cache is optional */ }
    return blocker;
  })();
  blockerPromise.then((b) => {
    blocker = b;
    if (process.env.UNIFY_DEBUG_ADBLOCK) {
      b.on('request-blocked', (r) => console.log(`[adblock] blocked ${r.url.slice(0, 100)}`));
    }
    // Element hiding: Ghostery's preload asks over these channels on load and as the page
    // changes. Scriptlets are left out here because adblock-preload.js already ran them.
    ipcMain.handle('@ghostery/adblocker/inject-cosmetic-filters', (e, url, msg) => {
      const first = msg === undefined;
      const { active, styles } = cosmeticsFor(e, url, {
        classes: msg && msg.classes,
        hrefs: msg && msg.hrefs,
        ids: msg && msg.ids,
        getBaseRules: first,
        getInjectionRules: false,
        getRulesFromHostname: first,
        getRulesFromDOM: !first,
      });
      if (active !== false && styles.length) e.sender.insertCSS(styles, { cssOrigin: 'user' });
    });
    ipcMain.handle('@ghostery/adblocker/is-mutation-observer-enabled', (e) => b.onIsMutationObserverEnabled(e));
  }, () => { blockerPromise = null; }); // offline: try again next time
  return blockerPromise;
}

// Some filters swap an ad script for a harmless stand-in instead of blocking it, e.g.
// YouTube's ad_status.js becomes `window.google_ad_status=1`. YouTube checks that value to
// spot ad blockers and then refuses to play ("Something went wrong"). Ghostery redirects to a
// data: URL, which Chromium refuses as an unsafe redirect, so the stand-in never loaded and
// YouTube saw a blocked script. Serve the stand-ins from Unify's own scheme instead.
function adRedirect(res) {
  const url = res && res.redirectURL;
  if (!url || !url.startsWith('data:')) return res;
  return { redirectURL: `${AD_RES_SCHEME}://r/${Buffer.from(url).toString('base64url')}` };
}

const adResSessions = new WeakSet();
function serveAdResources(ses) {
  if (adResSessions.has(ses)) return;
  adResSessions.add(ses);
  ses.protocol.handle(AD_RES_SCHEME, (req) => {
    const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(Buffer.from(new URL(req.url).pathname.slice(1), 'base64url').toString());
    if (!m) return new Response('', { status: 404 });
    const body = m[2] ? Buffer.from(m[3], 'base64') : Buffer.from(decodeURIComponent(m[3]));
    const origin = req.headers.get('origin');
    return new Response(body, {
      headers: {
        'content-type': m[1] || 'text/plain',
        'access-control-allow-origin': origin && origin !== 'null' ? origin : '*',
        'access-control-allow-credentials': 'true',
        'cache-control': 'no-store',
      },
    });
  });
}

async function syncAdblock(svc) {
  const ses = session.fromPartition(`persist:svc-${svc.id}`);
  const on = adPreloads.has(svc.id);
  if (wantsAdblock(svc) && !on) {
    const b = await getBlocker();
    serveAdResources(ses);
    ses.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (d, cb) => b.onBeforeRequest(d, (res) => cb(adRedirect(res))));
    ses.webRequest.onHeadersReceived({ urls: ['<all_urls>'] }, (d, cb) => b.onHeadersReceived(d, cb));
    adPreloads.set(svc.id, [
      ses.registerPreloadScript({ type: 'frame', filePath: path.join(__dirname, 'adblock-preload.js') }),
      ses.registerPreloadScript({ type: 'frame', filePath: require.resolve('@ghostery/adblocker-electron-preload') }),
    ]);
  } else if (!wantsAdblock(svc) && on) {
    ses.webRequest.onBeforeRequest(null);
    ses.webRequest.onHeadersReceived(null);
    adPreloads.get(svc.id).forEach((pid) => ses.unregisterPreloadScript(pid));
    adPreloads.delete(svc.id);
  }
}

function syncAllExtensions() {
  for (const s of config.services) {
    const prev = svcReady.get(s.id) || Promise.resolve();
    svcReady.set(s.id, prev.then(() => Promise.all([
      syncExtensions(s).catch((err) => console.error('Extension load failed for', s.name, err)),
      syncAdblock(s).catch((err) => console.error('Ad blocker failed for', s.name, err)),
    ])).then(() => {}));
  }
}

/* ---------- window ---------- */
function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function boundsVisible(b) {
  if (b.x === undefined || b.y === undefined) return false;
  return screen.getAllDisplays().some(({ workArea: a }) =>
    b.x >= a.x - 50 && b.y >= a.y - 50 && b.x < a.x + a.width - 100 && b.y < a.y + a.height - 100);
}

function createWindow() {
  const saved = readJson('window.json', {});
  const pos = boundsVisible(saved) ? { x: saved.x, y: saved.y } : {};
  win = new BrowserWindow({
    width: saved.width || 1280,
    height: saved.height || 820,
    ...pos,
    minWidth: 720,
    minHeight: 480,
    title: 'Unify',
    backgroundColor: themeOf(config.theme).bg,
    // macOS-style title bar drawn by the page; Windows keeps its min/max/close buttons,
    // macOS keeps its traffic lights, centred in the 40px bar.
    titleBarStyle: 'hidden',
    ...(isMac
      ? { trafficLightPosition: { x: 14, y: 13 } }
      : { titleBarOverlay: themeOf(config.theme).overlay }),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webviewTag: true,
      spellcheck: true,
    },
  });

  if (saved.maximized) win.maximize();
  // Test hook: UNIFY_CAPTURE=file.png renders the UI hidden and saves a screenshot
  // (used for the intro video). UNIFY_CAPTURE_DELAY sets the wait in ms.
  const captureFile = process.env.UNIFY_CAPTURE;
  win.once('ready-to-show', () => { if (!startHidden && !captureFile) win.show(); });
  if (captureFile) {
    win.webContents.once('did-finish-load', () => setTimeout(async () => {
      const img = await win.webContents.capturePage(undefined, { stayHidden: true });
      fs.writeFileSync(captureFile, img.toPNG());
      app.exit(0);
    }, Number(process.env.UNIFY_CAPTURE_DELAY || 4000)));
  }
  win.loadFile(path.join(__dirname, '..', 'renderer', 'index.html'), { query: { theme: config.theme === 'light' ? 'light' : 'dark' } });

  // Test hook: UNIFY_SHOW=add|palette opens that panel shortly after start.
  if (process.env.UNIFY_SHOW) {
    win.webContents.once('did-finish-load', () => setTimeout(() => win.webContents.send('cmd', process.env.UNIFY_SHOW), 1500));
  }

  win.on('focus', () => win.flashFrame(false));
  win.on('blur', flushCookies);
  win.on('hide', flushCookies);
  win.on('close', (e) => {
    writeJson('window.json', { ...win.getNormalBounds(), maximized: win.isMaximized() });
    // Closing keeps Unify running (tray on Windows/Linux, Dock on macOS) so notifications keep coming.
    // A close sent to the hidden window comes from outside (the installer closing Unify to
    // update it, taskkill): quit properly then, so logins and chats are saved to disk.
    if (!quitting && (tray || isMac) && win.isVisible()) {
      e.preventDefault();
      win.hide();
    }
  });

  // The main window must never navigate away or open popups.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());

  // Lock down every <webview>: only our own tiny preload (notification clicks), no Node access.
  win.webContents.on('will-attach-webview', (e, prefs, params) => {
    prefs.preload = path.join(__dirname, 'webview-preload.js');
    prefs.nodeIntegration = false;
    prefs.contextIsolation = true;
    prefs.sandbox = true;
    const m = PARTITION_RE.exec(params.partition || '');
    if (!m || !/^https?:/i.test(params.src || '')) {
      e.preventDefault();
      return;
    }
    setupSession(m[1]);
  });
}

/* ---------- webview contents: popups & right-click ---------- */
// Only web and mail links leave Unify: never file:, javascript: or other app protocols.
const isWebLink = (url) => { try { return ['http:', 'https:', 'mailto:'].includes(new URL(url).protocol); } catch { return false; } };
const openExternalSafe = (url) => { if (isWebLink(url)) shell.openExternal(url).catch(() => {}); };
const AUTH_HOST = /(^|\.)(accounts\.google\.com|login\.microsoftonline\.com|login\.live\.com|appleid\.apple\.com|facebook\.com|slack\.com|discord\.com|github\.com)$/i;

// Same locked-down settings as the services themselves.
const CHILD_PREFS = {
  preload: path.join(__dirname, 'webview-preload.js'),
  nodeIntegration: false,
  contextIsolation: true,
  sandbox: true,
};

// Is this popup an app window the page itself opened (e.g. a WhatsApp call window)?
// Only real popups (window.open with a size, not links with target=_blank) that are
// blank or on the same site as the page that opened them.
function isAppPopup(contents, url, disposition) {
  if (disposition !== 'new-window') return false;
  if (!url || url === 'about:blank') return true;
  try {
    const site = (h) => h.split('.').slice(-2).join('.');
    return site(new URL(url).hostname) === site(new URL(contents.getURL()).hostname);
  } catch {
    return false;
  }
}

app.on('web-contents-created', (_e, contents) => {
  if (contents.getType() !== 'webview') return;
  lockDown(contents);
});

function lockDown(contents) {
  // Windows opened from here (call windows, sign-in popups) get the same rules.
  contents.on('did-create-window', (child) => lockDown(child.webContents));

  contents.setWindowOpenHandler(({ url, disposition }) => {
    // Call / chat popups stay inside Unify, in the service's own session (login, mic, camera).
    if (isAppPopup(contents, url, disposition)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 900,
          height: 640,
          minWidth: 360,
          minHeight: 400,
          autoHideMenuBar: true,
          backgroundColor: '#000000',
          webPreferences: CHILD_PREFS,
        },
      };
    }
    try {
      const u = new URL(url);
      // Login (OAuth) popups open in a small window so the sign-in flow keeps working.
      if (AUTH_HOST.test(u.hostname) && /(oauth|login|auth|signin|sso)/i.test(u.pathname + u.search)) {
        return {
          action: 'allow',
          overrideBrowserWindowOptions: {
            width: 520,
            height: 720,
            autoHideMenuBar: true,
            parent: win,
            // Same locked-down preload as the services, so sign-in popups
            // (e.g. "Sign in with Google") cannot trigger the Windows security key prompt either.
            webPreferences: CHILD_PREFS,
          },
        };
      }
      // Every other link opens in the default browser.
      openExternalSafe(url);
    } catch { /* invalid URL: ignore */ }
    return { action: 'deny' };
  });

  contents.on('context-menu', (_ev, p) => {
    const nav = contents.navigationHistory || contents;
    const items = [];

    if (p.misspelledWord && p.dictionarySuggestions.length) {
      p.dictionarySuggestions.slice(0, 5).forEach((s) =>
        items.push({ label: s, click: () => contents.replaceMisspelling(s) }));
      items.push({ type: 'separator' });
    }
    if (p.linkURL) {
      items.push(
        { label: 'Open Link in Browser', enabled: isWebLink(p.linkURL), click: () => openExternalSafe(p.linkURL) },
        { label: 'Copy Link', click: () => clipboard.writeText(p.linkURL) },
        { type: 'separator' },
      );
    }
    if (p.mediaType === 'image' && p.srcURL) {
      items.push(
        { label: 'Copy Image', click: () => contents.copyImageAt(p.x, p.y) },
        { label: 'Save Image…', click: () => contents.downloadURL(p.srcURL) },
        { type: 'separator' },
      );
    }
    if (p.isEditable) {
      items.push(
        { label: 'Cut', enabled: p.editFlags.canCut, click: () => contents.cut() },
        { label: 'Copy', enabled: p.editFlags.canCopy, click: () => contents.copy() },
        { label: 'Paste', enabled: p.editFlags.canPaste, click: () => contents.paste() },
        { label: 'Select All', click: () => contents.selectAll() },
        { type: 'separator' },
      );
    } else if (p.selectionText) {
      items.push({ label: 'Copy', click: () => contents.copy() }, { type: 'separator' });
    }
    items.push(
      { label: 'Back', enabled: nav.canGoBack(), click: () => nav.goBack() },
      { label: 'Forward', enabled: nav.canGoForward(), click: () => nav.goForward() },
      { label: 'Reload', click: () => contents.reload() },
    );
    // Call and sign-in popups show the menu over their own window, services over the main one.
    Menu.buildFromTemplate(items).popup({ window: BrowserWindow.fromWebContents(contents) || win });
  });
}

/* ---------- menu & keyboard shortcuts ---------- */
function buildAppMenu() {
  const send = (...args) => win && win.webContents.send('cmd', ...args);
  const loginLabel = isMac ? 'Open at Login' : 'Start with Windows';
  const template = [
    {
      label: 'Unify',
      submenu: [
        ...(isMac ? [{ role: 'about', label: 'About Unify' }, { type: 'separator' }] : []),
        { label: 'Command Palette…', accelerator: 'CmdOrCtrl+K', click: () => send('palette') },
        { label: 'Add Service', accelerator: 'CmdOrCtrl+N', click: () => send('add') },
        { label: 'Reload Service', accelerator: 'CmdOrCtrl+R', click: () => send('reload') },
        { label: 'Do Not Disturb', accelerator: 'CmdOrCtrl+Shift+M', click: () => send('dnd') },
        { type: 'separator' },
        {
          label: 'Auto-Sleep',
          submenu: [0, 5, 10, 30, 60].map((m) => ({
            label: m ? `After ${m} Minutes Unused` : 'Off (Keep All Services Active)',
            type: 'radio',
            checked: config.hibernateMinutes === m,
            click: () => send('hibernate-minutes', m),
          })),
        },
        { label: 'Memory Usage…', accelerator: 'CmdOrCtrl+Shift+U', click: showRamReport },
        {
          label: app.isPackaged ? loginLabel : `${loginLabel} (installed app only)`,
          type: 'checkbox',
          enabled: app.isPackaged,
          checked: app.isPackaged && config.openAtLogin !== false,
          click: () => send('login-item'),
        },
        { type: 'separator' },
        { label: 'Reload Unify', accelerator: 'CmdOrCtrl+Shift+R', click: () => win && win.reload() },
        { label: 'Unify DevTools', accelerator: isMac ? 'Alt+Cmd+I' : 'F12', click: () => win && win.webContents.toggleDevTools() },
        { type: 'separator' },
        ...(isMac ? [
          { role: 'hide', label: 'Hide Unify' },
          { role: 'hideOthers' },
          { role: 'unhide' },
          { type: 'separator' },
        ] : []),
        { label: 'Quit Unify', accelerator: 'CmdOrCtrl+Q', click: () => { quitting = true; app.quit(); } },
      ],
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
        ...(isMac ? [{ type: 'separator' }, { role: 'startSpeaking' }, { role: 'stopSpeaking' }] : []),
      ],
    },
    {
      label: 'View',
      submenu: [
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+=', click: () => send('zoom', 1) },
        // Ctrl and the "+" key (Shift+= on many layouts, or the numpad) zoom in too.
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+Plus', visible: false, acceleratorWorksWhenHidden: true, click: () => send('zoom', 1) },
        { label: 'Zoom In', accelerator: 'CmdOrCtrl+numadd', visible: false, acceleratorWorksWhenHidden: true, click: () => send('zoom', 1) },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+-', click: () => send('zoom', -1) },
        { label: 'Zoom Out', accelerator: 'CmdOrCtrl+numsub', visible: false, acceleratorWorksWhenHidden: true, click: () => send('zoom', -1) },
        { label: 'Actual Size', accelerator: 'CmdOrCtrl+0', click: () => send('zoom', 0) },
        { type: 'separator' },
        { label: 'Toggle Black / White Mode', accelerator: 'CmdOrCtrl+Shift+L', click: () => send('theme') },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Services',
      submenu: [
        // Cmd+Tab belongs to the macOS app switcher, so cycling uses Ctrl+Tab everywhere.
        { label: 'Next Service', accelerator: 'Ctrl+Tab', click: () => send('next') },
        { label: 'Previous Service', accelerator: 'Ctrl+Shift+Tab', click: () => send('prev') },
        { type: 'separator' },
        ...Array.from({ length: 9 }, (_, i) => ({
          label: `Service ${i + 1}`,
          accelerator: `CmdOrCtrl+${i + 1}`,
          click: () => send('goto', i),
        })),
      ],
    },
    ...(isMac ? [{
      role: 'windowMenu',
      submenu: [
        { role: 'minimize' },
        { role: 'zoom' },
        { type: 'separator' },
        { label: 'Close Window', accelerator: 'Cmd+W', click: () => win && win.close() },
        { type: 'separator' },
        { role: 'front' },
      ],
    }] : []),
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ---------- IPC from the UI ---------- */
// Each service waits for its own extensions before its first page load (see wake() in the UI).
ipcMain.handle('config:load', () => config);
ipcMain.handle('extensions:ready', (_e, id) => (id ? svcReady.get(id) : Promise.all(svcReady.values())) || null);

ipcMain.on('config:save', (_e, next) => {
  if (!next || !Array.isArray(next.services)) return;
  const loginChanged = next.openAtLogin !== config.openAtLogin;
  const menuChanged = loginChanged || next.hibernateMinutes !== config.hibernateMinutes;
  config = next;
  if (loginChanged) applyLoginItem();
  if (menuChanged) buildAppMenu();
  config.services.forEach((s) => setupSession(s.id));
  syncAllExtensions();
  writeJson('config.json', config);
});

ipcMain.handle('service:menu', (_e, info) => new Promise((resolve) => {
  const { id, name, muted, keepAwake, sleeping, active } = info;
  const mb = sleeping ? null : serviceMB(id, memorySnapshot());
  const svc = config.services.find((s) => s.id === id);
  const extraItems = [];
  if (svc && isWhatsApp(svc)) {
    extraItems.push({
      label: 'WAIncognito (Hide Read Receipts & Online)',
      type: 'checkbox',
      checked: wantsIncognito(svc),
      click: () => pick('incognito'),
    });
  }
  if (svc) {
    extraItems.push({ label: 'Ad Blocker', type: 'checkbox', checked: wantsAdblock(svc), click: () => pick('adblock') });
  }
  let done = false;
  const pick = (v) => { if (!done) { done = true; resolve(v); } };
  Menu.buildFromTemplate([
    { label: sleeping ? `${name} · asleep 💤` : `${name} · ${mb ?? '?'} MB RAM`, enabled: false },
    { type: 'separator' },
    sleeping
      ? { label: 'Wake Up', click: () => pick('wake') }
      : { label: 'Reload', click: () => pick('reload') },
    { label: 'Put to Sleep Now', enabled: !sleeping && !active, click: () => pick('sleep') },
    {
      label: 'Always Active (Keep Notifications)',
      type: 'checkbox',
      checked: !!keepAwake,
      click: () => pick('keepAwake'),
    },
    ...extraItems,
    { type: 'separator' },
    { label: muted ? 'Unmute Sound & Notifications' : 'Mute', click: () => pick('mute') },
    { label: 'Edit…', click: () => pick('edit') },
    { type: 'separator' },
    { label: 'Open DevTools', enabled: !sleeping, click: () => pick('devtools') },
    { label: 'Log Out (Clear Login Data)', click: () => pick('logout') },
    { label: 'Remove Service', click: () => pick('remove') },
  ]).popup({ window: win, callback: () => setTimeout(() => pick(null), 150) });
}));

ipcMain.handle('service:clear', async (_e, id) => {
  if (!/^[a-z0-9]+$/.test(String(id))) return false;
  const ses = session.fromPartition(`persist:svc-${id}`);
  await ses.clearStorageData();
  await ses.clearCache();
  return true;
});

ipcMain.on('unread', (_e, total, overlayDataUrl) => {
  if (!win) return;
  win.setTitle(total > 0 ? `(${total}) Unify` : 'Unify');
  if (isMac) {
    // Red Dock badge: the count, or a dot when a service only signals "something new".
    app.dock.setBadge(total > 0 ? String(total) : overlayDataUrl ? '•' : '');
  } else if (process.platform === 'win32') {
    if (overlayDataUrl) {
      win.setOverlayIcon(nativeImage.createFromDataURL(overlayDataUrl), total > 0 ? `${total} unread` : 'New messages');
    } else {
      win.setOverlayIcon(null, '');
    }
  } else {
    app.setBadgeCount(total); // Unity launchers
  }
  if (tray) tray.setToolTip(total > 0 ? `Unify: ${total} unread` : 'Unify');
  if (total > lastTotal && !win.isFocused()) {
    if (isMac) app.dock.bounce('informational');
    else win.flashFrame(true);
  }
  lastTotal = total;
});

ipcMain.on('show-window', showWindow);
ipcMain.on('ram-report', () => showRamReport());

ipcMain.on('theme', (_e, name) => {
  if (!win) return;
  const t = themeOf(name);
  win.setBackgroundColor(t.bg);
  try { win.setTitleBarOverlay(t.overlay); } catch { /* not supported on this OS */ }
});

// The app icon is drawn in the UI (canvas) and sent here.
ipcMain.on('app-icon', (_e, dataUrl) => {
  const img = nativeImage.createFromDataURL(dataUrl);
  if (img.isEmpty() || !win) return;
  // macOS: the installed app uses its bundled .icns and lives in the Dock (no menu-bar icon).
  // When run from source, show the drawn logo in the Dock instead of Electron's.
  if (isMac) {
    if (!app.isPackaged) app.dock.setIcon(img);
    return;
  }
  win.setIcon(img);
  if (tray) {
    tray.setImage(img.resize({ width: 16, height: 16 }));
    return;
  }
  tray = new Tray(img.resize({ width: 16, height: 16 }));
  tray.setToolTip('Unify');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Open Unify', click: showWindow },
    { label: 'Memory Usage…', click: () => { showWindow(); showRamReport(); } },
    { type: 'separator' },
    { label: 'Quit Unify', click: () => { quitting = true; app.quit(); } },
  ]));
  tray.on('click', showWindow);
});

/* ---------- start ---------- */
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', showWindow);
  app.on('before-quit', (e) => {
    quitting = true;
    if (flushedForQuit) return;
    e.preventDefault();
    flushedForQuit = true;
    flushCookies().then(() => app.quit());
  });
  // Installers, shutdowns and `kill` end Unify with a signal: quit cleanly so logins are saved.
  for (const sig of ['SIGTERM', 'SIGINT', 'SIGHUP']) process.on(sig, () => { quitting = true; app.quit(); });
  // Windows log-off / shutdown.
  app.on('session-end', () => { quitting = true; flushCookies(); });
  app.on('window-all-closed', () => app.quit());
  // macOS: clicking the Dock icon brings the hidden window back.
  app.on('activate', showWindow);

  app.whenReady().then(() => {
    config = { ...DEFAULT_CONFIG, ...loadConfigFile() };
    config.services.forEach((s) => setupSession(s.id));
    syncAllExtensions();
    applyLoginItem();
    buildAppMenu();
    if (isMac) {
      app.dock.setMenu(Menu.buildFromTemplate([
        { label: 'Command Palette…', click: () => { showWindow(); win.webContents.send('cmd', 'palette'); } },
        { label: 'Add Service', click: () => { showWindow(); win.webContents.send('cmd', 'add'); } },
        { label: 'Memory Usage…', click: () => { showWindow(); showRamReport(); } },
      ]));
    }
    createWindow();

    // Periodic RAM log for testing: UNIFY_DEBUG_MEM=1 npm start
    if (process.env.UNIFY_DEBUG_MEM) {
      setInterval(() => {
        const snap = memorySnapshot();
        const per = config.services.map((s) => `${s.name}=${serviceMB(s.id, snap) ?? 'asleep'}`).join(' ');
        console.log(`[mem] total=${snap.totalMB}MB processes=${snap.count} ${per}`);
      }, 5000);
    }
  });
}
