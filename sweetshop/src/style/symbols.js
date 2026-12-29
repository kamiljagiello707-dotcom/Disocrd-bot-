// 🍬 SweetShop︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  dot: config.channelJoin || '·', // zamiast spacji w nazwach kanałów
  copy: '©',
};

// ozdobne litery: „panel klienta” → „pɑnɛl klɩɛntɑ” (polskie znaki zostają) – nazwy kanałów, kategorii i rang
const LITERY = { a: 'ɑ', e: 'ɛ', i: 'ɩ' };
const stylizuj = (s) => String(s ?? '').replace(/[aei]/g, (c) => LITERY[c]);

// to samo w wiadomościach (config.letters):
//   false = zwykłe litery wszędzie (tak jak teraz)  •  'nazwy' = tytuły działów („### …”) i nazwy danych („**Cɛnɑ:**”)  •  'zawsze' = każde a, e, i
// Przyciski i menu mają zwykłe litery. Tak samo wszystko, co się klika albo przepisuje: linki, adresy („play.serwer.pl”), wzmianki,
// słowa z cyfrą albo „_” (kody, nicki) i to, co przejdzie przez doslownie()
const [OD, DO] = ['\uE000', '\uE001'];
const doslownie = (s) => `${OD}${s ?? ''}${DO}`;
const ZOSTAJE = /(\uE000[^\uE001]*\uE001?|<[^<>\s]+>|\]\([^()\s]*\)|https?:\/\/\S+|@everyone|@here|[\p{L}\d-]+(?:\.[\p{L}\d-]+)+(?:\/\S*)?|\p{L}*\d[\p{L}\d_]*|\p{L}+_[\p{L}\d]+)/u;
const pozaStalymi = (s, fn) => String(s ?? '').split(ZOSTAJE).map((k, i) => (i % 2 ? k : fn(k))).join('');
const MARKA = new RegExp(`(?<!\\p{L})(?:${[config.name, config.brandText].filter(Boolean).join('|')})(?!\\p{L})`, 'giu');
const samaMarka = (s) => (config.letters === false ? s : s.replace(MARKA, stylizuj));
const ozdob = (s) => (config.letters === false ? s : stylizuj(s));
// nazwa danych na początku linii („> ikona︲**Do Zapłaty:** …”) i tytuł działu („### ikona︲Informacje O Tickecie:”)
const NAZWA_DANYCH = /\*\*([^*\n\uE000\uE001]+):\*\*/g;
const TYTUL_DZIALU = /^(#{1,3} )(.+)$/gm;
const KOD = /```[\s\S]*?```|`[^`\n]*`/g; // pigułki i ramki z kodem
const litery = (s) => {
  const t = String(s ?? '').replace(KOD, doslownie);
  const gotowe = config.letters === 'zawsze' ? t : t.replace(NAZWA_DANYCH, (_, nazwa) => `**${pozaStalymi(nazwa, ozdob)}:**`).replace(TYTUL_DZIALU, (_, znak, tytul) => znak + pozaStalymi(tytul, ozdob));
  return pozaStalymi(gotowe, config.letters === 'zawsze' ? ozdob : samaMarka).replace(/[\uE000\uE001]/g, '');
};
// przycisk, opcja menu, „Wybierz…”: zwykłe litery, a marka jak wszędzie
const etykieta = (s) => pozaStalymi(s, samaMarka).replace(/[\uE000\uE001]/g, '');
// nagłówek: „Panel Klienta” → „ᴘᴀɴᴇʟ ᴋʟɪᴇɴᴛᴀ” (polskie litery zostają małe: „sᴛᴡóʀᴢ”); jedna linia, bez znaków, które rozbiłyby ramkę
const MALE = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, n) => [c, [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'][n]]));
const kapitaliki = (s) => s.toLowerCase().replace(/[a-z]/g, (c) => MALE[c]);
const naglowek = (s) => {
  const linia = String(s ?? '').replace(/`/g, 'ˋ').replace(/\s+/g, ' ').replace(/[\uE000\uE001]/g, '').trim();
  return config.headerCaps ? kapitaliki(linia) : linia;
};

// słowa do nazwy kanału: „topka zaproszeń” → „topkɑ·zɑproszεń”
const slowa = (nazwa) => stylizuj(String(nazwa ?? '').trim().toLowerCase().split(/[\s_-]+/).filter(Boolean).join(SYM.dot));
// „🍬” + „Zakupy” → „🍬ヽSwɛɛt Shop™ • Zɑkupy” (config.categoryStyle)
const kategoria = (emoji, nazwa) => String(config.categoryStyle || '{emoji}︲{name}').replace('{emoji}', () => emoji).replace('{name}', () => nazwa).slice(0, 100);

// „📬ヽzɑproszɛnɩɑ”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „🍒ヽlɛgɩt·chɛckɩ→12”, a gdy nazwa ma w sobie {n} (statystyki na kanałach głosowych) – „🧁ヽKlɩɛncɩ: 12”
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
// „🛒ヽnick”, a z config.ticketType: true także rodzaj – „🛒ヽzakup-nick”
const ticketChannelName = (emoji, typ, nick) => `${emoji}${config.ticketSep}${config.ticketType ? `${typ}-` : ''}${nick}`.slice(0, 100);
// „🍬ヽSwɛɛt Shop™ • Zɑkupy”
const categoryName = (emoji, nazwa) => kategoria(emoji || config.brandEmoji, stylizuj(nazwa));
// kategoria sprzedawcy: „🍩ヽSwɛɛt Shop™ • Malina”
const ownCategoryName = (nick) => kategoria(config.roles.find((r) => r.key === 'seller').emoji, nick);
// czy to nazwa kategorii sprzedawcy (kto by to nie był)
const isOwnCategory = (nazwa) => {
  const [przed, po] = ownCategoryName('\0').split('\0');
  return String(nazwa).startsWith(przed) && String(nazwa).endsWith(po);
};
// „ヽSwɛɛtShop™ • Właściciel 👑” (bez emoji, gdy ranga ma ikonkę)
const roleName = (nazwa, emoji, raw = false) => (raw ? String(nazwa) : `${config.roleStyle.replace('{name}', () => nazwa)}${emoji ? ` ${emoji}` : ''}`).slice(0, 100);
// poprzedni wygląd: „👑︲Włɑścιcιεl” – po nim bot poznaje swoje starsze rangi
const oldRoleName = (nazwa, emoji) => `${emoji || config.brandEmoji}${SYM.sep}${stylizuj(nazwa)}`;
// marka w tekście, nagłówku i stopce: „SweetShop™”
const brandText = () => `${config.brandText || config.name}${config.brandMark || ''}`;

// „Łąka” → „Laka” (nicki w nazwach kanałów, produkty w legit checkach)
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'klient';

module.exports = { SYM, litery, etykieta, doslownie, naglowek, channelName, counterName, bezLicznika, voiceName, ticketChannelName, categoryName, ownCategoryName, isOwnCategory, roleName, oldRoleName, brandText, bezOgonkow, cleanNick };
