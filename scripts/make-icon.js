// Renders logo.js to build/icon.png (512×512, transparent corners) for the installer.
// Run with: npm run icon
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');
const { logoSVG } = require('../src/renderer/logo.js');

const SIZE = 512;

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    width: SIZE,
    height: SIZE,
    frame: false,
    transparent: true,
    webPreferences: { offscreen: true },
  });
  const svg = logoSVG('icon').replace('<svg ', `<svg width="${SIZE}" height="${SIZE}" `);
  const html = `<!doctype html><html><body style="margin:0;background:transparent;overflow:hidden">${svg}</body></html>`;
  await win.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
  await new Promise((r) => setTimeout(r, 600));
  const img = (await win.webContents.capturePage()).resize({ width: SIZE, height: SIZE, quality: 'best' });

  const out = path.join(__dirname, '..', 'build', 'icon.png');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, img.toPNG());
  console.log(`icon written: ${out} (${img.getSize().width}x${img.getSize().height})`);
  app.quit();
});
