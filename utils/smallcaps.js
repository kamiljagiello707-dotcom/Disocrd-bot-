// Zamiana tekstu na małe kapitaliki Unicode i pogrubione litery (Mathematical Sans-Serif Bold).
// Polskie litery: litera bazowa + znak łączący z NFD (Ó → O + U+0301), Ł → L + U+0337.

const SMALL = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
  n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};
const STROKE = '̷';

// Rozkłada tekst na litery bazowe + znaki łączące; ł/Ł nie mają rozkładu w NFD, więc robimy to ręcznie.
function decompose(text) {
  return String(text).normalize('NFD').replace(/ł/g, 'l' + STROKE).replace(/Ł/g, 'L' + STROKE);
}

function toSmallCaps(text) {
  return [...decompose(text).toLowerCase()].map((ch) => SMALL[ch] ?? ch).join('');
}

function boldChar(ch) {
  const c = ch.codePointAt(0);
  if (c >= 65 && c <= 90) return String.fromCodePoint(0x1d5d4 + c - 65);
  if (c >= 97 && c <= 122) return String.fromCodePoint(0x1d5ee + c - 97);
  if (c >= 48 && c <= 57) return String.fromCodePoint(0x1d7ec + c - 48);
  return ch;
}

// Nazwa funkcji w nagłówku: wielkie, pogrubione litery.
function toBold(text, upper = true) {
  const src = upper ? decompose(text).toUpperCase() : decompose(text);
  return [...src].map(boldChar).join('');
}

module.exports = { toSmallCaps, toBold };
