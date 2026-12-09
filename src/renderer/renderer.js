'use strict';
const $ = (sel) => document.querySelector(sel);

// Theme is passed in the page URL by the main process so the first paint is already right.
document.documentElement.dataset.theme = new URLSearchParams(location.search).get('theme') === 'light' ? 'light' : 'dark';

// macOS: room for the traffic lights, and shortcuts shown with Mac symbols (Ctrl+Shift+L → ⇧⌘L).
const IS_MAC = window.unify.platform === 'darwin';
document.documentElement.classList.toggle('mac', IS_MAC);
const kb = (s) => (IS_MAC ? s.replace(/Ctrl\+Shift\+/g, '⇧⌘').replace(/Ctrl\+/g, '⌘') : s);
function localizeShortcuts() {
  if (!IS_MAC) return;
  document.querySelectorAll('[title]').forEach((el) => { el.title = kb(el.title); });
  document.querySelectorAll('kbd').forEach((el) => { if (el.textContent === 'Ctrl') el.textContent = '⌘'; });
}

// Google's favicon service, used for Google products whose own /favicon.ico is the generic "G".
const s2 = (domain) => `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;

const CATEGORIES = ['Chat', 'Social', 'Email', 'Work', 'AI', 'Music'];

// Order matters: the first entries feed Quick start and the welcome orbit.
const PRESETS = [
  { cat: 'Chat', name: 'WhatsApp', url: 'https://web.whatsapp.com/', color: '#25D366' },
  { cat: 'Chat', name: 'Telegram', url: 'https://web.telegram.org/a/', color: '#2AABEE' },
  { cat: 'Chat', name: 'Discord', url: 'https://discord.com/app', color: '#5865F2' },
  { cat: 'Work', name: 'Slack', url: 'https://app.slack.com/client', color: '#4A154B' },
  { cat: 'Chat', name: 'Messenger', url: 'https://www.messenger.com/', color: '#0084FF' },
  { cat: 'Social', name: 'Instagram', url: 'https://www.instagram.com/direct/inbox/', color: '#E1306C' },
  { cat: 'Email', name: 'Gmail', url: 'https://mail.google.com/', color: '#EA4335', icon: 'https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico' },
  { cat: 'Chat', name: 'Google Messages', url: 'https://messages.google.com/web/', color: '#1A73E8', icon: 'https://www.gstatic.com/images/branding/product/2x/messages_48dp.png' },
  { cat: 'Social', name: 'Facebook', url: 'https://www.facebook.com/', color: '#1877F2' },
  { cat: 'Social', name: 'Threads', url: 'https://www.threads.com/', color: '#101010' },
  { cat: 'Social', name: 'X', url: 'https://x.com/messages', color: '#1d1f23' },
  { cat: 'Social', name: 'LinkedIn', url: 'https://www.linkedin.com/messaging/', color: '#0A66C2' },
  { cat: 'Social', name: 'TikTok', url: 'https://www.tiktok.com/', color: '#111111' },
  { cat: 'Email', name: 'Outlook', url: 'https://outlook.live.com/mail/', color: '#0078D4' },
  { cat: 'Email', name: 'Yahoo Mail', url: 'https://mail.yahoo.com/', color: '#6001D2' },
  { cat: 'Email', name: 'Proton Mail', url: 'https://mail.proton.me/', color: '#6D4AFF', icon: 'https://account.proton.me/assets/favicon.ico' },
  { cat: 'Work', name: 'Teams', url: 'https://teams.microsoft.com/', color: '#6264A7' },
  { cat: 'Work', name: 'Google Chat', url: 'https://chat.google.com/', color: '#00AC47' },
  { cat: 'Work', name: 'Google Meet', url: 'https://meet.google.com/', color: '#00897B', icon: s2('meet.google.com') },
  { cat: 'Work', name: 'Google Calendar', url: 'https://calendar.google.com/', color: '#4285F4', icon: 'https://ssl.gstatic.com/calendar/images/dynamiclogo_2020q4/calendar_31_2x.png' },
  { cat: 'Work', name: 'Notion', url: 'https://www.notion.so/', color: '#37352f' },
  { cat: 'Work', name: 'Trello', url: 'https://trello.com/', color: '#0079BF' },
  { cat: 'Work', name: 'GitHub', url: 'https://github.com/', color: '#24292F' },
  { cat: 'AI', name: 'Claude', url: 'https://claude.ai/', color: '#D97757' },
  { cat: 'AI', name: 'ChatGPT', url: 'https://chatgpt.com/', color: '#10A37F' },
  { cat: 'AI', name: 'Gemini', url: 'https://gemini.google.com/', color: '#8E75FF', icon: s2('gemini.google.com') },
  { cat: 'Music', name: 'Spotify', url: 'https://open.spotify.com/', color: '#1DB954' },
  { cat: 'Music', name: 'YouTube Music', url: 'https://music.youtube.com/', color: '#FF0000' },
];

const SVG = {
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2z"/></svg>',
  bellOff: '<svg viewBox="0 0 24 24"><path d="M8.7 3A6 6 0 0 1 18 8a21.3 21.3 0 0 0 .6 5"/><path d="M17 17H3s3-2 3-9a4.67 4.67 0 0 1 .3-1.7"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/><path d="m2 2 20 20"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="6" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="18" cy="12" r="1"/></svg>',
};

let config = { services: [], activeId: null, dnd: false, hibernateMinutes: 10 };
const views = new Map(); // id -> webview state
let editingId = null;
let dragId = null;
let lastUnreadKey = '';

const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const getSvc = (id) => config.services.find((s) => s.id === id);
const presetBy = (name) => PRESETS.find((p) => p.name === name);
// The site's own favicon first; Google's favicon service as a fallback (only the public domain is sent).
const faviconOf = (p) => {
  const { origin, hostname } = new URL(p.url);
  return [p.icon, `${origin}/favicon.ico`, `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`].filter(Boolean);
};
const persist = () => window.unify.saveConfig(config);
const originOf = (u) => { try { return new URL(u).origin; } catch { return ''; } };

// Chat apps only deliver notifications while they are awake, so they start as "Always Active".
// Services you switched yourself (keepAwake true/false) are left alone.
const MESSENGER_HOST = /(^|\.)(web\.whatsapp\.com|web\.telegram\.org|discord\.com|app\.slack\.com|messenger\.com|messages\.google\.com|chat\.google\.com|teams\.microsoft\.com|teams\.live\.com)$/i;
const isMessenger = (url) => { try { return MESSENGER_HOST.test(new URL(url).hostname); } catch { return false; } };

function normalizeUrl(raw) {
  let u = raw.trim();
  if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
  const parsed = new URL(u);
  if (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost') throw new Error('host');
  return parsed.href;
}

/* ---------- logo ---------- */
// logoSVG() comes from logo.js (shared with the installer icon and the intro video).

// Render the SVG to a PNG data URL (for the window/taskbar/tray icon).
function drawAppIcon(size = 256) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(img, 0, 0, size, size);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(logoSVG('ic'))}`;
  });
}

