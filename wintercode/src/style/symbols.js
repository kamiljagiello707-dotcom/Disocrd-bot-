// ❄️ WinterCode︲symbole, gruba czcionka nagłówków i nazwy kanałów – wszystko w jednym miejscu
const config = require('../config.js');

const ss = config.sepSpace ?? '';
// Symbole używane w całym bocie (dokładnie te znaki)
const SYM = {
  sep: `${ss}${config.sep || '︲'}${ss}`, // U+FE32 – emotka︲tekst (bez spacji)
  times: '×', // U+00D7 – marka × tytuł
  tm: '™', // U+2122 – po nazwie marki
  copy: '©', // U+00A9 – stopka
  raquo: '»', // U+00BB – wiersze w tickecie
  link: '➜', // U+279C – odnośniki
  ok: '✅',
  no: '❌',
};

// gruba czcionka (Mathematical Sans-Serif Bold) do „× 𝗧𝗜𝗧𝗨𝗟” – polskie litery dostają znak diakrytyczny, Ł zostaje
const BOLD_A = 0x1d5d4;
const BOLD_0 = 0x1d7ec;
const PL = { Ą: ['A', '̨'], Ę: ['E', '̨'], Ó: ['O', '́'], Ś: ['S', '́'], Ć: ['C', '́'], Ń: ['N', '́'], Ź: ['Z', '́'], Ż: ['Z', '̇'] };
const boldZnak = (ch) => {
  if (/[A-Z]/.test(ch)) return String.fromCodePoint(BOLD_A + ch.charCodeAt(0) - 65);
  if (/[0-9]/.test(ch)) return String.fromCodePoint(BOLD_0 + ch.charCodeAt(0) - 48);
  return ch;
};
const boldSans = (text) =>
  [...String(text ?? '').toUpperCase()].map((ch) => (PL[ch] ? boldZnak(PL[ch][0]) + PL[ch][1] : boldZnak(ch))).join('');
const fancyTitle = (text) => (config.header?.titleFont === 'upper' ? String(text ?? '').toUpperCase() : boldSans(text));

// marka: WinterCode (w tekście, stopce i nagłówku)
const brandText = () => config.brandText || config.name;

// słowa do nazwy kanału: „stwórz ticket” → „stwórz-ticket”
const slowa = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join('-');
const S = config.sep || '︲';
// kanały: „🎫︲stwórz-ticket”
const channelName = (emoji, nazwa) => `${emoji}${S}${slowa(nazwa).toLowerCase()}`.slice(0, 100);
// kanał z licznikiem: „✅︲legit-check→123”
const counterName = (emoji, nazwa, liczba) => `${emoji}${S}${slowa(nazwa).toLowerCase()}→${liczba}`.slice(0, 100);
// tickety: „🛒︲zakup-marek”
const ticketChannelName = (emoji, slug, nick) => `${emoji}${S}${[slug, nick].filter(Boolean).join('-').toLowerCase()}`.slice(0, 100);
// kategorie: „🛒︲Tickety Zakup”
const categoryName = (emoji, nazwa) => `${emoji}${S}${nazwa}`.slice(0, 100);
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 24) || 'klient';

module.exports = { SYM, boldSans, fancyTitle, brandText, channelName, counterName, ticketChannelName, categoryName, cleanNick, slowa };
