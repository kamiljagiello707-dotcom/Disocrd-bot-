// 📊 STATYSTYKI – liczniki dnia (wejścia, wyjścia, tickety, LC, obrót, reakcje, opinie),
// rekordy, raport co dzień o ustalonej godzinie + /staty na żywo
const config = require('../core/config');
const client = require('../core/client');
const { store } = require('../core/db');
const { panel, L, k } = require('../ui/panel');
const m = require('../core/miejsca');
const u = require('../core/util');

const db = store('statystyki', { dni: {}, rekordy: { lc: null, obrot: null }, ostatniRaport: null, ogloszonyRekord: null });

const PUSTY = { joins: 0, leaves: 0, tickets: 0, done: 0, lc: 0, obrot: 0, reakcje: 0, opinie: 0 };
const dnia = (d) => ({ ...PUSTY, ...(db.data.dni[d] || {}) });

function dodaj(klucz, n = 1) {
  const d = u.dzien();
  db.data.dni[d] = { ...dnia(d), [klucz]: Math.round((dnia(d)[klucz] + n) * 100) / 100 };
  db.save();
  if (klucz === 'lc') sprawdzRekordNaZywo().catch(() => {});
}

const godzinaTeraz = () => Number(new Date().toLocaleString('en-GB', { timeZone: config.tz, hour: '2-digit', hour12: false }));
// następny raport (UNIX) – najbliższa pełna godzina z config.stats.hour
function nastepnyRaport() {
  const h = Number(config.stats?.hour) || 0;
  for (let t = Math.ceil(Date.now() / 3600000) * 3600000; ; t += 3600000) {
    if (Number(new Date(t).toLocaleString('en-GB', { timeZone: config.tz, hour: '2-digit', hour12: false })) === h) return Math.floor(t / 1000);
  }
}

function karta(d, guild, { naZywo = false } = {}) {
  const s = dnia(d);
  const saldo = s.joins - s.leaves;
  const proc = s.tickets ? ((s.done / s.tickets) * 100).toFixed(2) : '0.00';
  const r = db.data.rekordy;
  return panel()
    .banner('stats')
    .header('Statystyki')
    .sep()
    .section(
      [L('arrow', `**Statystyki** są z __dnia__: ${k(u.dzienPL(d))}${naZywo ? ' • 🔴 __na żywo__' : ''}`), L('fire', 'Zobacz, **ile już razem** zrobiliśmy 💪 Liczby **nie kłamią**!')],
      guild?.iconURL?.({ size: 256, extension: 'png' }) || client.user?.displayAvatarURL?.({ size: 256, extension: 'png' }),
    )
    .sep()
    .q(
      L('user', `**${naZywo ? 'Dzisiaj' : 'Tego dnia'}** __wbiło__ do nas: ${k(`${s.joins} ${u.plural(s.joins, 'osoba', 'osoby', 'osób')}`)}`),
      L('user', `**Niestety**, postanowiło __wyjść__: ${k(`${s.leaves} ${u.plural(s.leaves, 'osoba', 'osoby', 'osób')}`)}`),
      L('users', `**Saldo** osób __wyniosło__: ${k(`${saldo > 0 ? '+' : ''}${saldo} ${u.plural(Math.abs(saldo), 'osoba', 'osoby', 'osób')}`)}`),
    )
    .sep()
    .q(
      L('ticket', `**Otworzyliście** __tego dnia__: ${k(`${s.tickets} ${u.plural(s.tickets, 'ticket', 'tickety', 'ticketów')}`)}`),
      L('check', `**Osiągnęliśmy** __dzięki wam__: ${k(`${s.lc} LC`)}`),
      L('pin', `**Współczynnik** realizacji __wyniósł__: ${k(`${proc}%`)}`),
      L('wallet', `**Łączny** dzienny __obrót__: ${k(u.money(s.obrot))}`),
      L('star', `**Zdobyliśmy** ${k(s.reakcje)} __nowych reakcji__ na ${k('LEGIT')}`),
      L('pencil', `**Wpadło** ${k(s.opinie)} __nowych opinii__`),
    )
    .sep()
    .q(
      L('trophy', `**Aktualny rekord** LC to: ${r.lc ? `${k(`${r.lc.v} Legit Checków`)} (z ${k(u.dzienPL(r.lc.d))})` : k('jeszcze brak')}`),
      L('trophy', `**Oraz rekord** wydanej __kaski__ to: ${r.obrot ? `${k(u.money(r.obrot.v))} (z ${k(u.dzienPL(r.obrot.d))})` : k('jeszcze brak')}`),
    )
    .sep()
    .q(L('calendar', `**Ostatnia** aktualizacja: <t:${u.now()}:R>`), L('clock', `**Następna** aktualizacja: <t:${nastepnyRaport()}:R>`))
    .foot('Statystyki');
}

// raport za wczoraj – o godzinie z config.stats.hour (sprawdzane co 30 s)
async function sprawdzRaport() {
  if (godzinaTeraz() !== (Number(config.stats?.hour) || 0)) return;
  const wczoraj = u.dzien(Date.now() - 3 * 3600000 - (godzinaTeraz() * 3600000));
  if (db.data.ostatniRaport === wczoraj) return;
  db.data.ostatniRaport = wczoraj;
  const s = dnia(wczoraj);
  const r = db.data.rekordy;
  if (s.lc && (!r.lc || s.lc > r.lc.v)) r.lc = { v: s.lc, d: wczoraj };
  if (s.obrot && (!r.obrot || s.obrot > r.obrot.v)) r.obrot = { v: s.obrot, d: wczoraj };
  // trzymamy 60 dni
  for (const d of Object.keys(db.data.dni).sort().slice(0, -60)) delete db.data.dni[d];
  db.save();
  for (const guild of client.guilds.cache.values()) {
    const ch = await m.kanal(guild, 'statystyki');
    if (ch) await ch.send(karta(wczoraj, guild).msg()).catch((e) => console.error('Raport statystyk:', e.message));
  }
  console.log(`📊 Raport statystyk za ${wczoraj} wysłany`);
}

// „NOWY REKORD!” – raz dziennie, gdy dzisiejsze LC przebiją rekord
async function sprawdzRekordNaZywo() {
  const d = u.dzien();
  const s = dnia(d);
  const r = db.data.rekordy.lc;
  if (!r || s.lc <= r.v || db.data.ogloszonyRekord === d) return;
  db.data.ogloszonyRekord = d;
  db.save();
  for (const guild of client.guilds.cache.values()) {
    const ch = (await m.kanal(guild, 'statystyki')) || (await m.kanal(guild, 'legit'));
    if (ch) {
      await ch
        .send(panel().header('Nowy rekord').sep().q(L('fire', `**NOWY REKORD!** 🔥 Dzisiaj zrobiliśmy już ${k(`${s.lc} LC`)} – **jesteście najlepsi**!`), L('trophy', `Poprzedni rekord: ${k(`${r.v} LC`)} (z ${k(u.dzienPL(r.d))})`)).foot('Statystyki').msg())
        .catch(() => {});
    }
  }
}

module.exports = {
  id: 'st',
  db,
  dodaj,
  dnia,
  karta,
  sprawdzRaport,
  commands: {
    staty: (i) => i.reply({ ...karta(u.dzien(), i.guild, { naZywo: true }).eph() }),
  },
};
