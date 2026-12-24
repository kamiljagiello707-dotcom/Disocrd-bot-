// 🛡️ SecurityMm™︲symbole, litery i nazwy kanałów, kategorii i rang – wszystko w jednym miejscu
const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲', // emotka︲tekst
  times: '×', // marka × tytuł
  tm: '™',
  dot: 'ˑ', // zamiast spacji w nazwach kanałów („👋︲noweˑosoby”)
  copy: '©',
  link: '➜', // licznik w nazwie kanału („✅︲legitˑcheck➜142”)
};

// litery w nagłówkach i nazwie marki: „Nowa Osoba” → „Nᴏwɑ Osᴏbɑ” (polskie znaki i WIELKIE litery zostają)
const LITERY = { a: 'ɑ', e: 'ε', i: 'ι', o: 'ᴏ' };
const stylizuj = (s) => String(s ?? '').replace(/[aeio]/g, (c) => LITERY[c]);
const naglowek = (s) => (config.headerLetters === false ? String(s ?? '') : stylizuj(s));

// marka w tekście i stopce (zwykłe litery) i marka ozdobna (kategorie, nick bota)
const brandText = () => config.brandText || config.name;
const brandLogo = () => naglowek(config.brandHeader || config.name);

// słowa do nazwy kanału: „topka zaproszeń” → „topkaˑzaproszeń”
const slowa = (nazwa) =>
  String(nazwa ?? '')
    .trim()
    .toLowerCase()
    .split(/[\s_-]+/)
    .filter(Boolean)
    .join(SYM.dot);

// „👋︲noweˑosoby”
const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
// „✅︲legitˑcheck➜142”
const counterName = (emoji, nazwa, liczba) => `${channelName(emoji, nazwa)}${SYM.link}${liczba}`.slice(0, 100);
// „🤝︲nickˑnick”
const ticketChannelName = (emoji, ...nicki) => `${emoji}${config.ticketSep}${nicki.filter(Boolean).join(SYM.dot)}`.slice(0, 100);
// „SεcurιtyMm™︲Informacje” (kategorie) i „🛡️︲Klient” (rangi)
const categoryName = (nazwa) => `${brandLogo()}${SYM.tm}${SYM.sep}${nazwa}`.slice(0, 100);
const roleName = (nazwa) => `${config.brandEmoji}${SYM.sep}${nazwa}`.slice(0, 100);

// „Łąka” → „Laka” (nicki w nazwach kanałów, wyszukiwanie)
const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
// nick do nazwy kanału: małe litery i cyfry (podkreślnik zostaje)
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 20) || 'klient';

module.exports = { SYM, naglowek, stylizuj, channelName, counterName, ticketChannelName, categoryName, roleName, brandText, brandLogo, bezOgonkow, cleanNick };
