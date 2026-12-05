// 🌿 JungleExchange ˈ szybki test składni wszystkich plików w src/ (npm run check)
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const pliki = [];
(function zbierz(dir) {
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, f.name);
    if (f.isDirectory()) zbierz(p);
    else if (f.name.endsWith('.js')) pliki.push(p);
  }
})(path.join(__dirname, '..', 'src'));

let zle = 0;
for (const p of pliki) {
  try {
    execFileSync(process.execPath, ['--check', p], { stdio: 'pipe' });
  } catch (e) {
    zle++;
    console.error(`❌ ${path.relative(process.cwd(), p)}\n${e.stderr}`);
  }
}
console.log(zle ? `⚠️ Błędy w ${zle} z ${pliki.length} plików.` : `✅ Wszystkie pliki OK (${pliki.length}).`);
process.exit(zle ? 1 : 0);
