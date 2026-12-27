// 🍊 OrangeStore︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  dot: config.channelJoin || '·', // zamiast spacji w nazwach kanałów
  copy: '©',
};

// ozdobne litery: „panel klienta” → „pɑnεl klιεntɑ” (polskie znaki zostają) – nazwy kanałów, kategorii i rang
const LITERY = { a: 'ɑ', e: 'ε', i: 'ι' };
const stylizuj = (s) => String(s ?? '').replace(/[aei]/g, (c) => LITERY[c]);

// to samo w tekstach paneli, ale oszczędniej – żeby dało się czytać (config.letters):
//   'czasem' = 1 litera w słowie, 2 w długim (od 8 liter), krótkie słowa bez zmian; w zdaniach tylko słowa **pogrubione** i __podkreślone__
//   'zawsze' = każde a, e, i  •  false = zwykłe litery. Marka zawsze cała („OrɑngεStorε”).
// Przyciski, menu, nazwy danych („**Cena:**”), szare zdania i duże nagłówki mają zwykłe litery (zostaje tylko marka) – to się czyta i klika.
// Zwykłe zostaje wszystko, co się klika albo przepisuje: linki, adresy („play.serwer.pl”), wzmianki, słowa z cyfrą albo „_” (kody, nicki)
// i to, co przejdzie przez doslownie()
const [OD, DO] = ['\uE000', '\uE001'];
const doslownie = (s) => `${OD}${s ?? ''}${DO}`;
const ZOSTAJE = /(\uE000[^\uE001]*\uE001?|<[^<>\s]+>|\]\([^()\s]*\)|https?:\/\/\S+|@everyone|@here|[\p{L}\d-]+(?:\.[\p{L}\d-]+)+(?:\/\S*)?|\p{L}*\d[\p{L}\d_]*|\p{L}+_[\p{L}\d]+)/u;
const SLOWA = new RegExp(`${[config.name, config.brandText].filter(Boolean).join('|')}|\\p{L}+`, 'giu');
const MARKI = new Set([config.name, config.brandText].filter(Boolean).map((m) => m.toLowerCase()));
function slowo(s, wyroznione) {
  if (MARKI.has(s.toLowerCase())) return stylizuj(s);
  let zostalo = !wyroznione || s.length < 4 ? 0 : s.length < 8 ? 1 : 2;
  return s.replace(/[aei]/g, (c) => (zostalo-- > 0 ? LITERY[c] : c));
}
const samaMarka = (s) => (config.letters === false ? s : s.replace(SLOWA, (w) => slowo(w, false)));
const ozdob = (s, wyroznione = true) => (config.letters === false ? s : config.letters === 'czasem' ? s.replace(SLOWA, (w) => slowo(w, wyroznione)) : stylizuj(s));
// zdanie: stan = {} pamięta, czy jesteśmy w środku **pogrubienia**, __podkreślenia__ albo szarej linii „-# ” (tekst przychodzi w kawałkach, bo pigułki i emotki idą osobno)
function wZdaniu(s, stan) {
  return s
    .split(/(\*\*|__|\n|(?<=^|\n)(?:> )?-# )/)
    .map((k) => {
      if (k === '**') stan.gruby = !stan.gruby;
      else if (k === '__') stan.podkreslony = !stan.podkreslony;
      else if (k === '\n') stan.gruby = stan.podkreslony = stan.szary = false;
      else if (k.endsWith('-# ')) stan.szary = true;
      else return stan.szary ? samaMarka(k) : ozdob(k, Boolean(stan.gruby || stan.podkreslony));
      return k;
    })
    .join('');
}
// nazwa danych („**Do Zapłaty:** …” i „**Nitro Gift** - …”) – zwykłe litery
const NAZWA_DANYCH = /\*\*([^*\n\uE000\uE001]+)(:\*\*|\*\*(?= - ))/g;
// bez stanu = mały nagłówek: wszystkie słowa po równo
const litery = (s, stan) => String(s ?? '').replace(NAZWA_DANYCH, (_, t, koniec) => `**${doslownie(t)}${koniec}`).split(ZOSTAJE).map((k, i) => (i % 2 ? k : stan ? wZdaniu(k, stan) : ozdob(k))).join('').replace(/[\uE000\uE001]/g, '');

// przycisk, opcja menu, „Wybierz…”: zwykłe litery, a marka jak wszędzie
const etykieta = (s) => String(s ?? '').split(ZOSTAJE).map((k, i) => (i % 2 ? k : samaMarka(k))).join('').replace(/[\uE000\uE001]/g, '');

// duże nagłówki: „Panel Klienta” → „ᴘᴀɴᴇʟ ᴋʟɪᴇɴᴛᴀ” (polskie znaki zostają)
const KAPITALIKI = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 's', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};
const kapitaliki = (s) => String(s ?? '').toLowerCase().replace(/[a-z]/g, (c) => KAPITALIKI[c]);
// litery w nagłówku (jeden przełącznik w configu)
const naglowek = (s) => {
  const t = String(s ?? '').replace(/`/g, 'ˋ').replace(/\s+/g, ' ').trim();
  return config.headerLetters === 'zwykle' ? litery(t) : kapitaliki(samaMarka(t.toLowerCase()));
};

// słowa do nazwy kanału: „topka zaproszeń” → „topkɑ·zɑproszεń”
const slowa = (nazwa) => stylizuj(String(nazwa ?? '').trim().toLowerCase().split(/[\s_-]+/).filter(Boolean).join(SYM.dot));
// „🍊” + „Zakupki” → „«· 🍊︲OrɑngεStorε • Zɑkupkι ·»” (config.categoryStyle)
const kategoria = (emoji, nazwa) => String(config.categoryStyle || '{emoji}︲{name}').replace('{emoji}', () => emoji).replace('{name}', () => nazwa).slice(0, 100);

// „📬ヽzɑproszεnιɑ”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „🧃ヽlεgιt·chεckι➔12”, a gdy nazwa ma w sobie {n} (statystyki na kanałach głosowych) – „🧡ヽKlιεncι: 12”
const counterName = (emoji, nazwa, liczba) => (nazwa.includes('{n}') ? voiceName(emoji, nazwa.replace('{n}', liczba)) : `${channelName(emoji, nazwa)}${config.counterStyle.replace('{n}', liczba)}`).slice(0, 100);
// ta sama nazwa bez żywej liczby (i bez znaku FE0F przy emotce, który Discord potrafi zgubić) – po niej /setup poznaje swój kanał
const bezLicznika = (nazwa) => {
  const [przed, po] = config.counterStyle.split('{n}');
  const s = String(nazwa).replace(/\uFE0F/g, '');
  const i = s.lastIndexOf(przed);
  const liczba = i > 0 && s.endsWith(po) ? s.slice(i + przed.length, s.length - po.length) : '';
  return /^\d+$/.test(liczba) ? s.slice(0, i) : s.replace(/: [\d .,]+( [A-Z]{3})?$/, '');
};
// kanał głosowy może mieć duże litery i spacje
const voiceName = (emoji, nazwa) => `${emoji}${config.channelSep}${String(nazwa).split(/(\d[\d .,]*(?:[A-Z]{3})?)/).map((k, i) => (i % 2 ? k : stylizuj(k))).join('')}`.slice(0, 100);
// „🛟︲pomoc-nick”
const ticketChannelName = (emoji, typ, nick) => `${emoji}${config.ticketSep}${typ}-${nick}`.slice(0, 100);
// „«· 🍊︲OrɑngεStorε • Zɑkupkι ·»”
const categoryName = (emoji, nazwa) => kategoria(emoji || config.brandEmoji, stylizuj(nazwa));
// kategoria sprzedawcy: „«· 🧺︲OrɑngεStorε • Fala ·»”
const ownCategoryName = (nick) => kategoria(config.roles.find((r) => r.key === 'seller').emoji, nick);
// czy to nazwa kategorii sprzedawcy (kto by to nie był)
const isOwnCategory = (nazwa) => {
  const [przed, po] = ownCategoryName('\0').split('\0');
  return String(nazwa).startsWith(przed) && String(nazwa).endsWith(po);
};
// „👑︲Włɑścιcιεl”
const roleName = (nazwa, emoji, raw = false) => (raw ? String(nazwa) : `${emoji || config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`).slice(0, 100);
// „🍊ヽOrɑngεStorε™”
const serverName = (nazwa) => `${config.brandEmoji}${config.channelSep}${stylizuj(nazwa)}`.slice(0, 100);
// marka w tekście, nagłówku i stopce: „OrangeStore™”
const brandText = () => `${config.brandText || config.name}${config.brandMark || ''}`;

// „Łąka” → „Laka” (nicki w nazwach kanałów, produkty w legit checkach)
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'klient';

module.exports = { SYM, litery, etykieta, doslownie, naglowek, channelName, counterName, bezLicznika, voiceName, ticketChannelName, categoryName, ownCategoryName, isOwnCategory, roleName, serverName, brandText, bezOgonkow, cleanNick };
