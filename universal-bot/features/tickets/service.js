// Logika ticketów – używana przez funkcję tickets oraz products (zamówienia).

const {
  ActionRowBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionFlagsBits,
  MessageFlags,
} = require('discord.js');
const config = require('../../config');
const database = require('../../database');
const { createUI } = require('../../utils/ui');
const { UserError } = require('../../utils/errors');
const { isStaff } = require('../../utils/permissions');
const { fetchChannel, fillTemplate, isSnowflake, timestamp } = require('../../utils/helpers');
const blacklist = require('../blacklist/service');
const boosts = require('../boosts/service');
const logger = require('../../utils/logger').child('tickets');

const META = { name: 'tickets', displayName: 'Tickety', emoji: '🎫' };
const db = database.collection(META.name);
const ui = createUI({ emoji: META.emoji, title: META.displayName });
const settings = () => config.features?.tickets ?? {};
const enabled = () => settings().enabled !== false;

const ticketKey = (channelId) => `ticket:${channelId}`;
const pad = (n) => String(n).padStart(4, '0');
const slug = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'user';

// ── Dane ─────────────────────────────────────────────────────
const getCategory = (id) => (settings().categories ?? []).find((c) => c.id === id) ?? null;
const getTicket = (channelId) => db.get(ticketKey(channelId), null);
const saveTicket = (ticket) => db.set(ticketKey(ticket.channelId), ticket);

function ticketsOf(guildId, userId) {
  return db
    .filter((t, key) => key.startsWith('ticket:') && t.guildId === guildId && t.ownerId === userId)
    .map(([, t]) => t);
}

function productOf(ticket) {
  if (!ticket.productId) return null;
  return database.collection('products').get(`product:${ticket.productId}`, null);
}

