'use strict';
// Ctrl+K command palette, Spotlight-style: jump to a service, add a preset, or run an action.
// Uses globals from renderer.js (config, views, setActive, makeIcon, PRESETS, ...).

const GLYPH = {
  theme: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.2A8 8 0 0 1 9.8 4a8 8 0 1 0 10.2 10.2z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg>',
  reload: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 5v6h-6"/></svg>',
  mute: '<svg viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4z"/><path d="m22 9-6 6M16 9l6 6"/></svg>',
  sleep: '<svg viewBox="0 0 24 24"><path d="M4 6h6l-6 8h6M14 4h6l-6 8h6"/></svg>',
  chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
};

let palItems = [];
let palIndex = 0;

function paletteCommands() {
  const items = [];
  const cur = getSvc(config.activeId);

  config.services.forEach((s, i) => items.push({
    group: 'Services', title: s.name, sub: i < 9 ? kb(`Ctrl+${i + 1}`) : '',
    icon: () => makeIcon(s.name, s.color, s.icon), run: () => setActive(s.id),
  }));

  const act = (title, sub, glyph, run) => items.push({ group: 'Actions', title, sub, glyph, run });
  act(config.theme === 'dark' ? 'Switch to White Mode' : 'Switch to Black Mode', kb('Ctrl+Shift+L'), 'theme', () => toggleTheme());
  act(config.dnd ? 'Turn Off Do Not Disturb' : 'Turn On Do Not Disturb', kb('Ctrl+Shift+M'), 'moon', toggleDnd);
  act('Add Custom Service…', kb('Ctrl+N'), 'plus', () => openModal());
  if (cur) {
    act(`Reload ${cur.name}`, kb('Ctrl+R'), 'reload', () => { const st = views.get(cur.id); if (st && st.wv) st.wv.reload(); });
    act(cur.muted ? `Unmute ${cur.name}` : `Mute ${cur.name}`, '', 'mute', () => toggleMute(cur.id));
  }
  if (config.services.length > 1) {
    act('Put Idle Services to Sleep', '', 'sleep', () => config.services.forEach((s) => {
      if (s.id !== config.activeId && !s.keepAwake) hibernate(s.id);
    }));
  }
  act('Memory Usage…', kb('Ctrl+Shift+U'), 'chart', () => window.unify.ramReport());

  PRESETS.forEach((p) => items.push({
    group: 'Add', title: `Add ${p.name}`, sub: p.cat, key: p.name,
    icon: () => makeIcon(p.name, p.color, faviconOf(p)), run: () => addPresetFrom(p, null),
  }));
  return items;
}

// Simple ranking: prefix of a word > substring > letters in order. 0 = no match.
function scoreMatch(text, q) {
  const t = text.toLowerCase();
  if (t.startsWith(q)) return 4;
  if (t.split(/\s+/).some((w) => w.startsWith(q))) return 3;
  if (t.includes(q)) return 2;
  let i = 0;
  for (const ch of t) if (ch === q[i]) i += 1;
  return i === q.length ? 1 : 0;
}

function highlight(el, text, q) {
  const at = q ? text.toLowerCase().indexOf(q) : -1;
  if (at < 0) { el.textContent = text; return; }
  const mark = document.createElement('mark');
  mark.textContent = text.slice(at, at + q.length);
  el.append(text.slice(0, at), mark, text.slice(at + q.length));
}

function renderPalette() {
  const q = $('#pal-input').value.trim().toLowerCase();
  const order = { Services: 0, Actions: 1, Add: 2 };
  let list = paletteCommands();
  if (q) {
    list = list
      .map((it) => ({ it, s: Math.max(scoreMatch(it.title, q), it.key ? scoreMatch(it.key, q) : 0) }))
      .filter((x) => x.s > 0)
      .sort((a, b) => order[a.it.group] - order[b.it.group] || b.s - a.s)
      .map((x) => x.it);
  } else {
    list = list.filter((it) => it.group !== 'Add'); // adding shows up once you type
  }
  palItems = list.slice(0, 60);
  palIndex = 0;

  const box = $('#pal-list');
  box.textContent = '';
  if (!palItems.length) {
    const empty = document.createElement('div');
    empty.className = 'pal-empty';
    empty.textContent = 'Nothing found.';
    box.append(empty);
    return;
  }
  let group = '';
  palItems.forEach((it, i) => {
    if (it.group !== group) {
      group = it.group;
      const h = document.createElement('div');
      h.className = 'pal-group';
      h.textContent = group;
      box.append(h);
    }
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'pal-item';
    row.style.setProperty('--i', Math.min(i, 20));
    row.setAttribute('role', 'option');
    if (it.icon) row.append(it.icon());
    else {
      const g = document.createElement('span');
      g.className = 'pal-glyph';
      g.innerHTML = GLYPH[it.glyph] || '';
      row.append(g);
    }
    const title = document.createElement('span');
    title.className = 'pal-title';
    highlight(title, it.title, q);
    const sub = document.createElement('span');
    sub.className = 'pal-sub';
    sub.textContent = it.sub || '';
    row.append(title, sub);
    row.addEventListener('mousemove', () => { if (palIndex !== i) { palIndex = i; markPalette(); } });
    row.addEventListener('click', () => runPalette(i));
    box.append(row);
  });
  markPalette();
}

function markPalette() {
  const rows = document.querySelectorAll('.pal-item');
  rows.forEach((r, i) => r.classList.toggle('on', i === palIndex));
  const on = rows[palIndex];
  if (on) on.scrollIntoView({ block: 'nearest' });
}

function runPalette(i) {
  const it = palItems[i];
  closePalette();
  if (it) it.run();
}

function openPalette() {
  if (!$('#modal').classList.contains('hidden')) return;
  $('#pal-input').value = '';
  $('#palette').classList.remove('hidden');
  renderPalette();
  $('#pal-input').focus();
}

function closePalette() {
  if ($('#palette').classList.contains('hidden')) return;
  $('#palette').classList.add('hidden');
  const st = views.get(config.activeId);
  if (st && st.wv) st.wv.focus();
}

function togglePalette() {
  if ($('#palette').classList.contains('hidden')) openPalette();
  else closePalette();
}

$('#pal-input').addEventListener('input', renderPalette);
$('#pal-input').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (!palItems.length) return;
    palIndex = (palIndex + (e.key === 'ArrowDown' ? 1 : -1) + palItems.length) % palItems.length;
    markPalette();
  } else if (e.key === 'Enter') {
    e.preventDefault();
    runPalette(palIndex);
  } else if (e.key === 'Escape') {
    e.preventDefault();
    closePalette();
  }
});
$('#palette').addEventListener('mousedown', (e) => { if (e.target.id === 'palette') closePalette(); });
