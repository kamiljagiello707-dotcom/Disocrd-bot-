// 🐒 JungleExchange︲szybki test składni wszystkich plików w src/ (npm run check)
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
// dwa moduły z tym samym początkiem ID przycisków = jeden z nich przestaje odpowiadać
const prefiksy = {};
for (const p of pliki.filter((x) => path.basename(path.dirname(x)) === 'modules')) {
  const prefiks = /\bprefix: '(\w+)'/.exec(fs.readFileSync(p, 'utf8'))?.[1];
  if (prefiks && prefiksy[prefiks]) {
    zle++;
    console.error(`❌ Ten sam prefix „${prefiks}”: ${prefiksy[prefiks]} i ${path.basename(p)}`);
  } else if (prefiks) prefiksy[prefiks] = path.basename(p);
}
console.log(zle ? `⚠️ Błędy w ${zle} z ${pliki.length} plików.` : `✅ Wszystkie pliki OK (${pliki.length}).`);
process.exit(zle ? 1 : 0);
