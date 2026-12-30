const { randomInt } = require('crypto');
const fs = require('fs');
const path = require('path');
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder,
  MediaGalleryItemBuilder, FileBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, MessageFlags,
  ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, FileUploadBuilder, UserSelectMenuBuilder,
} = require('../lib.js');
const config = require('../config.js');
const { SYM, brandText, naglowek, litery, duze, etykieta: napis, doslownie } = require('./symbols.js');

const ROOT = path.join(__dirname, '..', '..');
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const KOLORY = { ok: 0x2ecc71, err: 0xff4757, info: config.color };
const MAX_TEKSTU = 4000;

const e = (klucz) => config.emojis[klucz] ?? klucz;
const S = (ikona) => (ikona ? `${ikona}${SYM.sep}` : '');
const SEP_RE = new RegExp(` *${SYM.sep} *`, 'g');
const ciasno = (s) => String(s ?? '').replace(SEP_RE, SYM.sep);
const rok = () => config.year || new Date().getFullYear();
const fill = (tekst, zmienne = {}) => String(tekst ?? '').replace(/\{(\w+)\}/g, (m, k) => (zmienne[k] !== undefined ? String(zmienne[k]) : m));
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').replace(/\n+/g, ' ').trim();
const twarda = (s) => (s.length <= 13 && /^[+\d][\d.,]*[x%]? \D+$/.test(s) ? s.replace(/ /g, '\u00a0') : s);
const code = (v) => `\`${twarda(clean(v)) || '—'}\``;
const pigulki = (lista) => String(lista ?? '').split(',').filter((x) => x.trim()).map(code).join(' ');
const gruby = (v) => `**${code(v)}**`;
const kwota = (n) => `${Number(n || 0).toFixed(2)} ${config.currency}`;
const zl = (gr) => kwota(Number(gr || 0) / 100);
const now = () => Math.floor(Date.now() / 1000);
const ts = (unix, f = 'R') => `<t:${Math.floor(unix instanceof Date ? unix.getTime() / 1000 : unix)}:${f}>`;
const tnij = (s, max) => (String(s ?? '').length > max ? `${String(s).slice(0, max - 1)}…` : String(s ?? ''));
const forma = (n, jeden, kilka, wiele) => {
  const a = Math.abs(Math.trunc(n));
  if (a === 1) return jeden;
  return a % 10 >= 2 && a % 10 <= 4 && !(a % 100 >= 12 && a % 100 <= 14) ? kilka : wiele;
};
const odm = (n, jeden, kilka, wiele) => `${n} ${forma(n, jeden, kilka, wiele)}`;
const stars = (n) => '⭐'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
const WALUTY = [...new Set(['pln', 'zł', 'zl', 'eur', 'euro', 'usd', 'gbp', '€', '\\$', '£', config.currency.toLowerCase()])].join('|');
const KWOTA_RE = new RegExp(`^\\s*(?:${WALUTY})?\\s*(\\d{1,3}(?:\\s\\d{3})+|\\d{1,7})(?:[.,](\\d{1,2}))?\\s*(?:${WALUTY})?\\s*$`, 'i');
const grosze = (txt) => {
  const m = KWOTA_RE.exec(String(txt ?? ''));
  return m ? Number(m[1].replace(/\s/g, '')) * 100 + Number((m[2] || '0').padEnd(2, '0')) : null;
};
const czas = (txt) => {
  const t = String(txt || '').toLowerCase().replace(/\s+/g, '');
  const MIN = 60 * 1000;
  if (/^\d{1,5}$/.test(t)) return Number(t) * 60 * MIN || null;
  const kawalki = [...t.matchAll(/(\d{1,5})(min|d|h|m)/g)];
  const ms = kawalki.reduce((x, m) => x + Number(m[1]) * { d: 24 * 60, h: 60, m: 1, min: 1 }[m[2]] * MIN, 0);
  return kawalki.map((m) => m[0]).join('') === t && ms > 0 ? ms : null;
};
const dzien = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const dataTxt = (d = new Date()) => new Intl.DateTimeFormat('pl-PL', { timeZone: config.timezone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
const naDate = (d) => new Date(`${d}T12:00:00Z`);
const plusDni = (d, n) => new Date(naDate(d).getTime() + n * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
const poczatekDnia = (d = new Date()) => {
  const utc = new Date(`${dzien(d)}T00:00:00Z`);
  const przesuniecie = new Date(utc.toLocaleString('en-US', { timeZone: config.timezone })) - new Date(utc.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(utc.getTime() - przesuniecie);
};
const losowy = (n, znaki) => Array.from({ length: n }, () => znaki[randomInt(znaki.length)]).join('');
const losowyKod = (n = 10) => losowy(n, 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789');
const kodDuzy = (n = 6) => losowy(n, 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789');

const trwanie = (ms) => {
  const min = Math.max(1, Math.round(ms / 60000));
  const [d, h, m] = [Math.floor(min / 1440), Math.floor(min / 60) % 24, min % 60];
  return [d && odm(d, 'dzień', 'dni', 'dni'), h && `${h} h`, !d && m && `${m} min`].filter(Boolean).join(' ');
};

const EMOTKA = /(?:[0-9#*]️?⃣|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?)(?:️|[\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?))*)+/gu;
const GW = new RegExp(`[⭐☆]*⭐[⭐☆]*|${EMOTKA.source}`, 'gu');
const wRamce = (s) =>
  litery(s)
    .split(/(```[\s\S]*?```|`[^`\n]*`|<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>)/)
    .map((k, i) => (i % 2 ? k : k.replace(GW, (m) => (/^[©®™➜➔»]$/.test(m) ? m : `\`${m}\``))))
    .join('');

function parseEmoji(s) {
  if (!s) return undefined;
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s);
  if (m) return { id: m[3], name: m[2], animated: Boolean(m[1]) };
  return /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(s) ? { name: s } : undefined;
}

const reakcja = (klucz, zapas) => (/^<a?:\w+:\d+>$/.test(config.emojis[klucz] || '') ? config.emojis[klucz] : zapas);

const tekst = (tresc) => ciasno(wRamce(tresc));
const Z_IKONA = new RegExp(`^((?:> |-# |#{1,3} )*)(\\S+?)${SYM.sep} *`, 'gm');
const jakWCenniku = (s) => String(s ?? '').replace(Z_IKONA, (_, przed, ikona) => przed + config.katalog.iconStyle.replace('{icon}', () => ikona));
const wyswietl = (gotowy) => new TextDisplayBuilder().setContent(gotowy);
const text = (tresc) => wyswietl(tnij(tekst(tresc), MAX_TEKSTU));
const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

const KLEJ = '\u2060';
const headerText = (title, small = false) => {
  const napisy = `${brandText()} ${SYM.times} ${title}`;
  const zostaje = (small ? config.headerWidth?.small : config.headerWidth?.big) - S(config.brandEmoji).length - napisy.length;
  const najwiecej = (small ? config.headerIndentMax?.small : config.headerIndentMax?.big) ?? 99;
  const wciecie = Math.min(najwiecej, Math.max(0, Math.floor(zostaje / 2) || 0));
  return `${small ? '##' : '#'} \`\`\`${' '.repeat(wciecie)}${[...S(config.brandEmoji)].join(KLEJ)}${KLEJ}${naglowek(napisy)}\`\`\``;
};

const linia = (ikona, tresc) => `> ${S(ikona)}${String(tresc).replace(/\n/g, '\n> ')}`;
const quote = (tresc, ikona = e('strzalki')) =>
  String(tresc)
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => linia(ikona, l))
    .join('\n');
const cta = (tresc, ikona = e('strzalki')) => `> -# ${S(ikona)}${String(tresc).replace(/\n/g, '\n> -# ')}`;
const row = (etykieta, wartosc, ikona = e('strzalki')) => `> ${S(ikona)}**${duze(etykieta)}:** ${wartosc}`;
const li = (tresc, ikona = e('strzalki')) => linia(ikona, tresc);
const numery = (tytul, lista) => [linia(e('strzalki'), `**${duze(tytul)}:**`), ...lista.map((x, n) => `> -# **${n + 1}.** ${x}`)].join('\n');
const pozycja = (ile, nazwa, gr, metoda) => `${ile > 1 ? `x${ile} ` : ''}${tnij(clean(nazwa).replace(/https?:\/\/\S+|[*_~|`[\]]/g, '').trim() || 'Usługa', 70)} [${zl(gr)}]${metoda ? ` [${metoda}]` : ''}`;
const sekcja = (ikona, tytul, poziom = 3) => `${'#'.repeat(poziom)} ${S(ikona)}${duze(tytul)}`;
const MARKA = Symbol('marka');
const footerText = (nazwa) => `-# ${e('logo')} • ${SYM.copy} ${rok()} ${brandText()}${nazwa === MARKA ? '' : ` ${SYM.times} ${duze(nazwa)}`}`;
const zaczepka = (tx, ikona, ...srodek) => {
  const dane = srodek.filter(Boolean);
  return [quote(tx.body, e(ikona)), '', ...(dane.length ? [...dane, ''] : []), tx.cta ? cta(tx.cta) : null].filter((x) => x !== null).join('\n').trimEnd();
};

