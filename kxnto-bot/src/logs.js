// 💙 kxnto™︲logi – każdy rodzaj na swój kanał (ogólne, wiadomości, tickety, LC, kary, zaproszenia, finanse, partnerstwa, proofy…)
// Wygląd jak reszta bota: mały nagłówek, wiersze w cytacie, awatar osoby po prawej, czas na dole, stopka. Bez banera.
const { FileBuilder } = require('./lib.js');
const ui = require('./style/ui.js');
const ids = require('./ids.js');

const KANAL = {
  ogolne: 'logGeneral', wiadomosci: 'logMessages', tickety: 'logTickets', lc: 'logLc', kary: 'logPunish', zaproszenia: 'logInvites', finanse: 'logMoney',
  wejscia: 'logMembers', serwer: 'logServer', partnerstwa: 'logPartners', team: 'logTeam',
  proofy: 'proofs', transkrypty: 'transcripts', rozliczenia: 'settleAcc', wyplaty: 'payouts', urlopy: 'vacations',
};
const STOPKA = {
  ogolne: 'Logi Ogólne', wiadomosci: 'Logi Wiadomości', tickety: 'Logi Ticketów', lc: 'Logi LC', kary: 'Logi Kar', zaproszenia: 'Logi Zaproszeń',
  finanse: 'Logi Finansów', wejscia: 'Logi Wejść', serwer: 'Logi Serwera', partnerstwa: 'Logi Partnerstw', team: 'Logi Zespołu',
  proofy: 'Proofy', transkrypty: 'Transkrypty', rozliczenia: 'Rozliczenia', wyplaty: 'Wypłaty', urlopy: 'Urlopy',
};

const MEDIA = /\.(png|jpe?g|gif|webp|mp4|mov|webm)$/i;

// log(guild, 'tickety', 'Ticket Zamknięty', [linie], { user, files, color, rows, footer })
// wygląd: mały nagłówek, same wiersze (zero zdań), awatar po prawej, czas w stopce
async function log(guild, rodzaj, tytul, linie, { user, files = [], color, rows, footer } = {}) {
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
      small: true,
      blocks: [avatar ? { text: tresc, thumbnail: avatar } : tresc, media.length ? { gallery: media.map((f) => `attachment://${f.name}`) } : null].filter(Boolean),
      after: files.filter((f) => !MEDIA.test(f.name)).map((f) => new FileBuilder().setURL(`attachment://${f.name}`)),
      rows: rows || [],
      footer: `${footer || STOPKA[rodzaj] || 'Logi'} • ${ui.ts(ui.now(), 'f')}`,
      color,
    });
    p.files = [...(p.files || []), ...files];
    return await ch.send(p);
  } catch (e) {
    console.error(`⚠️ Log (${rodzaj}):`, e.message);
    return null;
  }
}

// skrót: wiersz o osobie „@x (`nick` • `123`)”
const kto = (user) => (user ? `<@${user.id}> (${ui.code(user.tag || user.username)} ${ui.e('arrow')} ${ui.code(user.id)})` : '`—`');

module.exports = { log, kto, KANAL };