// ── Sprawdzenia ──────────────────────────────────────────────
function assertCanOpen(guild, user) {
  if (!enabled()) throw new UserError('System ticketów jest obecnie wyłączony.');
  const entry = blacklist.getEntry(guild.id, user.id);
  if (entry) throw new UserError(`Jesteś na blackliście i nie możesz otwierać ticketów.\n**Powód:** ${entry.reason}`);
  const open = ticketsOf(guild.id, user.id);
  const max = Number(settings().maxOpenPerUser) || 1;
  if (open.length >= max) {
    throw new UserError(`Masz już otwarty ticket: ${open.map((t) => `<#${t.channelId}>`).join(', ')}`);
  }
}

function assertTicket(channelId) {
  const ticket = getTicket(channelId);
  if (!ticket) throw new UserError('Ta akcja działa tylko na kanale ticketu.');
  return ticket;
}

// ── Otwieranie ───────────────────────────────────────────────
async function showOpenModal(interaction, categoryId, { productId } = {}) {
  const category = getCategory(categoryId);
  if (!category) throw new UserError('Ta kategoria ticketów już nie istnieje.');
  assertCanOpen(interaction.guild, interaction.user);

  const product = productId ? database.collection('products').get(`product:${productId}`, null) : null;
  const modal = new ModalBuilder()
    .setCustomId(['tickets', 'open', category.id, product?.id].filter(Boolean).join(':'))
    .setTitle(`${category.label} – nowy ticket`.slice(0, 45));

  for (const q of (category.questions ?? []).slice(0, 5)) {
    const input = new TextInputBuilder()
      .setCustomId(q.id)
      .setLabel(q.label.slice(0, 45))
      .setStyle(q.style === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
      .setRequired(q.required !== false)
      .setMaxLength(q.style === 'paragraph' ? 1000 : 200);
    if (q.placeholder) input.setPlaceholder(q.placeholder.slice(0, 100));
    if (product && q.id === 'produkt') input.setValue(product.name.slice(0, 200));
    modal.addComponents(new ActionRowBuilder().addComponents(input));
  }
  await interaction.showModal(modal);
}

function renderTicket(ticket, guild) {
  const category = getCategory(ticket.categoryId) ?? { label: ticket.categoryId, emoji: '🎫', questions: [] };
  const product = productOf(ticket);

  const answers = (category.questions ?? [])
    .filter((q) => ticket.answers[q.id])
    // produkt wybrany z listy jest już pokazany wyżej – bez powtórzenia
    .filter((q) => !(product && q.id === 'produkt' && ticket.answers[q.id] === product.name))
    .map((q) => {
      const value = ticket.answers[q.id];
      if (q.discountCode) {
        const { status, entry } = boosts.checkCode(guild.id, value);
        const extra = status === 'valid' ? ` (-${entry.discount}%)` : '';
        return `**${q.label}:** \`${boosts.normalize(value)}\` — ${boosts.STATUS_TEXT[status]}${extra}`;
      }
      return q.style === 'paragraph' ? `**${q.label}:**\n> ${value.replace(/\n/g, '\n> ')}` : `**${q.label}:** ${value}`;
    });

  const status =
    ticket.status === 'completed' ? '✅ Zrealizowany – oczekuje na Legit Check' : '🟢 Otwarty';
  const staffMentions = (config.staffRoleIds ?? []).filter(isSnowflake).map((id) => `<@&${id}>`);

  return {
    title: `Ticket ${category.label}`,
    emoji: category.emoji,
    image: product?.image || undefined,
    content: [
      `### ${category.emoji} ${category.label} ・ Ticket #${pad(ticket.number)}`,
      `Witaj <@${ticket.ownerId}>! Obsługa wkrótce się odezwie.`,
      '',
      product ? `**Wybrany produkt:** ${product.emoji ?? '🍃'} ${product.name} — \`${product.price}\`` : null,
      ...answers,
      '',
      `> **Status:** ${status}`,
      `> **Przejęty przez:** ${ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'nikogo'}`,
      `> **Utworzony:** ${timestamp(ticket.createdAt, 'R')}`,
      staffMentions.length ? `-# Obsługa: ${staffMentions.join(' ')}` : null,
    ],
    buttons: [
      { customId: 'tickets:settings', label: 'Ustawienia', emoji: '⚙️', style: 'Secondary' },
      { customId: 'tickets:close', label: 'Zamknij', emoji: '🔒', style: 'Danger' },
    ],
  };
}

async function refreshTicketMessage(channel, ticket) {
  if (!ticket.messageId) return;
  const message = await channel.messages.fetch(ticket.messageId).catch(() => null);
  if (message) await ui.edit(message, renderTicket(ticket, channel.guild));
}

async function createTicket(interaction, categoryId, productId) {
  const { guild, user } = interaction;
  const category = getCategory(categoryId);
  if (!category) throw new UserError('Ta kategoria ticketów już nie istnieje.');

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  assertCanOpen(guild, user);

  const answers = {};
  for (const q of (category.questions ?? []).slice(0, 5)) {
    const value = interaction.fields.getTextInputValue(q.id)?.trim();
    if (value) answers[q.id] = value;
  }

  const staffRoles = (config.staffRoleIds ?? []).filter((id) => isSnowflake(id) && guild.roles.cache.has(id));
  const memberPerms = [
    PermissionFlagsBits.ViewChannel,
    PermissionFlagsBits.SendMessages,
    PermissionFlagsBits.ReadMessageHistory,
    PermissionFlagsBits.AttachFiles,
    PermissionFlagsBits.EmbedLinks,
  ];
  const s = settings();
  const channel = await guild.channels.create({
    name: `${category.emoji}・${slug(category.label)}-${slug(user.username)}`.slice(0, 100),
    type: ChannelType.GuildText,
    parent: isSnowflake(s.categoryId) ? s.categoryId : null,
    topic: `Ticket ${category.label} • ${user.tag} (${user.id})`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: user.id, allow: memberPerms },
      ...staffRoles.map((id) => ({ id, allow: [...memberPerms, PermissionFlagsBits.ManageMessages] })),
      { id: interaction.client.user.id, allow: [...memberPerms, PermissionFlagsBits.ManageChannels] },
    ],
  });

  const number = db.update(`counter:${guild.id}`, (n) => n + 1, 0);
  const ticket = saveTicket({
    number,
    channelId: channel.id,
    guildId: guild.id,
    ownerId: user.id,
    categoryId: category.id,
    productId: productId ?? null,
    answers,
    status: 'open',
    claimedBy: null,
    lc: null,
    createdAt: Date.now(),
    messageId: null,
  });

  const message = await ui.send(channel, {
    ...renderTicket(ticket, guild),
    allowedMentions: { users: [user.id], roles: staffRoles },
  });
  saveTicket({ ...ticket, messageId: message.id });

  await ui.reply(interaction, { content: `✅ Twój ticket został utworzony: ${channel}` });
  await log(guild, [
    `### 📥 Otwarto ticket #${pad(number)}`,
    `**Użytkownik:** ${user} (\`${user.id}\`)`,
    `**Kategoria:** ${category.emoji} ${category.label}`,
    `**Kanał:** ${channel}`,
  ]);
  return channel;
}

