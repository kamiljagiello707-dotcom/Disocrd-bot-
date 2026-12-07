// ⚡ VoltCode ▸ kody rabatowe – z dropów, za boosta i z /kod. Wpisuje się je w formularzu zakupu,
// cena w tickecie przelicza się sama, a kod zużywa się dopiero przy „Zrealizuj”.
const db = require('./db.js');
const ui = require('./style/ui.js');

const D = () => db.load('codes');
const zapisz = () => db.save('codes');
const ZNAKI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const losuj = (n) => Array.from({ length: n }, () => ZNAKI[Math.floor(Math.random() * ZNAKI.length)]).join('');

// nowy kod: VOLT-7K2QX (−10%, ważny X dni, 1 użycie; owner = tylko dla tej osoby)
function generuj({ prefix = 'VOLT', proc, dni = 7, owner = null, limit = 1, opis = '', kod = null }) {
  const d = D();
  let k = kod ? String(kod).toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24) : null;
  if (!k) do k = `${prefix}-${losuj(5)}`;
  while (d[k]);
  d[k] = { kod: k, proc: Math.max(1, Math.min(90, Math.round(proc))), until: ui.now() + Math.round(dni * 86400), owner, limit, used: [], opis, at: ui.now() };
  zapisz();
  return d[k];
}

// czy kod działa dla tej osoby → { ok, k } albo { ok: false }
function sprawdz(kod, userId) {
  const k = D()[String(kod || '').trim().toUpperCase()];
  if (!k) return { ok: false };
  if (k.until && ui.now() > k.until) return { ok: false, k };
  if (k.used.length >= k.limit) return { ok: false, k };
  if (k.owner && k.owner !== userId) return { ok: false, k };
  if (k.used.some((u) => u.userId === userId)) return { ok: false, k };
  return { ok: true, k };
}

function uzyj(kod, userId, ticketId) {
  const k = D()[String(kod || '').toUpperCase()];
  if (!k) return false;
  k.used.push({ userId, ticketId, at: ui.now() });
  zapisz();
  return true;
}

const cena = (price, proc) => Math.round(price * (100 - proc)) / 100;
const rabatTxt = (k) => `−${k.proc}%`;
// kody, które ta osoba może jeszcze użyć
const moje = (userId) => Object.values(D()).filter((k) => k.owner === userId && sprawdz(k.kod, userId).ok);

module.exports = { generuj, sprawdz, uzyj, cena, rabatTxt, moje };
