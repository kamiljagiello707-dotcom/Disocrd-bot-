// Logika ticketów AroowCraft: formularz, kanał, przejmowanie, wezwanie administracji, transkrypt, zamykanie.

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
const { createTranscript } = require('../../utils/transcript');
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
    .replace(/[̀-ͯ]/g, '')
    .replace(/ł/g, 'l')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 30);
const nickOf = (member, user = member?.user) =>
  slug(member?.displayName) || slug(user?.globalName) || slug(user?.username) || 'gracz';

const MEMBER_PERMS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];

// ── Dane ─────────────────────────────────────────────────────
const getCategory = (id) => (settings().categories ?? []).find((c) => c.id === id) ?? null;
const getTicket = (channelId) => db.get(ticketKey(channelId), null);
const saveTicket = (ticket) => db.set(ticketKey(ticket.channelId), ticket);
const ticketsOf = (guildId, userId) =>
  db.filter((t, key) => key.startsWith('ticket:') && t.guildId === guildId && t.ownerId === userId).map(([, t]) => t);

function assertCanOpen(guild, user) {
  if (!enabled()) throw new UserError('Tickety są teraz wyłączone.');
  const open = ticketsOf(guild.id, user.id);
  const max = Number(settings().maxOpenPerUser) || 1;
  if (open.length >= max) throw new UserError(`Masz już otwarty ticket: ${open.map((t) => `<#${t.channelId}>`).join(', ')}`);
}

function assertTicket(channelId) {
  const ticket = getTicket(channelId);
  if (!ticket) throw new UserError('Ta akcja działa tylko na kanale ticketu.');
  return ticket;
}

// Właściciel ticketu albo obsługa.
function assertOwnerOrStaff(interaction, ticket, action) {
  if (ticket.ownerId !== interaction.user.id && !isStaff(interaction.member)) {
    throw new UserError(`${action} może tylko właściciel ticketu albo obsługa.`);
  }
}

function readField(interaction, id) {
  const field = interaction.fields.fields.get(id);
  if (!field) return '';
  if (Array.isArray(field.values)) return field.values.join(', ');
  return String(field.value ?? '').trim();
}

// ── Formularz otwarcia ───────────────────────────────────────
function buildOpenModal(category) {
  const modal = new ModalBuilder()
    .setCustomId(`tickets:open:${category.id}`)
    .setTitle(`${category.label} ︲ Nowy ticket`.slice(0, 45));

  for (const q of (category.questions ?? []).slice(0, 5)) {
    const label = new LabelBuilder().setLabel(q.label.slice(0, 45));
    if (q.description) label.setDescription(q.description.slice(0, 100));
    const required = q.required !== false;
    if (q.type === 'select') {
      label.setStringSelectMenuComponent(
        new StringSelectMenuBuilder()
          .setCustomId(q.id)
          .setPlaceholder((q.placeholder ?? 'Wybierz z listy...').slice(0, 150))
          .setRequired(required)
          .setMinValues(required ? 1 : 0)
          .setMaxValues(1)
          .addOptions(
            (q.options ?? []).slice(0, 25).map((option) => {
              const o = typeof option === 'string' ? { label: option } : option;
              return { label: o.label.slice(0, 100), value: (o.value ?? o.label).slice(0, 100) };
            }),
          ),
      );
    } else {
      const paragraph = q.style === 'paragraph';
      const input = new TextInputBuilder()
        .setCustomId(q.id)
        .setStyle(paragraph ? TextInputStyle.Paragraph : TextInputStyle.Short)
        .setRequired(required)
        .setMaxLength(paragraph ? 1000 : 100);
      if (q.placeholder) input.setPlaceholder(q.placeholder.slice(0, 100));
      label.setTextInputComponent(input);
    }
    modal.addLabelComponents(label);
  }
  return modal;
}

async function showOpenModal(interaction, categoryId) {
  const category = getCategory(categoryId);
  if (!category) throw new UserError('Ta kategoria ticketów już nie istnieje.');
  assertCanOpen(interaction.guild, interaction.user);
  await interaction.showModal(buildOpenModal(category));
}

// ── Nazwa kanału ─────────────────────────────────────────────
function channelName(ticket) {
  const category = getCategory(ticket.categoryId);
  const state = ticket.claimedBy ? 'claimed' : 'open';
  const template = settings().channelNames?.[state] ?? (state === 'open' ? '{emoji}︲{category}-{user}' : '🔒︲{staff}-{user}');
  return fillTemplate(template, {
    emoji: category?.emoji ?? '🎫',
    category: slug(category?.label ?? ticket.categoryId) || 'ticket',
    user: ticket.ownerName ?? 'gracz',
    staff: ticket.claimedName ?? 'obsluga',
    number: pad(ticket.number),
  })
    .replace(/\s+/g, '-')
    .slice(0, 100);
}

// Discord pozwala zmienić nazwę kanału 2× na 10 min – zmiana idzie w tle,
// a przy wyczerpanym limicie discord.js wykona ją sam, gdy limit minie.
function renameChannel(channel, ticket) {
  const name = channelName(ticket);
  if (!channel?.setName || channel.name === name) return;
  channel.setName(name, 'Ticket').catch((e) => logger.warn(`Zmiana nazwy kanału: ${e.message}`));
}

function staffRoleName(member) {
  const ids = config.staffRoleIds ?? [];
  const roles = [...(member?.roles?.cache?.values() ?? [])];
  const role =
    roles.filter((r) => ids.includes(r.id)).sort((a, b) => (b.position ?? 0) - (a.position ?? 0))[0] ??
    (member?.roles?.highest?.id !== member?.guild?.id ? member?.roles?.highest : null);
  return role?.name ?? 'Obsługa';
}

// ── Wiadomość ticketu ────────────────────────────────────────
function manageSelect(ticket) {
  const options = [
    ticket.claimedBy
      ? { value: 'unclaim', emoji: icon('odswiez'), label: f.label('Odprzejmij ticket'), description: 'Obsługa: oddaj ticket komuś innemu' }
      : { value: 'claim', emoji: icon('korona'), label: f.label('Przejmij ticket'), description: 'Obsługa: zajmę się tym ticketem' },
    { value: 'notify', emoji: icon('dzwonek'), label: f.label('Powiadom administrację'), description: 'Wezwij administrację do tego ticketu' },
    { value: 'transcript', emoji: icon('zwoj'), label: f.label('Transkrypt'), description: 'Pobierz zapis całej rozmowy (HTML)' },
    { value: 'add', emoji: icon('plus'), label: f.label('Dodaj osobę'), description: 'Obsługa: daj komuś dostęp do ticketu' },
    { value: 'remove', emoji: icon('zakaz'), label: f.label('Usuń osobę'), description: 'Obsługa: zabierz komuś dostęp' },
    { value: 'close', emoji: icon('klodka_zamknieta'), label: f.label('Zamknij ticket'), description: 'Zamknij ticket – transkrypt trafi do logów' },
  ];
  return new StringSelectMenuBuilder()
    .setCustomId('tickets:manage')
    .setPlaceholder(f.placeholder('⚙️', 'Zarządzaj ticketem...'))
    .addOptions(options);
}

function renderTicket(ticket) {
  const category = getCategory(ticket.categoryId) ?? { label: ticket.categoryId, questions: [] };
  const questions = category.questions ?? [];
  const answers = Object.entries(ticket.answers ?? {})
    .filter(([id, value]) => value && id !== 'nick')
    .map(([id, value]) => f.field('strzalka', questions.find((q) => q.id === id)?.label ?? id, value));

  const hint = ticket.claimedBy
    ? f.note('czat', `Ticketem zajmuje się <@${ticket.claimedBy}> – pisz śmiało!`)
    : f.note('info', 'Opisz sprawę – obsługa odpisze najszybciej, jak się da. Długo cisza? Użyj „Powiadom administrację”.');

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
          f.field('osoba', 'Gracz', `<@${ticket.ownerId}> ${f.code(ticket.ownerTag)}`, { raw: true }),
          ticket.answers?.nick ? f.field('minecraft', 'Nick w grze', ticket.answers.nick) : null,
          f.field('pinezka', 'ID ticketu', `#${pad(ticket.number)}`),
          f.field('folder', 'Kategoria', category.label),
          f.field('zegar', 'Utworzono', timestamp(ticket.createdAt, 'R'), { raw: true }),
          f.field('korona', 'Przejęty przez', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
        ],
      },
      answers.length ? [f.title('lista', 'Formularz'), ...answers] : null,
      hint,
    ],
    select: manageSelect(ticket),
  };
}

