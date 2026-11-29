// Rozdziela przyciski / menu / formularze / komendy do systemów.
// customId ma postać „system:akcja:argumenty”, np. „tk:close” albo „kt:buy:12”.
const komendy = new Map();
const autouzupelnianie = new Map();
const mapa = { button: new Map(), select: new Map(), modal: new Map() };
const systemy = [];

function register(sys) {
  systemy.push(sys);
  for (const [name, fn] of Object.entries(sys.commands || {})) komendy.set(name, fn);
  for (const [name, fn] of Object.entries(sys.autocomplete || {})) autouzupelnianie.set(name, fn);
  for (const type of Object.keys(mapa)) {
    for (const [action, fn] of Object.entries(sys[`${type}s`] || {})) mapa[type].set(`${sys.id}:${action}`, fn);
  }
}

const typeOf = (i) => (i.isButton() ? 'button' : i.isAnySelectMenu() ? 'select' : i.isModalSubmit() ? 'modal' : null);

async function handle(i) {
  if (i.isAutocomplete()) {
    const fn = autouzupelnianie.get(i.commandName);
    if (fn) await Promise.resolve(fn(i)).catch(() => i.respond([]).catch(() => {}));
    return;
  }
  // komendy slash i z menu „Aplikacje” (prawy klik na osobę)
  if (i.isChatInputCommand() || i.isContextMenuCommand?.()) {
    if (!i.inGuild()) return null;
    const fn = komendy.get(i.commandName);
    return fn ? fn(i) : null;
  }
  const type = typeOf(i);
  if (!type) return null;
  const [sid, action, ...args] = String(i.customId || '').split(':');
  const fn = mapa[type].get(`${sid}:${action}`);
  if (!fn) return null;
  if (!i.inGuild() && !fn.dm) return null; // w PV działają tylko oznaczone akcje
  return fn(i, ...args);
}

module.exports = { register, handle, systemy };
