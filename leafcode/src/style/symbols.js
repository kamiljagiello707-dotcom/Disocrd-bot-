const config = require('../config.js');

const SYM = {
  sep: config.sep || '︲',
  times: '×',
  dot: config.channelJoin || '·',
  copy: '©',
};

const LITERY = { a: 'ɑ', e: 'ε', i: 'ι' };
const stylizuj = (s) => String(s ?? '').replace(/[aei]/g, (c) => LITERY[c]);
const wNazwach = (s) => (config.nameLetters === false ? String(s ?? '') : stylizuj(s));

const [OD, DO] = ['\uE000', '\uE001'];
const doslownie = (s) => `${OD}${s ?? ''}${DO}`;
const ZOSTAJE = /(\uE000[^\uE001]*\uE001?|<[^<>\s]+>|\]\([^()\s]*\)|https?:\/\/\S+|@everyone|@here|[\p{L}\d-]+(?:\.[\p{L}\d-]+)+(?:\/\S*)?|\p{L}*\d[\p{L}\d_]*|\p{L}+_[\p{L}\d]+)/u;
const pozaStalymi = (s, fn) => String(s ?? '').split(ZOSTAJE).map((k, i) => (i % 2 ? k : fn(k))).join('');
const MARKA = new RegExp(`(?<!\\p{L})(?:${[config.name, config.brandText].filter(Boolean).join('|')})(?!\\p{L})`, 'giu');
const samaMarka = (s) => (config.letters === false ? s : s.replace(MARKA, stylizuj));
const ozdob = (s) => (config.letters === false ? s : stylizuj(s));
const NAZWA_DANYCH = /\*\*([^*\n\uE000\uE001]+):\*\*/g;
const TYTUL_DZIALU = /^(#{1,3} )(.+)$/gm;
const KOD = /```[\s\S]*?```|`[^`\n]*`/g;
const litery = (s) => {
  const t = String(s ?? '').replace(KOD, doslownie);
  const gotowe = config.letters === 'zawsze' ? t : t.replace(NAZWA_DANYCH, (_, nazwa) => `**${pozaStalymi(nazwa, ozdob)}:**`).replace(TYTUL_DZIALU, (_, znak, tytul) => znak + pozaStalymi(tytul, ozdob));
  return pozaStalymi(gotowe, config.letters === 'zawsze' ? ozdob : samaMarka).replace(/[\uE000\uE001]/g, '');
};
const etykieta = (s) => pozaStalymi(s, samaMarka).replace(/[\uE000\uE001]/g, '');
const duze = (s) => pozaStalymi(s, (t) => t.replace(/(?<![\p{L}\p{N}'’.#@_/-])\p{Ll}/gu, (c) => c.toUpperCase()));
const naglowek = (s) => pozaStalymi(duze(String(s ?? '')).replace(/`/g, 'ˋ').replace(/\s+/g, ' ').trim(), ozdob).replace(/[\uE000\uE001]/g, '');

const slowa = (nazwa) => wNazwach(String(nazwa ?? '').trim().toLowerCase().split(/[\s_-]+/).filter(Boolean).join(SYM.dot));
const kategoria = (emoji, nazwa) => String(config.categoryStyle || '{emoji}︲{name}').replace('{emoji}', () => emoji).replace('{name}', () => nazwa).slice(0, 100);

const channelName = (emoji, nazwa) => `${emoji}${config.channelSep}${slowa(nazwa)}`.slice(0, 100);
const counterName = (emoji, nazwa, liczba) => (nazwa.includes('{n}') ? voiceName(emoji, nazwa.replace('{n}', liczba)) : `${channelName(emoji, nazwa)}${config.counterStyle.replace('{n}', liczba)}`).slice(0, 100);
const bezLicznika = (nazwa) => {
  const [przed, po] = config.counterStyle.split('{n}');
  const s = String(nazwa).replace(/\uFE0F/g, '');
  const i = s.lastIndexOf(przed);
  const liczba = i > 0 && s.endsWith(po) ? s.slice(i + przed.length, s.length - po.length) : '';
  return /^\d+$/.test(liczba) ? s.slice(0, i) : s.replace(/: [\d .,]+( [A-Z]{3})?$/, '');
};
const voiceName = (emoji, nazwa) => `${emoji}${config.channelSep}${String(nazwa).split(/(\d[\d .,]*(?:[A-Z]{3})?)/).map((k, i) => (i % 2 ? k : wNazwach(k))).join('')}`.slice(0, 100);
const ticketChannelName = (emoji, typ, nick) => `${emoji}${config.ticketSep}${typ}-${nick}`.slice(0, 100);
const categoryName = (emoji, nazwa) => kategoria(emoji || config.brandEmoji, wNazwach(nazwa));
const ownCategoryName = (nick) => kategoria(config.roles.find((r) => r.key === 'seller').emoji, nick);
const isOwnCategory = (nazwa) => {
  const [przed, po] = ownCategoryName('\0').split('\0');
  return String(nazwa).startsWith(przed) && String(nazwa).endsWith(po);
};
const roleName = (nazwa, emoji, raw = false) => (raw ? String(nazwa) : `${config.roleStyle.replace('{name}', () => nazwa)}${emoji ? ` ${emoji}` : ''}`).slice(0, 100);
const oldRoleName = (nazwa, emoji) => `${emoji || config.brandEmoji}${SYM.sep}${wNazwach(nazwa)}`;
const brandText = () => `${config.brandText || config.name}${config.brandMark || ''}`;

const bezOgonkow = (s) => String(s ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l').replace(/Ł/g, 'L');
const cleanNick = (nick) => bezOgonkow(nick).toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 24) || 'klient';

module.exports = { SYM, litery, duze, etykieta, doslownie, naglowek, channelName, counterName, bezLicznika, voiceName, ticketChannelName, categoryName, ownCategoryName, isOwnCategory, roleName, oldRoleName, brandText, bezOgonkow, cleanNick };
