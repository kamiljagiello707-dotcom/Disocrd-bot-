// ╭──────────────────────────────────────────────────────────╮
// │   Wspólny system wiadomości – Components V2               │
// ╰──────────────────────────────────────────────────────────╯
// KAŻDA wiadomość bota powstaje tutaj. Układ kontenera:
//
//   # ```{EMOTKA} × {ꜱᴇʀᴡᴇʀ} ・ {ꜰᴜɴᴋᴄᴊᴀ}```
//   ───────────────── separator
//   treść
//   ───────────────── separator   (tylko gdy jest zdjęcie)
//   galeria zdjęć
//   ───────────────── separator   (tylko gdy są przyciski)
//   przyciski
//   ───────────────── separator
//   -# {EMOTKA STOPKI} © {Serwer} ・ {Funkcja}
//
// Puste elementy (brak treści / zdjęcia / przycisków) nie są dodawane.

const fs = require('node:fs');
const path = require('node:path');
const {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder,
  MessageFlags,
  escapeMarkdown,
} = require('discord.js');
const config = require('../config');
const { toSmallCaps } = require('./smallcaps');
const logger = require('./logger').child('message');

const ROOT = path.join(__dirname, '..');
const TEXT_LIMIT = 4000; // łączny limit tekstu w wiadomości Components V2
const BUTTONS_PER_ROW = 5;
const MAX_GALLERY_ITEMS = 10;

const separator = () =>
  new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true);

const textDisplay = (content) => new TextDisplayBuilder().setContent(content);

// Tekst wewnątrz bloku kodu nie może zawierać backticków ani nowych linii.
const codeSafe = (value) => String(value).replace(/`/g, 'ˋ').replace(/\s*\n\s*/g, ' ').trim();

function serverNameOf(guild) {
  return guild?.name ?? config.botName;
}

function buildHeader(emoji, serverName, title) {
  const line = `${emoji} × ${toSmallCaps(serverName)} ・ ${toSmallCaps(title)}`;
  return `# \`\`\`${codeSafe(line)}\`\`\``;
}

function buildFooter(serverName, title) {
  const emoji = config.design.footerEmoji ? `${config.design.footerEmoji} ` : '';
  return `-# ${emoji}© ${escapeMarkdown(String(serverName))} ・ ${escapeMarkdown(String(title))}`;
}

function normalizeContent(content) {
  if (content == null || content === false) return '';
  const text = Array.isArray(content)
    ? content.filter((line) => line != null && line !== false).join('\n')
    : String(content);
  return text.trim() ? text : '';
}

function truncate(text, max) {
  if (text.length <= max) return text;
  logger.warn(`Treść wiadomości przekracza limit (${text.length} > ${max}) – została skrócona.`);
  return `${text.slice(0, Math.max(0, max - 1))}…`;
}

// ── Zdjęcia ──────────────────────────────────────────────────
// Akceptuje: 'https://...', 'attachment://plik.png', ścieżkę do pliku lokalnego
// (względem katalogu bota) lub obiekt { url | path, description, spoiler }.
function resolveMedia(input) {
  const item = typeof input === 'string' ? { url: input } : { ...input };
  const source = item.url ?? item.path;
  if (!source) throw new Error('Zdjęcie musi mieć pole url lub path.');

  let file = null;
  let url = source;
  if (!/^(https?:\/\/|attachment:\/\/)/i.test(source)) {
    const absolute = path.resolve(ROOT, source);
    if (!fs.existsSync(absolute)) throw new Error(`Nie znaleziono pliku zdjęcia: ${absolute}`);
    const name = path.basename(absolute).replace(/[^\w.-]/g, '_');
    file = new AttachmentBuilder(absolute, { name });
    url = `attachment://${name}`;
  }

  const galleryItem = new MediaGalleryItemBuilder().setURL(url);
  if (item.description) galleryItem.setDescription(item.description);
  if (item.spoiler) galleryItem.setSpoiler(true);
  return { galleryItem, file };
}

