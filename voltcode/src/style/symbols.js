// ⚡ VoltCode ▸ symbole i nazwy kanałów – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  arrow: config.sep || '▸', // U+25B8 – etykieta ▸ wartość
  dot: '·', // U+00B7 – stopka, listy w jednej linii
  mid: '・', // U+30FB – nazwy kanałów: 🎫・tickety (Discord tego nie zamienia na „-”)
  copy: '©',
  tm: '™',
  ok: '✅',
  no: '❌',
};

// słowa do nazwy kanału: „stwórz ticket” → „stwórz-ticket”
const slowa = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .toLowerCase()
    .split(/[\s_·-]+/)
    .filter(Boolean)
    .join('-');
// kanały: „🎫・tickety”
const channelName = (emoji, nazwa) => `${emoji}${SYM.mid}${slowa(nazwa)}`.slice(0, 100);
// licznik: „⭐・opinie・128”
const counterName = (emoji, nazwa, liczba) => `${emoji}${SYM.mid}${slowa(nazwa)}${SYM.mid}${liczba}`.slice(0, 100);
// tickety: „🟡・zakup-marek”
const ticketChannelName = (emoji, slug, nick) => `${emoji}${SYM.mid}${[slug, nick].filter(Boolean).join('-').toLowerCase()}`.slice(0, 100);
// kategorie: „⚡ ▸ Sklep”
const categoryName = (sekcja) => `${config.brandEmoji} ${SYM.arrow} ${sekcja}`.slice(0, 100);
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 24) || 'klient';

module.exports = { SYM, slowa, channelName, counterName, ticketChannelName, categoryName, cleanNick };
