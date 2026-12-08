// 🎄 ChristasShop ˈ ustawienia zmieniane z Discorda (#panel-admina) – zapisane w data/settings.json, startowe wartości z config.js
const config = require('./config.js');
const db = require('./db.js');

const S = () => db.load('settings');
const zapisz = () => db.save('settings');

// ───────────── odczyt (zawsze z domyślnymi z configu) ─────────────
const otwarty = () => (typeof S().open === 'boolean' ? S().open : config.shop.open !== false);
const notify = (k) => (typeof S().notify?.[k] === 'boolean' ? S().notify[k] : config.notify[k] !== false);
const daily = () => (typeof S().daily === 'boolean' ? S().daily : config.daily?.enabled !== false);
const verify = (k) => {
  const v = S().verify?.[k];
  if (k === 'minAccountDays') return Number.isFinite(Number(v)) ? Number(v) : config.verify.minAccountDays || 0;
  return typeof v === 'boolean' ? v : config.verify[k] !== false;
};

// ───────────── zapis ─────────────
function ustaw(klucz, wartosc) {
  S()[klucz] = wartosc;
  zapisz();
}
function ustawGrupa(grupa, klucz, wartosc) {
  const s = S();
  s[grupa] = { ...(s[grupa] || {}), [klucz]: wartosc };
  zapisz();
}

// ───────────── liczby ─────────────
// „20”, „20,50”, „20 zł” → 20.5 • zła liczba → null
const kwotaZ = (s) => {
  const t = String(s ?? '').replace(',', '.').replace(/[^\d.]/g, '');
  const n = Number(t);
  return t && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};
// ilość: „1”, „ 3 szt.” → 3 • zła → null (1–9999)
const iloscZ = (s) => {
  const m = /^\s*(\d{1,4})\s*(szt\.?|x)?\s*$/i.exec(String(s ?? ''));
  const n = m ? Number(m[1]) : NaN;
  return Number.isInteger(n) && n > 0 ? n : null;
};

// stan magazynu: „5” → 5 • „0” → 0 • pusty / „-” / „bez limitu” → null (bez limitu) • zła liczba → undefined
const stanZ = (s) => {
  const t = String(s ?? '').trim().toLowerCase();
  if (!t || t === '-' || t.startsWith('bez') || t === '∞') return null;
  return /^\d{1,6}$/.test(t) ? Number(t) : undefined;
};

module.exports = { otwarty, notify, daily, verify, ustaw, ustawGrupa, kwotaZ, iloscZ, stanZ };
