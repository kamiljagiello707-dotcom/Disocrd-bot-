// 💙 kxnto™︲system stylu: nagłówek w ramce, cytaty z ikonką „︲”, szare wezwanie, baner, stopka
// JEDYNE miejsce, gdzie powstają wiadomości bota – dzięki temu każdy panel, odpowiedź i log wygląda tak samo.
const fs = require('fs');
const path = require('path');
const {
  ContainerBuilder, TextDisplayBuilder, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder,
  MediaGalleryItemBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, MessageFlags,
  ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle, FileUploadBuilder, UserSelectMenuBuilder,
} = require('../lib.js');
const config = require('../config.js');
const { SYM, brandText } = require('./symbols.js');

const ROOT = path.join(__dirname, '..', '..');
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const KOLORY = { ok: 0x2ed573, err: 0xff4757, info: config.color };

// ───────────── drobiazgi ─────────────
const e = (klucz) => config.emojis[klucz] ?? klucz;
const RAW = { ...config.emojis }; // zwykłe emoji sprzed podmiany (do nazw kanałów)
const raw = (klucz) => RAW[klucz] ?? klucz;
const sep = () => SYM.sep;
// emotka + separator bez spacji: „»︲Tekst” (jedno miejsce – tak samo w tekście, nagłówku, przyciskach i menu)
const S = (ikona) => (ikona ? `${ikona}${SYM.sep}` : '');
const SEP_RE = new RegExp(` *${SYM.sep} *`, 'g');
const ciasno = (s) => String(s ?? '').replace(SEP_RE, SYM.sep);
const rok = () => config.year || new Date().getFullYear();
const fill = (tekst, zmienne = {}) => String(tekst ?? '').replace(/\{(\w+)\}/g, (m, k) => (zmienne[k] !== undefined ? String(zmienne[k]) : m));
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').replace(/\n+/g, ' ').trim();
const code = (v) => `\`${clean(v) || '—'}\``;
const kwota = (zl) => `${Number(zl || 0).toFixed(2)} ${config.currency}`;
const zl = (gr) => kwota(Number(gr || 0) / 100); // grosze → „25.00 PLN”
const now = () => Math.floor(Date.now() / 1000);
const ts = (unix, f = 'R') => `<t:${Math.floor(unix instanceof Date ? unix.getTime() / 1000 : unix)}:${f}>`;
const tnij = (s, max) => (String(s ?? '').length > max ? `${String(s).slice(0, max - 1)}…` : String(s ?? ''));
const odm = (n, jeden, kilka, wiele) => {
  const a = Math.abs(n);
  const forma = a === 1 ? jeden : a % 10 >= 2 && a % 10 <= 4 && (a % 100 < 10 || a % 100 >= 20) ? kilka : wiele;
  return `${n} ${forma}`;
};
const stars = (n) => '⭐'.repeat(Math.max(0, Math.min(5, n))) + '☆'.repeat(5 - Math.max(0, Math.min(5, n)));
const pasek = (frac, n = 10) => {
  const p = Math.round(Math.max(0, Math.min(1, frac)) * n);
  return '▰'.repeat(p) + '▱'.repeat(n - p);
};
// „12.50”, „12,5 zł”, „12” → grosze (null = zła kwota)
const grosze = (txt) => {
  const m = /^\s*(\d{1,7})(?:[.,](\d{1,2}))?\s*(?:zł|zl|pln)?\s*$/i.exec(String(txt ?? ''));
  if (!m) return null;
  return Number(m[1]) * 100 + Number((m[2] || '0').padEnd(2, '0'));
};
// „24h”, „3d”, „90m”, „2d 12h” → milisekundy (sama liczba = godziny; null = zły zapis)
const czas = (txt) => {
  const t = String(txt || '').toLowerCase().replace(/\s+/g, '');
  const MIN = 60 * 1000;
  if (/^\d+$/.test(t)) return Number(t) * 60 * MIN || null;
  const kawalki = [...t.matchAll(/(\d+)(min|d|h|m)/g)];
  const ms = kawalki.reduce((x, m) => x + Number(m[1]) * { d: 24 * 60, h: 60, m: 1, min: 1 }[m[2]] * MIN, 0);
  return kawalki.map((m) => m[0]).join('') === t && ms > 0 ? ms : null;
};
// dzień w strefie studia: „2026-12-15”
const dzien = (d = new Date()) => new Intl.DateTimeFormat('sv-SE', { timeZone: config.timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const dzienPL = (d = new Date()) => new Intl.DateTimeFormat('pl-PL', { timeZone: config.timezone, day: '2-digit', month: '2-digit', year: 'numeric' }).format(d);
// północ w strefie studia (np. „zlecenia dzisiaj”)
const poczatekDnia = (d = new Date()) => {
  const utc = new Date(`${dzien(d)}T00:00:00Z`);
  const przesuniecie = new Date(utc.toLocaleString('en-US', { timeZone: config.timezone })) - new Date(utc.toLocaleString('en-US', { timeZone: 'UTC' }));
  return new Date(utc.getTime() - przesuniecie);
};
const losowyKod = (n = 10) => {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  return Array.from({ length: n }, () => A[Math.floor(Math.random() * A.length)]).join('');
};

// zwykłe emoji w ramce `🔥` (poza kodem; własne <:x:id> zostają bez ramki)
const EMOTKA = /(?:[0-9#*]️?⃣|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?)(?:️|[\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?))*)+/gu;
const GW = new RegExp(`[⭐☆]*⭐[⭐☆]*|${EMOTKA.source}`, 'gu');
const wRamce = (s) =>
  String(s)
    .split(/(```[\s\S]*?```|`[^`\n]*`|<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>)/)
    .map((k, i) => (i % 2 ? k : k.replace(GW, (m) => (/^[©®™➜»]$/.test(m) ? m : `\`${m}\``))))
    .join('');

function parseEmoji(s) {
  if (!s) return undefined;
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s);
  if (m) return { id: m[3], name: m[2], animated: Boolean(m[1]) };
  return /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(s) ? { name: s } : undefined;
}

