// Jedyne miejsce, w którym powstają wiadomości bota (Components V2, bez embedów).
//
// Układ:  nagłówek │ blok 1 │ blok 2 … │ zdjęcie/plik │ przyciski/menu │ stopka
// Między elementami stoi separator (Small + linia). Nigdy pierwszy, ostatni ani dwa pod rząd.

const fs = require('node:fs');
const path = require('node:path');
const {
  ActionRowBuilder, AttachmentBuilder, ContainerBuilder, FileBuilder, MediaGalleryBuilder,
  MediaGalleryItemBuilder, MessageFlags, SectionBuilder, SeparatorBuilder, SeparatorSpacingSize,
  TextDisplayBuilder, ThumbnailBuilder, ComponentType,
} = require('discord.js');
const config = require('../config');
const emojis = require('./emojis');
const { toSmallCaps, toBold } = require('./smallcaps');
const { truncate } = require('./format');

const MAX_TEXT = 4000;
const MAX_COMPONENTS = 40;
const ROOT = path.join(__dirname, '..');

let client = null;
const init = (c) => { client = c; };

// Nazwa serwera zawsze z Discorda. W DM – serwer z config.guildId.
function guildName(guild) {
  return guild?.name ?? client?.guilds?.cache?.get(config.guildId)?.name ?? config.botName;
}

// Emotka nagłówka stoi w bloku kodu – emotki własne by się tam nie wyświetliły, więc :nazwa: → Unicode.
function headerEmoji(emoji) {
  const e = emoji || config.headerEmoji;
  const m = /^:([a-z0-9_]+):$/.exec(e);
  return m ? config.emojiFallbacks?.[m[1]] ?? '▫️' : e;
}

const header = (guild, emoji, title) =>
  `# \`\`\`${headerEmoji(emoji)} ︲ ${toSmallCaps(guildName(guild))} × ${toBold(title)}\`\`\``;

const footer = (guild, title) =>
  `-# ${emojis.parse(config.footerEmoji)} © ${new Date().getFullYear()} ${guildName(guild)} × **${title}**`;

const separator = () => new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true);

