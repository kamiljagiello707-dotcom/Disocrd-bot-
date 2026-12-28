// 🔮 Aurabot︲logi na #logi danego serwera (gdy funkcja Logi działa)
const serwery = require('./serwery.js');
const kanaly = require('./kanaly.js');
async function log(guild, tytul, wiersze, { user, ikona = 'info', plik, color } = {}) {
  const { g, ui } = await serwery.ctx(guild);
  const k = serwery.dziala(g, 'logi') && kanaly.kanal(guild, g, 'logi');
  if (!k) return null;
  const tresc = [ui.sekcja(ui.e(ikona), tytul), ...wiersze.filter(Boolean)].join('\n');
  return k.send(ui.panel({ title: 'Logi', blocks: [user ? { text: tresc, thumbnail: user.displayAvatarURL({ size: 128 }) } : tresc, ...(plik ? ['sep', { file: plik }] : [])], color })).catch(() => null);
}
const zKomendy = new Set(); // bany z /zbanuj mają już swój wpis z powodem, więc zdarzenie Discorda nie robi drugiego
module.exports = { log, zKomendy };
