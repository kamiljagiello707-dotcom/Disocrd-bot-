// ⚡ VoltCode ▸ logi na kanał logów (ten sam styl co panele, bez banera i logo)
const ui = require('./style/ui.js');
const ids = require('./ids.js');

async function log(guild, tytul, linie, { files = [], extra = [] } = {}) {
  const id = ids.channelId('logs');
  if (!guild || !id) return null;
  const ch = await guild.channels.fetch(id).catch(() => null);
  if (!ch) return null;
  const p = ui.panel({ title: tytul, section: 'Logi', blocks: [[].concat(linie).filter(Boolean).join('\n'), `-# ${ui.e('clock')} ${ui.ts(ui.now(), 'f')}`], footer: 'Logi', extra, thumb: false });
  return ch.send({ ...p, files: [...p.files, ...files] }).catch((e) => console.error('⚠️ Log:', e.message));
}

module.exports = { log };
