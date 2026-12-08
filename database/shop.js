// Wspólne dane sklepu: produkty, zamówienia, legit checki, salda, blacklista.
// Używają ich funkcje: tickety, sklep, panel klienta, kadra, statystyki, legit checki, rozliczenia.
const crypto = require('node:crypto');
const db = require('./index');
const config = require('../config');

const newId = () => crypto.randomBytes(5).toString('hex');
const sum = (list, key = 'amount') => list.reduce((s, x) => s + (Number(x[key]) || 0), 0);
const round = (n) => Math.round(n * 100) / 100;

// ── Produkty (config + nadpisania z Panelu zarządzania) ────────────────
function allProducts() {
  const out = [];
  for (const cat of config.shop.categories) {
    for (const sub of cat.subcategories) {
      for (const p of sub.products) {
        const o = db.get(`shop:product:${p.id}`, {});
        out.push({ ...p, ...o, categoryId: cat.id, subcategoryId: sub.id, icon: sub.icon });
      }
    }
  }
  return out;
}
const product = (id) => allProducts().find((p) => p.id === id) ?? null;
const productByName = (name) => allProducts().find((p) => p.name.toLowerCase() === String(name).trim().toLowerCase()) ?? null;
const setProduct = (id, patch) => db.update(`shop:product:${id}`, (o) => ({ ...(o ?? {}), ...patch }));

const method = (id) => config.paymentMethods.find((m) => m.id === id) ?? null;

// ── Zamówienia ─────────────────────────────────────────────────────────
const orders = () => db.get('shop:orders', []);
function addOrder(o) {
  const order = { id: newId(), qty: 1, createdAt: Date.now(), ...o, amount: round(Number(o.amount)) };
  db.update('shop:orders', (list) => [...(list ?? []), order]);
  if (order.productId) {
    const p = product(order.productId);
    if (p && typeof p.stock === 'number') setProduct(p.id, { stock: Math.max(0, p.stock - order.qty) });
  }
  const pct = config.settlements.sellerCommissionPercent;
  if (pct > 0 && order.sellerId) addBalance(order.sellerId, round(order.amount * pct / 100), `Prowizja: ${order.product}`);
  return order;
}
const ordersOf = (userId) => orders().filter((o) => o.clientId === userId).sort((a, b) => b.createdAt - a.createdAt);

function clientStats(userId) {
  const list = ordersOf(userId);
  const spent = round(sum(list));
  return { count: list.length, spent, last: list[0]?.createdAt ?? null, rank: rankFor(spent) };
}

function topClients(limit = 10) {
  const map = new Map();
  for (const o of orders()) map.set(o.clientId, (map.get(o.clientId) ?? 0) + o.amount);
  return [...map.entries()].map(([userId, spent]) => ({ userId, spent: round(spent) })).sort((a, b) => b.spent - a.spent).slice(0, limit);
}

// Najwyższa ranga, na którą stać klienta.
function rankFor(spent) {
  return [...config.shop.clientRanks].sort((a, b) => b.minSpent - a.minSpent).find((r) => spent >= r.minSpent) ?? null;
}

// ── Legit checki ───────────────────────────────────────────────────────
const legitChecks = () => db.get('shop:lc', []);
function addLegitCheck(lc) {
  const entry = { id: newId(), createdAt: Date.now(), ...lc, amount: round(Number(lc.amount)) };
  db.update('shop:lc', (list) => [...(list ?? []), entry]);
  return entry;
}
const legitChecksOf = (sellerId) => legitChecks().filter((l) => l.sellerId === sellerId).sort((a, b) => b.createdAt - a.createdAt);
const legitChecksBetween = (from, to) => legitChecks().filter((l) => l.createdAt >= from && l.createdAt < to);

function sellerStats(sellerId) {
  const list = legitChecksOf(sellerId);
  return { count: list.length, total: round(sum(list)), last: list.slice(0, 5) };
}

function shopStats() {
  const lcs = legitChecks();
  const ord = orders();
  const all = [...lcs, ...ord];
  return {
    legitChecks: lcs.length,
    ordersValue: round(sum(ord)),
    lcValue: round(sum(lcs)),
    clients: new Set([...ord.map((o) => o.clientId), ...lcs.map((l) => l.authorId)]).size,
    biggest: all.reduce((m, x) => Math.max(m, x.amount || 0), 0),
  };
}

