// 🏴‍☠️ PiratShop︲logika klientów i zamówień – JEDYNE miejsce, które zmienia dane w MongoDB.
// Panele tylko wołają te funkcje. Kwoty zawsze w groszach (liczby całkowite).
//
// Spójność danych:
//  • nowy zakup     → zamówienie + $inc na kliencie (atomowo, dwa zakupy naraz niczego nie zgubią)
//  • anulowanie     → zmiana statusu tylko z „zrealizowane” (drugi klik nic nie zrobi) + przeliczenie klienta
//  • przeniesienie  → klucz „zużywa się” atomowo (działa raz), zamówienia zmieniają właściciela, obaj przeliczeni
//  • przelicz()     → liczy klienta od zera z kolekcji orders (źródło prawdy)
const crypto = require('crypto');
const config = require('../config.js');
const { Customer, Order, Counter } = require('../db/models');
const { NICK_MC } = require('../db/models/wspolne.js');

const K = () => config.klienci || {};
const ZREAL = 'zrealizowane';

// ───────────── kwoty ─────────────
// „19,99” / „19.99 zł” / „1 000” → 1999 / 1999 / 100000 (grosze); null = zły format
function grosze(tekst) {
  const s = String(tekst ?? '')
    .toLowerCase()
    .replace(/\s|zł|zl|pln/g, '')
    .replace(',', '.');
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(s)) return null;
  const [zl, gr = ''] = s.split('.');
  const wynik = Number(zl) * 100 + Number(gr.padEnd(2, '0'));
  if (!Number.isSafeInteger(wynik) || wynik <= 0 || wynik > (K().maxKwota || 100000) * 100) return null;
  return wynik;
}

// ───────────── nick MC ─────────────
const poprawnyNick = (nick) => NICK_MC.test(String(nick ?? '').trim());

// ───────────── klient ─────────────
const klient = (guildId, userId) => Customer.findOne({ guildId, userId }).lean();

// liczy klienta od nowa z zamówień (źródło prawdy) – po anulowaniu i przeniesieniu
async function przelicz(guildId, userId) {
  const [w] = await Order.aggregate([
    { $match: { guildId, userId, status: ZREAL } },
    { $group: { _id: null, spent: { $sum: '$amount' }, orders: { $sum: 1 }, first: { $min: '$createdAt' }, last: { $max: '$createdAt' } } },
  ]);
  const update = w
    ? { $set: { spent: w.spent, orders: w.orders, firstOrderAt: w.first, lastOrderAt: w.last } }
    : { $set: { spent: 0, orders: 0 }, $unset: { firstOrderAt: '', lastOrderAt: '' } };
  return Customer.findOneAndUpdate({ guildId, userId }, update, { new: true, lean: true });
}

// ───────────── zamówienia ─────────────
const kodZamowienia = (n) => `PS-${String(n).padStart(4, '0')}`;
const normalizujKod = (s) => {
  const t = String(s ?? '').trim().toUpperCase().replace(/\s/g, '');
  if (/^\d{1,9}$/.test(t)) return kodZamowienia(Number(t));
  const m = /^PS-?(\d{1,9})$/.exec(t);
  return m ? kodZamowienia(Number(m[1])) : null;
};

async function dodajZakup({ guildId, userId, amount, server, product, nickMc, createdBy, source = 'panel' }) {
  if (!Number.isInteger(amount) || amount <= 0) throw Object.assign(new Error('Zła kwota'), { code: 'KWOTA' });
  const nick = nickMc && String(nickMc).trim() ? String(nickMc).trim() : null;
  if (nick && !poprawnyNick(nick)) throw Object.assign(new Error('Zły nick MC'), { code: 'NICK' });
  const nr = await Counter.nastepny(`${guildId}:orders`);
  const order = await Order.create({ guildId, code: kodZamowienia(nr), userId, server, product, amount, nickMc: nick, source, createdBy });
  const teraz = order.createdAt;
  const przed = await Customer.findOneAndUpdate(
    { guildId, userId },
    { $inc: { spent: amount, orders: 1 }, $min: { firstOrderAt: teraz }, $max: { lastOrderAt: teraz } },
    { upsert: true, new: false, lean: true, setDefaultsOnInsert: true, runValidators: true },
  );
  // nick z zamówienia trafia do profilu, jeśli klient jeszcze go nie podpiął
  if (nick) await Customer.updateOne({ guildId, userId, nickMc: null }, { $set: { nickMc: nick } });
  const po = await klient(guildId, userId);
  return { order: order.toObject(), przed: przed || { spent: 0, orders: 0 }, klient: po };
}

async function anulujZakup({ guildId, code, cancelledBy }) {
  const kod = normalizujKod(code);
  if (!kod) return null;
  const order = await Order.findOneAndUpdate(
    { guildId, code: kod, status: ZREAL }, // tylko zrealizowane – drugie anulowanie nic nie zrobi
    { $set: { status: 'anulowane', cancelledBy, cancelledAt: new Date() } },
    { new: true, lean: true },
  );
  if (!order) return null;
  const k = await przelicz(guildId, order.userId);
  return { order, klient: k };
}