// ───────────── klocki tekstu ─────────────
const text = (tresc) => new TextDisplayBuilder().setContent(tnij(ciasno(wRamce(tresc)), 4000));
const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

// nagłówek: duży „# ```💙︲KXNTO™  ×  STWÓRZ  TICKET```” (panele) albo mały „```💙︲KXNTO™ × TWOJE STATYSTYKI```” (odpowiedzi prywatne)
function headerText(title, small = false) {
  const t = String(title ?? '').toUpperCase();
  const marka = `${config.brandHeader}${SYM.tm}`;
  if (small) return `\`\`\`${S(config.brandEmoji)}${marka}  ${SYM.times}  ${t.split(/\s+/).join('  ')}\`\`\``;
  // wcięcie przed emotką: na telefonie emotka ląduje sama w 1. linii po prawej, reszta niżej
  return `# \`\`\`${' '.repeat(config.headerIndent ?? 14)}${S(config.brandEmoji)}${marka}  ${SYM.times}  ${t.split(/\s+/).join('  ')}\`\`\``;
}
const header = (title, small) => new TextDisplayBuilder().setContent(headerText(title, small));

// linia w cytacie: > ikonka︲tekst
const linia = (ikona, tresc) => `> ${S(ikona)}${String(tresc).replace(/\n/g, '\n> ')}`;
// akapit: każda linia z ikonką (domyślnie »)
const quote = (tresc, ikona = e('arrow')) =>
  String(tresc)
    .split('\n')
    .filter((l) => l.trim())
    .map((l) => linia(ikona, l))
    .join('\n');
// szare wezwanie do akcji
const cta = (tresc, ikona = e('arrow')) => `> -# ${S(ikona)}${String(tresc).replace(/\n/g, '\n> -# ')}`;
// wiersz danych: > »︲**Etykieta:** wartość
const row = (etykieta, wartosc, ikona = e('arrow')) => `> ${S(ikona)}**${etykieta}:** ${wartosc}`;
// wiersz listy (jak w Dziennych LC): > - »︲tekst
const li = (tresc, ikona = e('arrow')) => `> - ${S(ikona)}${tresc}`;
// nagłówek sekcji: ### 👤︲Informacje O Użytkowniku:
const sekcja = (ikona, tytul) => `### ${S(ikona)}${tytul}`;
const marka = () => `**${brandText()}${SYM.tm}**`;
const footerText = (nazwa) => `-# ${e('logo')} ${SYM.copy} ${rok()} ${brandText()}${SYM.tm} ${SYM.times} ${nazwa}`;
const footer = (nazwa) => text(footerText(nazwa));