// ── Zamykanie ────────────────────────────────────────────────
async function closeTicket(channel, { by, reason }) {
  const ticket = assertTicket(channel.id);
  db.delete(ticketKey(channel.id));

  const delay = Math.max(1, Number(settings().closeDelaySeconds) || 5);
  const category = getCategory(ticket.categoryId);
  await ui.send(channel, {
    content: [
      '### 🔒 Ticket zostanie zamknięty',
      `**Zamknięty przez:** ${by ? `<@${by}>` : 'system'}`,
      `**Powód:** ${reason || 'Brak'}`,
      `> Kanał zostanie usunięty ${timestamp(Date.now() + delay * 1000, 'R')}.`,
    ],
    allowedMentions: { parse: [] },
  });

  await log(channel.guild, [
    `### 🔒 Zamknięto ticket #${pad(ticket.number)}`,
    `**Właściciel:** <@${ticket.ownerId}>`,
    `**Kategoria:** ${category ? `${category.emoji} ${category.label}` : ticket.categoryId}`,
    `**Zamknięty przez:** ${by ? `<@${by}>` : 'system'}`,
    `**Przejęty przez:** ${ticket.claimedBy ? `<@${ticket.claimedBy}>` : 'nikogo'}`,
    `**Powód:** ${reason || 'Brak'}`,
    ticket.lc ? `**Legit Check:** ✅ ${ticket.lc.product} — ${ticket.lc.price}` : null,
  ]);

  setTimeout(() => channel.delete(`Ticket zamknięty: ${reason || 'brak powodu'}`).catch(() => {}), delay * 1000);
}

// ── Legit Check ──────────────────────────────────────────────
function buildLcTemplate(ticket) {
  return fillTemplate(settings().lc?.template ?? '+rep {seller} | {product} | {price}', {
    seller: `<@${ticket.lc.sellerId}>`,
    customer: `<@${ticket.ownerId}>`,
    product: ticket.lc.product,
    price: ticket.lc.price,
  });
}

async function markCompleted(interaction, { product, price }) {
  const channel = interaction.channel;
  const ticket = assertTicket(channel.id);
  const category = getCategory(ticket.categoryId);
  if (!category?.sale) throw new UserError('Tylko tickety sprzedaży można oznaczyć jako zrealizowane.');

  ticket.status = 'completed';
  ticket.lc = { sellerId: interaction.user.id, product, price, markedAt: Date.now() };
  ticket.claimedBy ??= interaction.user.id;
  saveTicket(ticket);

  const lcChannelId = settings().lc?.channelId;
  await ui.send(channel, {
    title: 'Legit Check',
    emoji: '✅',
    allowedMentions: { users: [ticket.ownerId] },
    content: [
      '### ✅ Zamówienie zrealizowane',
      `<@${ticket.ownerId}>, dziękujemy za zakup w **${channel.guild.name}**! 🍃`,
      `**Sprzedawca:** <@${ticket.lc.sellerId}> ・ **Produkt:** ${ticket.lc.product} ・ **Kwota:** ${ticket.lc.price}`,
      '',
      `Wystaw Legit Checka na kanale ${isSnowflake(lcChannelId) ? `<#${lcChannelId}>` : 'LC'}, kopiując poniższy wzór:`,
      '```',
      buildLcTemplate(ticket),
      '```',
      '> Po wystawieniu Legit Checka ten ticket **zamknie się automatycznie**.',
    ],
  });
  await refreshTicketMessage(channel, ticket);
  await log(channel.guild, [
    `### ✅ Ticket #${pad(ticket.number)} zrealizowany`,
    `**Klient:** <@${ticket.ownerId}>`,
    `**Sprzedawca:** ${interaction.user}`,
    `**Produkt:** ${product}`,
    `**Kwota:** ${price}`,
  ]);
}

// Wywoływane dla każdej wiadomości na kanale LC.
async function handleLegitCheck(message) {
  const lc = settings().lc ?? {};
  if (message.author.bot || !message.guild || message.channelId !== lc.channelId) return;

  const keyword = String(lc.keyword ?? '').toLowerCase();
  if (keyword && !message.content.toLowerCase().includes(keyword)) return;

  const completed = ticketsOf(message.guild.id, message.author.id).filter((t) => t.status === 'completed');
  if (!completed.length) return;

  const lcNumber = db.update(`lcCount:${message.guild.id}`, (n) => n + 1, 0);
  await message.react('✅').catch(() => {});

  for (const ticket of completed) {
    const channel = await fetchChannel(message.client, ticket.channelId);
    if (!channel) {
      db.delete(ticketKey(ticket.channelId));
      continue;
    }
    await ui.send(channel, {
      title: 'Legit Check',
      emoji: '✅',
      content: [
        `### 🍃 Dziękujemy za Legit Check #${lcNumber}!`,
        `Twój LC: ${message.url}`,
      ],
    });
    await closeTicket(channel, { by: null, reason: `Wystawiono Legit Check #${lcNumber}` });
  }
}

// ── Logi ─────────────────────────────────────────────────────
async function log(guild, content) {
  const channel = await fetchChannel(guild.client, settings().logChannelId);
  if (!channel) return;
  await ui.send(channel, { content, allowedMentions: { parse: [] } }).catch((e) => logger.warn('Log:', e.message));
}

module.exports = {
  META,
  ui,
  db,
  settings,
  getCategory,
  getTicket,
  saveTicket,
  assertTicket,
  showOpenModal,
  createTicket,
  closeTicket,
  markCompleted,
  handleLegitCheck,
  refreshTicketMessage,
  isStaff,
  log,
  pad,
};
