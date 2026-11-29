// Wygląd wszystkich wiadomości bota (Components V2) w jednym miejscu – styl „smooth”:
// nagłówek w ramce • treść w cytatach z emotką i „︲” • separatory • baner na dole • stopka © rok Marka™ × Sekcja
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
} = require('./lib');
const config = require('../../config');
const { ROOT } = require('./db');

const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral;
const C = config.colors;

// marka: „Vıntɛd Shop™” w stopce, „VıNTɛD SHOP™” w nagłówku (można wpisać własną w config.js)
const BRAND = config.brand || `${config.shopName.replace(/i/g, 'ı').replace(/e/g, 'ɛ')}™`;
const BRAND_UP = config.brandHeader || `${config.shopName.toUpperCase().replace(/I/g, 'ı').replace(/E/g, 'ɛ')}™`;

const txt = (s) => new TextDisplayBuilder().setContent(String(s).slice(0, 4000));
const lista = (lines) =>
  [lines]
    .flat(3)
    .filter((x) => x != null && x !== false && x !== '')
    .map(String);
// „🛒 ︲ tekst”
const li = (emoji, text) => `${emoji} ︲ ${text}`;
// wartość w ramce: `149 zł`
const k = (v) => `\`${String(v ?? '—').replace(/`/g, 'ˋ').replace(/\n+/g, ' ').trim().slice(0, 180) || '—'}\``;

// baner z folderu „banery/” (jpg albo png)
function bannerFile(key) {
  for (const ext of ['jpg', 'png']) {
    const file = path.join(ROOT, 'banery', `${key}.${ext}`);
    if (fs.existsSync(file)) return { file, name: `${key}.${ext}` };
  }
  return null;
}

