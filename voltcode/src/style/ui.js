// ⚡ VoltCode ▸ system wyglądu – JEDYNE miejsce, gdzie powstają wiadomości bota
// Układ panelu: [baner] → nagłówek (mały napis sekcji + tytuł + 1 zdanie, logo z prawej) → dane → interakcja → stopka
const fs = require('fs');
const path = require('path');
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SectionBuilder,
  ThumbnailBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
  MessageFlags,
} = require('../lib.js');
const config = require('../config.js');
const { SYM } = require('./symbols.js');

const ROOT = path.join(__dirname, '..', '..');
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const KOLORY = { ok: 0x22c55e, err: 0xef4444, info: config.color, warn: 0xf59e0b };

// ───────────── emotki i drobiazgi ─────────────
const e = (klucz) => config.emojis[klucz] ?? klucz;
const RAW = { ...config.emojis }; // zwykłe emoji sprzed podmiany (do nazw kanałów – tam <:x:id> nie działa)
const raw = (klucz) => RAW[klucz] ?? klucz;
const sep = () => SYM.arrow;
const rok = () => config.year || new Date().getFullYear();
const fill = (tekst, zmienne = {}) => String(tekst ?? '').replace(/\{(\w+)\}/g, (m, k) => (zmienne[k] !== undefined ? String(zmienne[k]) : m));
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').trim();
const code = (v) => `\`${clean(v) || '—'}\``;
const kwota = (n) => `${Number(n || 0).toFixed(2)} ${config.currency}`;
const now = () => Math.floor(Date.now() / 1000);
const ts = (unix, f = 'R') => `<t:${Math.floor(unix)}:${f}>`;
const tnij = (s, max) => (String(s ?? '').length > max ? `${String(s).slice(0, max - 1)}…` : String(s ?? ''));
const odm = (n, jeden, kilka, wiele) => {
  const a = Math.abs(n);
  const forma = a === 1 ? jeden : a % 10 >= 2 && a % 10 <= 4 && (a % 100 < 10 || a % 100 >= 20) ? kilka : wiele;
  return `${n} ${forma}`;
};
const ogranicz = (n) => Math.max(0, Math.min(5, Math.round(n)));
const stars = (n) => '⭐'.repeat(ogranicz(n)) + '☆'.repeat(5 - ogranicz(n));
const pasek = (frac, n = 10) => {
  const p = Math.round(Math.max(0, Math.min(1, frac)) * n);
  return '█'.repeat(p) + '░'.repeat(n - p);
};
const nr = (i) => `\`${String(i).padStart(2, '0')}\``; // `01` – numer na liście

// zwykłe emoji w ramce `🔥` – poza kodem (własne <:x:id> zostają bez ramki)
const EMOTKA = /(?:[0-9#*]️?⃣|[\u{1F1E6}-\u{1F1FF}]{2}|(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?)(?:️|[\u{1F3FB}-\u{1F3FF}]|‍(?:\p{Emoji_Presentation}|\p{Extended_Pictographic}️?))*)+/gu;
const GWIAZDKI_I_EMOTKI = new RegExp(`[⭐☆]*⭐[⭐☆]*|${EMOTKA.source}`, 'gu');
const wRamce = (s) =>
  config.emojiWRamce === false
    ? String(s)
    : String(s)
        .split(/(```[\s\S]*?```|`[^`\n]*`|<a?:\w+:\d+>|<[@#][!&]?\d+>|<t:\d+(?::\w)?>|https?:\/\/\S+)/)
        .map((kawalek, i) => (i % 2 ? kawalek : kawalek.replace(GWIAZDKI_I_EMOTKI, (m) => (/^[©®™▸]$/.test(m) ? m : `\`${m}\``))))
        .join('');

// emotka → obiekt do przycisków i menu (działa też z <:x:id>)
function parseEmoji(s) {
  if (!s) return undefined;
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s);
  if (m) return { id: m[3], name: m[2], animated: Boolean(m[1]) };
  return /\p{Extended_Pictographic}|[\u{1F1E6}-\u{1F1FF}]/u.test(s) ? { name: s } : undefined;
}

// ───────────── klocki tekstu ─────────────
const text = (tresc) => new TextDisplayBuilder().setContent(tnij(wRamce(tresc), 4000));
const divider = (duzy = false) => new SeparatorBuilder().setDivider(true).setSpacing(duzy ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small);

// mały napis nad tytułem: ⚡ VOLTCODE ▸ TICKETY
const eyebrow = (sekcja) => `-# ${e('bolt')} **${config.name.toUpperCase()}** ${SYM.arrow} ${String(sekcja).toUpperCase()}`;
// wiersz danych: 💰 **Cena** ▸ `49.99 PLN`
const row = (emoji, etykieta, wartosc) => `${emoji ? `${emoji} ` : ''}**${etykieta}** ${SYM.arrow} ${wartosc}`;
// wiersz listy: `01` **Nazwa** ▸ wartość
const item = (i, nazwa, wartosc) => `${nr(i)} **${nazwa}**${wartosc ? ` ${SYM.arrow} ${wartosc}` : ''}`;
// podtytuł bloku: ### 📋 Zamówienie
const sub = (emoji, tytul) => `### ${emoji ? `${emoji} ` : ''}${tytul}`;
// wezwanie do akcji – mały szary tekst na końcu
const cta = (tresc) => `-# ${e('arrow')} ${tresc}`;
// marka w tekście
const marka = () => `**${config.name}${SYM.tm}**`;
// stopka: VoltCode™ © 2026 · Tickety
const footerText = (nazwa) => `-# ${config.name}${SYM.tm} ${SYM.copy} ${rok()}${nazwa ? ` ${SYM.dot} ${nazwa}` : ''}`;
// cytat (np. treść opinii od klienta)
const quote = (tresc) => `> ${String(tresc).replace(/\n/g, '\n> ')}`;

