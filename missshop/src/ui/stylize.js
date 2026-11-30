// Stylizacja nazw: stylize() – lekka podmiana liter (mapa w config.json → style.charMap),
// smallCaps() – kapitaliki do nagłówków. Polskie znaki zostają bez zmian.
const config = require('../core/config');

const SMALL = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ',
  n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

function stylize(text) {
  const map = config.style?.charMap || {};
  return [...String(text ?? '')].map((ch) => map[ch] ?? ch).join('');
}

function smallCaps(text) {
  return [...String(text ?? '')].map((ch) => (/[a-z]/i.test(ch) ? SMALL[ch.toLowerCase()] : ch)).join('');
}

// nazwa sklepu w nagłówku (style.headerMode: smallcaps | stylize | plain) i w treści / stopce
function nazwaNaglowek() {
  const mode = config.style?.headerMode || 'smallcaps';
  if (mode === 'plain') return config.shopName;
  if (mode === 'stylize') return stylize(config.shopName);
  return smallCaps(stylize(config.shopName));
}
const nazwa = () => stylize(config.shopName);

module.exports = { stylize, smallCaps, nazwaNaglowek, nazwa };