async function refreshTicketMessage(channel, ticket) {
  if (!ticket.messageId) return;
  const message = await channel.messages.fetch(ticket.messageId).catch(() => null);
  if (message) await ui.edit(message, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
}

// ── Otwieranie ───────────────────────────────────────────────
async function createTicket(interaction, categoryId) {
  const { guild, user } = interaction;
  const category = getCategory(categoryId);
  if (!category) throw new UserError('Ta kategoria ticketów już nie istnieje.');
  assertCanOpen(guild, user);

  const answers = {};
  for (const q of category.questions ?? []) {
    const value = readField(interaction, q.id);
    if (value) answers[q.id] = value;
  }

  const staffRoles = (config.staffRoleIds ?? []).filter((id) => isSnowflake(id) && guild.roles.cache.has(id));
  const s = settings();
  const number = db.update(`counter:${guild.id}`, (n) => n + 1, 0);
  const draft = {
    number,
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.tag,
    ownerName: slug(answers.nick) || nickOf(interaction.member, user),
    ownerAvatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    categoryId: category.id,
    answers,
    claimedBy: null,
    claimedName: null,
    notifiedAt: 0,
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
      { id: user.id, allow: MEMBER_PERMS },
      ...staffRoles.map((id) => ({ id, allow: [...MEMBER_PERMS, PermissionFlagsBits.ManageMessages] })),
      { id: interaction.client.user.id, allow: [...MEMBER_PERMS, PermissionFlagsBits.ManageChannels] },
    ],
  });

  const ticket = saveTicket({ ...draft, channelId: channel.id });
  const message = await ui.send(channel, { ...renderTicket(ticket), allowedMentions: { users: [user.id], roles: staffRoles } });
  saveTicket({ ...ticket, messageId: message.id });

  await log(guild, [
    f.title('plus', `Otwarto ticket #${pad(number)}`),
    f.field('osoba', 'Gracz', `${user} ${f.code(answers.nick ?? user.tag)}`, { raw: true }),
    f.field('folder', 'Kategoria', category.label),
    f.field('hashtag', 'Kanał', `${channel}`, { raw: true }),
  ]);
  return channel;
}

