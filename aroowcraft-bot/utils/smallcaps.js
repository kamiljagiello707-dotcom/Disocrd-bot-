// Konwersja tekstu na Unicode smallcaps, np. "MyServer" → "ᴍʏꜱᴇʀᴠᴇʀ".
// Polskie znaki są sprowadzane do liter bazowych (ą → ᴀ, ł → ʟ, ż → ᴢ),
// bo Unicode nie zawiera ich wersji smallcaps. Cyfry, emotki i pozostałe
// znaki pozostają bez zmian.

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

module.exports = { toSmallCaps };
