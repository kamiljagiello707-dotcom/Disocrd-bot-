// 🏴‍☠️ PiratShop︲logi na kanał logów (w tym samym stylu co panele, bez banera)
const ui = require('./style/ui.js');
const ids = require('./ids.js');

async function log(guild, tytul, linie) {
  const id = guild && ids.channelId(guild.id, 'logs');
  if (!id) return null;
  const ch = await guild.channels.fetch(id).catch(() => null);
  if (!ch) return null;
  const p = ui.panel({ title: tytul, blocks: [[].concat(linie).filter(Boolean).join('\n'), `-# ${ui.e('time')} ${ui.sep()} ${ui.ts(ui.now(), 'f')}`], footer: 'Logi' });
  return ch.send(p).catch((e) => console.error('⚠️ Log:', e.message));
}

module.exports = { log };
