// Wczytanie config.json (z czytelnym błędem, gdy ktoś zgubi przecinek)
const fs = require('fs');
const path = require('path');

const plik = path.join(__dirname, '..', '..', 'config.json');
let raw;
try {
  raw = JSON.parse(fs.readFileSync(plik, 'utf8'));
} catch (e) {
  console.error(`❌ config.json ma błąd: ${e.message}`);
  console.error('   → Sprawdź przecinki i cudzysłowy (możesz wkleić plik na jsonlint.com – pokaże, gdzie jest błąd).');
  process.exit(1);
}

const hex = (c) => (typeof c === 'number' ? c : parseInt(String(c || '').replace('#', ''), 16));
const kolor = hex(raw.shop?.color);

module.exports = {
  ...raw,
  shopName: raw.shop?.name || 'Shop',
  currency: raw.shop?.currency || 'PLN',
  tz: raw.shop?.timezone || 'Europe/Warsaw',
  color: Number.isFinite(kolor) ? kolor : 0x8b5cf6,
  colors: { ok: 0x22c55e, err: 0xef4444, warn: 0xf5b700 },
  // wszystkie produkty w jednej liście (z kategorią)
  items: (raw.products || []).flatMap((cat) => (cat.items || []).map((it) => ({ ...it, cat }))),
};
