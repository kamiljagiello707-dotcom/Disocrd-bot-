// 🦀 CrabCommunity︲DATY wpisywane w okienkach: „24.12” (urodziny) i „24.12 20:00” (wydarzenia) – zawsze w strefie serwera (config.timezone)
const config = require('../config.js');
const ui = require('../style/ui.js');

const dwie = (n) => String(n).padStart(2, '0');
const przestepny = (r) => new Date(Date.UTC(r, 1, 29)).getUTCMonth() === 1;
const istnieje = (r, m, d) => m >= 1 && m <= 12 && d >= 1 && new Date(Date.UTC(r, m - 1, d)).getUTCDate() === d;

// godzina na zegarze w strefie serwera → prawdziwy moment
function naMoment(r, m, d, h = 0, min = 0) {
  const chce = Date.UTC(r, m - 1, d, h, min);
  const roznica = (ms) => {
    const x = new Date(ms);
    return new Date(x.toLocaleString('en-US', { timeZone: config.timezone })) - new Date(x.toLocaleString('en-US', { timeZone: 'UTC' }));
  };
  const pierwsza = chce - roznica(chce);
  return new Date(chce - roznica(pierwsza)); // drugi raz, bo w noc zmiany czasu przesunięcie jest inne
}
const godzina = (kiedy = new Date()) => Number(new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, hour: '2-digit', hourCycle: 'h23' }).format(kiedy));

// „24.12”, „24/12”, „24 12” → „12-24” (null = zły zapis)
function dzienRoku(txt) {
  const m = /^\s*(\d{1,2})\s*[.\/\-\s]\s*(\d{1,2})\s*\.?\s*$/.exec(String(txt || ''));
  return m && istnieje(2024, Number(m[2]), Number(m[1])) ? `${dwie(m[2])}-${dwie(m[1])}` : null;
}
// najbliższy taki dzień (dziś też się liczy) → „2026-12-24”; 29 lutego w zwykłym roku wypada 28 lutego
function najblizszy(mmdd, dzis = ui.dzien()) {
  const wRoku = (r) => `${r}-${mmdd === '02-29' && !przestepny(r) ? '02-28' : mmdd}`;
  const r = Number(dzis.slice(0, 4));
  return wRoku(r) >= dzis ? wRoku(r) : wRoku(r + 1);
}
// „24.12 20:00” albo „24.12.2026 20:00” → Date (bez roku: najbliższy taki termin; null = zły zapis)
function termin(txt, teraz = new Date()) {
  const m = /^\s*(\d{1,2})[.\/-](\d{1,2})(?:[.\/-](\d{4}))?[\s,]+(?:o\s+|godz\.?\s+)?(\d{1,2})[:.](\d{2})\s*$/i.exec(String(txt || ''));
  if (!m) return null;
  const [d, mies, rok, h, min] = [m[1], m[2], m[3], m[4], m[5]].map((x) => (x === undefined ? null : Number(x)));
  const start = rok || Number(ui.dzien(teraz).slice(0, 4));
  if (!istnieje(start, mies, d) && !(mies === 2 && d === 29 && !rok)) return null;
  if (h > 23 || min > 59) return null;
  const pierwszy = naMoment(start, mies, d, h, min);
  return rok || pierwszy > teraz ? pierwszy : naMoment(start + 1, mies, d, h, min);
}

module.exports = { naMoment, godzina, dzienRoku, najblizszy, termin };
