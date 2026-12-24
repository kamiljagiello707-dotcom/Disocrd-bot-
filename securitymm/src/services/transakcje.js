// 🛡️ SecurityMm™︲TRANSAKCJE – wszystko, co nie jest wyglądem: kto jest kim, ile wpłaca i dostaje, na czym teraz stoimy, przejścia między krokami i liczby.
// Każde przejście to jedno zapytanie z warunkiem na aktualny krok, więc dwa kliknięcia naraz nigdy nie zrobią dwóch rzeczy.
const config = require('../config.js');
const { Deal, LegitCheck } = require('../db/models');
const ui = require('../style/ui.js');

const NAZWY = { mm: { buyer: 'Kupujący', seller: 'Sprzedający' }, swap: { buyer: 'Pierwsza Strona', seller: 'Druga Strona' } };
const nazwaStrony = (d, s) => NAZWY[d.kind][s];
const strona = (d, uid) => (uid && uid === d.buyerId ? 'buyer' : uid && uid === d.sellerId ? 'seller' : null);
const strony = (d) => [d.buyerId, d.sellerId].filter(Boolean);
const drugaStrona = (d, uid) => strony(d).find((x) => x !== uid) || null;
// kto wpłaca: kupujący, a przy wymianie osoba, która pokrywa prowizję
const platnik = (d) => (d.kind === 'swap' && d.feeFrom === 'seller' ? d.sellerId : d.buyerId);
const doWplaty = (d) => d.payInGr + d.surchargeGr;
// środki (albo przedmioty) są już u middlemana lub kupujący właśnie je wysłał
const maSrodki = (d) => Deal.DEPOZYT.includes(d.stage) || (d.stage === 'pay' && Boolean(d.paidClaimAt));
const przedWplata = (d) => Deal.PRZED.includes(d.stage) && !d.paidClaimAt;
const koniec = (d) => Deal.KONIEC.includes(d.stage);
const spor = (d) => Boolean(d.dispute?.at);

// klucz karty, która powinna teraz wisieć na tickecie
function krok(d) {
  if (spor(d) && !koniec(d)) return 'dispute';
  if (d.stage === 'pay') return d.paidClaimAt ? 'pay:check' : d.method ? 'pay:data' : 'pay:method';
  if (d.stage === 'payout') return d.payout?.value ? 'payout:send' : 'payout:data';
  if (d.stage === 'refund') return d.kind === 'swap' ? 'refund:items' : d.payout?.value ? 'refund:send' : 'refund:data';
  return d.stage;
}
// kto ma teraz ruch: { users, mm: true = middleman, team: true = szukamy middlemana, admin: true = decyzja administracji }
function kolej(d) {
  switch (krok(d)) {
    case 'partner': return { users: [d.authorId] };
    case 'terms': return { users: strony(d).filter((x) => !d.accepted.includes(x)) };
    case 'claim': return { users: [], team: true };
    case 'pay:method': case 'pay:data': return { users: [platnik(d)] };
    case 'deposit': return { users: strony(d) };
    case 'payout:data': case 'sent': return { users: [d.sellerId] };
    case 'refund:data': case 'refundSent': return { users: [d.buyerId] };
    case 'collect': return { users: strony(d).filter((x) => !d.collected.includes(x)), mm: true };
    case 'deliver': return { users: strony(d).filter((x) => !d.received.includes(x)) };
    case 'dispute': return { users: [], admin: true };
    case 'pay:check': case 'payout:send': case 'refund:send': case 'refund:items': return { users: [], mm: true };
    default: return { users: [] };
  }
}

// do kiedy trzeba wykonać ten krok (potem transakcja anuluje się sama); null = bez terminu, bo środki są już u middlemana
const TERMINY = { partner: 'partnerH', terms: 'termsH', 'pay:method': 'payH', 'pay:data': 'payH' };
const termin = (d) => {
  const k = TERMINY[krok(d)];
  return k ? new Date(d.stageAt.getTime() + config.deals[k] * 60 * 60 * 1000) : null;
};

