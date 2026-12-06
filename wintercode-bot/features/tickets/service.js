// Logika ticketów – używana przez funkcję tickets, cennik (zamówienia) i Legit Check.

const {
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  StringSelectMenuBuilder,
  ChannelType,
  PermissionFlagsBits,
} = require('discord.js');
const config = require('../../config');
const database = require('../../database');
const { createUI } = require('../../utils/ui');
const { UserError } = require('../../utils/errors');
const { isStaff } = require('../../utils/permissions');
const { fetchChannel, fillTemplate, isSnowflake, timestamp } = require('../../utils/helpers');
const { icon, fillIcons } = require('../../utils/emojis');
const f = require('../../utils/format');
const logger = require('../../utils/logger').child('tickets');

const META = { name: 'tickets', displayName: 'Tickety' };
const db = database.collection(META.name);
const ui = createUI({ title: META.displayName });
const settings = () => config.features?.tickets ?? {};
const enabled = () => settings().enabled !== false;
const banner = () => settings().banner || undefined;

const ticketKey = (channelId) => `ticket:${channelId}`;
const pad = (n) => String(n).padStart(4, '0');
const slug = (text) =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30) || 'user';

// ── Dane ─────────────────────────────────────────────────────
const getCategory = (id) => (settings().categories ?? []).find((c) => c.id === id) ?? null;
const getTicket = (channelId) => db.get(ticketKey(channelId), null);
const saveTicket = (ticket) => db.set(ticketKey(ticket.channelId), ticket);

function ticketsOf(guildId, userId) {
  return db
    .filter((t, key) => key.startsWith('ticket:') && t.guildId === guildId && t.ownerId === userId)
    .map(([, t]) => t);
}