// ── Przejmowanie ─────────────────────────────────────────────
async function claimTicket(interaction) {
  const { channel, member, user } = interaction;
  const ticket = assertTicket(channel.id);
  if (ticket.claimedBy === user.id) throw new UserError('Ten ticket jest już przejęty przez Ciebie.');
  if (ticket.claimedBy) throw new UserError(`Ten ticket przejął już <@${ticket.claimedBy}> – musi go najpierw odprzejąć.`);

  ticket.claimedBy = user.id;
  ticket.claimedName = nickOf(member, user);
  saveTicket(ticket);
  await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
  renameChannel(channel, ticket);

  await ui.send(channel, {
    title: 'Ticket',
    mention: `<@${ticket.ownerId}>`,
    allowedMentions: { users: [ticket.ownerId] },
    blocks: [
      {
        thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }),
        text: [
          f.title('korona', 'Przejęto ticket!'),
          f.field('osoba', 'Ticketem zajmuje się', `${user} ${f.code(staffRoleName(member))}`, { raw: true }),
          f.field('puchar', 'Obsłużone tickety', String(db.get(staffKey(ticket.guildId, user.id), 0))),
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
    content: [f.title('odswiez', 'Ticket odprzejęty'), f.line('osoba', `<@${previous}> nie zajmuje się już tym ticketem – zaraz przejmie go ktoś inny.`)],
  });
}

// ── 🔔 Powiadom administrację ────────────────────────────────
async function notifyAdmins(interaction) {
  const { channel, user, guild } = interaction;
  const ticket = assertTicket(channel.id);
  assertOwnerOrStaff(interaction, ticket, 'Wezwać administrację');

  const n = settings().notify ?? {};
  const roles = (n.roleIds ?? []).filter((id) => isSnowflake(id) && guild.roles.cache.has(id));
  if (!roles.length) throw new UserError('Nie ustawiono roli administracji – zgłoś to obsłudze.');
  const cooldown = Math.max(1, Number(n.cooldownMinutes) || 30) * 60_000;
  const next = (ticket.notifiedAt ?? 0) + cooldown;
  if (Date.now() < next) throw new UserError(`Administracja została już wezwana. Kolejne wezwanie możliwe ${timestamp(next, 'R')}.`);

  ticket.notifiedAt = Date.now();
  saveTicket(ticket);
  // Administracja musi widzieć kanał, żeby dostać powiadomienie.
  for (const id of roles) {
    await channel.permissionOverwrites
      .edit(id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true })
      .catch(() => {});
  }
  await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } });

  const category = getCategory(ticket.categoryId);
  await ui.send(channel, {
    title: 'Ticket',
    mention: roles.map((id) => `<@&${id}>`).join(' '),
    allowedMentions: { roles },
    blocks: [
      [
        f.title('dzwonek', 'Wezwano administrację!'),
        f.line('ogloszenie', `${user} prosi administrację o pomoc w tym tickecie.`),
        f.field('folder', 'Kategoria', category?.label ?? ticket.categoryId),
        f.field('zegar', 'Ticket otwarty', timestamp(ticket.createdAt, 'R'), { raw: true }),
        f.field('korona', 'Przejęty przez', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
      ],
      f.note('klepsydra', `Kolejne wezwanie będzie możliwe ${timestamp(Date.now() + cooldown, 'R')}.`),
    ],
  });
  await log(guild, [
    f.title('dzwonek', `Wezwano administrację – ticket #${pad(ticket.number)}`),
    f.field('osoba', 'Przez', `${user}`, { raw: true }),
    f.field('hashtag', 'Kanał', `${channel}`, { raw: true }),
  ]);
}

