// 🧨 Anatrade™︲KODY RABATOWE: kod obniża cenę o X% (część sprzedawcy liczy się już od niższej ceny).
// Jedna osoba = jedno użycie. Kody z dropa działają tylko dla osoby, która je wylosowała. Użycie jest atomowe – dwa kliknięcia naraz
// nie zużyją kodu dwa razy, a ticket zamknięty bez zakupu oddaje kod (zwolnij).
const config = require('../config.js');
const ui = require('../style/ui.js');
const { DiscountCode } = require('../db/models');

const C = config.codes;
const zapis = (s) => String(s || '').toUpperCase().replace(/\s+/g, '');
const WZOR = /^[A-Z0-9_-]{2,20}$/;
const poKodzie = (gr, pct) => (pct ? Math.max(1, Math.round((gr * (100 - pct)) / 100)) : gr);

// → { code, pct } albo { stop: dlaczego nie }
async function uzyj(guildId, userId, wpis) {
  const code = zapis(wpis);
  const teraz = new Date();
  const wolny = {
    guildId, code, active: true, usedBy: { $ne: userId },
    $and: [
      { $or: [{ ownerId: null }, { ownerId: userId }] },
      { $or: [{ expiresAt: null }, { expiresAt: { $gt: teraz } }] },
      { $or: [{ maxUses: 0 }, { $expr: { $lt: ['$uses', '$maxUses'] } }] },
    ],
  };
  const d = await DiscountCode.findOneAndUpdate(wolny, { $inc: { uses: 1 }, $push: { usedBy: userId } }, { new: true }).lean();
  if (d) return { code: d.code, pct: d.pct };
  const jest = await DiscountCode.findOne({ guildId, code, active: true }).lean();
  if (!jest || (jest.ownerId && jest.ownerId !== userId)) return { stop: '**Nie ma** takiego __kodu__.' };
  if (jest.usedBy.includes(userId)) return { stop: 'Ten kod jest już **wykorzystany** na __Twoim koncie__.' };
  if (jest.expiresAt && jest.expiresAt <= teraz) return { stop: 'Ten kod już **wygasł**.' };
  return { stop: 'Ten kod jest już **wyczerpany**.' };
}
const zwolnij = (guildId, userId, code) => DiscountCode.updateOne({ guildId, code, usedBy: userId }, { $inc: { uses: -1 }, $pull: { usedBy: userId } });

// kod od administracji (null = taki już działa); wygasły albo wyłączony kod można zrobić od nowa
async function dodaj(guildId, { code, pct, maxUses = 0, expiresAt = null }, byId) {
  await DiscountCode.deleteOne({ guildId, code, $or: [{ active: false }, { expiresAt: { $ne: null, $lte: new Date() } }] });
  return DiscountCode.create({ guildId, code, pct, maxUses, expiresAt, createdBy: byId }).catch((err) => {
    if (err.code === 11000) return null;
    throw err;
  });
}
// osobisty kod z dropa: działa raz i tylko dla tej osoby
async function osobisty(guildId, userId, pct, godziny) {
  for (let n = 0; n < 5; n += 1) {
    const d = await DiscountCode.create({ guildId, code: `${C.prefix}${ui.kodDuzy(6)}`, pct, maxUses: 1, ownerId: userId, source: 'drop', expiresAt: new Date(Date.now() + godziny * 60 * 60 * 1000), createdBy: userId }).catch((err) => {
      if (err.code === 11000) return null; // kod się powtórzył – losujemy jeszcze raz
      throw err;
    });
    if (d) return d;
  }
  throw new Error('Nie udało się wylosować kodu rabatowego');
}
const usun = (guildId, code) => DiscountCode.findOneAndUpdate({ guildId, code, active: true }, { active: false }, { new: true }).lean();
// kody administracji, które teraz działają
const lista = (guildId) => DiscountCode.find({ guildId, source: 'admin', active: true, $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }] }).sort({ createdAt: -1 }).limit(25).lean();
// kody z dropa, które ta osoba może jeszcze wpisać
const moje = (guildId, userId) => DiscountCode.find({ guildId, ownerId: userId, active: true, uses: 0, expiresAt: { $gt: new Date() } }).sort({ expiresAt: 1 }).limit(10).lean();

module.exports = { WZOR, zapis, poKodzie, uzyj, zwolnij, dodaj, osobisty, usun, lista, moje };