function bannerOf(klucz) {
  const v = klucz && fill(config.banners[klucz], { rok: rok() });
  if (!v) return null;
  if (/^https?:\/\//.test(v)) return { url: v };
  const plik = path.join(ROOT, v);
  if (!fs.existsSync(plik)) return null;
  const nazwa = path.basename(plik);
  return { url: `attachment://${nazwa}`, file: new AttachmentBuilder(plik, { name: nazwa }) };
}

const nazwij = (l) => (/[.!?…]$/.test(String(l).trim()) ? String(l) : duze(l));
const zacheta = (l) => { const s = String(l).trim(); return /[.!?…]$/.test(s) ? s : `${duze(s)}!`; };
const etykieta = (l, max) => tnij(napis(`${SYM.sep}${nazwij(String(l).replace(new RegExp(`^\\s*${SYM.sep}\\s*`), ''))}`), max);
function opcja(o, wPanelu = true) {
  const opt = { label: o.emoji && wPanelu ? etykieta(o.label, 100) : tnij(String(o.label), 100), value: String(o.value).slice(0, 100) };
  if (o.description) opt.description = tnij(wPanelu ? napis(o.description) : o.description, 100);
  const em = parseEmoji(o.emoji);
  if (em) opt.emoji = em;
  if (o.default) opt.default = true;
  return opt;
}
function select(customId, placeholder, opcje, { min, max, emoji = config.menuEmoji } = {}) {
  const m = new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(tnij(napis(`${S(emoji)}${ciasno(zacheta(placeholder))}`), 150));
  const lista = opcje.slice(0, 25).map((o) => opcja(o));
  m.addOptions(lista.length ? lista : [{ label: 'Pusto', value: 'none' }]);
  if (min !== undefined) m.setMinValues(min);
  if (max !== undefined) m.setMaxValues(Math.max(1, Math.min(max, lista.length || 1)));
  if (!lista.length) m.setDisabled(true);
  return new ActionRowBuilder().addComponents(m);
}
const STYLE = { gray: ButtonStyle.Secondary, green: ButtonStyle.Success, red: ButtonStyle.Danger, blue: ButtonStyle.Primary };
function button(customId, label, emoji, styl = 'gray', disabled = false) {
  const b = new ButtonBuilder().setCustomId(customId).setStyle(STYLE[styl] ?? styl).setLabel(etykieta(label, 80)).setDisabled(Boolean(disabled));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
const PUSTY = '\u2800';
function wynik(customId, label, emoji) {
  const przed = PUSTY.repeat(Math.max(1, Math.round((32 - label.length) / 2)));
  return button(customId, label, emoji, 'gray', true).setLabel(tnij(przed + label, 80).padEnd(80, PUSTY));
}
function linkButton(url, label, emoji) {
  const b = new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(etykieta(label, 80));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
const buttons = (...lista) => new ActionRowBuilder().addComponents(...lista.filter(Boolean).slice(0, 5));
const stack = (...lista) => lista.filter(Boolean).map((b) => new ActionRowBuilder().addComponents(b));

const bezRamki = (out) => {
  const dodaj = (...x) => out.push(...x.flat());
  return { addTextDisplayComponents: dodaj, addSeparatorComponents: dodaj, addMediaGalleryComponents: dodaj, addSectionComponents: dodaj, addActionRowComponents: dodaj, addFileComponents: dodaj };
};

function panel({ title, blocks = [], rows = [], banner = null, footer: nazwaStopki, color = config.color, ephemeral = false, small, mentions, top, pod, frame = true, cennik = false }) {
  const ubierz = cennik ? jakWCenniku : (s) => s;
  const obraz = ephemeral ? null : bannerOf(banner);
  const glowa = title === null ? '' : headerText(title, small ?? !obraz);
  const stopka = nazwaStopki === false ? '' : tekst(footerText(nazwaStopki || title));
  const klocki = [].concat(blocks).filter(Boolean).map((b) => (typeof b === 'string' && b !== 'sep' ? { text: b } : b));
  const teksty = klocki.filter((b) => b.text !== undefined);
  for (const b of teksty) b.text = tekst(ubierz(b.text));
  let nadmiar = glowa.length + stopka.length + (top?.length || 0) + (pod?.length || 0) + teksty.reduce((n, b) => n + b.text.length, 0) - (MAX_TEKSTU - 20);
  while (nadmiar > 0 && teksty.length) {
    const b = teksty.reduce((a, x) => (x.text.length > a.text.length ? x : a));
    const przed = b.text.length;
    b.text = tnij(b.text, Math.max(20, przed - nadmiar));
    nadmiar -= przed - b.text.length;
    if (przed === b.text.length) break;
  }

  const out = [];
  if (top) out.push(wyswietl(top));
  const c = frame ? new ContainerBuilder().setAccentColor(color) : bezRamki(out);
  const files = [];
  const wstaw = (b) => {
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
    if (b.file) files.push(b.file);
  };
  if (glowa) {
    c.addTextDisplayComponents(wyswietl(glowa));
    if (frame) c.addSeparatorComponents(divider());
  }
  for (const b of klocki) {
    if (b === 'sep') c.addSeparatorComponents(divider());
    else if (b.row) c.addActionRowComponents(b.row);
    else if (b.file) {
      c.addFileComponents(new FileBuilder().setURL(`attachment://${b.file.name}`));
      files.push(b.file);
    }
    else if (b.gallery) {
      if (b.gallery.length) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...b.gallery.slice(0, 10).map((u) => new MediaGalleryItemBuilder().setURL(u))));
    } else if (b.thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(wyswietl(b.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.thumbnail)));
    else if (b.button) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(wyswietl(b.text)).setButtonAccessory(b.button));
    else c.addTextDisplayComponents(wyswietl(b.text));
  }
  if (obraz) {
    c.addSeparatorComponents(divider());
    wstaw(obraz);
  }
  const wiersze = rows.flat().filter(Boolean);
  if (wiersze.length) {
    if (frame) c.addSeparatorComponents(divider());
    for (const r of wiersze.slice(0, 9)) r === 'sep' ? c.addSeparatorComponents(divider()) : c.addActionRowComponents(r);
  }
  if (stopka) {
    if (frame) c.addSeparatorComponents(divider());
    c.addTextDisplayComponents(wyswietl(stopka));
  }
  if (frame) out.push(c);
  if (pod) out.push(wyswietl(tekst(ubierz(pod))));
  return { components: out, files, flags: ephemeral ? EPH : V2, allowedMentions: mentions || { parse: [] } };
}

