// 🛡️ SecurityMm™︲logi – każdy rodzaj na swój kanał (tickety, transakcje, LC, finanse, bezpieczeństwo, kary, wiadomości, wejścia…)
// Wygląd jak reszta bota: mały nagłówek, wiersze w cytacie, awatar osoby po prawej, czas w stopce. Bez banera i bez zdań.
const { FileBuilder } = require('./lib.js');
const config = require('./config.js');
const ui = require('./style/ui.js');
const ids = require('./ids.js');

const KANAL = {
  ogolne: 'logGeneral', tickety: 'logTickets', transakcje: 'logDeals', lc: 'logLc', zaproszenia: 'logInvites', proofy: 'proofs', transkrypty: 'transcripts',
  finanse: 'logMoney', team: 'logTeam', bezpieczenstwo: 'logSecurity', kary: 'logPunish', wiadomosci: 'logMessages', wejscia: 'logMembers', serwer: 'logServer',
};
const MEDIA = /\.(png|jpe?g|gif|webp|mp4|mov|webm)$/i;
// emotka w nagłówku loga, którego tytułu nie ma w config.headerEmojis = emotka jego kanału
const EMOTKA = Object.fromEntries(config.categories.flatMap((c) => c.channels).map((k) => [k.key, k.emoji]));

// log(guild, 'tickety', 'Ticket Zamknięty', [linie], { user, files, color, rows, ping: { users, roles } })
async function log(guild, rodzaj, tytul, linie, { user, files = [], color, rows, ping } = {}) {
  try {
    const klucz = KANAL[rodzaj] || KANAL.ogolne;
    const id = guild && (ids.channelId(guild.id, klucz) || ids.channelId(guild.id, KANAL.ogolne));
    if (!id) return null;
    const ch = await guild.channels.fetch(id).catch(() => null);
    if (!ch?.isTextBased?.()) return null;
    const tresc = [].concat(linie).filter(Boolean).join('\n');
    const avatar = user?.displayAvatarURL?.({ size: 256 });
    // w ramkach (Components V2) plik widać tylko wtedy, gdy jest wpięty w wiadomość: zdjęcia i filmy → galeria, reszta → plik pod ramką
    const media = files.filter((f) => MEDIA.test(f.name));
    const p = ui.panel({
      title: tytul,
      zapas: EMOTKA[klucz],
      small: true,
      blocks: [avatar ? { text: tresc, thumbnail: avatar } : tresc, media.length ? { gallery: media.map((f) => `attachment://${f.name}`) } : null].filter(Boolean),
      after: files.filter((f) => !MEDIA.test(f.name)).map((f) => new FileBuilder().setURL(`attachment://${f.name}`)),
      rows: rows || [],
      footer: ui.ts(ui.now(), 'f'),
      color,
      ...(ping ? { top: [...(ping.roles || []).map((r) => `<@&${r}>`), ...(ping.users || []).map((u) => `<@${u}>`)].join(' '), mentions: ping } : {}),
    });
    p.files = [...(p.files || []), ...files];
    return await ch.send(p);
  } catch (e) {
    console.error(`⚠️ Log (${rodzaj}):`, e.message);
    return null;
  }
}

// skrót: wiersz o osobie „@x (`nick` » `123`)”
const kto = (user) => (user ? `<@${user.id}> (${ui.code(user.tag || user.username)} ${ui.e('strzalki')} ${ui.code(user.id)})` : '`—`');

module.exports = { log, kto, KANAL };
