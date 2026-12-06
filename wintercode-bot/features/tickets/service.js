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
const staffKey = (guildId, userId) => `staff:${guildId}:${userId}`;
const pad = (n) => String(n).padStart(4, '0');
const slug = (text) =>
  String(text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);

// Nick do nazwy kanału: pseudonim na serwerze → nazwa użytkownika → 'user'.
const nickOf = (member, user = member?.user) =>
  slug(member?.displayName) || slug(user?.globalName) || slug(user?.username) || 'user';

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

// ── Nazwa kanału ─────────────────────────────────────────────
const DEFAULT_NAMES = {
  open: '{emoji}︲{category}-{user}',
  claimed: '🔒︲{staff}-{user}',
  completed: '✅︲zrealizowane-{user}',
};

function channelName(ticket) {
  const category = getCategory(ticket.categoryId);
  const state = ticket.status === 'completed' ? 'completed' : ticket.claimedBy ? 'claimed' : 'open';
  const template = settings().channelNames?.[state] ?? DEFAULT_NAMES[state];
  return fillTemplate(template, {
    emoji: category?.emoji ?? '🎫',
    category: slug(category?.label ?? ticket.categoryId) || 'ticket',
    user: ticket.ownerName ?? 'user',
    staff: ticket.claimedName ?? 'obsluga',
    number: pad(ticket.number),
  })
    .replace(/\s+/g, '-')
    .slice(0, 100);
}

// Discord pozwala zmienić nazwę kanału 2× na 10 min – zmiana idzie w tle,
// a gdy limit jest wyczerpany, discord.js wykona ją sam po jego upływie.
function renameChannel(channel, ticket) {
  const name = channelName(ticket);
  if (!channel?.setName || channel.name === name) return;
  channel.setName(name, 'Ticket').catch((e) => logger.warn(`Zmiana nazwy kanału: ${e.message}`));
}

// ── Statystyki realizatora ───────────────────────────────────
function staffStats(guildId, userId) {
  return {
    completed: db.get(staffKey(guildId, userId), 0),
    lc: database.collection('legitcheck').get(`seller:${guildId}:${userId}`, 0),
  };
}

// Najwyższa rola obsługi osoby (np. „Developer”).
function staffRoleName(member) {
  const ids = config.staffRoleIds ?? [];
  const roles = [...(member?.roles?.cache?.values() ?? [])];
  const role =
    roles.filter((r) => ids.includes(r.id)).sort((a, b) => (b.position ?? 0) - (a.position ?? 0))[0] ??
    (member?.roles?.highest?.id !== member?.guild?.id ? member?.roles?.highest : null);
  return role?.name ?? 'Obsługa';
}