const TYTULY = { ok: 'Gotowe', err: 'Uwaga', info: 'Informacja' };
function notice(tresc, typ = 'info', tytul, rows = []) {
  const ikona = { ok: e('tak'), err: e('nie'), info: e('info') }[typ] || e('info');
  return panel({ title: tytul || TYTULY[typ] || TYTULY.info, blocks: [quote(tresc, ikona)], rows, ephemeral: true, color: KOLORY[typ] ?? config.color });
}
function info(linie, { title, color = config.color, mentions, footer: stopka = 'Powiadomienie', rows = [], top, banner = null } = {}) {
  return panel({ title: title || stopka, blocks: [[].concat(linie).filter((x) => x !== null && x !== undefined).join('\n')], rows, footer: stopka, color, mentions, top, banner });
}
const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });
const forReply = (p) => ({ ...forEdit(p), files: p.files || [] });
const edytuj = (msg, p) => msg.edit(forEdit(p)).catch((err) => (p.files?.length ? msg.edit({ ...p, attachments: [] }) : Promise.reject(err)));

function pole(q) {
  const l = new LabelBuilder().setLabel(tnij(duze(clean(q.label)), 45));
  if (q.description) l.setDescription(tnij(q.description, 100));
  if (q.type === 'file') {
    const f = new FileUploadBuilder().setCustomId(q.id).setRequired(q.required !== false).setMinValues(q.required === false ? 0 : 1).setMaxValues(Math.min(10, q.maxValues || 5));
    return l.setFileUploadComponent(f);
  }
  if (q.type === 'user') {
    const u = new UserSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz osobę...', 150)).setRequired(q.required !== false);
    if (q.maxValues) u.setMinValues(q.required === false ? 0 : 1).setMaxValues(q.maxValues);
    if (q.value) u.setDefaultUsers([].concat(q.value));
    return l.setUserSelectMenuComponent(u);
  }
  if (q.type === 'select') {
    const m = new StringSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz z listy...', 150)).setRequired(q.required !== false);
    m.addOptions((q.options || []).slice(0, 25).map((o) => opcja(o, false)));
    if (q.maxValues) m.setMinValues(q.required === false ? 0 : 1).setMaxValues(Math.min(q.maxValues, (q.options || []).length || 1));
    return l.setStringSelectMenuComponent(m);
  }
  const dlugie = q.style === 'paragraph';
  const max = q.max || (dlugie ? 1000 : 200);
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(dlugie ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(q.required !== false)
    .setMaxLength(max);
  if (q.min) input.setMinLength(q.min);
  if (q.placeholder) input.setPlaceholder(tnij(q.placeholder, 100));
  const wpisane = String(q.value ?? '').slice(0, max);
  if (wpisane && wpisane.length >= (q.min || 0)) input.setValue(wpisane);
  return l.setTextInputComponent(input);
}
const modal = (customId, tytul, pola) =>
  new ModalBuilder()
    .setCustomId(customId)
    .setTitle(tnij(duze(clean(tytul)), 45))
    .addLabelComponents(...pola.filter(Boolean).slice(0, 5).map(pole));
function wartosc(interaction, id) {
  try {
    const v = interaction.fields.getStringSelectValues(id);
    if (v) return v.length > 1 ? v : v[0] ?? '';
  } catch {}
  try {
    return (interaction.fields.getTextInputValue(id) || '').trim();
  } catch {
    return '';
  }
}
function pliki(interaction, id) {
  try {
    const kolekcja = interaction.fields.getUploadedFiles(id, false);
    return kolekcja ? [...kolekcja.values()].map((a) => ({ url: a.url, name: a.name, contentType: a.contentType, size: a.size })) : [];
  } catch {
    return [];
  }
}
function osoby(interaction, id) {
  try {
    const kolekcja = interaction.fields.getSelectedUsers(id, false);
    return kolekcja ? [...kolekcja.keys()] : [];
  } catch {
    return [];
  }
}

module.exports = {
  V2, EPH, KOLORY, MARKA, e, S, fill, clean, code, pigulki, gruby, kwota, zl, rok, now, ts, tnij, forma, odm, stars, grosze, czas, dzien, dataTxt, naDate, plusDni, poczatekDnia, losowyKod, kodDuzy, trwanie,
  doslownie, duze, reakcja, text, divider, linia, quote, cta, row, li, numery, pozycja, sekcja, zaczepka, bannerOf,
  select, button, wynik, linkButton, buttons, stack, panel, notice, info, forEdit, forReply, edytuj, modal, wartosc, pliki, osoby,
};
