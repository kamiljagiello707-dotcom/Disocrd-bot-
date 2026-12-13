const MAX_AMOUNT = 100_000_000_00; // 100 mln w groszach

/** 12345 → "123,45 PLN" */
function money(minor, currency = 'PLN') {
  const v = (Number(minor) || 0) / 100;
  return `${v.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`.trim();
}

/** "100", "100,50", "1 200 zł" → grosze; null gdy niepoprawne */
function parseAmount(input) {
  const s = String(input ?? '')
    .toLowerCase()
    .replace(/\s| /g, '')
    .replace(/(zł|zl|pln|eur|usd|usdt|€|\$)$/i, '')
    .replace(',', '.');
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const minor = Math.round(Number(s) * 100);
  if (!Number.isFinite(minor) || minor <= 0 || minor > MAX_AMOUNT) return null;
  return minor;
}

/** "4,25" → 4.25 (kurs / procent) */
function parseNumber(input, { min = 0, max = Infinity, decimals = 6 } = {}) {
  const s = String(input ?? '').trim().replace(',', '.').replace('%', '');
  const re = new RegExp(`^\\d+(\\.\\d{1,${decimals}})?$`);
  if (!re.test(s)) return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

const pad = (n, len = 4) => String(n).padStart(len, '0');
const num = (n) => `#${pad(n)}`;
const percent = (p) => `${Number(p).toLocaleString('pl-PL', { maximumFractionDigits: 2 })}%`;
const rateStr = (r) => Number(r).toLocaleString('pl-PL', { maximumFractionDigits: 6 });
const ts = (date, style = 'f') => (date ? `<t:${Math.floor(new Date(date).getTime() / 1000)}:${style}>` : '`—`');
const truncate = (s, n) => (String(s ?? '').length > n ? `${String(s).slice(0, n - 1)}…` : String(s ?? ''));
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').replace(/@(everyone|here)/g, '@​$1').trim();
const stars = (n) => '⭐'.repeat(n) + '☆'.repeat(Math.max(0, 5 - n));
const bar = (value, max, size = 12) => {
  const filled = max > 0 ? Math.min(size, Math.round((value / max) * size)) : size;
  return '▰'.repeat(filled) + '▱'.repeat(size - filled);
};
const slug = (s, n = 20) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, n) || 'user';

/** Emoji Unicode albo własna emotka <:nazwa:id> */
const validEmoji = (s) => /^<a?:\w{2,32}:\d{17,20}>$/.test(String(s).trim()) || (/\p{Extended_Pictographic}/u.test(s) && String(s).length <= 16);

module.exports = { validEmoji, money, parseAmount, parseNumber, pad, num, percent, rateStr, ts, truncate, clean, stars, bar, slug, MAX_AMOUNT };