// ── Wiadomość ticketu ────────────────────────────────────────
function settingsSelect(ticket) {
  const category = getCategory(ticket.categoryId);
  const options = [
    ticket.claimedBy
      ? { value: 'unclaim', emoji: icon('odswiez'), label: f.label('Odprzejmij ticket'), description: 'Obsługa: oddaj ticket komuś innemu' }
      : { value: 'claim', emoji: icon('korona'), label: f.label('Przejmij ticket'), description: 'Obsługa: zajmę się tym ticketem' },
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

function statusOf(ticket) {
  if (ticket.status === 'completed') {
    return {
      field: f.field('klepsydra', 'Status', 'Zrealizowany – czeka na Legit Check'),
      hint: f.note('legit_check', `<@${ticket.ownerId}>, czekamy na Twojego **Legit Checka**! Wzór znajdziesz niżej.`),
    };
  }
  if (ticket.claimedBy) {
    return {
      field: f.field('korona', 'Status', 'W trakcie'),
      hint: f.note('czat', `Twoim ticketem zajmuje się <@${ticket.claimedBy}> – pisz śmiało!`),
    };
  }
  return {
    field: f.field('klodka_otwarta', 'Status', 'Otwarty'),
    hint: f.note('info', 'Opisz sprawę – obsługa odezwie się najszybciej, jak to możliwe.'),
  };
}

function renderTicket(ticket) {
  const category = getCategory(ticket.categoryId) ?? { label: ticket.categoryId, questions: [] };
  const questions = category.questions ?? [];
  const answers = Object.entries(ticket.answers ?? {})
    .filter(([, value]) => value)
    .map(([id, value]) => f.field('strzalka', questions.find((q) => q.id === id)?.label ?? id, value));
  const status = statusOf(ticket);

  const staffRoles = (config.staffRoleIds ?? []).filter(isSnowflake);
  return {
    title: category.label,
    banner: banner(),
    mention: [`<@${ticket.ownerId}>`, ...staffRoles.map((id) => `<@&${id}>`)].join(' '),
    blocks: [
      {
        thumbnail: ticket.ownerAvatar,
        text: [
          f.title('ticket', 'Podsumowanie ticketu'),
          f.field('osoba', 'Klient', `<@${ticket.ownerId}> ${f.code(ticket.ownerTag)}`, { raw: true }),
          f.field('pinezka', 'ID ticketu', `#${pad(ticket.number)}`),
          f.field('folder', 'Kategoria', category.label),
          f.field('zegar', 'Utworzono', timestamp(ticket.createdAt, 'R'), { raw: true }),
          f.field('korona', 'Przejęty przez', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
          status.field,
        ],
      },
      answers.length ? [f.title('lista', 'Formularz'), ...answers] : null,
      status.hint,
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
  const draft = {
    number,
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.tag,
    ownerName: nickOf(interaction.member, user),
    ownerAvatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    categoryId: category.id,
    answers,
    item,
    status: 'open',
    claimedBy: null,
    claimedName: null,
    lc: null,
    createdAt: Date.now(),
    messageId: null,
  };

  const channel = await guild.channels.create({
    name: channelName(draft),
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

  const ticket = saveTicket({ ...draft, channelId: channel.id });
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

// ── Przejmowanie ─────────────────────────────────────────────
async function claimTicket(interaction) {
  const { channel, member, user } = interaction;
  const ticket = assertTicket(channel.id);
  if (ticket.claimedBy === user.id) throw new UserError('Ten ticket jest już przejęty przez Ciebie.');
  if (ticket.claimedBy) {
    throw new UserError(`Ten ticket przejął już <@${ticket.claimedBy}> – musi go najpierw odprzejąć.`);
  }

  ticket.claimedBy = user.id;
  ticket.claimedName = nickOf(member, user);
  saveTicket(ticket);
  await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
  renameChannel(channel, ticket);

  const sale = getCategory(ticket.categoryId)?.sale;
  const stats = staffStats(ticket.guildId, user.id);
  await ui.send(channel, {
    title: 'Ticket',
    mention: `<@${ticket.ownerId}>`,
    allowedMentions: { users: [ticket.ownerId] },
    blocks: [
      {
        thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }),
        text: [
          f.title('korona', 'Przejęto ticket!'),
          f.field('osoba', sale ? 'Zleceniem zajmuje się' : 'Ticketem zajmuje się', `${user} ${f.code(staffRoleName(member))}`, {
            raw: true,
          }),
          sale ? f.field('tak', 'Zrealizowane zlecenia', String(stats.completed)) : null,
          sale ? f.field('legit_check', 'Legit Checki', String(stats.lc)) : null,
        ],
      },
      f.note('czat', `Pisz śmiało – ${user} odpowie najszybciej, jak się da!`),
    ],
  });
  await log(channel.guild, [
    f.title('korona', `Przejęto ticket #${pad(ticket.number)}`),
    f.field('osoba', 'Przez', `${user}`, { raw: true }),
    f.field('hashtag', 'Kanał', `${channel}`, { raw: true }),
  ]);
}

async function unclaimTicket(interaction) {
  const { channel, member, user } = interaction;
  const ticket = assertTicket(channel.id);
  if (!ticket.claimedBy) throw new UserError('Ten ticket nie jest przejęty.');
  if (ticket.claimedBy !== user.id && !member.permissions.has(PermissionFlagsBits.Administrator)) {
    throw new UserError(`Odprzejąć ticket może tylko <@${ticket.claimedBy}> albo administrator.`);
  }

  const previous = ticket.claimedBy;
  ticket.claimedBy = null;
  ticket.claimedName = null;
  saveTicket(ticket);
  await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
  renameChannel(channel, ticket);

  await ui.send(channel, {
    title: 'Ticket',
    allowedMentions: { parse: [] },
    content: [
      f.title('odswiez', 'Ticket odprzejęty'),
      f.line('osoba', `<@${previous}> nie zajmuje się już tym ticketem – zaraz przejmie go ktoś inny.`),
    ],
  });
}

// ── Zamykanie ────────────────────────────────────────────────
// silent: true – bez komunikatu na kanale (np. po Legit Checku jest własne podsumowanie).
async function closeTicket(channel, { by, reason, silent = false, delaySeconds }) {
  const ticket = assertTicket(channel.id);
  db.delete(ticketKey(channel.id));

  const delay = Math.max(1, Number(delaySeconds ?? settings().closeDelaySeconds) || 5);
  const category = getCategory(ticket.categoryId);
  if (!silent) {
    await ui.send(channel, {
      title: category?.label ?? META.displayName,
      allowedMentions: { parse: [] },
      blocks: [
        [
          f.title('klodka_zamknieta', 'Zamykamy ticket'),
          f.field('osoba', 'Zamknął', by ? `<@${by}>` : '`System`', { raw: true }),
          f.field('info', 'Powód', reason || 'Brak'),
        ],
        f.note('klepsydra', `Kanał zniknie ${timestamp(Date.now() + delay * 1000, 'R')}.`),
      ],
    });
  }

  await log(channel.guild, [
    f.title('klodka_zamknieta', `Zamknięto ticket #${pad(ticket.number)}`),
    f.field('osoba', 'Właściciel', `<@${ticket.ownerId}>`, { raw: true }),
    f.field('ticket', 'Kategoria', category?.label ?? ticket.categoryId),
    f.field('korona', 'Przejęty przez', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
    f.field('zakaz', 'Zamknięty przez', by ? `<@${by}>` : '`System`', { raw: true }),
    f.field('info', 'Powód', reason || 'Brak'),
    ticket.lc ? f.field('legit_check', 'Zamówienie', [ticket.lc.product, ticket.lc.price, ticket.lc.payment].filter(Boolean).join(' • ')) : null,
  ]);

  setTimeout(() => channel.delete(`Ticket zamknięty: ${reason || 'brak powodu'}`).catch(() => {}), delay * 1000);
}

// ── Legit Check ──────────────────────────────────────────────
const lcSettings = () => config.features?.legitcheck ?? {};
const LC_TEMPLATE = '+rep {seller} {product} [{price}] [{payment}]';

// Wzór LC dla klienta (z danymi zamówienia). Puste pola w [ ] są pomijane.
function buildLcTemplate(lc) {
  return fillTemplate(lcSettings().template ?? LC_TEMPLATE, {
    seller: `<@${lc.sellerId}>`,
    product: lc.product,
    price: lc.price || '',
    payment: lc.payment || '',
  })
    .replace(/\s*\[\s*\]/g, '')
    .replace(/\s*\|\s*$/g, '')
    .trim();
}

async function markCompleted(interaction, { product, price, payment }) {
  const channel = interaction.channel;
  const ticket = assertTicket(channel.id);
  const category = getCategory(ticket.categoryId);
  if (!category?.sale) throw new UserError('Tylko tickety zamówień można oznaczyć jako zrealizowane.');
  if (ticket.status === 'completed') throw new UserError('Ten ticket jest już oznaczony jako zrealizowany.');

  ticket.status = 'completed';
  ticket.lc = { sellerId: interaction.user.id, product, price, payment, markedAt: Date.now() };
  if (!ticket.claimedBy) {
    ticket.claimedBy = interaction.user.id;
    ticket.claimedName = nickOf(interaction.member, interaction.user);
  }
  saveTicket(ticket);
  db.update(staffKey(ticket.guildId, interaction.user.id), (n) => n + 1, 0);
  renameChannel(channel, ticket);

  const lcChannelId = lcSettings().channelId;
  const lcChannel = isSnowflake(lcChannelId) ? `<#${lcChannelId}>` : '`#legit-check`';
  await ui.send(channel, {
    title: 'Legit Check',
    banner: lcSettings().banner || undefined,
    allowedMentions: { users: [ticket.ownerId] },
    blocks: [
      [
        f.title('dziekujemy', 'Zamówienie zrealizowane!'),
        f.line('serce', `Dziękujemy <@${ticket.ownerId}> za skorzystanie z naszych usług!`),
        f.line('legit_check', `Prosimy o wystawienie **Legit Checka** na kanale ${lcChannel}.`),
      ],
      [f.title('olowek', 'Wzór'), '```', buildLcTemplate(ticket.lc), '```'],
      f.note('info', 'Skopiuj wzór i wyślij go na kanale LC – ten ticket zamknie się wtedy sam.'),
    ],
  });
  await refreshTicketMessage(channel, ticket);
  await log(channel.guild, [
    f.title('tak', `Ticket #${pad(ticket.number)} zrealizowany`),
    f.field('osoba', 'Klient', `<@${ticket.ownerId}>`, { raw: true }),
    f.field('korona', 'Realizator', `${interaction.user}`, { raw: true }),
    f.field('paczka', 'Usługa', product),
    f.field('pieniadze', 'Kwota', price),
    payment ? f.field('portfel', 'Płatność', payment) : null,
  ]);
}

// Wywoływane przez funkcję legitcheck po przyjęciu LC – rozlicza i zamyka zrealizowane tickety klienta.
async function closeAfterLegitCheck(client, guildId, userId, { number, url }) {
  const completed = ticketsOf(guildId, userId).filter((t) => t.status === 'completed');
  const delay = Math.max(5, Number(settings().closeAfterLcSeconds) || 30);
  for (const ticket of completed) {
    const channel = await fetchChannel(client, ticket.channelId);
    if (!channel) {
      db.delete(ticketKey(ticket.channelId));
      continue;
    }
    const lc = ticket.lc ?? {};
    await ui.send(channel, {
      title: 'Legit Check',
      allowedMentions: { parse: [] },
      blocks: [
        [
          f.title('tak', 'Ticket rozliczony!'),
          f.line('legit_check', `**Legit Check przyjęty** – dzięki, <@${ticket.ownerId}>! Do zobaczenia przy kolejnym zamówieniu.`),
        ],
        [
          f.title('paragon', `Podsumowanie zamówienia #${pad(ticket.number)}`),
          f.field('paczka', 'Usługa', lc.product),
          f.field('korona', 'Realizator', lc.sellerId ? `<@${lc.sellerId}>` : '`—`', { raw: true }),
          f.field('pieniadze', 'Kwota', lc.price),
          lc.payment ? f.field('portfel', 'Płatność', lc.payment) : null,
          f.field('kalendarz', 'Rozliczono', timestamp(Date.now(), 'f'), { raw: true }),
          f.field('legit_check', 'Legit Check', `[#${number} – zobacz](${url})`, { raw: true }),
        ],
        f.note('klepsydra', `Ticket zamknie się ${timestamp(Date.now() + delay * 1000, 'R')}.`),
      ],
    });
    await closeTicket(channel, { by: null, reason: `Rozliczony – Legit Check #${number}`, silent: true, delaySeconds: delay });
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
  claimTicket,
  unclaimTicket,
  closeTicket,
  buildLcTemplate,
  markCompleted,
  closeAfterLegitCheck,
  isStaff,
  log,
  pad,
};