// ── Sprawdzenia ──────────────────────────────────────────────
function assertCanOpen(guild, user) {
  if (!enabled()) throw new UserError('System ticketów jest obecnie wyłączony.');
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

// Odczyt pola formularza (tekst lub lista wyboru); brak pola = ''.
function readField(interaction, id) {
  const field = interaction.fields.fields.get(id);
  if (!field) return '';
  if (Array.isArray(field.values)) return field.values.join(', ');
  return String(field.value ?? '').trim();
}

// ── Formularz otwarcia (nowoczesny modal z etykietami) ───────
// preset: odpowiedzi znane z góry (np. usługa wybrana w cenniku) – te pytania są pomijane.
// args: dodatkowe dane w customId (skąd otwarto formularz, pozycja cennika).
function buildOpenModal(category, { preset = {}, args = [] } = {}) {
  const modal = new ModalBuilder()
    .setCustomId(['tickets', 'open', category.id, ...args].join(':').slice(0, 100))
    .setTitle(`${category.label} ︲ Nowy ticket`.slice(0, 45));

  const questions = (category.questions ?? []).filter((q) => !(q.id in preset)).slice(0, 5);
  for (const q of questions) {
    const label = new LabelBuilder().setLabel(q.label.slice(0, 45));
    if (q.description) label.setDescription(q.description.slice(0, 100));
    const required = q.required !== false;

    if (q.type === 'select') {
      const select = new StringSelectMenuBuilder()
        .setCustomId(q.id)
        .setPlaceholder((q.placeholder ?? 'Wybierz z listy...').slice(0, 150))
        .setRequired(required)
        .setMinValues(required ? 1 : 0)
        .setMaxValues(1)
        .addOptions(
          (q.options ?? []).slice(0, 25).map((option) => {
            const o = typeof option === 'string' ? { label: option } : option;
            return {
              label: o.label.slice(0, 100),
              value: (o.value ?? o.label).slice(0, 100),
              ...(o.description ? { description: o.description.slice(0, 100) } : {}),
              ...(o.emoji ? { emoji: o.emoji } : {}),
            };
          }),
        );
      label.setStringSelectMenuComponent(select);
    } else {
      const paragraph = q.style === 'paragraph';
      const input = new TextInputBuilder()
        .setCustomId(q.id)
        .setStyle(paragraph ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setRequired(required)
        .setMaxLength(paragraph ? 1000 : 200);
      if (q.placeholder) input.setPlaceholder(q.placeholder.slice(0, 100));
      label.setTextInputComponent(input);
    }
    modal.addLabelComponents(label);
  }
  return modal;
}

async function showOpenModal(interaction, categoryId, { preset, args } = {}) {
  const category = getCategory(categoryId);
  if (!category) throw new UserError('Ta kategoria ticketów już nie istnieje.');
  assertCanOpen(interaction.guild, interaction.user);
  await interaction.showModal(buildOpenModal(category, { preset, args }));
}

// ── Wiadomość ticketu ────────────────────────────────────────
function settingsSelect(ticket) {
  const category = getCategory(ticket.categoryId);
  const options = [
    { value: 'claim', emoji: icon('korona'), label: f.label('Przejmij ticket'), description: 'Obsługa: zajmę się tym ticketem' },
  ];
  if (category?.sale && ticket.status !== 'completed') {
    options.push({
      value: 'done',
      emoji: icon('tak'),
      label: f.label('Oznacz jako zrealizowane'),
      description: 'Obsługa: wyślij klientowi wzór Legit Checka',
    });
  }
  options.push(
    { value: 'add', emoji: icon('plus'), label: f.label('Dodaj osobę'), description: 'Obsługa: daj komuś dostęp do ticketu' },
    { value: 'remove', emoji: icon('zakaz'), label: f.label('Usuń osobę'), description: 'Obsługa: zabierz komuś dostęp' },
    { value: 'close', emoji: icon('klodka_zamknieta'), label: f.label('Zamknij ticket'), description: 'Zamknij i usuń kanał ticketu' },
  );
  return new StringSelectMenuBuilder()
    .setCustomId('tickets:manage')
    .setPlaceholder(f.placeholder('⚙️', 'Zarządzaj ticketem...'))
    .addOptions(options);
}

function renderTicket(ticket) {
  const category = getCategory(ticket.categoryId) ?? { label: ticket.categoryId, questions: [] };
  const questions = category.questions ?? [];
  const answers = Object.entries(ticket.answers ?? {})
    .filter(([, value]) => value)
    .map(([id, value]) => f.field('strzalka', questions.find((q) => q.id === id)?.label ?? id, value));

  const status =
    ticket.status === 'completed'
      ? f.field('klepsydra', 'Status', 'Zrealizowany – czeka na Legit Check')
      : f.field('klodka_otwarta', 'Status', 'Otwarty');

  const staffRoles = (config.staffRoleIds ?? []).filter(isSnowflake);
  return {
    title: category.label,
    banner: banner(),
    mention: [`<@${ticket.ownerId}>`, ...staffRoles.map((id) => `<@&${id}>`)].join(' '),
    blocks: [
      {
        thumbnail: ticket.ownerAvatar,
        text: [
          f.title('osoba', 'Informacje o użytkowniku'),
          f.field('strzalka', 'Ping', `<@${ticket.ownerId}>`, { raw: true }),
          f.field('strzalka', 'Tag', ticket.ownerTag),
          f.field('strzalka', 'ID użytkownika', ticket.ownerId),
        ],
      },
      [
        f.title('info', 'Informacje o tickecie'),
        f.field('pinezka', 'ID ticketu', `#${pad(ticket.number)}`),
        f.field('ticket', 'Kategoria', category.label),
        f.field('zegar', 'Utworzono', timestamp(ticket.createdAt, 'R'), { raw: true }),
        f.field('korona', 'Przejęty przez', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
        status,
      ],
      answers.length ? [f.title('lista', 'Formularz'), ...answers] : null,
    ],
    select: settingsSelect(ticket),
  };
}

async function refreshTicketMessage(channel, ticket) {
  if (!ticket.messageId) return;
  const message = await channel.messages.fetch(ticket.messageId).catch(() => null);
  if (message) await ui.edit(message, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
}

// ── Otwieranie ───────────────────────────────────────────────
// item: usługa wybrana z cennika ({ name, price, category }) – podpowiedź w „Zrealizowane”.
async function createTicket(interaction, categoryId, { preset = {}, item = null } = {}) {
  const { guild, user } = interaction;
  const category = getCategory(categoryId);
  if (!category) throw new UserError('Ta kategoria ticketów już nie istnieje.');

  assertCanOpen(guild, user);

  const answers = {};
  for (const q of category.questions ?? []) {
    const value = q.id in preset ? preset[q.id] : readField(interaction, q.id);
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
  const number = db.update(`counter:${guild.id}`, (n) => n + 1, 0);
  const channel = await guild.channels.create({
    name: `${slug(category.label)}-${slug(user.username)}-${pad(number)}`.slice(0, 100),
    type: ChannelType.GuildText,
    parent: isSnowflake(s.categoryId) ? s.categoryId : null,
    topic: `Ticket ${category.label} #${pad(number)} • ${user.tag} (${user.id})`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: user.id, allow: memberPerms },
      ...staffRoles.map((id) => ({ id, allow: [...memberPerms, PermissionFlagsBits.ManageMessages] })),
      { id: interaction.client.user.id, allow: [...memberPerms, PermissionFlagsBits.ManageChannels] },
    ],
  });

  const ticket = saveTicket({
    number,
    channelId: channel.id,
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.tag,
    ownerAvatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    categoryId: category.id,
    answers,
    item,
    status: 'open',
    claimedBy: null,
    lc: null,
    createdAt: Date.now(),
    messageId: null,
  });

  const message = await ui.send(channel, {
    ...renderTicket(ticket),
    allowedMentions: { users: [user.id], roles: staffRoles },
  });
  saveTicket({ ...ticket, messageId: message.id });

  await log(guild, [
    f.title('plus', `Otwarto ticket #${pad(number)}`),
    f.field('osoba', 'Użytkownik', `${user} (\`${user.id}\`)`, { raw: true }),
    f.field('ticket', 'Kategoria', category.label),
    f.field('hashtag', 'Kanał', `${channel}`, { raw: true }),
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
    title: category?.label ?? META.displayName,
    allowedMentions: { parse: [] },
    blocks: [
      [
        f.title('klodka_zamknieta', 'Ticket zostanie zamknięty'),
        f.field('osoba', 'Zamknięty przez', by ? `<@${by}>` : '`System`', { raw: true }),
        f.field('info', 'Powód', reason || 'Brak'),
        f.field('klepsydra', 'Usunięcie kanału', timestamp(Date.now() + delay * 1000, 'R'), { raw: true }),
      ],
    ],
  });

  await log(channel.guild, [
    f.title('klodka_zamknieta', `Zamknięto ticket #${pad(ticket.number)}`),
    f.field('osoba', 'Właściciel', `<@${ticket.ownerId}>`, { raw: true }),
    f.field('ticket', 'Kategoria', category?.label ?? ticket.categoryId),
    f.field('korona', 'Przejęty przez', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
    f.field('zakaz', 'Zamknięty przez', by ? `<@${by}>` : '`System`', { raw: true }),
    f.field('info', 'Powód', reason || 'Brak'),
    ticket.lc ? f.field('legit_check', 'Legit Check', `${ticket.lc.product} – ${ticket.lc.price}`) : null,
  ]);

  setTimeout(() => channel.delete(`Ticket zamknięty: ${reason || 'brak powodu'}`).catch(() => {}), delay * 1000);
}

// ── Legit Check ──────────────────────────────────────────────
const lcSettings = () => config.features?.legitcheck ?? {};

function buildLcTemplate(ticket) {
  return fillTemplate(lcSettings().template ?? '+rep {seller} | {product} | {price}', {
    seller: `<@${ticket.lc.sellerId}>`,
    product: ticket.lc.product,
    price: ticket.lc.price,
  });
}

async function markCompleted(interaction, { product, price }) {
  const channel = interaction.channel;
  const ticket = assertTicket(channel.id);
  const category = getCategory(ticket.categoryId);
  if (!category?.sale) throw new UserError('Tylko tickety zamówień można oznaczyć jako zrealizowane.');
  if (ticket.status === 'completed') throw new UserError('Ten ticket jest już oznaczony jako zrealizowany.');

  ticket.status = 'completed';
  ticket.lc = { sellerId: interaction.user.id, product, price, markedAt: Date.now() };
  ticket.claimedBy ??= interaction.user.id;
  saveTicket(ticket);

  const lcChannelId = lcSettings().channelId;
  const lcChannel = isSnowflake(lcChannelId) ? `<#${lcChannelId}>` : '`#legit-check`';
  await ui.send(channel, {
    title: 'Legit Check',
    banner: lcSettings().banner || undefined,
    mention: `<@${ticket.ownerId}>`,
    allowedMentions: { users: [ticket.ownerId] },
    blocks: [
      [
        f.title('tak', 'Zamówienie zrealizowane'),
        f.field('osoba', 'Klient', `<@${ticket.ownerId}>`, { raw: true }),
        f.field('korona', 'Wykonawca', `<@${ticket.lc.sellerId}>`, { raw: true }),
        f.field('paczka', 'Usługa', product),
        f.field('pieniadze', 'Kwota', price),
      ],
      [
        f.title('legit_check', 'Wystaw Legit Check'),
        f.line('strzalka', `**Skopiuj** wzór poniżej i wyślij go na kanale ${lcChannel}.`),
        '```',
        buildLcTemplate(ticket),
        '```',
        f.line('info', 'Po wystawieniu Legit Checka ten ticket **zamknie się automatycznie**.'),
      ],
    ],
  });
  await refreshTicketMessage(channel, ticket);
  await log(channel.guild, [
    f.title('tak', `Ticket #${pad(ticket.number)} zrealizowany`),
    f.field('osoba', 'Klient', `<@${ticket.ownerId}>`, { raw: true }),
    f.field('korona', 'Wykonawca', `${interaction.user}`, { raw: true }),
    f.field('paczka', 'Usługa', product),
    f.field('pieniadze', 'Kwota', price),
  ]);
}

// Wywoływane przez funkcję legitcheck po przyjęciu LC – zamyka zrealizowane tickety klienta.
async function closeAfterLegitCheck(client, guildId, userId, { number, url }) {
  const completed = ticketsOf(guildId, userId).filter((t) => t.status === 'completed');
  for (const ticket of completed) {
    const channel = await fetchChannel(client, ticket.channelId);
    if (!channel) {
      db.delete(ticketKey(ticket.channelId));
      continue;
    }
    await ui.send(channel, {
      title: 'Legit Check',
      blocks: [
        [
          f.title('serce', `Dziękujemy za Legit Check #${number}!`),
          f.field('legit_check', 'Twój Legit Check', `[Kliknij, aby zobaczyć](${url})`, { raw: true }),
        ],
      ],
    });
    await closeTicket(channel, { by: null, reason: `Wystawiono Legit Check #${number}` });
  }
  return completed.length;
}

// ── Logi ─────────────────────────────────────────────────────
async function log(guild, lines) {
  const channel = await fetchChannel(guild.client, settings().logChannelId);
  if (!channel) return;
  await ui
    .send(channel, { title: 'Logi ticketów', blocks: [lines], allowedMentions: { parse: [] } })
    .catch((e) => logger.warn('Log:', e.message));
}

const panelText = () => fillIcons(settings().panelText ?? '');

module.exports = {
  META,
  ui,
  db,
  settings,
  banner,
  panelText,
  getCategory,
  getTicket,
  saveTicket,
  assertTicket,
  readField,
  showOpenModal,
  createTicket,
  renderTicket,
  refreshTicketMessage,
  closeTicket,
  markCompleted,
  closeAfterLegitCheck,
  isStaff,
  log,
  pad,
};
