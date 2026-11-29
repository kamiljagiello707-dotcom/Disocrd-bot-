// drobne funkcje pomocnicze: czas, pieniądze, tekst
const config = require('../../config');

const isId = (s) => /^\d{17,20}$/.test(String(s || ''));
const now = () => Math.floor(Date.now() / 1000);
const pad = (n, len = 4) => String(n).padStart(len, '0');
const clean = (s, max = 1000) => String(s ?? '').replace(/`/g, 'ˋ').trim().slice(0, max);
const quote = (s, max = 900) =>
  clean(s, max)
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => `> ${l}`)
    .join('\n') || '> —';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const shortId = () => Math.random().toString(36).slice(2, 8).toUpperCase();

const fmt = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const money = (n) => `${fmt.format(Number(n) || 0)} ${config.currency}`;
// „149,99 zł” / „150” / „1 200,5” → 149.99
function parseMoney(s) {
  const v = parseFloat(String(s || '').replace(/\s/g, '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : null;
}

// „30m”, „2h”, „1d 12h”, „45” (minuty) → milisekundy
function parseDuration(s) {
  const str = String(s || '').toLowerCase().replace(',', '.');
  if (/^\s*\d+(\.\d+)?\s*$/.test(str)) return Math.round(parseFloat(str) * 60000);
  const units = { d: 86400000, h: 3600000, g: 3600000, m: 60000, min: 60000, s: 1000 };
  let total = 0;
  for (const [, v, u] of str.matchAll(/(\d+(?:\.\d+)?)\s*(min|d|h|g|m|s)/g)) total += parseFloat(v) * units[u];
  return total > 0 ? Math.round(total) : null;
}
function fmtDuration(ms) {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h} h${m % 60 ? ` ${m % 60} min` : ''}`;
  return `${Math.floor(h / 24)} dni`;
}

const slug = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 24) || 'klient';

// emotka produktu po nazwie (buty → 👟, kurtka → 🧥 …)
const EMOJI_KEYS = [
  [/but|sneaker|air max|jordan|dunk|yeezy|trampk|kozak|klapk|adidas samba/i, '👟'],
  [/kurtk|płaszcz|plaszcz|parka|puchow|bomber/i, '🧥'],
  [/spodn|jeans|dżins|dzins|cargo|dres/i, '👖'],
  [/sukien|spódnic|spodnic/i, '👗'],
  [/torb|torebk|plecak|nerk/i, '👜'],
  [/czapk|beanie|kapelusz|full ?cap/i, '🧢'],
  [/zegar|watch/i, '⌚'],
  [/perfum|zapach/i, '🧴'],
  [/okular/i, '🕶️'],
  [/szalik|rękaw|rekaw/i, '🧣'],
  [/biżut|bizut|naszyjn|bransolet|pierścion|pierscion|kolczyk/i, '💍'],
  [/telefon|iphone|airpods|słuchawk|sluchawk|konsol/i, '📱'],
  [/bluz|t-?shirt|koszul|sweter|polo|top|hoodie/i, '👕'],
];
const productEmoji = (name) => EMOJI_KEYS.find(([re]) => re.test(name || ''))?.[1] || '🏷️';

const plural = (n, one, few, many) => {
  const a = Math.abs(n) % 100, b = a % 10;
  if (n === 1) return one;
  if (b >= 2 && b <= 4 && !(a >= 12 && a <= 14)) return few;
  return many;
};

module.exports = { isId, now, pad, clean, quote, sleep, shortId, money, parseMoney, parseDuration, fmtDuration, slug, productEmoji, plural };
