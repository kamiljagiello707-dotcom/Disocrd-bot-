// 💎 VanityWaluta ˈ ustawienia zmieniane z Discorda (#panel-admina) – zapisane w data/settings.json, startowe wartości z config.js
// Tu też liczymy zamówienia: PLN → waluta w grze (po aktualnym kursie).
const config = require('./config.js');
const db = require('./db.js');

const S = () => db.load('settings');
const zapisz = () => db.save('settings');

// ───────────── odczyt (zawsze z domyślnymi z configu) ─────────────
const serwery = () => config.shop.servers;
const serwer = (id) => serwery().find((s) => s.id === id) || null;
const kurs = (id) => {
  const s = serwer(id);
  const r = Number(S().rates?.[id]);
  return Number.isFinite(r) && r > 0 ? r : s?.rate || 0;
};
const min = () => (Number.isFinite(Number(S().min)) ? Number(S().min) : config.shop.min || 0);
const max = () => (Number.isFinite(Number(S().max)) ? Number(S().max) : config.shop.max || 0);
const otwarty = () => (typeof S().open === 'boolean' ? S().open : config.shop.open !== false);
const kursOd = () => S().ratesAt || null; // kiedy ostatnio zmieniono kurs (unix)
const notify = (k) => (typeof S().notify?.[k] === 'boolean' ? S().notify[k] : config.notify[k] !== false);
const verify = (k) => {
  const v = S().verify?.[k];
  if (k === 'minAccountDays') return Number.isFinite(Number(v)) ? Number(v) : config.verify.minAccountDays || 0;
  return typeof v === 'boolean' ? v : config.verify[k] !== false;
};

// ───────────── zapis ─────────────
function ustawKurs(id, rate) {
  const s = S();
  s.rates = { ...(s.rates || {}), [id]: rate };
  s.ratesAt = Math.floor(Date.now() / 1000);
  zapisz();
}
function ustaw(klucz, wartosc) {
  S()[klucz] = wartosc;
  zapisz();
}
function ustawGrupa(grupa, klucz, wartosc) {
  const s = S();
  s[grupa] = { ...(s[grupa] || {}), [klucz]: wartosc };
  zapisz();
}

// ───────────── liczenie ─────────────
// „13000” → „13 000”, 1300000 → „1 300 000”
const liczba = (n) => String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
const waluta = (n, srv) => `${liczba(n)}${srv?.unit ?? '$'}`;
const kursTxt = (srv) => `${waluta(kurs(srv.id), srv)} - 1 ${config.currency}`;
// „20”, „20,50”, „20 zł” → 20.5 • zła liczba → null
const kwotaZ = (s) => {
  const t = String(s ?? '').replace(',', '.').replace(/[^\d.]/g, '');
  const n = Number(t);
  return t && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
// „260k”, „1,3m”, „260 000$” → 260000
const walutaZ = (s) => {
  const t = String(s ?? '').toLowerCase().replace(/\s/g, '').replace(',', '.');
  const m = /^([\d.]+)(k|kk|m|mln)?\$?$/.exec(t.replace(/\$/g, ''));
  if (!m) return null;
  const mn = { k: 1e3, kk: 1e6, m: 1e6, mln: 1e6 }[m[2]] || 1;
  const n = Number(m[1]) * mn;
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
};
// zamówienie za X PLN → ile waluty (albo błąd: tooLow / tooHigh / badAmount)
function policz(serwerId, pln) {
  const srv = serwer(serwerId) || serwery()[0];
  const kw = typeof pln === 'number' ? pln : kwotaZ(pln);
  if (!kw) return { blad: 'badAmount' };
  if (min() && kw < min()) return { blad: 'tooLow', srv, pln: kw };
  if (max() && kw > max()) return { blad: 'tooHigh', srv, pln: kw };
  const rate = kurs(srv.id);
  return { srv, pln: kw, rate, waluta: Math.floor(kw * rate) };
}
// ile PLN za X waluty (zaokrąglone w górę do grosza)
const ileZaplaci = (serwerId, ile) => Math.ceil((ile / kurs(serwerId)) * 100) / 100;

module.exports = { serwery, serwer, kurs, min, max, otwarty, kursOd, notify, verify, ustawKurs, ustaw, ustawGrupa, liczba, waluta, kursTxt, kwotaZ, walutaZ, policz, ileZaplaci };
