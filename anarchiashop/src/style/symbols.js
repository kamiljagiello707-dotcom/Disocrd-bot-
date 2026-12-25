// ⚔️ AnarchiaShop︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  dot: 'ˑ', // zamiast spacji w nazwach kanałów
  copy: '©',
  link: '➔', // licznik w nazwie kanału („🌟ヽopιnιεˑklιεntów➔12”)
};

// litery w nazwach kanałów, kategorii i rang: „panel klienta” → „pɑnεl klιεntɑ” (polskie znaki zostają)
const LITERY = { a: 'ɑ', e: 'ε', i: 'ι' };
const stylizuj = (s) => String(s ?? '').replace(/[aei]/g, (c) => LITERY[c]);

// nagłówki: „Panel Klienta” → „ᴘᴀɴᴇʟ ᴋʟɪᴇɴᴛᴀ” (polskie znaki zostają: „ᴍᴇᴛᴏᴅʏ ᴘłᴀᴛɴᴏśᴄɪ”)
const KAPITALIKI = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};
const kapitaliki = (s) => String(s ?? '').toLowerCase().replace(/[a-z]/g, (c) => KAPITALIKI[c]);
// litery w nagłówku (jeden przełącznik w configu)
const naglowek = (s) => {
  const t = String(s ?? '').replace(/`/g, 'ˋ').replace(/\s+/g, ' ').trim();
  return config.headerLetters === 'zwykle' ? t : kapitaliki(t);
};

// słowa do nazwy kanału: „topka zaproszeń” → „topkɑˑzɑproszεń”
const slowa = (nazwa) => stylizuj(String(nazwa ?? '').trim().toLowerCase().split(/[\s_-]+/).filter(Boolean).join(SYM.dot));

// „📬ヽzɑproszεnιɑ”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „🎖️ヽlεgιtˑchεckι➔12”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}${SYM.link}${liczba}`.slice(0, 100);
// „🆘︲pomoc-nick”
const ticketChannelName = (emoji, typ, nick) => `${emoji}${config.ticketSep}${typ}-${nick}`.slice(0, 100);
// „⚔️︲Dlɑ Klιεntɑ” (kategorie i rangi)
const categoryName = (nazwa) => `${config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`.slice(0, 100);
const roleName = (nazwa, raw = false) => (raw ? String(nazwa) : `${config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`).slice(0, 100);
// marka w tekście
const brandText = () => config.brandText || config.name;

// „Łąka” → „Laka” (nicki w nazwach kanałów, klucze cenników)
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'klient';

module.exports = { SYM, naglowek, channelName, counterName, ticketChannelName, categoryName, roleName, brandText, bezOgonkow, cleanNick };
