// 🔮 MisticCommunity ˈ logi na kanał logów (w tym samym stylu co panele, bez banera)
const ui = require('./style/ui.js');
const ids = require('./ids.js');

async function log(guild, tytul, linie, { files = [], extra = [] } = {}) {
  const id = ids.channelId('logs');
  if (!guild || !id) return null;
  const ch = await guild.channels.fetch(id).catch(() => null);
  if (!ch) return null;
  const p = ui.panel({ title: tytul, blocks: [[].concat(linie).join('\n'), `-# ${ui.e('time')} ${ui.sep()} ${ui.ts(ui.now(), 'f')}`], footer: 'Logi', extra });
  return ch.send({ ...p, files: [...p.files, ...files] }).catch((e) => console.error('⚠️ Log:', e.message));
}

module.exports = { log };
