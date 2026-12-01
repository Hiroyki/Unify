// Syntax-checks every app source file without launching Electron.
// Run with: npm run check
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
// App sources under src/ (bundled third-party extensions excluded) plus scripts/.
const jsIn = (dir) => fs.readdirSync(path.join(root, dir)).filter((f) => f.endsWith('.js')).map((f) => path.join(dir, f));
const files = [...jsIn(path.join('src', 'main')), ...jsIn(path.join('src', 'renderer')), ...jsIn('scripts')];

let failed = 0;
for (const file of files) {
  try {
    execFileSync(process.execPath, ['--check', path.join(root, file)], { stdio: 'pipe' });
    console.log(`ok    ${file}`);
  } catch (err) {
    failed++;
    console.error(`FAIL  ${file}\n${err.stderr}`);
  }
}

const pkg = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
for (const required of [pkg.main, 'src/renderer/index.html', 'src/extensions/waincognito/manifest.json', 'build/icon.png']) {
  if (!fs.existsSync(path.join(root, required))) {
    failed++;
    console.error(`FAIL  missing ${required}`);
  }
}

// Release links are versioned because GitHub's latest-download URL still needs the
// exact asset name. Catch stale buttons before publishing an installer.
const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
const installer = `Unify-Setup-${pkg.version}.exe`;
if (!readme.includes(installer) || /Unify-Setup-(?!\$\{version\})\d+\.\d+\.\d+\.exe/g.test(readme.replaceAll(installer, ''))) {
  failed++;
  console.error(`FAIL  README installer links must all use ${installer}`);
}

if (failed) {
  console.error(`\n${failed} problem(s) found.`);
  process.exit(1);
}
console.log(`\nAll ${files.length} files passed.`);
