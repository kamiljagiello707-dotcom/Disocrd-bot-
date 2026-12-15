// 🎮 TanieGierki︲symbole i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || 'ˈ', // U+02C8 – emotka ˈ tekst
  times: '×', // marka × tytuł
  tm: '™',
  bullet: '•',
  dot: '·', // zamiast spacji w nazwach kanałów
  copy: '©',
  link: '➜', // licznik w nazwie kanału („lεgιт·chεcks➜12”)
};

// podmiana liter (małe litery): e→ε, i→ι, t→т
const zMapa = (mapa) => (s) =>
  [...String(s ?? '')].map((ch) => mapa[ch] || ch).join('');
const fancyChannel = zMapa(config.channelLetters || {});
const fancyCat = zMapa(config.catLetters || {});

// słowa do nazwy kanału: „stwórz ticketa” → „stwórz·ticketa”
const slowa = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join(SYM.dot);

// „💳ヽmεтody·płaтnoścι”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${fancyChannel(slowa(nazwa))}`.slice(0, 100);
// „✅ヽlεgιт·chεcks➜12”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}${SYM.link}${liczba}`.slice(0, 100);
// „🛒⠀•⠀nick”
const ticketChannelName = (emoji, nick) => `${emoji}${config.ticketSep}${nick}`.slice(0, 100);
// „🎮 ヽ Taniε Giεrki™ • Zamówiεnia!”
const categoryName = (nazwa) => `${config.brandEmoji} ${config.channelSep} ${config.brandSpaced}${SYM.tm} ${SYM.bullet} ${fancyCat(nazwa)}!`.slice(0, 100);
// „ヽTaniε Giεrki™ • Sprzεdawca”
const roleName = (nazwa) => `${config.channelSep}${config.brandSpaced}${SYM.tm} ${SYM.bullet} ${fancyCat(nazwa)}`.slice(0, 100);
// marka w tekście: TaniεGiεrki
const brandText = () => config.brandText || config.name;

// nick do nazwy kanału: małe litery, bez znaków specjalnych (podkreślnik i kropka zostają)
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24) || 'klient';

module.exports = { SYM, fancyChannel, fancyCat, slowa, channelName, counterName, ticketChannelName, categoryName, roleName, brandText, cleanNick };
