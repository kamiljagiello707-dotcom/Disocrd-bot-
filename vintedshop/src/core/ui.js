// Wygląd wszystkich wiadomości bota (Components V2) w jednym miejscu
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

const txt = (s) => new TextDisplayBuilder().setContent(String(s).slice(0, 4000));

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
  }
  banner(key) {
    const b = bannerFile(key);
    if (!b) return this;
    this.c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(`attachment://${b.name}`)));
    this.files.push(new AttachmentBuilder(b.file, { name: b.name }));
    return this;
  }
  title(emoji, title, sub) {
    return this.text(`# ${emoji} ${title}`, sub ? `-# ${sub}` : null);
  }
  text(...lines) {
    const s = lines
      .flat()
      .filter((x) => x != null && x !== false && x !== '')
      .join('\n');
    if (s) this.c.addTextDisplayComponents(txt(s));
    return this;
  }
  // tekst z miniaturką po prawej (avatar, zdjęcie)
  section(lines, thumb) {
    const s = [lines]
      .flat()
      .filter((x) => x != null && x !== false && x !== '')
      .join('\n');
    if (!thumb) return this.text(s);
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
  foot(text) {
    return this.text(`-# ${config.shopEmoji} ${config.shopName}${text ? ` • ${text}` : ''}`);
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

// krótkie komunikaty
const KIND = {
  ok: ['✅', C.ok],
  err: ['❌', C.danger],
  info: ['💬', C.main],
  warn: ['⚠️', C.warn],
};
function notice(kind, body, title) {
  const [emoji, color] = KIND[kind];
  return panel(color)
    .text(title ? `### ${emoji} ${title}` : null, title ? body : `${emoji} ${body}`)
    .eph();
}
const ok = (body, title) => notice('ok', body, title);
const err = (body, title) => notice('err', body, title);
const info = (body, title) => notice('info', body, title);
// potwierdzenie z przyciskiem do wiadomości (zamiast surowego linku)
const okLink = (body, title, url, label = 'Zobacz', emoji = '👀') => panel(C.ok).text(`### ✅ ${title}`, body).row(link(url, label, emoji)).eph();
const warn = (body, title) => notice('warn', body, title);

// przyciski i menu
function btn(id, label, emoji, style = 'Secondary', disabled = false) {
  const b = new ButtonBuilder().setCustomId(id).setStyle(ButtonStyle[style]).setDisabled(disabled);
  if (label) b.setLabel(label);
  if (emoji) b.setEmoji({ name: emoji });
  return b;
}
function link(url, label, emoji) {
  const b = new ButtonBuilder().setURL(url).setStyle(ButtonStyle.Link).setLabel(label);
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

module.exports = { V2, EPH, C, panel, Panel, notice, ok, okLink, err, info, warn, btn, link, select, bar, stars, bannerFile, txt };
