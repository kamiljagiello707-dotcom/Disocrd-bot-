// 📢 Reklamuj™︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  tm: '™',
  dot: '·', // zamiast spacji w nazwach kanałów
  copy: '©',
  link: '➜', // licznik w nazwie kanału („✅︲lεgιt·chεcks➜12”)
};

// litery w nazwach kanałów, kategorii i rang: „zaproszenia” → „zɑproszεnιɑ” (polskie znaki zostają)
const LITERY = { a: 'ɑ', e: 'ε', i: 'ι', w: 'ω' };
const stylizuj = (s) => String(s ?? '').replace(/[aeiw]/g, (c) => LITERY[c]);

// nagłówki: małe kapitaliki „Nowa Osoba” → „ɴᴏᴡᴀ ᴏsᴏʙᴀ” (polskie litery = kapitalik + ogonek / kreska)
const KAPITALIKI = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
  ą: 'ᴀ\u0328', ę: 'ᴇ\u0328', ó: 'ᴏ\u0301', ś: 's\u0301', ć: 'ᴄ\u0301', ń: 'ɴ\u0301', ź: 'ᴢ\u0301', ż: 'ᴢ\u0307', ł: 'ᴌ',
};
const kapitaliki = (s) => [...String(s ?? '').normalize('NFC').toLowerCase()].map((c) => KAPITALIKI[c] ?? c).join('');

// słowa do nazwy kanału: „metody płatności” → „mεtody·płɑtnoścι”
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
// „✅︲lεgιt·chεcks➜12”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}${SYM.link}${liczba}`.slice(0, 100);
// „🛒︲nick”
const ticketChannelName = (emoji, nick) => `${emoji}${config.ticketSep}${nick}`.slice(0, 100);
// „Rεklɑmuj™︲Zɑufɑnιε” (kategorie) i „📢︲Klιεnt 50+” (rangi)
const categoryName = (nazwa) => `${brandText()}${SYM.tm}${SYM.sep}${stylizuj(nazwa)}`.slice(0, 100);
const roleName = (nazwa) => `${config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`.slice(0, 100);
// marka w tekście: Rεklɑmuj
const brandText = () => config.brandText || config.name;

// nick do nazwy kanału: małe litery, bez znaków specjalnych (podkreślnik i kropka zostają)
const cleanNick = (nick) =>
  String(nick ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9_.]/g, '')
    .slice(0, 24) || 'klient';

// własny kanał klienta: „Pixel SMP 🎮 | 1.21” → „📣︲pixel·smp·1.21” (nazwa serwera klienta zostaje bez podmiany liter)
const adChannelName = (emoji, serwer) => {
  const czysta = kropki(String(serwer ?? '').replace(/[™®©]/g, '').normalize('NFKC').replace(/[^\p{L}\p{N}.\s_-]+/gu, ' ')).replace(/^[.·]+|[.·]+$/g, '').slice(0, 60);
  return `${emoji}${config.channelSep}${czysta || 'reklama'}`.slice(0, 100);
};

module.exports = { SYM, stylizuj, kapitaliki, slowa, channelName, counterName, ticketChannelName, categoryName, roleName, brandText, cleanNick, adChannelName };
