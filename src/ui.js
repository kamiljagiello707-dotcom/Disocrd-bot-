// ╭──────────────────────────────────────────────╮
// │   Wygląd wiadomości wg CLAUDE.md (styl sklepu) │
// ╰──────────────────────────────────────────────╯
const fs = require('fs');
const path = require('path');
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  FileBuilder,
  AttachmentBuilder,
  MessageFlags,
} = require('discord.js');
const config = require('./config');

const S = config.sep;
const I = config.icons;
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.Ephemeral | MessageFlags.IsComponentsV2;

const now = () => Math.floor(Date.now() / 1000);
const text = (c) => new TextDisplayBuilder().setContent(c);
const divider = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);

// „<ikona> ︲ treść”
const line = (icon, content) => `${icon} ${S} ${content}`;
// linie w cytacie „> …”
const quote = (lines) => lines.filter(Boolean).map((l) => `> ${l}`).join('\n');
// wartość w kodzie w linii
const code = (v) => `\`${String(v ?? '').replace(/`/g, 'ˋ').trim() || '—'}\``;
// blok kodu z dowolną treścią
const block = (v) => '```\n' + String(v ?? '').replace(/```/g, 'ˋˋˋ') + '\n```';
const money = (n) => `${Number(n).toFixed(2)} PLN`;

// Duży nagłówek: panele stałe i logi. Mały: odpowiedzi prywatne.
function header(title, big = true) {
  const h = `${config.brandEmoji} ${S} ${config.shopName.toUpperCase()}™ × ${title.toUpperCase()}`;
  return big ? `# \`${h}\`` : '```\n' + h + '\n```';
}

// Baner sekcji → baner główny. Zwraca { src, file } albo null.
function resolveBanner(section = {}) {
  if (section.url) return { src: section.url, file: null };
  const local = (f) => f && path.join(__dirname, '..', f);
  if (section.file && fs.existsSync(local(section.file))) {
    return { src: 'attachment://banner.png', file: new AttachmentBuilder(local(section.file), { name: 'banner.png' }) };
  }
  if (config.bannerUrl) return { src: config.bannerUrl, file: null };
  if (config.bannerFile && fs.existsSync(local(config.bannerFile))) {
    return { src: 'attachment://banner.png', file: new AttachmentBuilder(local(config.bannerFile), { name: 'banner.png' }) };
  }
  return null;
}

/**
 * Kontener: nagłówek → bloki → menu/przyciski → baner → stopka (separatory pomiędzy).
 * Element bloku: tekst | { text, thumbnail } (sekcja z miniaturką) | { file } (załącznik).
 */
function panel({ title, footer, big = true, blocks = [], rows = [], banner = null, color = config.color, time = false }) {
  const c = new ContainerBuilder().setAccentColor(color);
  c.addTextDisplayComponents(text(header(title, big)));
  for (const b of blocks) {
    c.addSeparatorComponents(divider());
    for (const part of [].concat(b)) {
      if (typeof part === 'string') c.addTextDisplayComponents(text(part));
      else if (part.thumbnail) {
        c.addSectionComponents(
          new SectionBuilder().addTextDisplayComponents(text(part.text)).setThumbnailAccessory(new ThumbnailBuilder().setURL(part.thumbnail)),
        );
      } else if (part.text) c.addTextDisplayComponents(text(part.text));
      else if (part.file) c.addFileComponents(new FileBuilder().setURL(`attachment://${part.file}`));
    }
  }
  if (rows.length) {
    c.addSeparatorComponents(divider());
    c.addActionRowComponents(...rows);
  }
  if (banner) {
    c.addSeparatorComponents(divider());
    c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(banner.src)));
  }
  c.addSeparatorComponents(divider());
  c.addTextDisplayComponents(
    text(`-# ${I.logo} © ${new Date().getFullYear()} ${config.brandStyled}™ × ${footer || title}${time ? ` • <t:${now()}:t>` : ''}`),
  );
  return c;
}

// Odpowiedź prywatna z błędem: co jest nie tak + co zrobić.
function error(title, problem, fix, footer) {
  return {
    components: [panel({ title, footer, big: false, blocks: [quote([line(I.cross, problem), fix && line(I.arrows, fix)])] })],
    flags: EPH,
  };
}

module.exports = { S, I, V2, EPH, now, text, divider, line, quote, code, block, money, header, resolveBanner, panel, error };