// ── 📜 Transkrypt ────────────────────────────────────────────
function transcriptInfo(ticket, extra = []) {
  const category = getCategory(ticket.categoryId);
  return [
    ['Kategoria', category?.label ?? ticket.categoryId],
    ['Gracz', `${ticket.ownerTag} (${ticket.ownerId})`],
    ['Nick w grze', ticket.answers?.nick],
    ['Otwarto', new Date(ticket.createdAt).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })],
    ...extra,
  ];
}

async function buildTranscript(channel, ticket, extra) {
  const category = getCategory(ticket.categoryId);
  return createTranscript(channel, {
    title: `Ticket #${pad(ticket.number)} – ${category?.label ?? ticket.categoryId}`,
    fileName: `transkrypt-${slug(category?.label ?? 'ticket')}-${ticket.ownerName}-${pad(ticket.number)}.html`,
    info: transcriptInfo(ticket, extra),
    max: Number(settings().transcript?.maxMessages) || 1000,
  });
}

async function sendTranscript(interaction) {
  const ticket = assertTicket(interaction.channelId);
  assertOwnerOrStaff(interaction, ticket, 'Pobrać transkrypt');
  await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } }); // reset wyboru w menu
  const file = await buildTranscript(interaction.channel, ticket, [['Pobrano', new Date().toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })]]);
  await ui.followUp(interaction, {
    title: 'Transkrypt',
    ephemeral: true,
    blocks: [
      [f.title('zwoj', 'Transkrypt gotowy!'), f.line('czat', `Zapis **${file.count}** wiadomości z ticketu #${pad(ticket.number)}. Otwórz plik w przeglądarce.`)],
      { file: { name: file.name, data: file.html } },
    ],
  });
}

