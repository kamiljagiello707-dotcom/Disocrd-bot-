// 🍂 LeafCode︲RANGI: nazwa „ヽLεɑfCodε™ • Właściciel” z ikonką na końcu.
// Serwer z 2. poziomem boostów → ikonki z folderu ikony-rang/ (plik = klucz roli z configu). Niżej Discord nie pozwala na ikonki rang,
// więc na końcu nazwy stoi zwykłe emoji. Poziom wbity albo stracony → bot sam zamienia jedno na drugie (modules/rangi.js).
// Ikonki, którą ktoś ustawił ręcznie, bot nie rusza – podmienia tylko swoją, gdy zmieni się plik.
const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const { PermissionFlagsBits: P } = require('../lib.js');
const config = require('../config.js');
const state = require('../state.js');
const { roleName, oldRoleName } = require('../style/symbols.js');

const FOLDER = path.join(__dirname, '..', '..', 'ikony-rang');
const PLIKI = new Map(); // klucz roli → { dane, sha } (null = nie ma pliku)
function plik(klucz) {
  if (!PLIKI.has(klucz)) {
    const p = path.join(FOLDER, `${klucz}.png`);
    const dane = fs.existsSync(p) ? fs.readFileSync(p) : null;
    PLIKI.set(klucz, dane && { dane, sha: createHash('sha1').update(dane).digest('hex').slice(0, 12) });
  }
  return PLIKI.get(klucz);
}
const maIkony = (guild) => config.roleIcons !== false && Boolean(guild.features?.includes('ROLE_ICONS'));
const tryb = (guild) => (maIkony(guild) ? 'ikony' : 'emoji');
const nazwa = (guild, def) => roleName(def.name, maIkony(guild) && plik(def.key) ? '' : def.emoji, def.raw);
// wszystkie nazwy, po których bot pozna swoją rangę (z emoji i bez, poprzedni wygląd, goła nazwa)
const znane = (def) => [def.name, ...(def.old || [])].flatMap((n) => [roleName(n, def.emoji, def.raw), roleName(n, '', def.raw), oldRoleName(n, def.emoji), ...(config.oldRoleStyles || []).flatMap((styl) => [styl, `${styl} ${def.emoji}`].map((x) => x.replace('{name}', () => n))), n]);

// rangę boosterów robi sam Discord („Server Booster”): bot jej nie nada, ale może dać jej nazwę i ikonkę
const boosterow = (guild) => guild.roles.premiumSubscriberRole || null;
const wolno = (def, r) => (def.booster ? Boolean(r.guild.members.me?.permissions.has(P.ManageRoles) && r.guild.members.me.roles.highest.comparePositionTo(r) > 0) : r.editable);

// jaką ikonkę trzeba wgrać (null = żadnej: brak poziomu albo pliku, stoi już nasza albo ktoś dał swoją)
function ikona(guild, def, r, zapis) {
  const p = !def.raw && maIkony(guild) && plik(def.key);
  if (!p || r?.unicodeEmoji) return null;
  const nasza = zapis[def.key];
  return r?.icon && (r.icon !== nasza?.icon || nasza.sha === p.sha) ? null : p;
}
const zapamietaj = (zapis, def, p, r) => p && r?.icon && Object.assign(zapis, { [def.key]: { sha: p.sha, icon: r.icon } });
const zapis = (guildId) => ({ ...state.get(guildId).settings.roleIcons });

// nazwa i ikonka istniejącej rangi (jedno zapytanie do Discorda); tylkoSwoje = nazwy zmienionej ręcznie nie ruszamy
async function ubierz(guild, def, r, ikony, { reason, tylkoSwoje = false } = {}) {
  if (!wolno(def, r)) return false;
  const p = ikona(guild, def, r, ikony);
  const nowa = nazwa(guild, def);
  const zmiany = { ...(r.name !== nowa && (!tylkoSwoje || znane(def).includes(r.name)) ? { name: nowa } : {}), ...(p ? { icon: p.dane } : {}) };
  if (!Object.keys(zmiany).length) return true;
  // ikonka się nie wgrała (np. zły plik) → sama nazwa i tak się zmieni
  const po = await r.edit({ ...zmiany, reason }).catch((err) => {
    console.error(`⚠️ Ranga ${def.name}:`, err.message);
    return p && zmiany.name ? r.edit({ name: zmiany.name, reason }).catch(() => null) : null;
  });
  zapamietaj(ikony, def, p, po);
  return Boolean(po);
}

module.exports = { nazwa, znane, ikona, zapamietaj, zapis, ubierz, boosterow, tryb };
