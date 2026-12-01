// Renders logo.js to the app icons:
//   build/icon.png      512×512, full-bleed tile (Windows installer, Linux)
//   build/icon-mac.png  1024×1024 on Apple's icon grid: an 824px tile centred with
//                       room for the soft drop shadow, so it sits at the same size as
//                       other apps in the Dock (a full-bleed tile looks oversized there).
// Run with: npm run icon
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { logoSVG } = require('../src/renderer/logo.js');

const buildDir = path.join(__dirname, '..', 'build');

// Each icon closes its window when done; don't let that quit the app before the next one.
app.on('window-all-closed', () => {});

async function render(size, body, file) {
  const win = new BrowserWindow({
    show: false,
    width: size,
    height: size,
    frame: false,
    transparent: true,
    webPreferences: { offscreen: true },
  });
  const html = `<!doctype html><html><body style="margin:0;width:${size}px;height:${size}px;background:transparent;overflow:hidden">${body}</body></html>`;
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  await new Promise((r) => setTimeout(r, 600));
  const img = (await win.webContents.capturePage()).resize({ width: size, height: size, quality: 'best' });
  win.destroy();
  const out = path.join(buildDir, file);
  fs.writeFileSync(out, img.toPNG());
  console.log(`icon written: ${out} (${img.getSize().width}x${img.getSize().height})`);
}

app.whenReady().then(async () => {
  fs.mkdirSync(buildDir, { recursive: true });

  const SIZE = 512;
  await render(SIZE, logoSVG('icon').replace('<svg ', `<svg width="${SIZE}" height="${SIZE}" `), 'icon.png');

  // Apple macOS icon grid: 1024 canvas, 824 tile, 100px margin (shadow falls in it).
  const MAC = 1024;
  const TILE = 824;
  const pad = (MAC - TILE) / 2;
  const tile = logoSVG('mac').replace('<svg ',
    `<svg width="${TILE}" height="${TILE}" style="position:absolute;left:${pad}px;top:${pad}px;filter:drop-shadow(0 10px 14px rgba(0,0,0,.28))" `);
  await render(MAC, tile, 'icon-mac.png');

  app.quit();
});