// ── Zamykanie ────────────────────────────────────────────────
async function closeTicket(channel, { by, reason }) {
  const ticket = assertTicket(channel.id);
  db.delete(ticketKey(channel.id));
  const category = getCategory(ticket.categoryId);
  const s = settings();
  const delay = Math.max(3, Number(s.closeDelaySeconds) || 10);
  const closedAt = Date.now();
  const sendToOwner = s.transcript?.sendToOwner !== false;

  await ui.send(channel, {
    title: category?.label ?? META.displayName,
    allowedMentions: { parse: [] },
    blocks: [
      [
        f.title('klodka_zamknieta', 'Zamykamy ticket'),
        f.field('osoba', 'Zamknął', by ? `<@${by}>` : '`System`', { raw: true }),
        f.field('info', 'Powód', reason || 'Brak'),
      ],
      f.note('klepsydra', `Kanał zniknie ${timestamp(closedAt + delay * 1000, 'R')}.${sendToOwner ? ' Transkrypt wyślemy Ci w wiadomości prywatnej.' : ''}`),
    ],
  });

  if (ticket.claimedBy) db.update(staffKey(ticket.guildId, ticket.claimedBy), (n) => n + 1, 0);

  const file = await buildTranscript(channel, ticket, [
    ['Przejął', ticket.claimedBy ? channel.guild.members?.cache?.get(ticket.claimedBy)?.displayName ?? ticket.claimedBy : 'Nikt'],
    ['Zamknął', by ? channel.guild.members?.cache?.get(by)?.displayName ?? by : 'System'],
    ['Powód', reason || 'Brak'],
    ['Zamknięto', new Date(closedAt).toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw' })],
  ]).catch((e) => {
    logger.warn(`Transkrypt: ${e.message}`);
    return null;
  });

  const summary = [
    f.title('zwoj', `Transkrypt ticketu #${pad(ticket.number)}`),
    f.field('osoba', 'Gracz', `<@${ticket.ownerId}> ${f.code(ticket.answers?.nick ?? ticket.ownerTag)}`, { raw: true }),
    f.field('folder', 'Kategoria', category?.label ?? ticket.categoryId),
    f.field('korona', 'Przejął', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
    f.field('klodka_zamknieta', 'Zamknął', by ? `<@${by}>` : '`System`', { raw: true }),
    f.field('info', 'Powód', reason || 'Brak'),
    file ? f.field('czat', 'Wiadomości', String(file.count)) : null,
  ];
  const fileBlock = file ? { file: { name: file.name, data: file.html } } : null;

  // Kanał transkryptów (albo logów)
  const target = await fetchChannel(channel.client, s.transcript?.channelId || s.logChannelId);
  if (target) {
    await ui
      .send(target, { title: 'Transkrypty', allowedMentions: { parse: [] }, blocks: [summary, fileBlock] })
      .catch((e) => logger.warn(`Wysyłka transkryptu: ${e.message}`));
  }

  // DM do gracza
  let dmSent = false;
  if (sendToOwner && file) {
    const owner = await channel.client.users.fetch(ticket.ownerId).catch(() => null);
    if (owner) {
      dmSent = await ui
        .dm(owner, {
          guild: channel.guild,
          title: 'Transkrypt',
          blocks: [
            [
              f.title('zwoj', `Twój ticket #${pad(ticket.number)} został zamknięty`),
              f.field('folder', 'Kategoria', category?.label ?? ticket.categoryId),
              f.field('info', 'Powód', reason || 'Brak'),
            ],
            f.note('serce', `Dzięki, że grasz na ${channel.guild.name}! W pliku masz zapis całej rozmowy.`),
            fileBlock,
          ],
        })
        .then(() => true)
        .catch(() => false);
    }
  }

  await log(channel.guild, [
    f.title('klodka_zamknieta', `Zamknięto ticket #${pad(ticket.number)}`),
    f.field('osoba', 'Gracz', `<@${ticket.ownerId}>`, { raw: true }),
    f.field('folder', 'Kategoria', category?.label ?? ticket.categoryId),
    f.field('korona', 'Przejął', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
    f.field('zakaz', 'Zamknął', by ? `<@${by}>` : '`System`', { raw: true }),
    f.field('info', 'Powód', reason || 'Brak'),
    sendToOwner ? f.field('koperta', 'Transkrypt w DM', dmSent ? 'Wysłany' : 'Gracz ma zamknięte DM') : null,
  ]);

  setTimeout(() => channel.delete(`Ticket zamknięty: ${reason || 'brak powodu'}`).catch(() => {}), delay * 1000);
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
  showOpenModal,
  createTicket,
  renderTicket,
  refreshTicketMessage,
  claimTicket,
  unclaimTicket,
  notifyAdmins,
  sendTranscript,
  closeTicket,
  MEMBER_PERMS,
  pad,
};