// ───────────── banery ─────────────
function bannerOf(klucz) {
  const v = klucz && config.banners[klucz];
  if (!v) return null;
  if (/^https?:\/\//.test(v)) return { url: v };
  const plik = path.join(ROOT, v);
  if (!fs.existsSync(plik)) return null;
  const nazwa = path.basename(plik);
  return { url: `attachment://${nazwa}`, file: new AttachmentBuilder(plik, { name: nazwa }) };
}

// ───────────── komponenty ─────────────
const etykieta = (l, max) => tnij(`${SYM.sep}${String(l).replace(new RegExp(`^\\s*${SYM.sep}\\s*`), '')}`, max);
// menu – max 25 opcji, label/description 100, placeholder 150; placeholder: „💙︲Wybierz…”
function select(customId, placeholder, opcje, { min, max, disabled } = {}) {
  const m = new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(tnij(`${S(config.brandEmoji)}${String(placeholder).replace(SEP_RE, SYM.sep)}`, 150));
  const lista = opcje.slice(0, 25).map((o) => {
    const opt = { label: o.plain ? tnij(o.label, 100) : etykieta(o.label, 100), value: String(o.value).slice(0, 100) };
    if (o.description) opt.description = tnij(o.description, 100);
    const em = parseEmoji(o.emoji);
    if (em) opt.emoji = em;
    if (o.default) opt.default = true;
    return opt;
  });
  m.addOptions(lista.length ? lista : [{ label: etykieta('Brak opcji', 100), value: 'brak' }]);
  if (min !== undefined) m.setMinValues(min);
  if (max !== undefined) m.setMaxValues(Math.max(1, Math.min(max, lista.length || 1)));
  if (disabled || !lista.length) m.setDisabled(true);
  return new ActionRowBuilder().addComponents(m);
}
const STYLE = { gray: ButtonStyle.Secondary, green: ButtonStyle.Success, red: ButtonStyle.Danger, blue: ButtonStyle.Primary };
function button(customId, label, emoji, styl = 'gray', disabled = false) {
  const b = new ButtonBuilder().setCustomId(customId).setStyle(STYLE[styl] ?? styl).setLabel(etykieta(label, 80)).setDisabled(Boolean(disabled));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
function linkButton(url, label, emoji) {
  const b = new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(etykieta(label, 80));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
const buttons = (...lista) => new ActionRowBuilder().addComponents(...lista.filter(Boolean).slice(0, 5));
// przyciski jeden pod drugim – każdy w swoim rzędzie
const stack = (...lista) => lista.filter(Boolean).map((b) => new ActionRowBuilder().addComponents(b));

// ───────────── PANEL ─────────────
// blocks: string (akapit), { text, thumbnail } (sekcja z miniaturką), { text, button } (sekcja z przyciskiem obok), { row } (przyciski w środku),
//         { gallery: [url…] } (zdjęcia, np. dowody), 'sep' (linia)
// top: tekst NAD ramką (np. ping „@Pomocnik | @klient”) • small: mały nagłówek (odpowiedzi prywatne)
function panel({ title, blocks = [], rows = [], banner = null, footer: nazwaStopki, color = config.color, ephemeral = false, small, mentions, top, extra = [], after = [] }) {
  const out = [];
  if (top) out.push(new TextDisplayBuilder().setContent(top));
  const c = new ContainerBuilder().setAccentColor(color);
  c.addTextDisplayComponents(header(title, small ?? ephemeral));
  c.addSeparatorComponents(divider());
  for (const b of [].concat(blocks).filter(Boolean)) {
    if (b === 'sep') c.addSeparatorComponents(divider());
    else if (typeof b === 'object' && b.row) c.addActionRowComponents(b.row);
    else if (typeof b === 'object' && b.gallery) {
      if (b.gallery.length) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...b.gallery.slice(0, 10).map((u) => new MediaGalleryItemBuilder().setURL(u))));
    }
    else if (typeof b === 'object' && b.thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(b.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.thumbnail)));
    else if (typeof b === 'object' && b.button) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(b.text)).setButtonAccessory(b.button));
    else c.addTextDisplayComponents(text(typeof b === 'object' ? b.text : b));
  }
  for (const x of extra) c.addFileComponents(x);
  const files = [];
  const wiersze = rows.flat().filter(Boolean);
  if (wiersze.length) {
    c.addSeparatorComponents(divider());
    for (const r of wiersze.slice(0, 5)) c.addActionRowComponents(r);
  }
  const b = ephemeral ? null : bannerOf(banner);
  if (b) {
    c.addSeparatorComponents(divider());
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
    if (b.file) files.push(b.file);
  }
  c.addSeparatorComponents(divider());
  c.addTextDisplayComponents(footer(nazwaStopki || tytulStopki(title)));
  out.push(c);
  out.push(...after); // pod ramką (np. plik transkryptu)
  return { components: out, files, flags: ephemeral ? EPH : V2, allowedMentions: mentions || { parse: [] } };
}
const tytulStopki = (t) => String(t ?? '').toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());