// Welcome-screen mascot: pupils follow the cursor, glance at new notifications,
// widen when you hover the main button, and blink now and then.
let mascot = { glanceAt() {}, excite() {} };

function mountLiveLogo() {
  const holder = $('.empty-logo');
  holder.innerHTML = logoSVG('live');
  const svg = holder.querySelector('svg');
  const pupils = svg.querySelectorAll('.pupil');
  let holdUntil = 0;

  const aim = (px, py) => {
    const r = svg.getBoundingClientRect();
    const dx = (px - (r.left + r.width / 2)) / 260;
    const dy = (py - (r.top + r.height / 2)) / 220;
    const x = Math.max(-1, Math.min(1, dx)) * 10;
    const y = Math.max(0, Math.min(1, dy + 0.35)) * 16; // only looks down toward you, never further up
    pupils.forEach((el) => { el.style.transform = `translate(${x}px, ${y}px)`; });
  };

  document.addEventListener('mousemove', (e) => {
    if (!welcomeVisible() || Date.now() < holdUntil) return;
    aim(e.clientX, e.clientY);
  });
  document.addEventListener('mouseleave', () => pupils.forEach((el) => { el.style.transform = ''; }));

  mascot = {
    glanceAt(el, ms = 1400) {
      const r = el.getBoundingClientRect();
      holdUntil = Date.now() + ms;
      aim(r.left + r.width / 2, r.top + r.height / 2);
      svg.classList.add('surprised');
      setTimeout(() => svg.classList.remove('surprised'), 420);
    },
    excite(on) { svg.classList.toggle('excited', on); },
  };
  holder.addEventListener('mouseenter', () => mascot.excite(true));
  holder.addEventListener('mouseleave', () => mascot.excite(false));

  const blink = () => {
    if (welcomeVisible()) {
      svg.classList.add('blink');
      setTimeout(() => svg.classList.remove('blink'), 150);
    }
    setTimeout(blink, 2500 + Math.random() * 3500);
  };
  setTimeout(blink, 1800);
}

function drawBadge(count) {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#ff3b30';
  x.beginPath();
  x.arc(16, 16, count ? 15 : 9, 0, Math.PI * 2);
  x.fill();
  if (count) {
    const text = count > 99 ? '99+' : String(count);
    x.fillStyle = '#fff';
    x.font = `bold ${text.length > 2 ? 12 : text.length > 1 ? 16 : 19}px Segoe UI, sans-serif`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, 16, 17);
  }
  return c.toDataURL('image/png');
}

function makeIcon(name, color, iconUrl) {
  const box = document.createElement('div');
  box.className = 'svc-icon';
  box.style.setProperty('--c', color || '#007aff');
  const letter = document.createElement('span');
  letter.textContent = (name.trim()[0] || '?').toUpperCase();
  box.append(letter);
  // iconUrl can be one URL or a list to try in order.
  const sources = [].concat(iconUrl || []);
  if (sources.length) {
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    let i = 0;
    img.onload = () => {
      // Google returns a 16px grey globe when it has nothing: treat tiny images as a miss.
      if (img.naturalWidth < 24 && sources.length > 1) {
        if (i < sources.length - 1) img.src = sources[++i];
        else img.remove(); // nothing good: keep the coloured letter tile
        return;
      }
      box.classList.add('has-img');
    };
    img.onerror = () => { if (++i < sources.length) img.src = sources[i]; else img.remove(); };
    img.src = sources[0];
    box.append(img);
  }
  return box;
}

