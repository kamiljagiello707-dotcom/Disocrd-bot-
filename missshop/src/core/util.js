// drobne funkcje: czas, kwoty, tekst
const config = require('./config');

const isId = (s) => /^\d{17,20}$/.test(String(s || ''));
const now = () => Math.floor(Date.now() / 1000);
const pad = (n, len = 4) => String(n).padStart(len, '0');
const clean = (s, max = 1000) => String(s ?? '').replace(/`/g, 'ˋ').trim().slice(0, max);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shortId = () => Math.random().toString(36).slice(2, 8).toUpperCase();

// kwoty zawsze z dwoma miejscami i walutą: 25.00 PLN
const money = (n) => `${(Number(n) || 0).toFixed(2)} ${config.currency}`;
function parseMoney(s) {
  const v = parseFloat(String(s ?? '').replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
}

// dzisiejsza data w strefie sklepu: 2026-11-30
const dzien = (ts = Date.now()) => new Date(ts).toLocaleDateString('sv-SE', { timeZone: config.tz });
const dzienPL = (d) => d.split('-').reverse().join('.');

// „1d 12h”, „30m”, „2h” → ms
function parseDuration(s) {
  const str = String(s || '').toLowerCase().replace(',', '.');
  if (/^\s*\d+(\.\d+)?\s*$/.test(str)) return Math.round(parseFloat(str) * 3600000); // sama liczba = godziny
  const units = { d: 86400000, h: 3600000, g: 3600000, m: 60000, min: 60000 };
  let total = 0;
  for (const [, v, u] of str.matchAll(/(\d+(?:\.\d+)?)\s*(min|d|h|g|m)/g)) total += parseFloat(v) * units[u];
  return total > 0 ? Math.round(total) : null;
}

const slug = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 22) || 'klient';

const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100,
    b = a % 10;
  if (n === 1) return one;
  if (b >= 2 && b <= 4 && !(a >= 12 && a <= 14)) return few;
  return many;
};

// ⭐⭐⭐⭐☆ – zawsze 5 znaków
const gwiazdki = (n) => {
  const v = Math.max(0, Math.min(5, Math.round(Number(n) || 0)));
  return '⭐'.repeat(v) + '☆'.repeat(5 - v);
};

module.exports = { isId, now, pad, clean, sleep, shortId, money, parseMoney, dzien, dzienPL, parseDuration, slug, plural, gwiazdki };