// ───────────── logo i banery ─────────────
let botAvatar = null;
const setAvatar = (url) => (botAvatar = url);
const logoUrl = () => config.logoUrl || botAvatar;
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
function select(customId, placeholder, opcje, { min, max, disabled } = {}) {
  const m = new StringSelectMenuBuilder().setCustomId(customId).setPlaceholder(tnij(placeholder, 150));
  const lista = opcje.slice(0, 25).map((o) => {
    const opt = { label: tnij(o.label, 100), value: String(o.value).slice(0, 100) };
    if (o.description) opt.description = tnij(o.description, 100);
    const em = parseEmoji(o.emoji);
    if (em) opt.emoji = em;
    if (o.default) opt.default = true;
    return opt;
  });
  m.addOptions(lista.length ? lista : [{ label: 'Brak opcji', value: 'brak' }]);
  if (min !== undefined) m.setMinValues(min);
  if (max !== undefined) m.setMaxValues(Math.min(max, lista.length || 1));
  if (disabled || !lista.length) m.setDisabled(true);
  return new ActionRowBuilder().addComponents(m);
}
const STYLE = { gray: ButtonStyle.Secondary, green: ButtonStyle.Success, red: ButtonStyle.Danger, blue: ButtonStyle.Primary };
function button(customId, label, emoji, styl = 'gray', disabled = false) {
  const b = new ButtonBuilder().setCustomId(customId).setStyle(STYLE[styl] ?? styl).setLabel(tnij(label, 80)).setDisabled(disabled);
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
function linkButton(url, label, emoji) {
  const b = new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(url).setLabel(tnij(label, 80));
  const em = parseEmoji(emoji);
  if (em) b.setEmoji(em);
  return b;
}
const buttons = (...lista) => new ActionRowBuilder().addComponents(...lista.filter(Boolean).slice(0, 5));

// ───────────── PANEL ─────────────
// title – tytuł (## …) • section – mały napis nad tytułem • lead – 1 zdanie pod tytułem
// thumb – adres miniatury (np. awatar), false = bez, domyślnie logo
// blocks – string (tekst), { text, thumbnail } (sekcja z miniaturką) albo 'sep' (kreska)
function panel({ title, section, lead, blocks = [], rows = [], banner = null, footer: stopka, color = config.color, ephemeral = false, mentions, extra = [], thumb }) {
  const c = new ContainerBuilder().setAccentColor(color);
  const files = [];
  const b = bannerOf(banner);
  if (b) {
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url)));
    if (b.file) files.push(b.file);
  }
  const glowa = [eyebrow(section || stopka || title), `## ${title}`, lead].filter(Boolean).join('\n');
  const miniatura = thumb === false ? null : thumb || logoUrl();
  if (miniatura) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(glowa)).setThumbnailAccessory(new ThumbnailBuilder().setURL(miniatura)));
  else c.addTextDisplayComponents(text(glowa));
  const bloki = blocks.filter(Boolean);
  if (bloki.length && bloki[0] !== 'sep') c.addSeparatorComponents(divider());
  for (const x of bloki) {
    if (x === 'sep') c.addSeparatorComponents(divider());
    else if (typeof x === 'object' && x.thumbnail) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(text(x.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(x.thumbnail)));
    else c.addTextDisplayComponents(text(typeof x === 'object' ? x.text : x));
  }
  for (const x of extra) c.addFileComponents(x);
  const wiersze = rows.filter(Boolean);
  if (wiersze.length) {
    c.addSeparatorComponents(divider());
    for (const r of wiersze.slice(0, 5)) c.addActionRowComponents(r);
  }
  c.addSeparatorComponents(divider());
  c.addTextDisplayComponents(text(footerText(stopka || section || title)));
  return { components: [c], files, flags: ephemeral ? EPH : V2, allowedMentions: mentions || { parse: [] } };
}

// krótka odpowiedź prywatna: jedna linia, kolor paska = typ (zielony / czerwony / żółty)
function notice(tresc, typ = 'info') {
  const ikona = { ok: SYM.ok, err: SYM.no, warn: '⚠️', info: e('bolt') }[typ] || e('bolt');
  const c = new ContainerBuilder().setAccentColor(KOLORY[typ] ?? config.color).addTextDisplayComponents(text(`${ikona} ${tresc}`));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}
// krótka wiadomość na kanale (np. „X przejął ticket”) – tekst + mała stopka, bez nagłówka
function info(linie, { color = config.color, mentions, footer: stopka, rows = [] } = {}) {
  const c = new ContainerBuilder().setAccentColor(color).addTextDisplayComponents(text([...[].concat(linie), stopka ? footerText(stopka) : null].filter(Boolean).join('\n')));
  const wiersze = rows.filter(Boolean);
  if (wiersze.length) {
    c.addSeparatorComponents(divider());
    for (const r of wiersze) c.addActionRowComponents(r);
  }
  return { components: [c], flags: V2, allowedMentions: mentions || { parse: [] } };
}
const forEdit = (p) => ({ components: p.components, flags: V2, allowedMentions: p.allowedMentions || { parse: [] } });

module.exports = {
  V2, EPH, KOLORY, e, raw, sep, rok, fill, odm, clean, code, kwota, now, ts, tnij, stars, pasek, nr, wRamce, parseEmoji,
  text, divider, eyebrow, row, item, sub, cta, marka, quote, footerText, setAvatar, logoUrl, bannerOf,
  select, button, linkButton, buttons, panel, notice, info, forEdit,
};