/* ---------- sidebar ---------- */
function buildItem(svc, index) {
  const st = views.get(svc.id);
  const item = document.createElement('div');
  item.className = 'svc';
  item.classList.toggle('active', svc.id === config.activeId);
  item.classList.toggle('muted', !!svc.muted);
  item.classList.toggle('error', !!(st && st.error));
  item.classList.toggle('sleeping', !!(st && !st.wv));
  item.dataset.id = svc.id;
  item.draggable = true;
  item.title = index < 9 ? `${svc.name}  (${kb(`Ctrl+${index + 1}`)})` : svc.name;
  item.append(makeIcon(svc.name, svc.color, svc.icon));

  if (st && (st.unread || st.dot)) {
    const badge = document.createElement('span');
    badge.className = 'badge';
    if (st.unread) badge.textContent = st.unread > 99 ? '99+' : String(st.unread);
    else badge.classList.add('dot');
    item.append(badge);
  }
  if (svc.muted) {
    const m = document.createElement('span');
    m.className = 'mute-ic';
    m.innerHTML = SVG.bellOff;
    item.append(m);
  }

  item.addEventListener('click', () => setActive(svc.id));
  item.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    openServiceMenu(svc.id);
  });
  item.addEventListener('dragstart', (e) => {
    dragId = svc.id;
    item.classList.add('dragging');
    e.dataTransfer.effectAllowed = 'move';
  });
  item.addEventListener('dragend', () => {
    dragId = null;
    renderSidebar();
  });
  item.addEventListener('dragover', (e) => {
    if (!dragId || dragId === svc.id) return;
    e.preventDefault();
    const r = item.getBoundingClientRect();
    const after = e.clientY > r.top + r.height / 2;
    item.classList.toggle('drop-before', !after);
    item.classList.toggle('drop-after', after);
  });
  item.addEventListener('dragleave', () => item.classList.remove('drop-before', 'drop-after'));
  item.addEventListener('drop', (e) => {
    e.preventDefault();
    if (!dragId || dragId === svc.id) return;
    reorder(dragId, svc.id, item.classList.contains('drop-after'));
  });
  return item;
}

function renderSidebar() {
  const list = $('#services');
  list.textContent = '';
  config.services.forEach((svc, i) => list.append(buildItem(svc, i)));
  $('#empty').classList.toggle('hidden', config.services.length > 0);
  document.body.classList.toggle('no-services', config.services.length === 0);
  renderDndButton();
  updateTitlebar();
}

// macOS-style centred title: the active service, with the app name dimmed.
function updateTitlebar() {
  const el = $('#tb-title');
  const svc = getSvc(config.activeId);
  if (!svc || !config.services.length) {
    el.textContent = 'Unify';
    return;
  }
  const app = document.createElement('span');
  app.textContent = '  ·  Unify';
  el.replaceChildren(svc.name, app);
}

function updateItem(id) {
  if (dragId) return; // don't disturb an item being dragged
  const old = document.querySelector(`.svc[data-id="${id}"]`);
  const index = config.services.findIndex((s) => s.id === id);
  if (old && index >= 0) old.replaceWith(buildItem(config.services[index], index));
}

function reorder(fromId, toId, after) {
  const arr = config.services;
  const [moved] = arr.splice(arr.findIndex((s) => s.id === fromId), 1);
  let to = arr.findIndex((s) => s.id === toId);
  if (after) to += 1;
  arr.splice(to, 0, moved);
  persist();
  renderSidebar();
}

function renderDndButton() {
  const btn = $('#dnd-btn');
  btn.innerHTML = SVG.moon;
  btn.classList.toggle('on', config.dnd);
  btn.title = kb(config.dnd
    ? 'Do Not Disturb is ON: notifications and sound are off (Ctrl+Shift+M)'
    : 'Do Not Disturb (Ctrl+Shift+M)');
  document.body.classList.toggle('dnd', config.dnd);
}

/* ---------- webviews ---------- */
function applyAudio(id) {
  const st = views.get(id);
  const svc = getSvc(id);
  if (st && st.wv && st.ready && svc) st.wv.setAudioMuted(!!(svc.muted || config.dnd));
}

// RAM saving: every service starts "asleep" (no webview = no process).
// The webview is created when the service is opened (wake) and thrown away when idle (hibernate).
function createView(svc) {
  const wrap = document.createElement('div');
  wrap.className = 'view-wrap';
  wrap.dataset.id = svc.id;

  const loader = document.createElement('div');
  loader.className = 'overlay loader hidden';
  const spin = document.createElement('div');
  spin.className = 'spinner';
  const loadText = document.createElement('p');
  loadText.textContent = `Loading ${svc.name}…`;
  loader.append(makeIcon(svc.name, svc.color, svc.icon), spin, loadText);

  const err = document.createElement('div');
  err.className = 'overlay error-box hidden';
  const errTitle = document.createElement('h3');
  errTitle.textContent = 'Couldn’t load this page';
  const errDesc = document.createElement('p');
  const retry = document.createElement('button');
  retry.className = 'primary';
  retry.textContent = 'Try again';
  err.append(errTitle, errDesc, retry);

  wrap.append(loader, err);
  $('#views').append(wrap);

  const st = {
    wv: null, wrap, loader, err, errDesc,
    unread: 0, dot: false, ready: false, firstLoad: true, error: false,
    titleUnread: 0, titleDot: false, appBadge: undefined,
    lastActive: Date.now(),
  };
  views.set(svc.id, st);

  retry.addEventListener('click', () => {
    st.error = false;
    err.classList.add('hidden');
    updateItem(svc.id);
    if (st.wv) {
      st.firstLoad = true;
      loader.classList.remove('hidden');
      st.wv.reload();
    } else {
      wake(svc.id);
    }
  });
  return st;
}