// odpowiedź prywatna w tym samym stylu: mały nagłówek + jedna/dwie linie + stopka
function notice(tresc, typ = 'info', tytul) {
  const ikona = { ok: e('ok'), err: e('no'), info: e('info') }[typ] || e('info');
  const t = tytul || { ok: 'Gotowe', err: 'Ups', info: 'Informacja' }[typ] || 'Informacja';
  return panel({ title: t, blocks: [quote(tresc, ikona)], ephemeral: true, color: typ === 'info' ? config.color : KOLORY[typ] });
}
// mały komunikat na kanale („TICKET  PRZEJĘTY”, „POWIADOMIENIE”…) –: duży nagłówek, treść, przyciski, stopka, bez banera
function info(linie, { title, color = config.color, mentions, footer: stopka = 'Powiadomienie', rows = [], top, banner = null } = {}) {
  return panel({ title: title || stopka, blocks: [[].concat(linie).filter((x) => x !== null && x !== undefined).join('\n')], rows, footer: stopka, color, mentions, top, banner, small: false });
}
const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });

// ───────────── formularze (okienka) ─────────────
// pole: { id, label, placeholder, style:'paragraph', required, max, min, value, type:'select'|'file'|'user', options:[{label,value,emoji,description}] , description }
function pole(q) {
  const l = new LabelBuilder().setLabel(tnij(q.label, 45));
  if (q.description) l.setDescription(tnij(q.description, 100));
  // pliki (screeny, dowody) – Discord sam pokazuje okienko „Dodaj pliki”
  if (q.type === 'file') {
    const f = new FileUploadBuilder().setCustomId(q.id).setRequired(q.required !== false).setMinValues(q.required === false ? 0 : 1).setMaxValues(Math.min(10, q.maxValues || 5));
    return l.setFileUploadComponent(f);
  }
  if (q.type === 'user') {
    const u = new UserSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz osobę...', 150)).setRequired(q.required !== false);
    if (q.maxValues) u.setMinValues(q.required === false ? 0 : 1).setMaxValues(q.maxValues);
    return l.setUserSelectMenuComponent(u);
  }
  if (q.type === 'select') {
    const m = new StringSelectMenuBuilder().setCustomId(q.id).setPlaceholder(tnij(q.placeholder || 'Wybierz...', 150)).setRequired(q.required !== false);
    m.addOptions(
      (q.options || []).slice(0, 25).map((o) => {
        const opt = { label: tnij(o.label, 100), value: String(o.value).slice(0, 100) };
        if (o.description) opt.description = tnij(o.description, 100);
        const em = parseEmoji(o.emoji);
        if (em) opt.emoji = em;
        if (o.default) opt.default = true;
        return opt;
      }),
    );
    if (q.maxValues) m.setMinValues(q.required === false ? 0 : 1).setMaxValues(Math.min(q.maxValues, (q.options || []).length || 1));
    return l.setStringSelectMenuComponent(m);
  }
  const dlugie = q.style === 'paragraph';
  const input = new TextInputBuilder()
    .setCustomId(q.id)
    .setStyle(dlugie ? TextInputStyle.Paragraph : TextInputStyle.Short)
    .setRequired(q.required !== false)
    .setMaxLength(q.max || (dlugie ? 1000 : 200));
  if (q.min) input.setMinLength(q.min);
  if (q.placeholder) input.setPlaceholder(tnij(q.placeholder, 100));
  if (q.value !== undefined && q.value !== null && q.value !== '') input.setValue(String(q.value).slice(0, q.max || 200));
  return l.setTextInputComponent(input);
}
const modal = (customId, tytul, pola) =>
  new ModalBuilder()
    .setCustomId(customId)
    .setTitle(tnij(tytul, 45))
    .addLabelComponents(...pola.filter(Boolean).slice(0, 5).map(pole));
// odczyt pola z okienka (tekst albo wybór z menu)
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

// pliki z okienka (FileUpload) → [{ url, name, contentType, size }]
function pliki(interaction, id) {
  try {
    const kolekcja = interaction.fields.getUploadedFiles(id, false);
    return kolekcja ? [...kolekcja.values()].map((a) => ({ url: a.url, name: a.name, contentType: a.contentType, size: a.size })) : [];
  } catch {
    return [];
  }
}
// osoby z okienka (UserSelect) → [id…]
function osoby(interaction, id) {
  try {
    const kolekcja = interaction.fields.getSelectedUsers(id, false);
    return kolekcja ? [...kolekcja.keys()] : [];
  } catch {
    return [];
  }
}

module.exports = {
  pliki, osoby,
  V2, EPH, KOLORY, e, raw, sep, S, ciasno, rok, fill, clean, code, kwota, zl, now, ts, tnij, odm, stars, pasek, grosze, czas, dzien, dzienPL, poczatekDnia, losowyKod, wRamce, parseEmoji,
  text, divider, header, headerText, linia, quote, cta, row, li, sekcja, marka, footer, footerText, bannerOf,
  select, button, linkButton, buttons, stack, panel, notice, info, forEdit, modal, pole, wartosc,
};
