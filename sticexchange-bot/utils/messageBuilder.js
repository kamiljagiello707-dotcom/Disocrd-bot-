// ╭──────────────────────────────────────────────────────────╮
// │   Wspólny system wiadomości – Components V2               │
// ╰──────────────────────────────────────────────────────────╯
// KAŻDA wiadomość bota powstaje tutaj. Układ kontenera:
//
//   # ```{EMOTKA} ︲ {ꜱᴇʀᴡᴇʀ} × {𝗙𝗨𝗡𝗞𝗖𝗝𝗔}```   nagłówek (na telefonie funkcja łamie się do 2. linii)
//   ───────────────── separator
//   treść (jeden lub kilka bloków, separator między blokami;
//          blok może mieć miniaturkę po prawej, np. avatar)
//   ───────────────── separator
//   baner
//   ───────────────── separator
//   menu wyboru / przyciski
//   ───────────────── separator
//   -# {IKONKA} © {Rok} {Serwer} × **{Funkcja}**  stopka (zawsze na końcu)
//
// Brakujące elementy (np. brak banera albo menu) są pomijane razem z separatorem.

const fs = require('node:fs');
const path = require('node:path');
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SectionBuilder,
  ThumbnailBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  FileBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
  MessageFlags,
  escapeMarkdown,
} = require('discord.js');
const config = require('../config');
const { toSmallCaps, toBoldSans } = require('./smallcaps');
const { icon, has } = require('./emojis');
const logger = require('./logger').child('message');

const ROOT = path.join(__dirname, '..');
const TEXT_LIMIT = 4000; // łączny limit tekstu w wiadomości Components V2
const BUTTONS_PER_ROW = 5;

const separator = () => new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true);
const textDisplay = (content) => new TextDisplayBuilder().setContent(content);

// Tekst w bloku kodu nie może zawierać backticków ani nowych linii.
const codeSafe = (value) => String(value).replace(/`/g, 'ˋ').replace(/\s*\n\s*/g, ' ').trim();

const serverNameOf = (guild) => guild?.name ?? config.botName;

// Nazwa serwera małymi kapitalikami, nazwa funkcji dużymi, pogrubionymi literami.
function buildHeader(emoji, serverName, title) {
  const line = `${emoji} ︲ ${toSmallCaps(serverName)} × ${toBoldSans(title)}`;
  return `# \`\`\`${codeSafe(line)}\`\`\``;
}

function footerIcon() {
  const value = config.design.footerIcon;
  if (!value) return '';
  return has(value) ? icon(value) : value;
}

function buildFooter(serverName, title) {
  const emoji = footerIcon();
  const year = new Date().getFullYear();
  return `-# ${emoji ? `${emoji} ` : ''}© ${year} ${escapeMarkdown(String(serverName))} × **${escapeMarkdown(String(title))}**`;
}

const joinLines = (value) =>
  Array.isArray(value) ? value.filter((l) => l != null && l !== false).join('\n') : String(value ?? '');

// ── Pliki (baner, miniaturki, zdjęcia) ───────────────────────
// Przyjmuje link https://, attachment://plik, ścieżkę do pliku względem katalogu bota
// albo { url, name } – plik z linku zostanie pobrany i wysłany ponownie jako załącznik
// (np. zdjęcie z wiadomości, która zaraz zostanie usunięta).
function resolveFile(source) {
  if (!source) return null;
  if (typeof source === 'object') {
    const name = String(source.name ?? 'plik.png').replace(/[^\w.-]/g, '_');
    return { url: `attachment://${name}`, file: new AttachmentBuilder(source.url, { name }) };
  }
  if (/^(https?:\/\/|attachment:\/\/)/i.test(source)) return { url: source, file: null };
  const absolute = path.resolve(ROOT, source);
  if (!fs.existsSync(absolute)) {
    logger.warn(`Nie znaleziono pliku: ${absolute}`);
    return null;
  }
  const name = path.basename(absolute).replace(/[^\w.-]/g, '_');
  return { url: `attachment://${name}`, file: new AttachmentBuilder(absolute, { name }) };
}

