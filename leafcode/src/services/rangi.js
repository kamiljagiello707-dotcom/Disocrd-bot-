const fs = require('fs');
const path = require('path');
const { createHash } = require('crypto');
const { PermissionFlagsBits: P } = require('../lib.js');
const config = require('../config.js');
const state = require('../state.js');
const { roleName, oldRoleName } = require('../style/symbols.js');

const FOLDER = path.join(__dirname, '..', '..', 'ikony-rang');
const PLIKI = new Map();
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
const znane = (def) => [def.name, ...(def.old || [])].flatMap((n) => [roleName(n, def.emoji, def.raw), roleName(n, '', def.raw), oldRoleName(n, def.emoji), ...(config.oldRoleStyles || []).flatMap((styl) => [styl, `${styl} ${def.emoji}`].map((x) => x.replace('{name}', () => n))), n]);

const boosterow = (guild) => guild.roles.premiumSubscriberRole || null;
const wolno = (def, r) => (def.booster ? Boolean(r.guild.members.me?.permissions.has(P.ManageRoles) && r.guild.members.me.roles.highest.comparePositionTo(r) > 0) : r.editable);

function ikona(guild, def, r, zapis) {
  const p = !def.raw && maIkony(guild) && plik(def.key);
  if (!p || r?.unicodeEmoji) return null;
  const nasza = zapis[def.key];
  return r?.icon && (r.icon !== nasza?.icon || nasza.sha === p.sha) ? null : p;
}
const zapamietaj = (zapis, def, p, r) => p && r?.icon && Object.assign(zapis, { [def.key]: { sha: p.sha, icon: r.icon } });
const zapis = (guildId) => ({ ...state.get(guildId).settings.roleIcons });

async function ubierz(guild, def, r, ikony, { reason, tylkoSwoje = false } = {}) {
  if (!wolno(def, r)) return false;
  const p = ikona(guild, def, r, ikony);
  const nowa = nazwa(guild, def);
  const zmiany = { ...(r.name !== nowa && (!tylkoSwoje || znane(def).includes(r.name)) ? { name: nowa } : {}), ...(p ? { icon: p.dane } : {}) };
  if (!Object.keys(zmiany).length) return true;
  const po = await r.edit({ ...zmiany, reason }).catch((err) => {
    console.error(`⚠️ Ranga ${def.name}:`, err.message);
    return p && zmiany.name ? r.edit({ name: zmiany.name, reason }).catch(() => null) : null;
  });
  zapamietaj(ikony, def, p, po);
  return Boolean(po);
}

module.exports = { nazwa, znane, ikona, zapamietaj, zapis, ubierz, boosterow, tryb };