const ostatnieZamowienia = (guildId, userId, n = 5) => Order.find({ guildId, userId }).sort({ createdAt: -1 }).limit(n).lean();

// ───────────── widoki ─────────────
async function ulubionySerwer(guildId, userId) {
  const [w] = await Order.aggregate([
    { $match: { guildId, userId, status: ZREAL } },
    { $group: { _id: '$server', n: { $sum: 1 }, last: { $max: '$createdAt' } } },
    { $sort: { n: -1, last: -1 } },
    { $limit: 1 },
  ]);
  return w ? { server: w._id, n: w.n } : null;
}

// miejsce w topce (1 = najlepszy); null = jeszcze nic nie kupił
async function miejsce(guildId, spent) {
  if (!spent || spent <= 0) return null;
  return (await Customer.countDocuments({ guildId, spent: { $gt: spent } })) + 1;
}

async function profil(guildId, userId) {
  const k = (await klient(guildId, userId)) || { spent: 0, orders: 0, nickMc: null };
  const [ulub, msc] = await Promise.all([ulubionySerwer(guildId, userId), miejsce(guildId, k.spent)]);
  return { ...k, ulubiony: ulub, miejsce: msc };
}

async function historia(guildId, userId, strona = 0) {
  const naStrone = K().naStrone || 5;
  const filtr = { guildId, userId, status: ZREAL };
  const lacznie = await Order.countDocuments(filtr);
  const stron = Math.max(1, Math.ceil(lacznie / naStrone));
  const s = Math.max(0, Math.min(Number(strona) || 0, stron - 1));
  const lista = await Order.find(filtr)
    .sort({ createdAt: -1, _id: -1 })
    .skip(s * naStrone)
    .limit(naStrone)
    .lean();
  return { lista, strona: s, stron, lacznie, naStrone };
}

const topka = (guildId, n = K().topka || 10) =>
  Customer.find({ guildId, spent: { $gt: 0 } })
    .sort({ spent: -1, firstOrderAt: 1 })
    .limit(n)
    .lean();

async function ustawNick(guildId, userId, nick) {
  const n = String(nick ?? '').trim();
  if (!poprawnyNick(n)) return null;
  return Customer.findOneAndUpdate({ guildId, userId }, { $set: { nickMc: n } }, { upsert: true, new: true, lean: true, setDefaultsOnInsert: true, runValidators: true });
}

// ───────────── przenoszenie danych (klucz) ─────────────
// Klucz: 16 znaków bez mylących liter (0/O, 1/I/L) w grupach po 4 = ~80 bitów losowości.
// W bazie zostaje tylko SHA-256 klucza – sam klucz widzi wyłącznie klient (raz, w prywatnej wiadomości).
const ALFABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const hashKlucza = (klucz) => crypto.createHash('sha256').update(String(klucz).toUpperCase().replace(/[^A-Z0-9]/g, '')).digest('hex');
function nowyKlucz() {
  const bajty = crypto.randomBytes(16);
  const znaki = [...bajty].map((b) => ALFABET[b % ALFABET.length]).join('');
  return znaki.match(/.{4}/g).join('-');
}

async function generujKlucz(guildId, userId) {
  const k = await klient(guildId, userId);
  if (!k || k.orders <= 0) return { blad: 'pusto' };
  const klucz = nowyKlucz();
  const expiresAt = new Date(Date.now() + (K().kluczGodz || 24) * 3600 * 1000);
  await Customer.updateOne({ guildId, userId }, { $set: { transfer: { hash: hashKlucza(klucz), expiresAt } } }, { runValidators: true });
  return { klucz, expiresAt };
}

async function usunKlucz(guildId, userId) {
  const r = await Customer.updateOne({ guildId, userId, transfer: { $ne: null } }, { $set: { transfer: null } });
  return r.modifiedCount > 0;
}

async function uzyjKlucz(guildId, noweId, klucz) {
  const hash = hashKlucza(klucz);
  const stary = await Customer.findOne({ guildId, 'transfer.hash': hash, 'transfer.expiresAt': { $gt: new Date() } }).lean();
  if (!stary) return { blad: 'zly' };
  if (stary.userId === noweId) return { blad: 'ten_sam' };
  // „zużycie” klucza jest atomowe – dwa kliknięcia naraz nie przeniosą danych dwa razy
  const zuzyty = await Customer.findOneAndUpdate({ _id: stary._id, 'transfer.hash': hash }, { $set: { transfer: null } }, { new: true, lean: true });
  if (!zuzyty) return { blad: 'zly' };
  const przeniesione = await Order.updateMany({ guildId, userId: stary.userId }, { $set: { userId: noweId, transferredFrom: stary.userId } });
  const nowy = await Customer.findOneAndUpdate(
    { guildId, userId: noweId },
    { $addToSet: { transferredFrom: { $each: [stary.userId, ...(stary.transferredFrom || [])] } } },
    { upsert: true, new: true, lean: true, setDefaultsOnInsert: true },
  );
  if (!nowy.nickMc && stary.nickMc) await Customer.updateOne({ _id: nowy._id }, { $set: { nickMc: stary.nickMc } });
  const po = await przelicz(guildId, noweId);
  await Customer.deleteOne({ _id: stary._id }); // stare konto nie ma już nic – znika z topki
  return { stareId: stary.userId, zakupy: przeniesione.modifiedCount, klient: po };
}

