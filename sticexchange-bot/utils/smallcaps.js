// Ozdobne litery Unicode do nagłówków.
//  • toSmallCaps("MyServer") → "ᴍʏꜱᴇʀᴠᴇʀ" – polskie znaki są sprowadzane do liter bazowych
//    (ą → ᴀ, ł → ʟ), bo Unicode nie ma ich wersji smallcaps.
//  • toBoldSans("Legit Check") → "𝗟𝗘𝗚𝗜𝗧 𝗖𝗛𝗘𝗖𝗞" – pogrubione wielkie litery, które w bloku kodu
//    wyglądają jak duży, gruby napis. Polskie znaki dostają akcent jako znak łączący (Ó → 𝗢́).
// Cyfry, emotki i pozostałe znaki pozostają bez zmian (w toBoldSans cyfry też są pogrubione).

const SMALL_CAPS = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

function stripLatinDiacritics(char) {
  if (char === 'ł' || char === 'Ł') return 'l';
  const base = char.normalize('NFD').replace(/[̀-ͯ]/g, '');
  return /^[a-z]$/i.test(base) ? base : char;
}

function toSmallCaps(text) {
  return Array.from(String(text ?? ''))
    .map((char) => {
      const lower = stripLatinDiacritics(char).toLowerCase();
      return SMALL_CAPS[lower] ?? char;
    })
    .join('');
}

// Mathematical Sans-Serif Bold: A = U+1D5D4, 0 = U+1D7EC
const BOLD_A = 0x1d5d4;
const BOLD_0 = 0x1d7ec;
const boldChar = (c) => {
  if (c >= 'A' && c <= 'Z') return String.fromCodePoint(BOLD_A + c.charCodeAt(0) - 65);
  if (c >= '0' && c <= '9') return String.fromCodePoint(BOLD_0 + c.charCodeAt(0) - 48);
  return c;
};

function toBoldSans(text) {
  return Array.from(String(text ?? '').toUpperCase())
    .map((char) => {
      if (char === 'Ł') return `${boldChar('L')}̷`; // L + ukośna kreska
      const [base, ...marks] = Array.from(char.normalize('NFD'));
      return /^[A-Z0-9]$/.test(base) ? boldChar(base) + marks.join('') : char;
    })
    .join('');
}

module.exports = { toSmallCaps, toBoldSans };
