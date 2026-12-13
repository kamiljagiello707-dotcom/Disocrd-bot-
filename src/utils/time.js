const { timezone } = require('../config/bot');

const fmtCache = new Map();
function formatter(tz) {
  if (!fmtCache.has(tz)) {
    fmtCache.set(
      tz,
      new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }),
    );
  }
  return fmtCache.get(tz);
}

/** Składowe daty w strefie serwera (domyślnie Europe/Warsaw). */
function parts(date = new Date(), tz = timezone) {
  const p = Object.fromEntries(formatter(tz).formatToParts(date).map((x) => [x.type, x.value]));
  return { year: +p.year, month: +p.month, day: +p.day, hour: +p.hour, minute: +p.minute, second: +p.second };
}

const p2 = (n) => String(n).padStart(2, '0');

/** Data z czasu lokalnego strefy → Date (UTC). Obsługuje zmianę czasu. */
function zoned(year, month, day, hour = 0, minute = 0, tz = timezone) {
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  const offsetAt = (t) => {
    const p = parts(new Date(t), tz);
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
  };
  let result = guess - offsetAt(guess);
  const second = guess - offsetAt(result);
  if (second !== result) result = second;
  return new Date(result);
}

const dayKey = (date = new Date()) => {
  const p = parts(date);
  return `${p.year}-${p2(p.month)}-${p2(p.day)}`;
};

function dayRange(date = new Date()) {
  const p = parts(date);
  const start = zoned(p.year, p.month, p.day, 0, 0);
  const next = new Date(Date.UTC(p.year, p.month - 1, p.day + 1));
  const end = zoned(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate(), 0, 0);
  return { start, end };
}

const minuteOfDay = (date = new Date()) => {
  const p = parts(date);
  return p.hour * 60 + p.minute;
};

/** "18:30" → 1110 (minuty od północy) lub null */
function parseHHMM(s) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(s ?? '').trim());
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return +m[1] * 60 + +m[2];
}

const fmtHHMM = (min) => `${p2(Math.floor(min / 60))}:${p2(min % 60)}`;

/** Czy minuta mieści się w oknie [start, end) – także okna przez północ (22:00–02:00). */
function inWindow(min, start, end) {
  if (start === end) return false;
  return start < end ? min >= start && min < end : min >= start || min < end;
}

/** "24.12.2026 18:00", "2026-12-24 18:00", "18:00" (dziś/jutro) → Date lub null */
function parseDateTime(input, { now = new Date() } = {}) {
  const s = String(input ?? '').trim();
  let m = /^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:\s+(\d{1,2}):(\d{2}))?$/.exec(s);
  if (m) return valid(+m[3], +m[2], +m[1], +(m[4] ?? 0), +(m[5] ?? 0));
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?$/.exec(s);
  if (m) return valid(+m[1], +m[2], +m[3], +(m[4] ?? 0), +(m[5] ?? 0));
  const hm = parseHHMM(s);
  if (hm != null) {
    const p = parts(now);
    let d = zoned(p.year, p.month, p.day, Math.floor(hm / 60), hm % 60);
    if (d <= now) d = new Date(d.getTime() + 86400000);
    return d;
  }
  return null;
}

function valid(y, mo, d, h, mi) {
  if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59) return null;
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCDate() !== d) return null;
  return zoned(y, mo, d, h, mi);
}

/** "30m", "2h", "1d", "90" (minuty) → ms */
function parseDuration(s) {
  const m = /^(\d+)\s*(m|min|h|d)?$/i.exec(String(s ?? '').trim());
  if (!m) return null;
  const n = +m[1];
  const unit = (m[2] || 'm').toLowerCase();
  const ms = unit === 'd' ? n * 86400000 : unit === 'h' ? n * 3600000 : n * 60000;
  return ms > 0 ? ms : null;
}

const fmtDate = (date) =>
  new Date(date).toLocaleString('pl-PL', { timeZone: timezone, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

module.exports = { parts, zoned, dayKey, dayRange, minuteOfDay, parseHHMM, fmtHHMM, inWindow, parseDateTime, parseDuration, fmtDate };