class Panel {
  constructor(color = C.main) {
    this.c = new ContainerBuilder();
    if (color != null) this.c.setAccentColor(color);
    this.files = [];
    this.mentions = { parse: [] };
    this.bannerKey = null;
  }
  // baner trafia na dół wiadomości (nad stopkę)
  banner(key) {
    this.bannerKey = key;
    return this;
  }
  // duży nagłówek w ramce: „🎫 ︲ VıNTɛD SHOP™ × TICKETY”
  title(emoji, title) {
    return this.text('# ```' + `${emoji} ︲ ${BRAND_UP} × ${String(title).toUpperCase()}` + '```');
  }
  text(...lines) {
    const s = lista(lines).join('\n');
    if (s) this.c.addTextDisplayComponents(txt(s));
    return this;
  }
  // blok cytatu (pionowa kreska z lewej)
  q(...lines) {
    const s = lista(lines)
      .flatMap((l) => l.split('\n'))
      .map((l) => (l.trim() ? `> ${l}` : '> ​'))
      .join('\n');
    if (s) this.c.addTextDisplayComponents(txt(s));
    return this;
  }
  // cytat z miniaturką po prawej (avatar, zdjęcie)
  section(lines, thumb, cytat = true) {
    const s = lista(lines)
      .flatMap((l) => l.split('\n'))
      .map((l) => (cytat && l.trim() ? `> ${l}` : l))
      .join('\n');
    if (!thumb) {
      if (s) this.c.addTextDisplayComponents(txt(s));
      return this;
    }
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
  file(attachment) {
    this.files.push(attachment);
    return this;
  }
  // plik do pobrania widoczny w wiadomości (np. transkrypt .html)
  attach(attachment) {
    this.files.push(attachment);
    this.c.addFileComponents(new FileBuilder().setURL(`attachment://${attachment.name}`));
    return this;
  }
  row(...components) {
    const list = components.flat().filter(Boolean);
    if (list.length) this.c.addActionRowComponents(new ActionRowBuilder().addComponents(...list));
    return this;
  }
  // separator → baner → separator → „© 2026 Vıntɛd Shop™ × Sekcja”
  foot(sekcja) {
    if (this.bannerKey) {
      const b = bannerFile(this.bannerKey);
      this.bannerKey = null;
      if (b) {
        this.sep();
        this.c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${b.name}`)));
        this.files.push(new AttachmentBuilder(b.file, { name: b.name }));
      }
    }
    this.sep();
    return this.text(`-# ${config.shopEmoji} © ${new Date().getFullYear()} ${BRAND}${sekcja ? ` × ${sekcja}` : ''}`);
  }
  allow(mentions) {
    this.mentions = mentions;
    return this;
  }
  // nowa wiadomość
  msg(extra = {}) {
    return { components: [this.c], files: this.files, flags: V2, allowedMentions: this.mentions, ...extra };
  }
  // odpowiedź widoczna tylko dla klikającego
  eph(extra = {}) {
    return { components: [this.c], files: this.files, flags: EPH, allowedMentions: this.mentions, ...extra };
  }
  // edycja – bez ponownego wysyłania banerów (Discord trzyma stare pliki)
  edit() {
    return { components: [this.c], flags: V2, allowedMentions: this.mentions };
  }
}
const panel = (color) => new Panel(color);

// krótkie komunikaty – w tym samym stylu co panele
const KIND = {
  ok: ['✅', C.main, 'Gotowe'],
  err: ['❌', C.danger, 'Ups'],
  info: ['💬', C.main, 'Informacja'],
  warn: ['⚠️', C.warn, 'Uwaga'],
};
function notice(kind, body, title, extra) {
  const [emoji, color, def] = KIND[kind];
  const [first, ...rest] = String(body).split('\n');
  const P = panel(color)
    .title(emoji, title || def)
    .sep()
    .q(li(emoji, first), rest);
  if (extra) extra(P);
  return P.foot(title || def).eph();
}
const ok = (body, title) => notice('ok', body, title);
const err = (body, title) => notice('err', body, title);
const info = (body, title) => notice('info', body, title);
const warn = (body, title) => notice('warn', body, title);
// potwierdzenie z przyciskiem do wiadomości (zamiast surowego linku)
const okLink = (body, title, url, label = 'Zobacz', emoji = '👀') => notice('ok', body, title, (P) => P.sep().row(link(url, label, emoji)));

// przyciski (szare jak w panelach sklepów; czerwony tylko przy usuwaniu) i menu
function btn(id, label, emoji, style = 'Secondary', disabled = false) {
  const b = new ButtonBuilder()
    .setCustomId(id)
    .setStyle(style === 'Danger' ? ButtonStyle.Danger : ButtonStyle.Secondary)
    .setDisabled(disabled);
  if (label) b.setLabel(emoji ? `︲${label}` : label);
  if (emoji) b.setEmoji({ name: emoji });
  return b;
}
function link(url, label, emoji) {
  const b = new ButtonBuilder()
    .setURL(url)
    .setStyle(ButtonStyle.Link)
    .setLabel(emoji ? `︲${label}` : label);
  if (emoji) b.setEmoji({ name: emoji });
  return b;
}
function select(id, placeholder, options, { min = 1, max = 1, disabled = false } = {}) {
  const s = new StringSelectMenuBuilder().setCustomId(id).setPlaceholder(placeholder).setMinValues(min).setMaxValues(max).setDisabled(disabled);
  s.addOptions(
    options.slice(0, 25).map((o) => ({
      label: String(o.label).slice(0, 100),
      value: String(o.value).slice(0, 100),
      ...(o.description ? { description: String(o.description).slice(0, 100) } : {}),
      ...(o.emoji ? { emoji: { name: o.emoji } } : {}),
      ...(o.default ? { default: true } : {}),
    })),
  );
  return s;
}

// pasek postępu i gwiazdki
const bar = (frac, len = 10) => {
  const n = Math.max(0, Math.min(len, Math.round((Number(frac) || 0) * len)));
  return '▰'.repeat(n) + '▱'.repeat(len - n);
};
const stars = (n) => '⭐'.repeat(Math.max(0, Math.min(5, Math.round(n))));

module.exports = { V2, EPH, C, BRAND, BRAND_UP, panel, Panel, notice, ok, okLink, err, info, warn, btn, link, select, bar, stars, bannerFile, txt, li, k };
