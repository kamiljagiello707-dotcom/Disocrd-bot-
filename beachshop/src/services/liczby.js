// 🌴 BeachShop︲ŻYWE LICZBY na panele: jak szybko odpisujemy, sprzedaż z dnia i miesiąca, najlepszy sprzedawca i bestsellery
const config = require('../config.js');
const ui = require('../style/ui.js');
const katalog = require('./katalog.js');
const { Ticket, Sale } = require('../db/models');

const BEZ_POSPIECHU = ['rekrutacja', 'wplata']; // podania i wpłaty czytamy na spokojnie – nie psują czasu odpowiedzi
const DZIEN = 24 * 60 * 60 * 1000;
const poczatekMiesiaca = () => ui.poczatekDnia(ui.naDate(`${ui.dzien().slice(0, 8)}01`));

// ta sama liczba potrzebna na kilku panelach naraz = jedno zapytanie do bazy na minutę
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

// zwykły czas do pierwszej odpowiedzi ekipy (środek z ostatnich 30 dni) → „4 min” albo null (za mało ticketów)
const odpisujemy = (guildId) =>
  naChwile(guildId, 'odpisujemy', async () => {
    const lista = await Ticket.find({ guildId, type: { $nin: BEZ_POSPIECHU }, firstStaffAt: { $ne: null }, createdAt: { $gte: new Date(Date.now() - 30 * DZIEN) } }, { createdAt: 1, firstStaffAt: 1 }).sort({ createdAt: -1 }).limit(200).lean();
    if (lista.length < config.stats.minReplies) return null;
    const czasy = lista.map((t) => t.firstStaffAt - t.createdAt).sort((a, b) => a - b);
    return ui.trwanie(czasy[Math.floor(czasy.length / 2)]);
  });
// sprzedaż od – do → { n, gr }
async function sprzedaz(guildId, od, doKiedy) {
  const [s] = await Sale.aggregate([{ $match: { guildId, createdAt: { $gte: od, ...(doKiedy ? { $lt: doKiedy } : {}) } } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }]);
  return { n: s?.n || 0, gr: s?.gr || 0 };
}
// sprzedawcy od największego obrotu → [{ _id, n, gr }]
const ranking = (guildId, od, doKiedy, limit = 10) =>
  Sale.aggregate([{ $match: { guildId, createdAt: { $gte: od, ...(doKiedy ? { $lt: doKiedy } : {}) } } }, { $group: { _id: '$sellerId', n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }, { $sort: { gr: -1, n: -1, _id: 1 } }, { $limit: limit }]);
const sprzedawcaMiesiaca = (guildId) => naChwile(guildId, 'sprzedawca', async () => (await ranking(guildId, poczatekMiesiaca(), null, 1))[0] || null);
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

module.exports = { DZIEN, poczatekMiesiaca, odpisujemy, sprzedaz, ranking, sprzedawcaMiesiaca, bestsellery, zapomnij };
