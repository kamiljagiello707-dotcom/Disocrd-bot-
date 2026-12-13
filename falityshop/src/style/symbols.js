// 💎 FalityShop︲symbole i mapy liter – wszystko w jednym miejscu
const config = require('../config.js');

// Symbole używane w całym bocie (dokładnie te znaki)
const SYM = {
  sep: config.sep || 'ˈ', // U+02C8 – emotka ˈ tekst
  times: '×', // U+00D7 – nazwa × tytuł
  tm: '™', // U+2122 – po nazwie marki
  bullet: '•', // U+2022 – nazwy kanałów i kategorii
  kat: '・', // U+30FB – stopka „logo・FalityShop © 2026”
  dot: '·', // U+00B7 – zamiast spacji w nazwach kanałów
  laquo: '«', // U+00AB – początek nazwy kategorii
  raquo: '»', // U+00BB – strzałka przed wezwaniem do akcji
  copy: '©', // U+00A9 – stopka
  link: '➜', // U+279C – odnośniki
  wait: '⏳',
  ok: '✅',
  no: '❌',
};

// a) fancyLower – nazwy kanałów: e→ɛ, i→ı (kropka tylko na początku słowa) – jak w AquaCode („rɛkrutacja·zɛspół”)
const LOWER_MAP = config.channelLetters || { e: 'ɛ', E: 'Ɛ', i: 'ı' };
const jestLitera = (ch) => /\p{L}/u.test(ch || '');
function fancyLower(text) {
  const s = String(text ?? '');
  let out = '';
  for (let k = 0; k < s.length; k++) {
    const ch = s[k];
    const poczatekSlowa = !jestLitera(s[k - 1]);
    if (ch === 'i' && poczatekSlowa && !config.channelLettersStart) out += 'i'; // channelLettersStart = „ı” też na początku słowa („ınformacjɛ”)
    else out += LOWER_MAP[ch] || ch;
  }
  return out;
}

// b) fancyTitle – nagłówek w ramce: WIELKIE litery + E→Ɛ, Ę→Ɛ̨ – polskie Ł Ą Ó Ś zostają (DOŁĄCZ, ZƐSPOŁU)
const TITLE_MAP = { E: 'Ɛ', Ę: 'Ɛ̨' };
const fancyTitle = (text) =>
  String(text ?? '')
    .toUpperCase()
    .replace(/[EĘ]/g, (c) => TITLE_MAP[c]);

// małe kapitaliki – nagłówek w małej ramce jak w FoxShop: „ꜱᴛɪᴄʜꜱʜᴏᴘ™ × ᴛɪᴄᴋᴇᴛʏ” (polskie ą ć ę ł ń ó ś ź ż zostają)
const SMALL_CAPS = { a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ' };
const smallCaps = (text) =>
  String(text ?? '')
    .toLowerCase()
    .replace(/[a-z]/g, (c) => SMALL_CAPS[c] || c);
// tytuł w nagłówku: ᴛɪᴄᴋᴇᴛʏ (smallcaps) albo TƐCKƐTY (upper)
// 'caps' = zwykłe WIELKIE litery (WYSTAW OPINIĘ) • 'upper' = TƐCKƐTY • inne = ᴛɪᴄᴋᴇᴛʏ
const headerTitle = (text) => (config.titleStyle === 'caps' ? String(text ?? '').toUpperCase() : config.titleStyle === 'upper' ? fancyTitle(text) : smallCaps(text));

// nazwa marki w nagłówku: JUNGLEEXCHANGE™ (albo własna z config.brandHeader)
function brandFancy() {
  if (config.brandHeader) return `${config.brandHeader}${config.brandTm === false ? '' : SYM.tm}`;
  const n = config.name;
  const styl = config.brandStyle === 'smallcaps' ? smallCaps(n) : config.brandStyle === 'plain' ? n : fancyTitle(n);
  return `${styl}${SYM.tm}`;
}

// słowa do nazwy kanału: „stwórz ticket” → „stwórz·ticket”
const slowa = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join(SYM.dot);
// marka w tekście, kategoriach i stopce: MιstιcCommυnιty (config.brandText) – jak „AquaCodɛ” w AquaCode
const brandText = () => config.brandText || config.name;
// nazwy kanałów jak w AquaCode: „ǀ│ 🎫 • stwórz·tıckɛt” – zamiast zwykłej spacji config.channelSpace (zwykłą Discord zamienia na „-”)
const SP = () => config.channelSpace ?? '';
const CSEP = () => config.channelSep || SYM.bullet;
const channelName = (emoji, nazwa) => `${config.channelPrefix}${SP()}${emoji}${SP()}${CSEP()}${SP()}${fancyLower(slowa(nazwa)).toLowerCase()}`.slice(0, 100);
// kanał z licznikiem (bez prefiksu, jak „🌟 • opınıɛ·klıɛntow→142”): „✅ • lɛgıt·chɛck→123”
const counterName = (emoji, nazwa, liczba) => `${emoji}${SP()}${CSEP()}${SP()}${fancyLower(slowa(nazwa)).toLowerCase()}→${liczba}`.slice(0, 100);
// kanały ticketów jak w AquaCode: „🔒 ˈ zakup-marek”
const ticketChannelName = (emoji, slug, nick) => `${emoji}${SP()}${SYM.sep}${SP()}${[slug, nick].filter(Boolean).join('-').toLowerCase()}`.slice(0, 100);
// kategorie: „« 💎︲FalityShop · Tickety Zakup”
const categoryName = (sekcja) => `${SYM.laquo} ${config.brandEmoji}${config.sepTight ? SYM.sep : ` ${SYM.sep} `}${brandText()} ${SYM.dot} ${sekcja}`.slice(0, 100);
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 24) || 'klient';

module.exports = { SYM, LOWER_MAP, TITLE_MAP, SMALL_CAPS, fancyLower, fancyTitle, smallCaps, headerTitle, brandFancy, brandText, channelName, counterName, ticketChannelName, categoryName, cleanNick, slowa };
