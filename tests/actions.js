const path = require('path'), fs = require('fs');
const root = require('path').join(__dirname, '..');
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
const handlerFiles = {};
for (const dir of ['buttons', 'selectMenus', 'modals']) for (const f of walk(path.join(root, 'src', dir))) {
  const h = require(f);
  for (const p of [].concat(h.prefix)) (handlerFiles[p] ||= []).push(fs.readFileSync(f, 'utf8'));
}
const seen = new Set();
let unhandled = 0;
for (const f of walk(path.join(root, 'src'))) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/['`]([a-z]{2,3}):([a-zA-Z]+)(?::|['`$])/g)) {
    const key = `${m[1]}:${m[2]}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const hs = handlerFiles[m[1]] || [];
    const ok = hs.some((s) => new RegExp(`['"\`]${m[2]}['"\`]`).test(s));
    if (!ok) { unhandled++; console.log('UNHANDLED ACTION?', key, path.relative(root, f)); }
  }
}
console.log('checked', seen.size, 'unhandled', unhandled);
process.exit(unhandled ? 1 : 0);
