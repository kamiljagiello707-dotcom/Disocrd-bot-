// 🍂 LeafCode︲KODY RABATOWE: kod obniża cenę o X%, działa raz i tylko na koncie, które go otrzymało. Użycie jest atomowe – dwa kliknięcia
// naraz nie zużyją go dwa razy, a ticket zamknięty bez realizacji oddaje kod (zwolnij).
const config = require('../config.js');
const ui = require('../style/ui.js');
const { DiscountCode } = require('../db/models');

const zapis = (s) => String(s || '').toUpperCase().replace(/\s+/g, '');
const poKodzie = (gr, pct) => (pct ? Math.max(1, Math.round((gr * (100 - pct)) / 100)) : gr);

// → { code, pct } albo { stop: dlaczego nie }
async function uzyj(guildId, userId, wpis) {
  const code = zapis(wpis);
  const d = await DiscountCode.findOneAndUpdate({ guildId, code, ownerId: userId, usedAt: null, expiresAt: { $gt: new Date() } }, { usedAt: new Date() }, { returnDocument: 'after' }).lean();
  if (d) return { code: d.code, pct: d.pct };
  const jest = await DiscountCode.findOne({ guildId, code, ownerId: userId }).lean();
  if (!jest) return { stop: 'Ten kod rabatowy **nie jest przypisany** do Twojego konta.' };
  return { stop: jest.usedAt ? 'Ten kod rabatowy został już **wykorzystany**.' : 'Ten kod rabatowy **wygasł**.' };
}
const zwolnij = (guildId, userId, code) => DiscountCode.updateOne({ guildId, code, ownerId: userId }, { usedAt: null });

async function osobisty(guildId, userId, pct, godziny) {
  for (let n = 0; n < 5; n += 1) {
    const d = await DiscountCode.create({ guildId, code: `${config.drop.codePrefix}${ui.kodDuzy(6)}`, pct, ownerId: userId, expiresAt: new Date(Date.now() + godziny * 60 * 60 * 1000) }).catch((err) => {
      if (err.code === 11000) return null; // kod się powtórzył – losujemy jeszcze raz
      throw err;
    });
    if (d) return d;
  }
  throw new Error('Nie udało się wylosować kodu rabatowego');
}
// kody, które ta osoba może jeszcze wykorzystać
const moje = (guildId, userId) => DiscountCode.find({ guildId, ownerId: userId, usedAt: null, expiresAt: { $gt: new Date() } }).sort({ expiresAt: 1 }).limit(10).lean();

module.exports = { zapis, poKodzie, uzyj, zwolnij, osobisty, moje };
