// ⚔️ AnarchiaShop︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  dot: 'ˑ', // zamiast spacji w nazwach kanałów
  kropka: '•', // marka • nazwa kategorii
  copy: '©',
  link: '➔', // licznik w nazwie kanału („🌟ヽopιnιεˑklιεntów➔12”)
};

// ozdobne litery: „panel klienta” → „pɑnεl klιεntɑ” (polskie znaki zostają) – nazwy kanałów, kategorii i rang
const LITERY = { a: 'ɑ', e: 'ε', i: 'ι' };
const stylizuj = (s) => String(s ?? '').replace(/[aei]/g, (c) => LITERY[c]);

// to samo w tekstach paneli, ale oszczędniej – żeby dało się czytać (config.letters):
//   'czasem' = 1 litera w słowie, 2 w długim (od 8 liter), krótkie słowa bez zmian; w zdaniach tylko słowa **pogrubione** i __podkreślone__
//   'zawsze' = każde a, e, i  •  false = zwykłe litery. Marka zawsze cała („AnɑrchιɑShop”).
// Zwykłe zostaje wszystko, co się klika albo przepisuje: linki, adresy („play.serwer.pl”), wzmianki, słowa z cyfrą albo „_” (kody, nicki)
// i to, co przejdzie przez doslownie()
const [OD, DO] = ['\uE000', '\uE001'];
const doslownie = (s) => `${OD}${s ?? ''}${DO}`;
const ZOSTAJE = /(\uE000[^\uE001]*\uE001?|<[^<>\s]+>|\]\([^()\s]*\)|https?:\/\/\S+|@everyone|@here|[\p{L}\d-]+(?:\.[\p{L}\d-]+)+(?:\/\S*)?|\p{L}*\d[\p{L}\d_]*|\p{L}+_[\p{L}\d]+)/u;
const SLOWA = new RegExp(`${[config.name, config.brandHeader, config.brandText].filter(Boolean).join('|')}|\\p{L}+`, 'giu');
const MARKI = new Set([config.name, config.brandHeader, config.brandText].filter(Boolean).map((m) => m.toLowerCase()));
function slowo(s, wyroznione) {
  if (MARKI.has(s.toLowerCase())) return stylizuj(s);
  let zostalo = !wyroznione || s.length < 4 ? 0 : s.length < 8 ? 1 : 2;
  return s.replace(/[aei]/g, (c) => (zostalo-- > 0 ? LITERY[c] : c));
}
const ozdob = (s, wyroznione = true) => (config.letters === false ? s : config.letters === 'czasem' ? s.replace(SLOWA, (w) => slowo(w, wyroznione)) : stylizuj(s));
// zdanie: stan = {} pamięta, czy jesteśmy w środku **pogrubienia**, __podkreślenia__ albo linii z „###” (tekst przychodzi w kawałkach, bo pigułki i emotki idą osobno)
function wZdaniu(s, stan) {
  return s
    .split(/(\*\*|__|\n|^#{1,3} |(?<=\n)#{1,3} )/)
    .map((k) => {
      if (k === '**') stan.gruby = !stan.gruby;
      else if (k === '__') stan.podkreslony = !stan.podkreslony;
      else if (k === '\n') stan.gruby = stan.podkreslony = stan.naglowek = false;
      else if (/^#{1,3} $/.test(k)) stan.naglowek = true;
      else return ozdob(k, Boolean(stan.gruby || stan.podkreslony || stan.naglowek));
      return k;
    })
    .join('');
}
// bez stanu = etykieta (przycisk, opcja menu, mały nagłówek): wszystkie słowa po równo
const litery = (s, stan) => String(s ?? '').split(ZOSTAJE).map((k, i) => (i % 2 ? k : stan ? wZdaniu(k, stan) : ozdob(k))).join('').replace(/[\uE000\uE001]/g, '');

// nagłówki: „Panel Klienta” → „ᴘɑɴᴇʟ ᴋʟιᴇɴᴛᴀ” (polskie znaki zostają)
const KAPITALIKI = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};
const kapitaliki = (s) => String(s ?? '').toLowerCase().replace(/[a-z]/g, (c) => KAPITALIKI[c]);
// litery w nagłówku (jeden przełącznik w configu)
const naglowek = (s) => {
  const t = String(s ?? '').replace(/`/g, 'ˋ').replace(/\s+/g, ' ').trim();
  return config.headerLetters === 'zwykle' ? litery(t) : kapitaliki(ozdob(t.toLowerCase()));
};

// słowa do nazwy kanału: „topka zaproszeń” → „topkɑˑzɑproszεń”
const slowa = (nazwa) => stylizuj(String(nazwa ?? '').trim().toLowerCase().split(/[\s_-]+/).filter(Boolean).join(SYM.dot));

// „📬ヽzɑproszεnιɑ”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „🎖️ヽlεgιtˑchεckι➔12”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}${SYM.link}${liczba}`.slice(0, 100);
// „🆘︲pomoc-nick”
const ticketChannelName = (emoji, typ, nick) => `${emoji}${config.ticketSep}${typ}-${nick}`.slice(0, 100);
// „⚔️ヽAnɑrchιɑ Shop • Dlɑ Klιεntɑ”
const categoryName = (nazwa) => `${config.brandEmoji}${config.channelSep}${stylizuj(config.brandHeader)} ${SYM.kropka} ${stylizuj(nazwa)}`.slice(0, 100);
// „👑︲Włɑścιcιεl”
const roleName = (nazwa, emoji, raw = false) => (raw ? String(nazwa) : `${emoji || config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`).slice(0, 100);
// „⚔️ヽAnɑrchιɑ Shop × Sεzon 1”
const serverName = (nazwa) => `${config.brandEmoji}${config.channelSep}${stylizuj(nazwa)}`.slice(0, 100);
// wygląd kategorii z poprzednich wersji („⚔️︲Lobby”) – po nim /setup poznaje swoje i daje im nową nazwę
const dawnaKategoria = (nazwa) => `${config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`;
// marka w tekście
const brandText = () => config.brandText || config.name;

// „Łąka” → „Laka” (nicki w nazwach kanałów, klucze cenników)
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'klient';

module.exports = { SYM, litery, doslownie, naglowek, channelName, counterName, ticketChannelName, categoryName, dawnaKategoria, roleName, serverName, brandText, bezOgonkow, cleanNick };
