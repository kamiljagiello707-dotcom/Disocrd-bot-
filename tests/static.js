const path = require('path');
const fs = require('fs');
const root = require('path').join(__dirname, '..');
process.chdir(root);
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []));
const files = walk(path.join(root, 'src')).filter((f) => !f.endsWith('index.js') || f.includes('models'));
let bad = 0;
for (const f of files) {
  try { require(f); } catch (e) { bad++; console.log('REQUIRE FAIL', f, e.message); }
}
const { loadCommands } = require(root + '/src/handlers/commandHandler');
const { loadComponents } = require(root + '/src/handlers/componentHandler');
const cmds = loadCommands();
let json = [];
for (const c of cmds.values()) {
  try { json.push(c.data.toJSON()); } catch (e) { bad++; console.log('CMD JSON FAIL', c.data.name, e.message); }
}
console.log('commands', cmds.size, json.map((j) => j.name).join(' '));
const comps = loadComponents();
console.log('buttons', [...comps.buttons.keys()].join(','));
console.log('selects', [...comps.selectMenus.keys()].join(','));
console.log('modals', [...comps.modals.keys()].join(','));
// customId literals in source
const ids = new Set();
for (const f of walk(path.join(root, 'src'))) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/['`]([a-z]{2,3}):([a-zA-Z]+)(?::|['`$])/g)) ids.add(`${m[1]}:${m[2]}|${path.relative(root, f)}`);
}
// check each prefix exists in some map
for (const x of [...ids].sort()) {
  const [id, file] = x.split('|');
  const [p] = id.split(':');
  const where = [comps.buttons.has(p) && 'B', comps.selectMenus.has(p) && 'S', comps.modals.has(p) && 'M'].filter(Boolean).join('');
  if (!where) { bad++; console.log('NO HANDLER PREFIX', id, file); }
}
console.log('ids', ids.size, 'bad', bad);
process.exit(bad ? 1 : 0);