// ───────────── statystyki ─────────────
// północ w strefie sklepu (Europe/Warsaw) jako Date
function poczatekDnia(teraz = new Date(), tz = config.timezone) {
  const tu = new Date(teraz.toLocaleString('en-US', { timeZone: tz }));
  const przesuniecie = tu.getTime() - teraz.getTime();
  const polnoc = new Date(tu);
  polnoc.setHours(0, 0, 0, 0);
  return new Date(polnoc.getTime() - przesuniecie);
}

async function suma(guildId, od) {
  const [w] = await Order.aggregate([{ $match: { guildId, status: ZREAL, ...(od ? { createdAt: { $gte: od } } : {}) } }, { $group: { _id: null, kwota: { $sum: '$amount' }, n: { $sum: 1 } } }]);
  return { kwota: w?.kwota || 0, n: w?.n || 0 };
}

async function statystyki(guildId) {
  const teraz = Date.now();
  const [dzis, tydzien, miesiac, lacznie, klienci, anulowane, serwery, obsluga] = await Promise.all([
    suma(guildId, poczatekDnia()),
    suma(guildId, new Date(teraz - 7 * 86400e3)),
    suma(guildId, new Date(teraz - 30 * 86400e3)),
    suma(guildId),
    Customer.countDocuments({ guildId, spent: { $gt: 0 } }),
    Order.countDocuments({ guildId, status: 'anulowane' }),
    Order.aggregate([{ $match: { guildId, status: ZREAL } }, { $group: { _id: '$server', n: { $sum: 1 }, kwota: { $sum: '$amount' } } }, { $sort: { kwota: -1 } }, { $limit: 3 }]),
    Order.aggregate([{ $match: { guildId, status: ZREAL } }, { $group: { _id: '$createdBy', n: { $sum: 1 }, kwota: { $sum: '$amount' } } }, { $sort: { kwota: -1 } }, { $limit: 3 }]),
  ]);
  return { dzis, tydzien, miesiac, lacznie, klienci, anulowane, serwery, obsluga, srednia: lacznie.n ? Math.round(lacznie.kwota / lacznie.n) : 0 };
}

// uzgodnienie przy starcie: jeśli bot padł między zapisem zamówienia a licznikiem klienta,
// liczniki klientów poprawiają się same z kolekcji orders (źródło prawdy). Zwraca ilu klientów poprawiono.
async function uzgodnij() {
  const z = await Order.aggregate([
    { $match: { status: ZREAL } },
    { $group: { _id: { g: '$guildId', u: '$userId' }, spent: { $sum: '$amount' }, orders: { $sum: 1 }, first: { $min: '$createdAt' }, last: { $max: '$createdAt' } } },
  ]);
  const wzor = new Map(z.map((x) => [`${x._id.g}:${x._id.u}`, x]));
  const klienci = await Customer.find({}, { guildId: 1, userId: 1, spent: 1, orders: 1 }).lean();
  const ops = [];
  const sa = new Set();
  for (const k of klienci) {
    const klucz = `${k.guildId}:${k.userId}`;
    sa.add(klucz);
    const w = wzor.get(klucz);
    if ((w?.spent || 0) !== k.spent || (w?.orders || 0) !== k.orders)
      ops.push({
        updateOne: {
          filter: { _id: k._id },
          update: w ? { $set: { spent: w.spent, orders: w.orders, firstOrderAt: w.first, lastOrderAt: w.last } } : { $set: { spent: 0, orders: 0 }, $unset: { firstOrderAt: '', lastOrderAt: '' } },
        },
      });
  }
  // zamówienia bez dokumentu klienta (np. przerwane dodawanie) – klient powstaje sam
  for (const [klucz, w] of wzor)
    if (!sa.has(klucz))
      ops.push({ insertOne: { document: { guildId: w._id.g, userId: w._id.u, spent: w.spent, orders: w.orders, firstOrderAt: w.first, lastOrderAt: w.last } } });
  if (ops.length) await Customer.bulkWrite(ops, { ordered: false });
  return ops.length;
}

// do statusu bota – wszystkie serwery razem
async function liczniki() {
  const [klienci, zamowienia] = await Promise.all([Customer.countDocuments({ spent: { $gt: 0 } }), Order.countDocuments({ status: ZREAL })]);
  return { klienci, zamowienia };
}

module.exports = {
  grosze, poprawnyNick, klient, przelicz, kodZamowienia, normalizujKod, dodajZakup, anulujZakup, ostatnieZamowienia,
  ulubionySerwer, miejsce, profil, historia, topka, ustawNick, hashKlucza, nowyKlucz, generujKlucz, usunKlucz, uzyjKlucz,
  poczatekDnia, statystyki, liczniki, uzgodnij,
};
