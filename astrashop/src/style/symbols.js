// 🍃 AstraShop ˈ symbole i mapy liter – wszystko w jednym miejscu
const config = require('../config.js');

// Symbole używane w całym bocie (dokładnie te znaki)
const SYM = {
  sep: config.sep || 'ˈ', // U+02C8 – emotka ˈ tekst
  times: '×', // U+00D7 – nazwa × tytuł
  tm: '™', // U+2122 – po nazwie marki
  bullet: '•', // U+2022 – nazwy kanałów i kategorii
  dot: '·', // U+00B7 – zamiast spacji w nazwach kanałów
  laquo: '«', // U+00AB – początek nazwy kategorii
  raquo: '»', // U+00BB – strzałka przed wezwaniem do akcji
  copy: '©', // U+00A9 – stopka
  link: '➜', // U+279C – odnośniki
  wait: '⏳',
  ok: '✅',
  no: '❌',
};

// a) fancyLower – nazwy kanałów, kategorii i stopka: e→ɛ, E→Ɛ, i→ı (kropka tylko na początku słowa), u→ʋ, U→Ʋ
const LOWER_MAP = { e: 'ɛ', E: 'Ɛ', i: 'ı', u: 'ʋ', U: 'Ʋ' };
const jestLitera = (ch) => /\p{L}/u.test(ch || '');
function fancyLower(text) {
  const s = String(text ?? '');
  let out = '';
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    const poczatekSlowa = !jestLitera(s[k - 1]);
    if (ch === 'i' && poczatekSlowa) out += 'i';
    else out += LOWER_MAP[ch] || ch;
  }
  return out;
}

// b) fancyTitle – nagłówek w ramce: WIELKIE litery + E→Ɛ, polskie bez ogonków
const TITLE_MAP = { E: 'Ɛ', Ę: 'Ɛ', Ó: 'O', Ż: 'Z', Ź: 'Z', Ł: 'L', Ą: 'A', Ś: 'S', Ć: 'C', Ń: 'N' };
const fancyTitle = (text) =>
  String(text ?? '')
    .toUpperCase()
    .replace(/[EĘÓŻŹŁĄŚĆŃ]/g, (c) => TITLE_MAP[c]);

// małe kapitaliki – opcjonalnie dla nazwy marki (config.brandStyle = 'smallcaps')
const SMALL_CAPS = { a: 'ᴀ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', o: 'ᴏ', u: 'ᴜ', q: 'ǫ', r: 'ʀ', t: 'ᴛ', n: 'ɴ', m: 'ᴍ', s: 'ꜱ', k: 'ᴋ', l: 'ʟ', i: 'ɪ' };
const smallCaps = (text) => String(text ?? '').replace(/[a-z]/g, (c) => SMALL_CAPS[c] || c);

// nazwa marki w nagłówku: ASTRASHOP™ / Aꜱᴛʀᴀꜱhᴏᴘ™ / AstraShop™
function brandFancy() {
  const n = config.name;
  const styl = config.brandStyle === 'smallcaps' ? smallCaps(n) : config.brandStyle === 'plain' ? n : fancyTitle(n);
  return `${styl}${SYM.tm}`;
}

// nazwy kanałów: „││🎫•stwórz·tıckɛt” (Discord zamienia spacje w kanałach tekstowych na „-”, więc bez spacji)
const slowa = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join(SYM.dot);
const channelName = (emoji, nazwa) => `${config.channelPrefix}${emoji}${SYM.bullet}${fancyLower(slowa(nazwa)).toLowerCase()}`.slice(0, 100);
// kanał z licznikiem: „││✅•lɛgıt·chɛck→123”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}→${liczba}`.slice(0, 100);
// kanały ticketów: „││🎁•nitro·marek” – kategoria + nick bez podmiany liter (jak w spec)
const ticketChannelName = (emoji, slug, nick) => `${config.channelPrefix}${emoji}${SYM.bullet}${slowa(`${slug} ${nick}`).toLowerCase()}`.slice(0, 100);
// kategorie: „« 🍃 ˈ AstraShop • Strɛfa Klıɛnta”
const categoryName = (sekcja) => `${SYM.laquo} ${config.brandEmoji} ${SYM.sep} ${fancyLower(config.name)} ${SYM.bullet} ${fancyLower(sekcja)}`.slice(0, 100);
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 24) || 'klient';

module.exports = { SYM, LOWER_MAP, TITLE_MAP, SMALL_CAPS, fancyLower, fancyTitle, smallCaps, brandFancy, channelName, counterName, ticketChannelName, categoryName, cleanNick };
