const ui = require('./style/ui.js');
const ids = require('./ids.js');

const KANAL = {
  tickety: 'logTickets', zamowienia: 'trOrder', lc: 'logLc', proofy: 'proofs', transkrypty: 'transcripts', finanse: 'logMoney', team: 'logTeam', ochrona: 'logGuard', kary: 'logPunish', wiadomosci: 'logMessages', wejscia: 'logMembers', serwer: 'logServer',
};
const MEDIA = /\.(png|jpe?g|gif|webp|mp4|mov|webm)$/i;

async function log(guild, rodzaj, tytul, linie, { user, files = [], color, rows, top, mentions } = {}) {
  try {
    const klucz = KANAL[rodzaj] || KANAL.serwer;
    const id = guild && (ids.channelId(guild.id, klucz) || ids.channelId(guild.id, KANAL.serwer));
    if (!id) return null;
    const ch = await guild.channels.fetch(id).catch(() => null);
    if (!ch?.isTextBased?.()) return null;
    const wiersze = [].concat(linie).filter(Boolean);
    const nr = user?.displayAvatarURL ? wiersze.findIndex((w) => w.includes(ui.code(user.id))) : -1;
    const osoba = nr < 0 ? null : { text: wiersze.splice(nr, 1)[0], thumbnail: user.displayAvatarURL({ size: 256 }) };
    const media = files.filter((f) => MEDIA.test(f.name));
    const p = ui.panel({
      title: tytul,
      blocks: [osoba, wiersze.join('\n'), media.length ? { gallery: media.map((f) => `attachment://${f.name}`) } : null, ...files.filter((f) => !MEDIA.test(f.name)).map((file) => ({ file }))].filter(Boolean),
      rows: rows || [],
      footer: `${ui.ts(ui.now(), 'd')} ${ui.ts(ui.now(), 't')}`,
      color,
      top: top || undefined,
      mentions,
    });
    p.files = [...p.files, ...media];
    return await ch.send(p);
  } catch (e) {
    console.error(`⚠️ Log (${rodzaj}):`, e.message);
    return null;
  }
}

const kto = (user) => (user ? [`<@${user.id}>`, ui.row('TAG', ui.code(user.tag || user.username), ui.e('konto')), ui.row('ID', ui.code(user.id), ui.e('hashtag'))].join('\n') : ui.code('—'));

module.exports = { log, kto, KANAL };