function wake(id) {
  const st = views.get(id);
  const svc = getSvc(id);
  if (!st || !svc || st.wv) return;

  const wv = document.createElement('webview');
  wv.setAttribute('partition', `persist:svc-${svc.id}`);
  wv.setAttribute('allowpopups', '');
  // The page loads only once the main process has attached this service's ad blocker and
  // extensions (WAIncognito) to its session. Otherwise a newly added service opens without
  // them, and single-page apps like YouTube Music or WhatsApp never navigate again to pick
  // them up. At most 10 s (first filter-list download), then it loads anyway.
  Promise.race([window.unify.extensionsReady(id), new Promise((r) => setTimeout(r, 10000))])
    .catch(() => {})
    .then(() => {
      if (st.wv === wv && !wv.getAttribute('src')) wv.setAttribute('src', (getSvc(id) || svc).url);
    });

  Object.assign(st, {
    wv, ready: false, firstLoad: true, error: false, lastActive: Date.now(),
    titleUnread: 0, titleDot: false, appBadge: undefined,
  });
  st.loader.classList.remove('hidden');
  st.err.classList.add('hidden');

  wv.addEventListener('dom-ready', () => {
    st.ready = true;
    applyAudio(id);
    const s = getSvc(id);
    if (s && s.zoom) wv.setZoomLevel(s.zoom);
  });
  wv.addEventListener('did-stop-loading', () => {
    if (st.firstLoad) {
      st.firstLoad = false;
      st.loader.classList.add('hidden');
    }
  });
  wv.addEventListener('did-fail-load', (e) => {
    if (!e.isMainFrame || e.errorCode === -3) return; // -3 = aborted, not an error
    st.error = true;
    st.loader.classList.add('hidden');
    st.errDesc.textContent = `${e.errorDescription || 'Error'} (${e.errorCode}). Check your internet connection.`;
    st.err.classList.remove('hidden');
    updateItem(id);
  });
  wv.addEventListener('page-title-updated', (e) => parseTitle(id, e.title));
  wv.addEventListener('ipc-message', (e) => {
    // A notification from this service was clicked: bring Unify forward and open the service.
    if (e.channel === 'notification-click') {
      window.unify.showWindow();
      setActive(id);
    } else if (e.channel === 'app-badge') {
      // Unread count from the Badging API (Telegram Web reports it this way).
      const v = e.args[0];
      st.appBadge = v === null ? null : Number(v) || 0;
      refreshUnread(id);
    }
  });
  wv.addEventListener('page-favicon-updated', (e) => {
    const s = getSvc(id);
    const icon = e.favicons && e.favicons[0];
    if (!s || !icon || s.icon === icon || icon.length > 20000) return;
    // Many apps swap their favicon to show unread state (Slack, Discord, Telegram).
    // Keep the first icon of a site instead of saving and redrawing on every swap.
    if (s.icon && originOf(s.icon) === originOf(icon)) return;
    s.icon = icon;
    persist();
    updateItem(id);
  });

  st.wrap.prepend(wv);
  updateItem(id);
}

// Removing the webview closes its renderer process and releases its RAM.
// Logins are safe because they live in the persist: partition.
function hibernate(id) {
  const st = views.get(id);
  if (!st || !st.wv || id === config.activeId) return;
  st.wv.remove();
  Object.assign(st, {
    wv: null, ready: false, unread: 0, dot: false, error: false,
    titleUnread: 0, titleDot: false, appBadge: undefined,
  });
  st.err.classList.add('hidden');
  updateItem(id);
  updateUnreadTotal();
}

function hibernateTick() {
  const mins = config.hibernateMinutes;
  if (!mins) return;
  const now = Date.now();
  for (const svc of config.services) {
    if (svc.id === config.activeId || svc.keepAwake) continue;
    const st = views.get(svc.id);
    if (!st || !st.wv || now - st.lastActive < mins * 60000) continue;
    // Never put to sleep something that is playing sound (calls, voice notes, video).
    try {
      if (st.ready && st.wv.isCurrentlyAudible()) {
        st.lastActive = now;
        continue;
      }
    } catch { /* webview not ready yet */ }
    hibernate(svc.id);
  }
}

// Most web chats put the unread count in the tab title, e.g. "(3) WhatsApp" or "(1,024) Discord".
function parseTitle(id, title) {
  const st = views.get(id);
  if (!st) return;
  const m = title.match(/\((\d[\d,.\u00a0\u202f]*)\+?\)/) || title.match(/^\[(\d[\d,.]*)\]/);
  st.titleUnread = m ? parseInt(m[1].replace(/\D/g, ''), 10) || 0 : 0;
  st.titleDot = !st.titleUnread && /^\s*[•●*]/.test(title);
  refreshUnread(id);
}

// A count from the Badging API wins over the title: Telegram Web, for one, puts the open
// chat's name in the title ("Team (2)" is not 2 unread) and reports its real count as a badge.
function refreshUnread(id) {
  const st = views.get(id);
  if (!st) return;
  const fromBadge = st.appBadge !== undefined;
  const unread = fromBadge ? st.appBadge || 0 : st.titleUnread;
  const dot = fromBadge ? st.appBadge === null : st.titleDot;
  if (unread === st.unread && dot === st.dot) return;
  st.unread = unread;
  st.dot = dot;
  updateItem(id);
  updateUnreadTotal();
}

function updateUnreadTotal() {
  let total = 0;
  let dot = false;
  for (const svc of config.services) {
    const st = views.get(svc.id);
    if (!st || svc.muted) continue;
    total += st.unread;
    dot = dot || st.dot;
  }
  const key = `${total}|${dot}`;
  if (key === lastUnreadKey) return;
  lastUnreadKey = key;
  window.unify.setUnread(total, total || dot ? drawBadge(total) : null);
}