// ── Przenoszenie rang ──────────────────────────────────────────────────
function createTransferKey(userId) {
  const existing = Object.entries(db.get('shop:keys', {})).find(([, v]) => v.userId === userId);
  if (existing) return { key: existing[0], created: false };
  const key = `XMAS-${crypto.randomBytes(3).toString('hex').toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  db.update('shop:keys', (k) => ({ ...(k ?? {}), [key]: { userId, createdAt: Date.now() } }));
  return { key, created: true };
}
function deleteTransferKey(userId) {
  const keys = db.get('shop:keys', {});
  const entry = Object.entries(keys).find(([, v]) => v.userId === userId);
  if (!entry) return false;
  delete keys[entry[0]];
  db.set('shop:keys', keys);
  return true;
}
const transferKeyOwner = (key) => db.get('shop:keys', {})[String(key).trim().toUpperCase()]?.userId ?? null;

// Przenosi zamówienia i legit checki ze starego konta na nowe; klucz jest jednorazowy.
function transfer(key, newUserId) {
  const k = String(key).trim().toUpperCase();
  const oldUserId = transferKeyOwner(k);
  if (!oldUserId) return { ok: false, reason: 'key' };
  if (oldUserId === newUserId) return { ok: false, reason: 'self' };
  let moved = 0;
  db.update('shop:orders', (list) => (list ?? []).map((o) => (o.clientId === oldUserId ? (moved++, { ...o, clientId: newUserId }) : o)));
  db.update('shop:lc', (list) => (list ?? []).map((l) => (l.authorId === oldUserId ? { ...l, authorId: newUserId } : l)));
  const keys = db.get('shop:keys', {});
  delete keys[k];
  db.set('shop:keys', keys);
  return { ok: true, oldUserId, moved };
}

// ── Salda (rozliczenia) ────────────────────────────────────────────────
const balance = (userId) => db.get(`shop:balance:${userId}`, { earned: 0, paid: 0, pending: 0, history: [] });
function addBalance(userId, amount, reason) {
  return db.update(`shop:balance:${userId}`, (b) => {
    const cur = b ?? { earned: 0, paid: 0, pending: 0, history: [] };
    return { ...cur, earned: round(cur.earned + amount), history: [...cur.history, { amount, reason, at: Date.now() }].slice(-50) };
  });
}
const available = (userId) => { const b = balance(userId); return round(b.earned - b.paid - b.pending); };
function balances() {
  return db.all('shop:balance:').map(([k, b]) => ({ userId: k.split(':')[2], ...b, available: round(b.earned - b.paid - b.pending) }));
}

// Prośba o wypłatę rezerwuje kwotę (pending), akceptacja przenosi ją do paid.
function requestPayout(userId, amount, data) {
  const req = { id: newId(), userId, amount: round(amount), ...data, status: 'pending', createdAt: Date.now() };
  db.update(`shop:balance:${userId}`, (b) => ({ ...b, pending: round((b?.pending ?? 0) + req.amount) }));
  db.set(`shop:payout:${req.id}`, req);
  return req;
}
const payout = (id) => db.get(`shop:payout:${id}`) ?? null;
function resolvePayout(id, status, byId) {
  const req = payout(id);
  if (!req || req.status !== 'pending') return null;
  db.update(`shop:balance:${req.userId}`, (b) => ({
    ...b,
    pending: round(b.pending - req.amount),
    paid: status === 'paid' ? round(b.paid + req.amount) : b.paid,
  }));
  return db.set(`shop:payout:${id}`, { ...req, status, byId, resolvedAt: Date.now() });
}

// ── Blacklista ─────────────────────────────────────────────────────────
const blacklistEntry = (userId) => {
  const e = db.get(`shop:blacklist:${userId}`);
  return e?.active ? e : null;
};
const isBlacklisted = (userId) => Boolean(blacklistEntry(userId));
const addBlacklist = (entry) => db.set(`shop:blacklist:${entry.userId}`, { ...entry, active: true, createdAt: Date.now() });
const updateBlacklist = (userId, patch) => db.update(`shop:blacklist:${userId}`, (e) => ({ ...e, ...patch }));

module.exports = {
  round, allProducts, product, productByName, setProduct, method,
  orders, addOrder, ordersOf, clientStats, topClients, rankFor,
  legitChecks, addLegitCheck, legitChecksOf, legitChecksBetween, sellerStats, shopStats,
  createTransferKey, deleteTransferKey, transferKeyOwner, transfer,
  balance, addBalance, available, balances, requestPayout, payout, resolvePayout,
  blacklistEntry, isBlacklisted, addBlacklist, updateBlacklist,
};
