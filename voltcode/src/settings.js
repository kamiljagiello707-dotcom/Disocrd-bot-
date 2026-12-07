// ⚡ VoltCode ▸ ustawienia zmieniane z Discorda (#panel-admina) – zapisane w data/settings.json, startowe wartości z config.js
const config = require('./config.js');
const db = require('./db.js');

const S = () => db.load('settings');
const zapisz = () => db.save('settings');

const otwarty = () => (typeof S().open === 'boolean' ? S().open : true);
const notify = (k) => (typeof S().notify?.[k] === 'boolean' ? S().notify[k] : config.notify[k] !== false);
const verify = (k) => {
  const v = S().verify?.[k];
  if (k === 'minAccountDays') return Number.isFinite(Number(v)) ? Number(v) : config.verify.minAccountDays || 0;
  return typeof v === 'boolean' ? v : config.verify[k] !== false;
};
const autoDrop = () => (typeof S().autoDrop === 'boolean' ? S().autoDrop : config.drop.auto.enabled === true);
const pozycja = (id) => {
  const p = config.recruitment.positions.find((x) => x.id === id);
  const v = S().positions?.[id];
  return p ? { ...p, open: typeof v === 'boolean' ? v : p.open !== false } : null;
};

function ustaw(klucz, wartosc) {
  S()[klucz] = wartosc;
  zapisz();
}
function ustawGrupa(grupa, klucz, wartosc) {
  const s = S();
  s[grupa] = { ...(s[grupa] || {}), [klucz]: wartosc };
  zapisz();
}

// „49,99”, „49.99 zł” → 49.99 • zła liczba → null
const kwotaZ = (s) => {
  const t = String(s ?? '').replace(',', '.').replace(/[^\d.]/g, '');
  const n = Number(t);
  return t && Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
};

module.exports = { otwarty, notify, verify, autoDrop, pozycja, ustaw, ustawGrupa, kwotaZ };