/* ---------- actions ---------- */
function setActive(id) {
  if (!getSvc(id)) return;
  const prev = views.get(config.activeId);
  if (prev) prev.lastActive = Date.now();
  config.activeId = id;
  // Save first: the main process then attaches a new service's extensions (WAIncognito,
  // ad blocker) before wake() asks whether they are ready.
  persist();
  wake(id);
  for (const [vid, st] of views) st.wrap.classList.toggle('active', vid === id);
  document.querySelectorAll('.svc').forEach((el) => el.classList.toggle('active', el.dataset.id === id));
  const st = views.get(id);
  st.lastActive = Date.now();
  setTimeout(() => st.wv && st.wv.focus(), 0);
  updateTitlebar();
}

function addService({ name, url, color }) {
  const svc = { id: uid(), name, url, color, muted: false, icon: null, zoom: 0, keepAwake: isMessenger(url) };
  config.services.push(svc);
  createView(svc);
  renderSidebar();
  setActive(svc.id);
  return svc.id;
}

// Add a preset and let its icon fly in an arc from where you clicked to its new sidebar spot.
function addPresetFrom(p, iconEl) {
  const start = iconEl ? iconEl.getBoundingClientRect() : null;
  const ghost = iconEl ? iconEl.cloneNode(true) : null;
  const id = addService({ name: uniqueName(p.name), url: p.url, color: p.color });
  const target = document.querySelector(`.svc[data-id="${id}"] .svc-icon`);
  if (!start || !target || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const end = target.getBoundingClientRect();
  Object.assign(ghost.style, {
    position: 'fixed', left: `${start.left}px`, top: `${start.top}px`,
    width: `${start.width}px`, height: `${start.height}px`, margin: '0', zIndex: '50', pointerEvents: 'none',
  });
  document.body.append(ghost);
  target.style.opacity = '0';
  const dx = end.left + end.width / 2 - (start.left + start.width / 2);
  const dy = end.top + end.height / 2 - (start.top + start.height / 2);
  const s = end.width / start.width;
  const flight = ghost.animate([
    { transform: 'translate(0, 0) scale(1)' },
    { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 90}px) scale(1.3) rotate(-10deg)`, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(${s})` },
  ], { duration: 720, easing: 'cubic-bezier(.5, 0, .2, 1)' });
  flight.onfinish = () => {
    ghost.remove();
    target.style.opacity = '';
    target.animate(
      [{ transform: 'scale(.6)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }],
      { duration: 450, easing: 'cubic-bezier(.34, 1.56, .64, 1)' },
    );
  };
}

function uniqueName(base) {
  const names = new Set(config.services.map((s) => s.name));
  if (!names.has(base)) return base;
  let n = 2;
  while (names.has(`${base} ${n}`)) n += 1;
  return `${base} ${n}`;
}

function removeService(id) {
  const st = views.get(id);
  if (st) st.wrap.remove();
  views.delete(id);
  config.services = config.services.filter((s) => s.id !== id);
  window.unify.clearData(id);
  if (config.activeId === id) config.activeId = null;
  renderSidebar();
  if (!config.activeId && config.services.length) setActive(config.services[0].id);
  persist();
  updateUnreadTotal();
}

function toggleMute(id) {
  const svc = getSvc(id);
  if (!svc) return;
  svc.muted = !svc.muted;
  applyAudio(id);
  persist();
  updateItem(id);
  updateUnreadTotal();
}

function toggleDnd() {
  config.dnd = !config.dnd;
  config.services.forEach((s) => applyAudio(s.id));
  persist();
  renderDndButton();
}

function zoomActive(step) {
  const svc = getSvc(config.activeId);
  const st = views.get(config.activeId);
  if (!svc || !st || !st.wv || !st.ready) return;
  svc.zoom = step === 0 ? 0 : Math.max(-4, Math.min(5, (svc.zoom || 0) + step * 0.5));
  st.wv.setZoomLevel(svc.zoom);
  persist();
}

async function openServiceMenu(id) {
  const svc = getSvc(id);
  if (!svc) return;
  const st = views.get(id);
  const action = await window.unify.serviceMenu({
    id,
    name: svc.name,
    muted: !!svc.muted,
    keepAwake: !!svc.keepAwake,
    sleeping: !st.wv,
    active: id === config.activeId,
  });
  switch (action) {
    case 'reload': if (st.wv) st.wv.reload(); break;
    case 'wake': wake(id); break;
    case 'sleep': hibernate(id); break;
    case 'keepAwake':
      svc.keepAwake = !svc.keepAwake;
      if (svc.keepAwake) wake(id);
      else st.lastActive = Date.now();
      persist();
      break;
    case 'mute': toggleMute(id); break;
    case 'incognito':
      svc.waIncognito = svc.waIncognito === false; // undefined = on by default
      persist();
      await window.unify.extensionsReady(id);
      if (st.wv) st.wv.reload();
      break;
    case 'adblock': {
      // undefined = default (on for YouTube / YouTube Music)
      const on = svc.adblock === undefined ? /(^|\.)youtube\.com$/i.test(new URL(svc.url).hostname) : svc.adblock;
      svc.adblock = !on;
      persist();
      await window.unify.extensionsReady(id);
      if (st.wv) st.wv.reload();
      break;
    }
    case 'edit': openModal(id); break;
    case 'devtools': if (st.wv) st.wv.openDevTools(); break;
    case 'logout':
      if (confirm(`Log out of ${svc.name}? Its login data and cache will be deleted.`)) {
        await window.unify.clearData(id);
        if (st.wv) st.wv.reload();
      }
      break;
    case 'remove':
      if (confirm(`Remove ${svc.name} from Unify? Its login data will be deleted too.`)) removeService(id);
      break;
    default: break;
  }
}

/* ---------- add/edit sheet ---------- */
// Presets grouped by category, with live search (Enter adds the first match).
function renderPresets() {
  const box = $('#presets');
  box.textContent = '';
  let i = 0;
  for (const cat of CATEGORIES) {
    const group = document.createElement('section');
    group.className = 'pgroup';
    const title = document.createElement('h4');
    title.textContent = cat;
    const grid = document.createElement('div');
    grid.className = 'presets';
    PRESETS.filter((p) => p.cat === cat).forEach((p) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'preset';
      btn.dataset.name = p.name.toLowerCase();
      btn.style.setProperty('--i', i++);
      const label = document.createElement('span');
      label.textContent = p.name;
      btn.append(makeIcon(p.name, p.color, faviconOf(p)), label);
      btn.addEventListener('click', () => {
        addPresetFrom(p, btn.querySelector('.svc-icon'));
        closeModal();
      });
      grid.append(btn);
    });
    group.append(title, grid);
    box.append(group);
  }
}