// ── Przyciski ────────────────────────────────────────────────
// ButtonBuilder albo obiekt { customId, label, emoji, style, disabled } / { url, label, emoji }.
// Domyślny styl: szary (Secondary).
function toButton(def) {
  if (def instanceof ButtonBuilder) return def;
  const button = new ButtonBuilder();
  if (def.url) button.setStyle(ButtonStyle.Link).setURL(def.url);
  else {
    const style = typeof def.style === 'string' ? ButtonStyle[def.style] : def.style;
    button.setStyle(style ?? ButtonStyle.Secondary).setCustomId(def.customId);
  }
  if (def.label) button.setLabel(def.label);
  if (def.emoji) button.setEmoji(def.emoji);
  if (def.disabled) button.setDisabled(true);
  return button;
}

function buildButtonRows(buttons) {
  if (!buttons?.length) return [];
  const groups = Array.isArray(buttons[0])
    ? buttons
    : Array.from({ length: Math.ceil(buttons.length / BUTTONS_PER_ROW) }, (_, i) =>
        buttons.slice(i * BUTTONS_PER_ROW, (i + 1) * BUTTONS_PER_ROW),
      );
  return groups.filter((g) => g.length).map((g) => new ActionRowBuilder().addComponents(g.map(toButton)));
}

// ── Bloki treści ─────────────────────────────────────────────
// 'tekst' | ['linia', ...] | { text, thumbnail } | { text, button } | { gallery: [zdjęcia] }
// | { file: { name, data } } – plik do pobrania (np. transkrypt), data = Buffer lub tekst
// Dodatkowo w bloku: below – tekst pod miniaturką (pełna szerokość),
// buttons – przyciski w tym samym bloku, zaraz pod tekstem (bez separatora).
function normalizeBlock(block) {
  if (block == null || block === false) return null;
  if (typeof block === 'string' || Array.isArray(block)) block = { text: block };
  if (block.file) {
    const name = String(block.file.name ?? 'plik.txt').replace(/[^\w.-]/g, '_');
    const data = Buffer.isBuffer(block.file.data) ? block.file.data : Buffer.from(String(block.file.data ?? ''), 'utf8');
    return { attachment: new AttachmentBuilder(data, { name }), url: `attachment://${name}`, text: '' };
  }
  if (block.gallery) {
    const media = [block.gallery].flat().filter(Boolean).slice(0, 10).map(resolveFile).filter(Boolean);
    return media.length ? { media, text: '' } : null;
  }
  const text = joinLines(block.text);
  const below = joinLines(block.below);
  const rows = buildButtonRows(block.buttons);
  if (!text.trim() && !rows.length) return null;
  return { ...block, text, below: below.trim() ? below : '', rows };
}

// Pilnuje łącznego limitu 4000 znaków – skraca najdłuższe bloki.
function fitTexts(blocks, reserved) {
  let total = reserved + blocks.reduce((sum, b) => sum + b.text.length, 0);
  if (total <= TEXT_LIMIT) return;
  logger.warn(`Treść wiadomości przekracza limit (${total} > ${TEXT_LIMIT}) – zostanie skrócona.`);
  for (const block of [...blocks].sort((a, b) => b.text.length - a.text.length)) {
    const cut = Math.min(total - TEXT_LIMIT, block.text.length - 1);
    if (cut <= 0) break;
    block.text = `${block.text.slice(0, block.text.length - cut - 1)}…`;
    total -= cut;
    if (total <= TEXT_LIMIT) break;
  }
}

/**
 * Tworzy gotowy payload wiadomości (reply / send / edit / update).
 *
 * @param {object} o
 * @param {import('discord.js').Guild} [o.guild] serwer (nazwa w nagłówku i stopce)
 * @param {string} [o.emoji]    emotka nagłówka (Unicode)
 * @param {string} [o.title]    nazwa funkcji (nagłówek + stopka)
 * @param {string} [o.mention]  tekst nad kontenerem – np. ping użytkownika
 * @param {Array}  [o.blocks]   bloki treści (separator między nimi)
 * @param {string|string[]} [o.content] skrót dla jednego bloku
 * @param {string} [o.banner]   baner (ścieżka do pliku lub link)
 * @param {Array}  [o.buttons]  przyciski (szare, po 5 w rzędzie)
 * @param {import('discord.js').BaseSelectMenuBuilder} [o.select] menu wyboru
 * @param {ActionRowBuilder[]} [o.rows] dodatkowe rzędy komponentów
 * @param {boolean} [o.ephemeral] widoczna tylko dla użytkownika
 * @param {boolean} [o.edit]    edycja istniejącej wiadomości (podmienia stare załączniki)
 */
