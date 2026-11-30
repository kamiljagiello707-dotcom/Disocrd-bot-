// Budowa KAŻDEGO panelu (stała kolejność):
// [1] nagłówek # ```Tytuł```  [2] separator  [3] treść w cytatach  [4] separator  [5] interakcja
// [6] separator  [7] banner  [8] separator  [9] stopka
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
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  AttachmentBuilder,
  FileBuilder,
  MessageFlags,
} = require('../core/lib');
const config = require('../core/config');
const { ROOT } = require('../core/db');
const { e, ez, eo } = require('./emoji');
const { nazwaNaglowek, nazwa } = require('./stylize');

const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const SEP = config.style?.separator || '︲';

const txt = (s) => new TextDisplayBuilder().setContent(String(s).slice(0, 4000));
const lista = (lines) =>
  [lines]
    .flat(4)
    .filter((x) => x != null && x !== false)
    .map(String);
// „`🛒`︲tekst”
const L = (key, text) => `${e(key)}${SEP}${text}`;
// wiersz danych bez emotki: „**Cena**︲`249.99 PLN`”
const D = (label, value) => `**${label}**${SEP}${value}`;
// wartość w szarej pigułce
const k = (v) => `\`${String(v ?? '—').replace(/`/g, 'ˋ').replace(/\s*\n+\s*/g, ' ').trim().slice(0, 200) || '—'}\``;
// placeholder menu: „💡︲Wybierz…”
const ph = (text, key = 'bulb') => `${ez(key)}${SEP}${text}`.slice(0, 150);

// banner z config.json: link https://… albo plik (np. banery/tickety.png). Brak → pomijamy.
function banner(key) {
  const v = String(config.banners?.[key] || '').trim();
  if (!v) return null;
  if (/^https?:\/\//i.test(v)) return { url: v };
  const file = path.isAbsolute(v) ? v : path.join(ROOT, v);
  if (!fs.existsSync(file)) return null;
  return { file, name: `${key}${path.extname(file) || '.png'}` };
}

class Panel {
  constructor(color = config.color) {
    this.c = new ContainerBuilder();
    if (color != null) this.c.setAccentColor(color);
    this.files = [];
    this.mentions = { parse: [] };
    this.bannerKey = null;
  }
  // [1] nagłówek – style.headerMode: "code" → # ```Tickety```  (stare: smallcaps / stylize / plain)
  header(title, logo = 'logo') {
    const mode = config.style?.headerMode || 'code';
    if (mode === 'code') return this.text(`# \`\`\`${String(title).replace(/`/g, '')}\`\`\``);
    return this.text(`## ${e(logo)} ${SEP} ${nazwaNaglowek()}™ × ${String(title).toUpperCase()}`);
  }
  text(...lines) {
    const s = lista(lines).join('\n');
    if (s.trim()) this.c.addTextDisplayComponents(txt(s));
    return this;
  }
  // [3] blok cytatu – każda linia z „> ”
  q(...lines) {
    const s = lista(lines)
      .flatMap((l) => l.split('\n'))
      .map((l) => (l.trim() ? `> ${l}` : '> ​'))
      .join('\n');
    if (s.trim()) this.c.addTextDisplayComponents(txt(s));
    return this;
  }
  // cytat z miniaturką po prawej (awatar, ikona serwera)
  section(lines, thumb) {
    const s = lista(lines)
      .flatMap((l) => l.split('\n'))
      .map((l) => (l.trim() ? `> ${l}` : '> ​'))
      .join('\n');
    if (!thumb) return this.q(lines);
    this.c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(txt(s)).setThumbnailAccessory(new ThumbnailBuilder().setURL(thumb)));
    return this;
  }
  sep(line = true, big = false) {
    this.c.addSeparatorComponents(new SeparatorBuilder().setDivider(line).setSpacing(big ? SeparatorSpacingSize.Large : SeparatorSpacingSize.Small));
    return this;
  }
  gallery(urls) {
    const list = urls.filter(Boolean).slice(0, 10);
    if (list.length) this.c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...list.map((u) => new MediaGalleryItemBuilder().setURL(u))));
    return this;
  }
  attach(att) {
    this.files.push(att);
    this.c.addFileComponents(new FileBuilder().setURL(`attachment://${att.name}`));
    return this;
  }
  row(...components) {
    const list = components.flat().filter(Boolean);
    if (list.length) this.c.addActionRowComponents(new ActionRowBuilder().addComponents(...list));
    return this;
  }
  banner(key) {
    this.bannerKey = key;
    return this;
  }
  // [6–9] separator → banner → separator → stopka
  foot(sekcja) {
    const b = this.bannerKey && banner(this.bannerKey);
    this.bannerKey = null;
    if (b) {
      this.sep();
      this.c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url || `attachment://${b.name}`)));
      if (b.file) this.files.push(new AttachmentBuilder(b.file, { name: b.name }));
    }
    this.sep();
    const rok = new Date().getFullYear();
    const tekst = config.style?.footerMode === 'section' && sekcja ? `-# ${nazwa()}™ × ${sekcja}${SEP}© ${rok}` : `-# ${nazwa()}™${SEP}© ${rok}`;
    return this.text(tekst);
  }
  allow(mentions) {
    this.mentions = mentions;
    return this;
  }
  msg(extra = {}) {
    return { components: [this.c], files: this.files, flags: V2, allowedMentions: this.mentions, ...extra };
  }
  eph(extra = {}) {
    return { components: [this.c], files: this.files, flags: EPH, allowedMentions: this.mentions, ...extra };
  }
  // edycja bez ponownego wysyłania plików (Discord trzyma stare)
  edit() {
    return { components: [this.c], flags: V2, allowedMentions: this.mentions };
  }
}
const panel = (color) => new Panel(color);