function filterPresets() {
  const q = $('#f-search').value.trim().toLowerCase();
  let first = null;
  document.querySelectorAll('.preset').forEach((btn) => {
    const hit = !q || btn.dataset.name.includes(q);
    btn.classList.toggle('hidden', !hit);
    btn.classList.remove('first');
    if (hit && !first) first = btn;
  });
  document.querySelectorAll('.pgroup').forEach((g) => {
    g.classList.toggle('hidden', !g.querySelector('.preset:not(.hidden)'));
  });
  if (q && first) first.classList.add('first');
  $('#no-results').classList.toggle('hidden', !!first);
  return first;
}

$('#f-search').addEventListener('input', filterPresets);
$('#f-search').addEventListener('keydown', (e) => {
  if (e.key !== 'Enter') return;
  e.preventDefault(); // don't submit the custom-service form
  const first = filterPresets();
  if (first && $('#f-search').value.trim()) first.click();
});

function randomColor() {
  const colors = ['#007aff', '#34c759', '#ff9500', '#ff2d55', '#af52de', '#5856d6', '#30b0c7'];
  return colors[Math.floor(Math.random() * colors.length)];
}

function openModal(editId = null) {
  editingId = editId;
  const svc = editId ? getSvc(editId) : null;
  $('#modal-title').textContent = svc ? `Edit ${svc.name}` : 'Add a service';
  $('#f-submit').textContent = svc ? 'Save' : 'Add';
  $('#preset-area').classList.toggle('hidden', !!svc);
  $('#f-name').value = svc ? svc.name : '';
  $('#f-url').value = svc ? svc.url : '';
  $('#f-url').setCustomValidity('');
  $('#f-color').value = svc ? svc.color : randomColor();
  $('#f-search').value = '';
  renderPresets(); // re-create tiles so their entrance animation plays again
  filterPresets();
  $('#modal').classList.remove('hidden');
  if (svc) $('#f-name').focus();
  else $('#f-search').focus();
}

function closeModal() {
  $('#modal').classList.add('hidden');
  editingId = null;
  const st = views.get(config.activeId);
  if (st && st.wv) st.wv.focus();
}

$('#svc-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const urlInput = $('#f-url');
  let url;
  try {
    url = normalizeUrl(urlInput.value);
  } catch {
    urlInput.setCustomValidity('That URL doesn’t look right. Example: https://web.whatsapp.com');
    urlInput.reportValidity();
    return;
  }
  const name = $('#f-name').value.trim();
  const color = $('#f-color').value;

  if (editingId) {
    const svc = getSvc(editingId);
    const st = views.get(editingId);
    const urlChanged = svc.url !== url;
    Object.assign(svc, { name, url, color });
    if (urlChanged) svc.icon = null; // the old site's icon no longer fits
    persist();
    renderSidebar();
    closeModal();
    if (urlChanged && st && st.wv) {
      // The new site may need other extensions (WAIncognito, ad blocker): wait for them.
      await Promise.race([window.unify.extensionsReady(svc.id), new Promise((r) => setTimeout(r, 10000))]).catch(() => {});
      if (st.wv && svc.url === url) st.wv.src = url;
    }
    return;
  }
  addService({ name, url, color });
  closeModal();
});

$('#f-url').addEventListener('input', (e) => e.target.setCustomValidity(''));
$('#f-cancel').addEventListener('click', closeModal);
$('#modal').addEventListener('mousedown', (e) => { if (e.target.id === 'modal') closeModal(); });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !$('#modal').classList.contains('hidden')) closeModal();
});
$('#add-btn').addEventListener('click', () => openModal());
$('#empty-add').addEventListener('click', () => openModal());
$('#dnd-btn').addEventListener('click', toggleDnd);

/* ---------- welcome screen ---------- */
const ROTATE_WORDS = [
  ['WhatsApp', '#25D366'], ['Slack', '#E01E5A'], ['Discord', '#5865F2'], ['Telegram', '#2AABEE'],
  ['Gmail', '#EA4335'], ['Instagram', '#E1306C'], ['Messenger', '#0084FF'], ['Teams', '#7B83EB'],
];

const DEMO_NOTIFS = [
  { app: 'WhatsApp', from: 'Family Group', text: 'Mom: Don’t forget to eat 🍚' },
  { app: 'Slack', from: '#product-team', text: 'Deploy succeeded 🚀 Great work, team!' },
  { app: 'Discord', from: 'Squad', text: 'Ranked games tonight? 🎮' },
  { app: 'Telegram', from: 'Alex', text: 'Just sent you the file 📎' },
  { app: 'Gmail', from: 'Recruiting', text: 'Interview invitation for Monday 🎉' },
  { app: 'Instagram', from: 'nadia.r', text: 'Replied to your story: “Take me next time! 🔥”' },
  { app: 'Messenger', from: 'Rani', text: 'Still on for the movie tonight? 🍿' },
];