// Zdjęcie: link https://… albo plik lokalny (wysyłany jako załącznik).
function media(source, files) {
  if (!source) return null;
  if (/^https?:\/\//.test(source)) return source;
  const abs = path.isAbsolute(source) ? source : path.join(ROOT, source);
  if (!fs.existsSync(abs)) return null;
  const name = path.basename(abs).replace(/[^\w.-]/g, '_');
  files.push(new AttachmentBuilder(abs, { name }));
  return `attachment://${name}`;
}

const normalizeBlock = (b) => (typeof b === 'string' ? { text: b } : b);

function countComponents(json) {
  let n = 0;
  const walk = (c) => {
    n++;
    for (const child of c.components ?? []) walk(child);
    if (c.accessory) walk(c.accessory);
  };
  json.forEach(walk);
  return n;
}

function textLength(json) {
  let n = 0;
  const walk = (c) => {
    if (c.type === ComponentType.TextDisplay) n += c.content.length;
    for (const child of c.components ?? []) walk(child);
  };
  json.forEach(walk);
  return n;
}

// Pilnuje limitu 4000 znaków: skraca najdłuższy blok.
function fitBlocks(blocks, fixedLength) {
  const out = blocks.map((b) => ({ ...b }));
  let total = fixedLength + out.reduce((s, b) => s + b.text.length, 0);
  while (total > MAX_TEXT && out.length) {
    const longest = out.reduce((a, b) => (b.text.length > a.text.length ? b : a));
    const over = total - MAX_TEXT;
    const before = longest.text.length;
    longest.text = truncate(longest.text, Math.max(1, before - over));
    total -= before - longest.text.length;
    if (before === longest.text.length) break;
  }
  return out;
}

// Wyciąga ID z pingów: '<@123>', '<@&456>' albo { user: id } / { role: id }.
function mentions(pings = []) {
  const users = [];
  const roles = [];
  const parts = [];
  for (const p of pings) {
    if (typeof p === 'object') {
      if (p.user) { users.push(p.user); parts.push(`<@${p.user}>`); }
      if (p.role) { roles.push(p.role); parts.push(`<@&${p.role}>`); }
      continue;
    }
    const role = /^<@&(\d+)>$/.exec(p);
    const user = /^<@!?(\d+)>$/.exec(p);
    if (role) { roles.push(role[1]); parts.push(p); } else if (user) { users.push(user[1]); parts.push(p); }
  }
  return { text: parts.join(' '), allowedMentions: { parse: [], users, roles, repliedUser: false } };
}

function toRows(rows = []) {
  return rows.filter(Boolean).map((r) => (r instanceof ActionRowBuilder ? r : new ActionRowBuilder().addComponents(r)));
}

/**
 * Składa wiadomość.
 * @param {object} o
 * @param {Guild} [o.guild]   serwer (nazwa w nagłówku i stopce)
 * @param {string} [o.emoji]  emotka nagłówka (Unicode); domyślnie config.headerEmoji
 * @param {string} o.title    nazwa funkcji
 * @param {Array<string|{text, thumbnail?, button?, rows?}>} o.blocks  bloki treści
 * @param {string} [o.image]  baner/zdjęcie (link albo plik)
 * @param {{path?:string, buffer?:Buffer, name:string}} [o.file] plik (np. transkrypt) w miejscu zdjęcia
 * @param {Array} [o.rows]    rzędy przycisków/menu
 * @param {Array} [o.pings]   pingi nad kontenerem
 * @param {boolean} [o.ephemeral]
 */
function build({ guild, emoji, title, blocks = [], image, file, rows, pings, ephemeral = false }) {
  if (!title) throw new Error('messageBuilder: brak nazwy funkcji (title).');
  const files = [];
  const ping = mentions(pings);
  const head = header(guild, emoji, title);
  const foot = footer(guild, title);

  const parsed = blocks.filter(Boolean).map(normalizeBlock)
    .map((b) => ({ ...b, text: emojis.parse(b.text).trim() }))
    .filter((b) => b.text.length);
  const fitted = fitBlocks(parsed, head.length + foot.length + ping.text.length);

  // Lista elementów kontenera w obowiązkowej kolejności; separatory dodajemy na końcu.
  const items = [];
  items.push((c) => c.addTextDisplayComponents(new TextDisplayBuilder().setContent(head)));

  for (const block of fitted) {
    items.push((c) => {
      const text = new TextDisplayBuilder().setContent(block.text);
      if (block.thumbnail || block.button) {
        const section = new SectionBuilder().addTextDisplayComponents(text);
        if (block.button) section.setButtonAccessory(block.button);
        else section.setThumbnailAccessory(new ThumbnailBuilder().setURL(block.thumbnail));
        c.addSectionComponents(section);
      } else {
        c.addTextDisplayComponents(text);
      }
      // Przyciski należące do bloku stoją zaraz pod nim (bez separatora).
      const own = toRows(block.rows);
      if (own.length) c.addActionRowComponents(own);
    });
  }

  const imageUrl = media(image, files);
  if (imageUrl) {
    items.push((c) => c.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(imageUrl)),
    ));
  }

  if (file) {
    const name = file.name.replace(/[^\w.-]/g, '_');
    files.push(new AttachmentBuilder(file.buffer ?? file.path, { name }));
    items.push((c) => c.addFileComponents(new FileBuilder().setURL(`attachment://${name}`)));
  }

  const actionRows = toRows(rows);
  if (actionRows.length) items.push((c) => c.addActionRowComponents(actionRows));

  items.push((c) => c.addTextDisplayComponents(new TextDisplayBuilder().setContent(foot)));

  const container = new ContainerBuilder().setAccentColor(config.accentColor);
  items.forEach((add, i) => {
    if (i > 0) container.addSeparatorComponents(separator());
    add(container);
  });

  const components = [];
  if (ping.text) components.push(new TextDisplayBuilder().setContent(ping.text));
  components.push(container);

  const json = components.map((c) => c.toJSON());
  for (const row of json[json.length - 1].components.filter((c) => c.type === ComponentType.ActionRow)) {
    const buttons = row.components.filter((c) => c.type === ComponentType.Button).length;
    if (buttons > 4) throw new Error('messageBuilder: maks. 4 przyciski w rzędzie.');
  }
  const count = countComponents(json);
  if (count > MAX_COMPONENTS) throw new Error(`messageBuilder: ${count} komponentów (limit ${MAX_COMPONENTS}). Podziel treść na strony.`);

  const flags = ephemeral ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral : MessageFlags.IsComponentsV2;
  const payload = { components, flags, allowedMentions: ping.allowedMentions };
  if (files.length) payload.files = files;
  return payload;
}

// Wersja do edycji (message.edit / interaction.update) – bez flagi Ephemeral.
const edit = (o) => build({ ...o, ephemeral: false });

// Krótka odpowiedź: nagłówek, jeden blok, opcjonalnie menu, stopka. Bez zdjęcia.
const reply = ({ guild, emoji, title, text, rows, ephemeral = true }) =>
  build({ guild, emoji, title, blocks: [text], rows, ephemeral });

// Ikony z zestawu (:nie: / :tak:) – bez zwykłych emotek w treści.
const error = (guild, text, title = 'Błąd', rows) => reply({ guild, title, text: `> :nie: ︲ ${text}`, rows });
const success = (guild, text, title = 'Gotowe', rows) => reply({ guild, title, text: `> :tak: ︲ ${text}`, rows });

module.exports = { init, build, edit, reply, error, success, guildName, countComponents, textLength, MAX_TEXT, MAX_COMPONENTS };
