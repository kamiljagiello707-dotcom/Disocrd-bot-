// 💧 FastBuy™︲symbole i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  tm: '™',
  dot: '·', // zamiast spacji w nazwach kanałów
  copy: '©',
  link: '➜', // licznik w nazwie kanału („✅︲legit·checks➜12”)
};

// słowa do nazwy kanału: „check seller” → „check·seller”
const slowa = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join(SYM.dot);

// „🔎︲check·seller”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „✅︲legit·checks➜12”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}${SYM.link}${liczba}`.slice(0, 100);
// „🔎︲nick”
const ticketChannelName = (emoji, nick) => `${emoji}${config.ticketSep}${nick}`.slice(0, 100);
// „💧︲Marketplace” (kategorie) i „💧︲Verified Seller” (rangi)
const categoryName = (nazwa) => `${config.brandEmoji}${SYM.sep}${nazwa}`.slice(0, 100);
const roleName = categoryName;
// marka w tekście: FastBuy
const brandText = () => config.brandText || config.name;

// nick do nazwy kanału: małe litery, bez znaków specjalnych (podkreślnik i kropka zostają)
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24) || 'client';

module.exports = { SYM, slowa, channelName, counterName, ticketChannelName, categoryName, roleName, brandText, cleanNick };
