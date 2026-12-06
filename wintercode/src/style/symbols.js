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
// ───── nazwy na serwerze (config.names) ─────
const N = config.names || {};
const NS = N.sep ?? S; // „ヽ”
const J = N.join ?? '-'; // „·” między słowami
// podmiana liter: „cennik” → „cεnnık” (polskie znaki zostają)
const styl = (tekst) => [...String(tekst ?? '')].map((ch) => N.map?.[ch] ?? ch).join('');
const slowaJ = (nazwa) => slowa(nazwa).split('-').join(J);
// marka w nazwach: „WıntεrCodε™”
const brandName = () => `${styl(config.name)}™`;
// kanały: „🎫ヽstwórz·tıckεt”
const channelName = (emoji, nazwa) => `${emoji}${NS}${styl(slowaJ(nazwa).toLowerCase())}`.slice(0, 100);
// kanał z licznikiem: „✅ヽlεgıt·chεck→123”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}→${liczba}`.slice(0, 100);
// tickety: „🤖ヽbot·marek” (nick bez podmiany liter – łatwo go wyszukać)
const ticketChannelName = (emoji, slug, nick) => `${emoji}${NS}${[styl(slowaJ(slug).toLowerCase()), String(nick ?? '').toLowerCase()].filter(Boolean).join(J)}`.slice(0, 100);
// kategorie: „❄️ヽWıntεrCodε™ • Zakupy”
const categoryName = (emoji, nazwa) =>
  (N.category ? N.category.replace('{emoji}', N.emoji || emoji).replace('{marka}', brandName()).replace('{nazwa}', styl(nazwa)) : `${emoji}${NS}${nazwa}`).slice(0, 100);
// głosowe: „🔊ヽPogadanka” (spacje i wielkie litery zostają)
const voiceName = (emoji, nazwa) => `${emoji}${NS}${styl(nazwa)}`.slice(0, 100);
// rangi: „ヽWıntεrCodε™ • Developer” (sama nazwa rangi bez podmiany liter)
const roleName = (nazwa) => (N.role ? N.role.replace('{marka}', brandName()).replace('{nazwa}', nazwa) : nazwa).slice(0, 100);
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 24) || 'klient';

module.exports = { SYM, boldSans, fancyTitle, brandText, brandName, styl, channelName, counterName, ticketChannelName, categoryName, voiceName, roleName, cleanNick, slowa };