// przejście na kolejny krok (null = ktoś był szybszy, transakcja jest już gdzie indziej albo trwa spór)
const przejdz = (d, z, na, zmiany = {}, warunek = {}) =>
  Deal.findOneAndUpdate({ _id: d._id, stage: { $in: [].concat(z) }, 'dispute.at': null, ...warunek }, { $set: { stage: na, stageAt: new Date(), reminders: 0, ...zmiany } }, { new: true, runValidators: true });
// zmiana w obrębie tego samego kroku (czas kroku zostaje)
const zmien = (d, z, zmiany, warunek = {}) => Deal.findOneAndUpdate({ _id: d._id, stage: { $in: [].concat(z) }, 'dispute.at': null, ...warunek }, zmiany, { new: true, runValidators: true });

// ───────────── liczby ─────────────
const suma = (lista, pole) => lista.reduce((n, x) => n + (x[pole] || 0), 0);
// zrealizowane w danym okresie: { ile, kwotaGr (wydana kaska), feeGr, wymiany }
async function zrealizowane(guildId, od, doKiedy, filtr = {}) {
  const doneAt = { ...(od ? { $gte: od } : {}), ...(doKiedy ? { $lt: doKiedy } : {}) };
  const [w] = await Deal.aggregate([
    { $match: { guildId, stage: 'done', ...(od || doKiedy ? { doneAt } : {}), ...filtr } },
    { $group: { _id: null, ile: { $sum: 1 }, wymiany: { $sum: { $cond: [{ $eq: ['$kind', 'swap'] }, 1, 0] } }, kwotaGr: { $sum: { $cond: [{ $eq: ['$kind', 'mm'] }, '$amountGr', 0] } }, feeGr: { $sum: '$feeGr' } } },
  ]);
  return w || { ile: 0, wymiany: 0, kwotaGr: 0, feeGr: 0 };
}
// klient: udane transakcje i kwota, którą z nami zabezpieczył (po obu stronach)
async function klient(guildId, userId) {
  const [w] = await Deal.aggregate([{ $match: { guildId, stage: 'done', $or: [{ buyerId: userId }, { sellerId: userId }] } }, { $group: { _id: null, ile: { $sum: 1 }, gr: { $sum: '$amountGr' } } }]);
  return { ile: w?.ile || 0, gr: w?.gr || 0 };
}
const spory = (guildId, userId) => Deal.countDocuments({ guildId, 'dispute.by': userId });
// transakcje, które middleman teraz prowadzi (zajmują jego limit)
const prowadzone = (guildId, mmId) => Deal.find({ guildId, mmId, stage: { $in: Deal.AKTYWNE } }).sort({ createdAt: 1 }).lean();
// wszystko, co jest teraz w depozycie
const wDepozycie = (guildId) => Deal.find({ guildId, stage: { $in: Deal.DEPOZYT } }).sort({ depositAt: 1, createdAt: 1 }).lean();
const srednia = async (guildId, mmId) => {
  const lcs = await LegitCheck.find({ guildId, mmId }, { ratings: 1 }).lean();
  const oceny = lcs.flatMap((l) => [l.ratings?.buyer?.stars, l.ratings?.seller?.stars]).filter(Boolean);
  return oceny.length ? { ile: oceny.length, srednia: oceny.reduce((a, b) => a + b, 0) / oceny.length } : null;
};

const link = (d) => `https://discord.com/channels/${d.guildId}/${d.channelId}`;
const przedmiot = (d) => (d.kind === 'swap' ? `${d.item} ↔ ${d.item2}` : d.item);
const kodPole = (d) => ui.row('ID Transakcji', ui.code(d.code));

module.exports = { NAZWY, nazwaStrony, strona, strony, drugaStrona, platnik, doWplaty, maSrodki, przedWplata, koniec, spor, krok, kolej, termin, przejdz, zmien, suma, zrealizowane, klient, spory, prowadzone, wDepozycie, srednia, link, przedmiot, kodPole };