// krótkie odpowiedzi (tylko tu kolory statusów: zielony / czerwony)
const KIND = {
  ok: ['check', config.colors.ok, 'Gotowe'],
  err: ['cross', config.colors.err, 'Ups'],
  info: ['info', config.color, 'Info'],
  warn: ['bell', config.colors.warn, 'Uwaga'],
};
function notice(kind, body, title, extra) {
  const [key, color, def] = KIND[kind];
  const [first, ...rest] = String(body).split('\n');
  const P = panel(color)
    .header(title || def)
    .sep()
    .q(L(key, first), rest);
  if (extra) extra(P);
  return P.foot(title || def).eph();
}
const ok = (body, title, extra) => notice('ok', body, title, extra);
const err = (body, title) => notice('err', body, title);
const info = (body, title) => notice('info', body, title);
const warn = (body, title) => notice('warn', body, title);

// przyciski: szare (Secondary); Danger = destrukcyjne, Success = kluczowe
function btn(id, label, emoji, style = 'Secondary', disabled = false) {
  const b = new ButtonBuilder()
    .setCustomId(id)
    .setStyle(ButtonStyle[style] || ButtonStyle.Secondary)
    .setDisabled(disabled);
  if (label) b.setLabel((emoji ? `${SEP}${label}` : label).slice(0, 80));
  if (emoji) b.setEmoji(eo(emoji));
  return b;
}
function link(url, label, emoji) {
  const b = new ButtonBuilder()
    .setURL(url)
    .setStyle(ButtonStyle.Link)
    .setLabel((emoji ? `${SEP}${label}` : label).slice(0, 80));
  if (emoji) b.setEmoji(eo(emoji));
  return b;
}
function select(id, placeholder, options, { min = 1, max = 1, disabled = false } = {}) {
  const s = new StringSelectMenuBuilder().setCustomId(id).setPlaceholder(placeholder).setMinValues(min).setMaxValues(max).setDisabled(disabled);
  s.addOptions(
    options.slice(0, 25).map((o) => ({
      label: String(o.label).slice(0, 100),
      value: String(o.value).slice(0, 100),
      ...(o.description ? { description: String(o.description).slice(0, 100) } : {}),
      ...(o.emoji ? { emoji: eo(o.emoji) } : {}),
      ...(o.default ? { default: true } : {}),
    })),
  );
  return s;
}

module.exports = { V2, EPH, SEP, panel, Panel, notice, ok, err, info, warn, btn, link, select, L, D, k, ph, banner, txt };
