// 🛡️ SecurityMm™︲logi – każdy rodzaj na swój kanał (tickety, transakcje, LC, finanse, bezpieczeństwo, kary, wiadomości, wejścia…)
// Wygląd jak reszta bota: mały nagłówek, na górze osoba z awatarem, niżej wiersze, czas w stopce. Bez banera i bez zdań.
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
    // osoba (wiersz z „kto”) stoi na górze obok awatara, a reszta niżej na całą szerokość – na telefonie nic się nie łamie
    const wiersze = [].concat(linie).filter(Boolean);
    const nr = user?.displayAvatarURL ? wiersze.findIndex((w) => w.includes(ui.code(user.id))) : -1;
    const osoba = nr < 0 ? null : { text: wiersze.splice(nr, 1)[0], thumbnail: user.displayAvatarURL({ size: 256 }) };
    // w ramkach (Components V2) plik widać tylko wtedy, gdy jest wpięty w wiadomość: zdjęcia i filmy → galeria, reszta → plik pod ramką
    const media = files.filter((f) => MEDIA.test(f.name));
    const p = ui.panel({
      title: tytul,
      zapas: EMOTKA[klucz],
      small: true,
      blocks: [osoba, wiersze.join('\n'), media.length ? { gallery: media.map((f) => `attachment://${f.name}`) } : null].filter(Boolean),
      after: files.filter((f) => !MEDIA.test(f.name)).map((f) => new FileBuilder().setURL(`attachment://${f.name}`)),
      rows: rows || [],
      footer: `${ui.ts(ui.now(), 'd')} ${ui.ts(ui.now(), 't')}`,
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

// osoba w logach: „@x”, a pod spodem TAG i ID (czytelne także wtedy, gdy ktoś wyjdzie już z serwera)
const kto = (user) => (user ? [`<@${user.id}>`, ui.row('TAG', ui.code(user.tag || user.username), ui.e('konto')), ui.row('ID', ui.code(user.id), ui.e('hashtag'))].join('\n') : ui.code('—'));

module.exports = { log, kto, KANAL };
