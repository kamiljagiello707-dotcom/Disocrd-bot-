// Legit checki: rozpoznawanie wiadomości +rep i dzienne podsumowanie.
const shop = require('../../database/shop');
const { parseAmount } = require('../tickety/service');

// +rep @sprzedawca x1 Produkt [Metoda] [Kwota]  (kolejność nawiasów dowolna)
const PATTERN = /^\+rep\s+<@!?(\d+)>\s+x\s?(\d{1,3})\s+(.+?)\s*\[([^\]]{1,40})\]\s*\[([^\]]{1,40})\]\s*$/i;

function parse(content) {
  const m = PATTERN.exec(String(content).trim());
  if (!m) return { error: 'format' };
  const [, sellerId, qty, product, a, b] = m;
  const amountA = parseAmount(a);
  const amountB = parseAmount(b);
  const amount = amountB ?? amountA;
  const method = amountB !== null ? a : b;
  if (amount === null || amount <= 0) return { error: 'amount' };
  if (Number(qty) < 1) return { error: 'qty' };
  return { sellerId, qty: Number(qty), product: product.trim(), method: method.trim(), amount };
}

const startOfDay = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
const DAY = 86400000;

function dailySummary(now = Date.now()) {
  const from = startOfDay(now);
  const today = shop.legitChecksBetween(from, from + DAY);
  const yesterday = shop.legitChecksBetween(from - DAY, from);
  const bySeller = new Map();
  const byProduct = new Map();
  for (const l of today) {
    const s = bySeller.get(l.sellerId) ?? { sellerId: l.sellerId, count: 0, total: 0 };
    s.count++; s.total = shop.round(s.total + l.amount);
    bySeller.set(l.sellerId, s);
    byProduct.set(l.product, (byProduct.get(l.product) ?? 0) + l.qty);
  }
  return {
    date: from,
    count: today.length,
    diff: today.length - yesterday.length,
    total: shop.round(today.reduce((s, l) => s + l.amount, 0)),
    topSellers: [...bySeller.values()].sort((a, b) => b.count - a.count || b.total - a.total).slice(0, 3),
    topProduct: [...byProduct.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
    allTime: shop.legitChecks().length,
  };
}

// Czy pora na podsumowanie: po godzinie z config i jeszcze nie dziś.
function dailyDue(now, time, lastRunDay) {
  const [h, m] = String(time).split(':').map(Number);
  const d = new Date(now);
  const today = startOfDay(now);
  return lastRunDay !== today && (d.getHours() > h || (d.getHours() === h && d.getMinutes() >= m));
}

module.exports = { parse, dailySummary, dailyDue, startOfDay };