// Animations only run while the welcome screen is visible, so it costs nothing once you use Unify.
const welcomeVisible = () => !$('#empty').classList.contains('hidden') && !document.hidden;

function buildOrbit() {
  const rings = [
    { el: $('#spin1'), r: 110, offset: -90, names: ['WhatsApp', 'Slack', 'Gmail'] },
    { el: $('#spin2'), r: 175, offset: -60, names: ['Telegram', 'Discord', 'Instagram', 'Messenger', 'Teams', 'LinkedIn'] },
  ];
  for (const ring of rings) {
    ring.el.textContent = '';
    ring.names.forEach((name, i) => {
      const p = presetBy(name);
      if (!p) return;
      const a = ((ring.offset + (360 / ring.names.length) * i) * Math.PI) / 180;
      const planet = document.createElement('div');
      planet.className = 'planet';
      planet.dataset.name = name;
      planet.style.left = `${200 + Math.cos(a) * ring.r}px`;
      planet.style.top = `${200 + Math.sin(a) * ring.r}px`;
      const inner = document.createElement('div');
      inner.className = 'planet-in';
      inner.append(makeIcon(p.name, p.color, faviconOf(p)));
      planet.append(inner);
      ring.el.append(planet);
    });
  }
}

let notifIndex = 0;
function showDemoNotif() {
  if (!welcomeVisible()) return;
  const n = DEMO_NOTIFS[notifIndex % DEMO_NOTIFS.length];
  const alt = notifIndex % 2 === 1;
  notifIndex += 1;
  const p = presetBy(n.app);
  const box = $('#notif');
  box.classList.remove('show');
  setTimeout(() => {
    const text = document.createElement('div');
    text.className = 'notif-text';
    const head = document.createElement('div');
    head.className = 'notif-head';
    const from = document.createElement('b');
    from.textContent = n.from;
    const when = document.createElement('span');
    when.textContent = `${n.app} · now`;
    head.append(from, when);
    const body = document.createElement('div');
    body.className = 'notif-body';
    body.textContent = n.text;
    text.append(head, body);
    box.replaceChildren(makeIcon(p.name, p.color, faviconOf(p)), text);
    box.classList.toggle('alt', alt);
    box.classList.add('show');
    setTimeout(() => mascot.glanceAt(box), 250);

    const planet = document.querySelector(`.planet[data-name="${n.app}"] .planet-in`);
    if (planet) {
      const icon = planet.querySelector('.svc-icon');
      icon.classList.remove('hit');
      void icon.offsetWidth; // restart the animation
      icon.classList.add('hit');
      planet.querySelector('.badge')?.remove();
      const badge = document.createElement('span');
      badge.className = 'badge';
      badge.textContent = String(1 + Math.floor(Math.random() * 9));
      planet.append(badge);
      setTimeout(() => badge.remove(), 7000);
    }
  }, 420);
}

let rotIndex = 0;
function rotateWord() {
  if (!welcomeVisible()) return;
  const [word, color] = ROTATE_WORDS[rotIndex % ROTATE_WORDS.length];
  rotIndex += 1;
  const holder = $('#rotator');
  const old = holder.querySelector('span:not(.out)');
  const span = document.createElement('span');
  span.textContent = word;
  holder.append(span);
  // The slot (and its underline) eases to the new word's width; the old word rolls out upward.
  holder.style.width = `${span.offsetWidth}px`;
  holder.style.color = color;
  if (old) {
    old.classList.add('out');
    setTimeout(() => old.remove(), 450);
  }
}

// Split headline words into letters so they can ripple on hover.
function splitLetters() {
  document.querySelectorAll('#empty h1 .split').forEach((w) => {
    const text = w.textContent;
    w.textContent = '';
    [...text].forEach((c, i) => {
      const ch = document.createElement('span');
      ch.className = 'ch';
      ch.style.setProperty('--i', i);
      ch.textContent = c;
      w.append(ch);
    });
  });
}

/* ---------- theme ---------- */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  config.theme = theme;
  window.unify.setTheme(theme);
  $('#theme-btn').title = kb(theme === 'dark' ? 'Switch to white mode (Ctrl+Shift+L)' : 'Switch to black mode (Ctrl+Shift+L)');
}

// Circular reveal that grows from where you clicked (View Transitions API).
function toggleTheme(e) {
  const next = config.theme === 'light' ? 'dark' : 'light';
  const swap = () => { applyTheme(next); persist(); };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    swap();
    return;
  }
  const btn = $('#theme-btn').getBoundingClientRect();
  const x = e && e.clientX ? e.clientX : btn.left + btn.width / 2;
  const y = e && e.clientY ? e.clientY : btn.top + btn.height / 2;
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const t = document.startViewTransition(swap);
  t.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 650, easing: 'cubic-bezier(.4, 0, .2, 1)', pseudoElement: '::view-transition-new(root)' },
    );
  });
}
$('#theme-btn').addEventListener('click', toggleTheme);