// ── Przyciski ────────────────────────────────────────────────
// Akceptuje ButtonBuilder albo obiekt:
//   { customId, label, emoji, style: 'Primary'|'Secondary'|'Success'|'Danger', disabled }
//   { url, label, emoji }   ← przycisk-link
function toButton(def) {
  if (def instanceof ButtonBuilder) return def;
  const button = new ButtonBuilder();
  if (def.url) {
    button.setStyle(ButtonStyle.Link).setURL(def.url);
  } else {
    const style = typeof def.style === 'string' ? ButtonStyle[def.style] : def.style;
    button.setStyle(style ?? ButtonStyle.Secondary).setCustomId(def.customId);
  }
  if (def.label) button.setLabel(def.label);
  if (def.emoji) button.setEmoji(def.emoji);
  if (def.disabled) button.setDisabled(true);
  return button;
}

// buttons: płaska lista (automatycznie po 5 w rzędzie) lub lista rzędów [[...], [...]]
function buildButtonRows(buttons) {
  if (!buttons?.length) return [];
  const groups = Array.isArray(buttons[0])
    ? buttons
    : Array.from({ length: Math.ceil(buttons.length / BUTTONS_PER_ROW) }, (_, i) =>
        buttons.slice(i * BUTTONS_PER_ROW, (i + 1) * BUTTONS_PER_ROW),
      );
  return groups
    .filter((group) => group.length)
    .map((group) => new ActionRowBuilder().addComponents(group.map(toButton)));
}

/**
 * Tworzy gotowy payload wiadomości (do reply/send/edit).
 *
 * @param {object}   options
 * @param {import('discord.js').Guild} [options.guild]  serwer (nazwa w nagłówku i stopce)
 * @param {string}   [options.emoji]    emotka nagłówka
 * @param {string}   [options.title]    nazwa funkcji (nagłówek + stopka)
 * @param {string|string[]} [options.content]  treść (Markdown Discorda)
 * @param {string|object|Array} [options.image]  zdjęcie lub lista zdjęć (galeria)
 * @param {Array}    [options.buttons]  przyciski
 * @param {ActionRowBuilder[]} [options.rows]  dodatkowe rzędy (np. menu wyboru)
 * @param {boolean}  [options.ephemeral] wiadomość widoczna tylko dla użytkownika
 * @param {number}   [options.accentColor] kolor paska kontenera
 * @param {Array}    [options.files]    dodatkowe załączniki
 * @param {object}   [options.allowedMentions]
 */
function createMessage(options = {}) {
  const serverName = serverNameOf(options.guild);
  const title = options.title || config.botName;
  const emoji = options.emoji || config.design.headerEmoji;

  const header = buildHeader(emoji, serverName, title);
  const footer = buildFooter(serverName, title);
  const body = truncate(normalizeContent(options.content), TEXT_LIMIT - header.length - footer.length);

  const images = [options.image].flat().filter(Boolean).slice(0, MAX_GALLERY_ITEMS);
  const media = images.map(resolveMedia);
  const actionRows = [...buildButtonRows(options.buttons), ...(options.rows ?? [])];

  // Kolejne bloki kontenera – między każdymi dwoma wstawiany jest separator.
  const blocks = [(c) => c.addTextDisplayComponents(textDisplay(header))];
  if (body) blocks.push((c) => c.addTextDisplayComponents(textDisplay(body)));
  if (media.length) {
    blocks.push((c) =>
      c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(media.map((m) => m.galleryItem))),
    );
  }
  if (actionRows.length) blocks.push((c) => c.addActionRowComponents(actionRows));
  blocks.push((c) => c.addTextDisplayComponents(textDisplay(footer)));

  const container = new ContainerBuilder();
  const accent = options.accentColor ?? config.design.accentColor;
  if (accent != null) container.setAccentColor(accent);

  blocks.forEach((addBlock, index) => {
    if (index > 0) container.addSeparatorComponents(separator());
    addBlock(container);
  });

  const payload = {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | (options.ephemeral ? MessageFlags.Ephemeral : 0),
  };
  const files = [...(options.files ?? []), ...media.map((m) => m.file).filter(Boolean)];
  if (files.length) payload.files = files;
  if (options.allowedMentions) payload.allowedMentions = options.allowedMentions;
  return payload;
}

// Edycja / wysyłka na kanał nie przyjmuje flagi Ephemeral.
function withoutEphemeral(payload) {
  return { ...payload, flags: MessageFlags.IsComponentsV2 };
}

module.exports = { createMessage, withoutEphemeral, buildHeader, buildFooter, toButton };
