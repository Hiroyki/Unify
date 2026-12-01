// Syntax-checks every app source file without launching Electron.
// Run with: npm run check
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const files = fs
  .readdirSync(root)
  .filter((f) => f.endsWith('.js'))
  .concat(fs.readdirSync(__dirname).map((f) => path.join('scripts', f)));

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
for (const required of [pkg.main, 'index.html', 'build/icon.png']) {
  if (!fs.existsSync(path.join(root, required))) {
    failed++;
    console.error(`FAIL  missing ${required}`);
  }
}

if (failed) {
  console.error(`\n${failed} problem(s) found.`);
  process.exit(1);
}
console.log(`\nAll ${files.length} files passed.`);
