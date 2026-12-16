// node --check na całym src/ (i test/)
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const pliki = [];
const zbierz = (d) => {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) zbierz(p);
    else if (p.endsWith('.js')) pliki.push(p);
  }
};
for (const d of ['src', 'test', 'scripts']) if (fs.existsSync(path.join(__dirname, '..', d))) zbierz(path.join(__dirname, '..', d));
let bledy = 0;
for (const p of pliki) {
  try {
    execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' });
  } catch (err) {
    bledy++;
    console.error(`✗ ${path.relative(process.cwd(), p)}\n${err.stderr}`);
  }
}
console.log(bledy ? `✗ błędy składni: ${bledy}` : `✓ składnia OK (${pliki.length} plików)`);
process.exit(bledy ? 1 : 0);