// "Works with" strip: every preset as a chip, listed twice so the scroll loops seamlessly.
function buildMarquee() {
  const row = $('#marquee');
  row.textContent = '';
  for (let copy = 0; copy < 2; copy += 1) {
    PRESETS.forEach((p) => {
      const chip = document.createElement('button');
      chip.className = 'chip';
      chip.title = `Add ${p.name}`;
      if (copy) chip.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.textContent = p.name;
      chip.append(makeIcon(p.name, p.color, faviconOf(p)), label);
      chip.addEventListener('click', () => addPresetFrom(p, chip.querySelector('.svc-icon')));
      row.append(chip);
    });
  }
}

function renderWelcome() {
  const h = new Date().getHours();
  const greet = h < 5 ? 'Good evening' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  $('#greeting').textContent = greet;
  splitLetters();

  // Real service icons inside the little illustrations.
  document.querySelectorAll('.t-visual i[data-app]').forEach((el) => {
    const p = presetBy(el.dataset.app);
    if (p) el.replaceWith(makeIcon(p.name, p.color, faviconOf(p)));
  });

  const box = $('#quick');
  box.textContent = '';
  PRESETS.slice(0, 7).forEach((p) => {
    const btn = document.createElement('button');
    btn.className = 'quick-btn';
    btn.dataset.name = p.name;
    btn.setAttribute('aria-label', `Add ${p.name}`);
    btn.append(makeIcon(p.name, p.color, faviconOf(p)));
    btn.addEventListener('click', () => addPresetFrom(p, btn.querySelector('.svc-icon')));
    box.append(btn);
  });
  const more = document.createElement('button');
  more.className = 'quick-more quick-btn';
  more.dataset.name = 'More…';
  more.setAttribute('aria-label', 'More services');
  more.innerHTML = SVG.more;
  more.addEventListener('click', () => openModal());
  box.append(more);

  buildOrbit();
  rotateWord();
  setInterval(rotateWord, 2200);
  setTimeout(showDemoNotif, 1200);
  setInterval(showDemoNotif, 3800);
  buildMarquee();

  // Orbit tilts slightly toward the cursor.
  const empty = $('#empty');
  const orbit = $('#orbit');
  let raf = 0;
  let mx = 0;
  let my = 0;
  empty.addEventListener('mousemove', (e) => {
    const r = empty.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    my = ((e.clientY - r.top) / r.height - 0.5) * 2;
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      orbit.style.setProperty('--mx', mx.toFixed(3));
      orbit.style.setProperty('--my', my.toFixed(3));
    });
  });
  empty.addEventListener('mouseleave', () => {
    orbit.style.setProperty('--mx', '0');
    orbit.style.setProperty('--my', '0');
  });

  // Soft light follows the cursor across the background.
  const spot = $('#spot');
  empty.addEventListener('mousemove', (e) => {
    const g = spot.parentElement.getBoundingClientRect();
    spot.style.transform = `translate(${e.clientX - g.left - 300}px, ${e.clientY - g.top - 300}px)`;
  });

  // The main button leans slightly toward the cursor; the mascot gets excited.
  const cta = $('#empty-add');
  cta.addEventListener('mousemove', (e) => {
    const r = cta.getBoundingClientRect();
    const x = (e.clientX - r.left - r.width / 2) * 0.18;
    const y = (e.clientY - r.top - r.height / 2) * 0.3;
    cta.style.transform = `translate(${x}px, ${y}px)`;
  });
  cta.addEventListener('mouseenter', () => mascot.excite(true));
  cta.addEventListener('mouseleave', () => {
    cta.style.transform = '';
    mascot.excite(false);
  });
}

/* ---------- shortcuts from the menu ---------- */
window.unify.onCmd((cmd, arg) => {
  const ids = config.services.map((s) => s.id);
  const idx = ids.indexOf(config.activeId);
  const st = views.get(config.activeId);
  switch (cmd) {
    case 'add': openModal(); break;
    case 'reload': if (st && st.wv) st.wv.reload(); break;
    case 'next': if (ids.length) setActive(ids[(idx + 1) % ids.length]); break;
    case 'prev': if (ids.length) setActive(ids[(idx - 1 + ids.length) % ids.length]); break;
    case 'goto': if (ids[arg]) setActive(ids[arg]); break;
    case 'dnd': toggleDnd(); break;
    case 'theme': toggleTheme(); break;
    case 'palette': togglePalette(); break;
    case 'login-item':
      config.openAtLogin = config.openAtLogin === false;
      persist();
      break;
    case 'zoom': zoomActive(arg); break;
    case 'hibernate-minutes':
      config.hibernateMinutes = arg;
      persist();
      hibernateTick();
      break;
    default: break;
  }
});

/* ---------- start ---------- */
(async function init() {
  $('#tb-logo').innerHTML = logoSVG('tb');
  localizeShortcuts();
  mountLiveLogo();
  drawAppIcon(256).then((icon) => { if (icon) window.unify.setAppIcon(icon); });

  const loaded = await window.unify.loadConfig();
  config = { services: [], activeId: null, dnd: false, hibernateMinutes: 10, theme: 'dark', ...loaded };
  let migrated = false;
  config.services.forEach((s) => {
    if (s.keepAwake === undefined && isMessenger(s.url)) {
      s.keepAwake = true;
      migrated = true;
    }
  });
  if (migrated) persist();
  applyTheme(config.theme);
  renderPresets();
  // On start only the active service and "always active" ones are loaded. The rest sleep.
  config.services.forEach(createView);
  config.services.filter((s) => s.keepAwake).forEach((s) => wake(s.id));
  renderSidebar();
  if (config.services.length) {
    setActive(getSvc(config.activeId) ? config.activeId : config.services[0].id);
  }
  renderWelcome();
  setInterval(hibernateTick, 30000);
}());
