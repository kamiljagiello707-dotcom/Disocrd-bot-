// 🦀 CrabCommunity︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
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

// w wiadomościach (config.letters): 'marka' = ozdobna jest tylko nazwa serwera (reszta zwykłymi literami – tak czyta się najlepiej)
//   'nazwy' = także tytuły działów („### …”) i nazwy danych („**Pozιom:**”)  •  'zawsze' = każde a, e, i  •  false = zwykłe litery wszędzie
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
  const gotowe = config.letters !== 'nazwy' ? t : t.replace(NAZWA_DANYCH, (_, nazwa) => `**${pozaStalymi(nazwa, ozdob)}:**`).replace(TYTUL_DZIALU, (_, znak, tytul) => znak + pozaStalymi(tytul, ozdob));
  return pozaStalymi(gotowe, config.letters === 'zawsze' ? ozdob : samaMarka).replace(/[\uE000\uE001]/g, '');
};
// przycisk, opcja menu, „Wybierz…”: zwykłe litery, a marka jak wszędzie
const etykieta = (s) => pozaStalymi(s, samaMarka).replace(/[\uE000\uE001]/g, '');
// nagłówek: „Stwórz Ticketa” → „Sᴛᴡóʀᴢ Tɪᴄᴋᴇᴛᴀ” (duże litery i polskie znaki zostają; jedna linia, bez znaków, które rozbiłyby ramkę)
const MALE = Object.fromEntries([...'abcdefghijklmnopqrstuvwxyz'].map((c, n) => [c, [...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀsᴛᴜᴠᴡxʏᴢ'][n]]));
const kapitaliki = (s) => (config.smallCaps === false ? s : s.replace(/[a-z]/g, (c) => MALE[c]));
const naglowek = (s) => pozaStalymi(String(s ?? '').replace(/`/g, 'ˋ').replace(/\s+/g, ' ').trim(), kapitaliki).replace(/[\uE000\uE001]/g, '');

// słowa do nazwy kanału: „wybierz role” → „wybιεrz·rolε”
const slowa = (nazwa) => stylizuj(String(nazwa ?? '').trim().toLowerCase().split(/[\s_-]+/).filter(Boolean).join(SYM.dot));
// „🦀” + „Rozmowy” → „🦀ヽCrɑb™ • Rozmowy” (config.categoryStyle)
const kategoria = (emoji, nazwa) => String(config.categoryStyle || '{emoji}︲{name}').replace('{emoji}', () => emoji).replace('{name}', () => nazwa).slice(0, 100);

// „📬ヽzɑproszεnιɑ”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „🔢ヽlιczεnιε➔12”, a gdy nazwa ma w sobie {n} (statystyki na kanałach głosowych) – „👥ヽOsoby: 12”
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
const categoryName = (emoji, nazwa) => kategoria(emoji || config.brandEmoji, nazwa);
// „👑ヽWłaściciel”, a gdy ranga ma ikonkę – samo „ヽWłaściciel” (raw = dokładnie tak, jak w configu)
const roleName = (nazwa, emoji, raw = false) => (raw ? String(nazwa) : config.roleStyle.replace('{emoji}', () => emoji || '').replace('{name}', () => nazwa)).slice(0, 100);
// marka w tekście, nagłówku i stopce: „CrabCommunity™”
const brandText = () => `${config.brandText || config.name}${config.brandMark || ''}`;

// „Łąka” → „Laka” (nicki w nazwach kanałów)
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
// nick do nazwy kanału: małe litery, bez znaków specjalnych
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'osoba';

module.exports = { SYM, litery, etykieta, doslownie, naglowek, channelName, counterName, bezLicznika, voiceName, ticketChannelName, categoryName, roleName, brandText, bezOgonkow, cleanNick };
