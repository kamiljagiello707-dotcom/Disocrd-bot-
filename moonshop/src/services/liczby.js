// 🌴 BeachShop︲LICZBY SKLEPU: sprzedaż z wybranego czasu, ranking sprzedawców i bestsellery
const ui = require('../style/ui.js');
const katalog = require('./katalog.js');
const { Ticket, Sale } = require('../db/models');

const DZIEN = 24 * 60 * 60 * 1000;
const poczatekMiesiaca = () => ui.poczatekDnia(ui.naDate(`${ui.dzien().slice(0, 8)}01`));

// ta sama liczba kilka razy pod rząd = jedno zapytanie do bazy na minutę
const pamiec = new Map(); // „serwer:co” → { do, wynik }
function naChwile(guildId, co, fn) {
  const klucz = `${guildId}:${co}`;
  const jest = pamiec.get(klucz);
  if (jest && jest.do > Date.now()) return jest.wynik;
  const wynik = fn();
  pamiec.set(klucz, { do: Date.now() + 60 * 1000, wynik });
  wynik.catch(() => pamiec.delete(klucz));
  return wynik;
}

// sprzedaż od – do → { n, gr }
async function sprzedaz(guildId, od, doKiedy) {
  const [s] = await Sale.aggregate([{ $match: { guildId, createdAt: { $gte: od, ...(doKiedy ? { $lt: doKiedy } : {}) } } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }]);
  return { n: s?.n || 0, gr: s?.gr || 0 };
}
// sprzedawcy od największego obrotu → [{ _id, n, gr }]
const ranking = (guildId, od, doKiedy, limit = 10) =>
  Sale.aggregate([{ $match: { guildId, createdAt: { $gte: od, ...(doKiedy ? { $lt: doKiedy } : {}) } } }, { $group: { _id: '$sellerId', n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }, { $sort: { gr: -1, n: -1, _id: 1 } }, { $limit: limit }]);
// najczęściej kupowane produkty z ostatnich 30 dni, które dalej są w ofercie → [{ p, n }]
const bestsellery = (guildId, ile = 5) =>
  naChwile(guildId, `bestsellery${ile}`, async () => {
    const lista = await Ticket.aggregate([
      { $match: { guildId, realizedAt: { $gte: new Date(Date.now() - 30 * DZIEN) }, refundedAt: null, 'order.itemKey': { $nin: ['', null] } } },
      { $group: { _id: '$order.itemKey', n: { $sum: '$order.qty' }, razy: { $sum: 1 } } },
      { $sort: { razy: -1, n: -1, _id: 1 } },
      { $limit: 25 },
    ]);
    const out = [];
    for (const x of lista) {
      const p = out.length < ile ? await katalog.produkt(guildId, x._id) : null;
      if (p) out.push({ p, n: x.n });
    }
    return out;
  });
const zapomnij = () => pamiec.clear(); // testy i zmiany, które mają być widoczne od razu

module.exports = { DZIEN, poczatekMiesiaca, sprzedaz, ranking, bestsellery, zapomnij };
