// 💧 Anatrade™︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  tm: '™',
  dot: '·', // zamiast spacji w nazwach kanałów
  copy: '©',
  link: '➜', // licznik w nazwie kanału („🎖️︲lεgιt·chεckι➜12”)
};

// litery w nazwach kanałów, kategorii i rang: „zaproszenia” → „zɑproszεnιɑ” (polskie znaki zostają)
const LITERY = { a: 'ɑ', e: 'ε', i: 'ι', w: 'ω' };
const stylizuj = (s) => String(s ?? '').replace(/[aeiw]/g, (c) => LITERY[c]);
// nagłówki: „Panel Klienta” → „Pɑnεl Klιεntɑ” (samo a, e, i – „w” zostaje, bo w ramce źle się czyta)
const tytulowe = (s) => String(s ?? '').replace(/[aei]/g, (c) => LITERY[c]);

// drugi wygląd nagłówków (config.headerLetters: 'kapitaliki'): „Nowa Osoba” → „ɴᴏᴡᴀ ᴏsᴏʙᴀ” (polskie litery = kapitalik + ogonek / kreska)
const KAPITALIKI = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
  ą: 'ᴀ\u0328', ę: 'ᴇ\u0328', ó: 'ᴏ\u0301', ś: 's\u0301', ć: 'ᴄ\u0301', ń: 'ɴ\u0301', ź: 'ᴢ\u0301', ż: 'ᴢ\u0307', ł: 'ᴌ',
};
const kapitaliki = (s) => [...String(s ?? '').normalize('NFC').toLowerCase()].map((c) => KAPITALIKI[c] ?? c).join('');

// słowa do nazwy kanału: „topka zaproszeń” → „topkɑ·zɑproszεń”
const kropki = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join(SYM.dot);
const slowa = (nazwa) => stylizuj(kropki(nazwa));

// „📬︲zɑproszεnιɑ”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „🎖️︲lεgιt·chεckι➜12”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}${SYM.link}${liczba}`.slice(0, 100);
// „💸︲nick”
const ticketChannelName = (emoji, nick) => `${emoji}${config.ticketSep}${nick}`.slice(0, 100);
// „Anɑtrɑdε™︲Cεnnιk” (kategorie) i „💧︲Klιεnt” (rangi)
const categoryName = (nazwa) => `${brandText()}${SYM.tm}${SYM.sep}${stylizuj(nazwa)}`.slice(0, 100);
const roleName = (nazwa) => `${config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`.slice(0, 100);
// marka w tekście: Anɑtrɑdε
const brandText = () => config.brandText || config.name;
// litery w nagłówku (jeden przełącznik w configu)
const naglowek = (s) => (config.headerLetters === 'kapitaliki' ? kapitaliki(s) : config.headerLetters === 'zwykle' ? String(s ?? '') : tytulowe(s));

// „Łąka” → „Laka” (nicki w nazwach kanałów, klucze cenników, nazwy plików)
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
// nick do nazwy kanału: małe litery, bez znaków specjalnych (podkreślnik i kropka zostają)
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_.]/g, '').slice(0, 24) || 'klient';

module.exports = { SYM, naglowek, channelName, counterName, ticketChannelName, categoryName, roleName, brandText, bezOgonkow, cleanNick };
