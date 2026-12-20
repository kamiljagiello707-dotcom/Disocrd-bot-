// 🐼 PandaShop︲logi – każdy rodzaj na swój kanał (ogólne, wiadomości, tickety, LC, kary, zaproszenia, finanse, zmiany, proofy, drop…)
// Wygląd jak reszta bota: mały nagłówek, wiersze w cytacie, awatar osoby po prawej, czas na dole, stopka. Bez banera.
const ui = require('./style/ui.js');
const ids = require('./ids.js');

const KANAL = {
  ogolne: 'logGeneral', wiadomosci: 'logMessages', tickety: 'logTickets', lc: 'logLc', kary: 'logPunish', zaproszenia: 'logInvites', finanse: 'logMoney',
  wejscia: 'logMembers', serwer: 'logServer', zarobki: 'logSellers', sprzedawcy: 'logSellers', team: 'logTeam',
  zmiany: 'changes', proofy: 'proofs', drop: 'dropStats', transkrypty: 'transcripts', rozliczenia: 'settleAcc',
};
const STOPKA = {
  ogolne: 'Logi Ogólne', wiadomosci: 'Logi Wiadomości', tickety: 'Logi Ticketów', lc: 'Logi LC', kary: 'Logi Kar', zaproszenia: 'Logi Zaproszeń',
  finanse: 'Logi Finansów', wejscia: 'Logi Wejść', serwer: 'Logi Serwera', zarobki: 'Logi Sprzedawcy', sprzedawcy: 'Logi Sprzedawcy', team: 'Logi Teamu',
  zmiany: 'Zmiany', proofy: 'Proofy', drop: 'Drop Staty', transkrypty: 'Transkrypty', rozliczenia: 'Rozliczenia',
};

// log(guild, 'tickety', 'Ticket Zamknięty', [linie], { user, files, color, rows, footer })
// wygląd jak BearShop: mały nagłówek, same wiersze (zero zdań), awatar po prawej, czas w stopce
async function log(guild, rodzaj, tytul, linie, { user, files = [], color, rows, footer } = {}) {
  try {
    const klucz = KANAL[rodzaj] || KANAL.ogolne;
    const id = guild && (ids.channelId(guild.id, klucz) || ids.channelId(guild.id, KANAL.ogolne));
    if (!id) return null;
    const ch = await guild.channels.fetch(id).catch(() => null);
    if (!ch?.isTextBased?.()) return null;
    const tresc = [].concat(linie).filter(Boolean).join('\n');
    const avatar = user?.displayAvatarURL?.({ size: 256 });
    const p = ui.panel({
      title: tytul,
      small: true,
      blocks: [avatar ? { text: tresc, thumbnail: avatar } : tresc],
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
