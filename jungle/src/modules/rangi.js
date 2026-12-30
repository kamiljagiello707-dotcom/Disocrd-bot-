// 🐒 JungleExchange︲RANGI SAME SIĘ UBIERAJĄ: serwer wbił 2. poziom boostów → rangi dostają ikonki zamiast emoji (a po stracie poziomu odwrotnie),
// ktoś pierwszy raz zboostował → ranga boosterów dostaje nazwę i ikonkę w naszym stylu. Wygląd rang: services/rangi.js.
const config = require('../config.js');
const state = require('../state.js');
const rangi = require('../services/rangi.js');

const POWOD = `${config.name} – wygląd rang`;
async function tick(guild) {
  const { roles, settings } = state.get(guild.id);
  if (!Object.keys(roles).length) return; // przed /setup
  const def = config.roles.find((r) => r.booster);
  const booster = def && rangi.boosterow(guild);
  const nowyBooster = booster && roles[def.key] !== booster.id;
  const tryb = rangi.tryb(guild);
  if (settings.roleMode === tryb && !nowyBooster) return;
  const ikony = rangi.zapis(guild.id);
  if (nowyBooster) {
    await state.ustaw(guild.id, 'roles', def.key, booster.id);
    await rangi.ubierz(guild, def, booster, ikony, { reason: POWOD });
  }
  if (settings.roleMode !== tryb)
    for (const d of config.roles) {
      const r = !d.raw && roles[d.key] && guild.roles.cache.get(roles[d.key]);
      if (r) await rangi.ubierz(guild, d, r, ikony, { reason: POWOD, tylkoSwoje: true });
    }
  await state.zapiszMapy(guild.id, { settings: { roleIcons: ikony, roleMode: tryb } });
}

module.exports = { name: 'rangi', tick };
