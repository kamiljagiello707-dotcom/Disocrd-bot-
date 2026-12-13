const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  LabelBuilder,
  ModalBuilder,
  PermissionFlagsBits,
  StringSelectMenuBuilder,
  TextInputBuilder,
  TextInputStyle,
  UserSelectMenuBuilder,
} = require('discord.js');

const STYLES = { primary: ButtonStyle.Primary, secondary: ButtonStyle.Secondary, success: ButtonStyle.Success, danger: ButtonStyle.Danger, link: ButtonStyle.Link };

/** Przycisk: btn('ex:claim:123', 'Przejmij', '📋', 'primary') */
function btn(customId, label, emoji, style = 'secondary', disabled = false) {
  const b = new ButtonBuilder().setStyle(STYLES[style] ?? ButtonStyle.Secondary).setLabel(label).setDisabled(disabled);
  if (style === 'link') b.setURL(customId);
  else b.setCustomId(customId);
  if (emoji) b.setEmoji(emoji);
  return b;
}

const row = (...components) => new ActionRowBuilder().addComponents(...components.flat().filter(Boolean));

/** Menu wyboru: select(id, placeholder, [{label, value, emoji, description, default}]) */
function select(customId, placeholder, options, { min = 1, max = 1, disabled = false } = {}) {
  return new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(placeholder)
    .setMinValues(min)
    .setMaxValues(Math.min(max, options.length || 1))
    .setDisabled(disabled)
    .addOptions(options.slice(0, 25).map((o) => ({ ...o, label: String(o.label).slice(0, 100), description: o.description ? String(o.description).slice(0, 100) : undefined })));
}

/**
 * Formularz (modal) z polami:
 *  { id, label, style: 'short'|'paragraph', placeholder, required, min, max, value, description }
 *  { id, label, type: 'select', options: [...], required, description }
 *  { id, label, type: 'user', required, description }
 */
function modal(customId, title, fields) {
  const m = new ModalBuilder().setCustomId(customId).setTitle(String(title).slice(0, 45));
  for (const f of fields.slice(0, 5)) {
    const label = new LabelBuilder().setLabel(String(f.label).slice(0, 45));
    if (f.description) label.setDescription(String(f.description).slice(0, 100));
    if (f.type === 'select') {
      const s = new StringSelectMenuBuilder()
        .setCustomId(f.id)
        .setPlaceholder(f.placeholder || 'Wybierz…')
        .setRequired(f.required !== false)
        .setMinValues(f.required === false ? 0 : 1)
        .setMaxValues(1)
        .addOptions(f.options.slice(0, 25));
      label.setStringSelectMenuComponent(s);
    } else if (f.type === 'user') {
      label.setUserSelectMenuComponent(
        new UserSelectMenuBuilder().setCustomId(f.id).setRequired(f.required !== false).setMinValues(f.required === false ? 0 : 1).setMaxValues(1),
      );
    } else {
      const t = new TextInputBuilder()
        .setCustomId(f.id)
        .setStyle(f.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setRequired(f.required !== false);
      if (f.placeholder) t.setPlaceholder(String(f.placeholder).slice(0, 100));
      if (f.min) t.setMinLength(f.min);
      if (f.max) t.setMaxLength(f.max);
      if (f.value) t.setValue(String(f.value).slice(0, f.max || 4000));
      label.setTextInputComponent(t);
    }
    m.addLabelComponents(label);
  }
  return m;
}

/** Wartość pola formularza (tekst lub wybór). */
function field(interaction, id) {
  try {
    const f = interaction.fields.getField(id);
    if (f.values) return f.values[0] ?? '';
    return (f.value ?? '').trim();
  } catch {
    return '';
  }
}

/** Wybrany użytkownik z pola formularza. */
function fieldUser(interaction, id) {
  try {
    return interaction.fields.getSelectedUsers(id)?.first() || null;
  } catch {
    return null;
  }
}

const getChannel = (guild, cfg, key) => {
  const id = cfg?.channels?.[key];
  return id ? guild?.channels?.cache?.get(id) || null : null;
};

/** Wysyła wiadomość na skonfigurowany kanał (bez rzucania błędów). */
async function sendTo(guild, cfg, key, payload) {
  const ch = getChannel(guild, cfg, key);
  if (!ch?.isTextBased?.()) return null;
  return ch.send(payload).catch((e) => {
    console.error(`Wysyłka na kanał ${key}:`, e.message);
    return null;
  });
}

const MEMBER_ALLOW = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];

// to samo w formie obiektu dla permissionOverwrites.edit()
const MEMBER_PERMS = { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true };

/** Prywatny kanał widoczny dla wskazanych osób, ról obsługi i bota. */
async function createPrivateChannel(guild, { name, parentKey, cfg, topic, userIds = [], roleIds = [] }) {
  const parentId = cfg?.channels?.[parentKey];
  const parent = parentId && guild.channels.cache.get(parentId)?.type === ChannelType.GuildCategory ? parentId : null;
  return guild.channels.create({
    name: name.slice(0, 100),
    type: ChannelType.GuildText,
    parent,
    topic: topic?.slice(0, 1024),
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.client.user.id, allow: [...MEMBER_ALLOW, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageMessages] },
      ...[...new Set(userIds)].filter(Boolean).map((id) => ({ id, allow: MEMBER_ALLOW })),
      ...[...new Set(roleIds)].filter((id) => guild.roles.cache.has(id)).map((id) => ({ id, allow: MEMBER_ALLOW })),
    ],
  });
}

/** Odczytuje ID użytkownika z wzmianki lub liczby. */
const parseUserId = (s) => (/^<@!?(\d{17,20})>$/.exec(String(s).trim()) || /^(\d{17,20})$/.exec(String(s).trim()) || [])[1] || null;

async function fetchMember(guild, userId) {
  if (!userId) return null;
  return guild.members.cache.get(userId) || guild.members.fetch(userId).catch(() => null);
}

/** Pobiera całą historię kanału (do transkryptu), od najstarszej. */
async function fetchAllMessages(channel, limit = 2000) {
  const all = [];
  let before;
  while (all.length < limit) {
    const batch = await channel.messages.fetch({ limit: 100, before }).catch(() => null);
    if (!batch?.size) break;
    all.push(...batch.values());
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  return all.reverse();
}

module.exports = { btn, row, select, modal, field, fieldUser, getChannel, sendTo, createPrivateChannel, parseUserId, fetchMember, fetchAllMessages, MEMBER_ALLOW, MEMBER_PERMS };