function createMessage(o = {}) {
  const serverName = serverNameOf(o.guild);
  const title = o.title || config.botName;
  const header = buildHeader(o.emoji || config.design.headerEmoji, serverName, title);
  const footer = buildFooter(serverName, title);

  const files = [...(o.files ?? [])];
  const blocks = [...(o.blocks ?? []), ...(o.content != null ? [o.content] : [])].map(normalizeBlock).filter(Boolean);
  const belowLength = blocks.reduce((sum, b) => sum + (b.below?.length ?? 0), 0);
  fitTexts(blocks, header.length + footer.length + (o.mention?.length ?? 0) + belowLength);

  const banner = resolveFile(o.banner);
  if (banner?.file) files.push(banner.file);

  const rows = [
    ...(o.select ? [new ActionRowBuilder().addComponents(o.select)] : []),
    ...buildButtonRows(o.buttons),
    ...(o.rows ?? []),
  ];

  // Kolejne elementy kontenera – między każdymi dwoma wstawiany jest separator.
  const parts = [(c) => c.addTextDisplayComponents(textDisplay(header))];

  for (const block of blocks) {
    if (block.attachment) {
      files.push(block.attachment);
      parts.push((c) => c.addFileComponents(new FileBuilder().setURL(block.url)));
      continue;
    }
    if (block.media) {
      files.push(...block.media.map((m) => m.file).filter(Boolean));
      parts.push((c) =>
        c.addMediaGalleryComponents(
          new MediaGalleryBuilder().addItems(block.media.map((m) => new MediaGalleryItemBuilder().setURL(m.url))),
        ),
      );
      continue;
    }
    const thumb = block.thumbnail ? resolveFile(block.thumbnail) : null;
    if (thumb?.file) files.push(thumb.file);
    parts.push((c) => {
      if (block.text.trim() && (thumb || block.button)) {
        const section = new SectionBuilder().addTextDisplayComponents(textDisplay(block.text));
        if (thumb) section.setThumbnailAccessory(new ThumbnailBuilder().setURL(thumb.url));
        else section.setButtonAccessory(toButton(block.button));
        c.addSectionComponents(section);
      } else if (block.text.trim()) {
        c.addTextDisplayComponents(textDisplay(block.text));
      }
      if (block.below) c.addTextDisplayComponents(textDisplay(block.below));
      if (block.rows.length) c.addActionRowComponents(block.rows);
      return c;
    });
  }

  if (banner) {
    parts.push((c) =>
      c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(banner.url))),
    );
  }
  if (rows.length) parts.push((c) => c.addActionRowComponents(rows));
  parts.push((c) => c.addTextDisplayComponents(textDisplay(footer)));

  const container = new ContainerBuilder();
  const accent = o.accentColor ?? config.design.accentColor;
  if (accent != null) container.setAccentColor(accent);
  parts.forEach((add, index) => {
    if (index > 0) container.addSeparatorComponents(separator());
    add(container);
  });

  const components = o.mention ? [textDisplay(o.mention), container] : [container];
  const payload = {
    components,
    flags: MessageFlags.IsComponentsV2 | (o.ephemeral ? MessageFlags.Ephemeral : 0),
  };
  if (files.length) payload.files = files;
  if (o.edit) payload.attachments = []; // stare załączniki zastępują nowe (bez duplikatów)
  if (o.allowedMentions) payload.allowedMentions = o.allowedMentions;
  return payload;
}

// Edycja / wysyłka na kanał nie przyjmuje flagi Ephemeral.
const withoutEphemeral = (payload) => ({ ...payload, flags: MessageFlags.IsComponentsV2 });

module.exports = { createMessage, withoutEphemeral, buildHeader, buildFooter, toButton, joinLines };
