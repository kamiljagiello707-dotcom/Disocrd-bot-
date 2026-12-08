// Logika ticketów SticExchange: wymiany, przejmowanie, powiadamianie exchangerów,
// realizacja z Legit Checkiem, transkrypty i zamykanie.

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
const { createTranscript, formatDate } = require('../../utils/transcript');
const f = require('../../utils/format');
const logger = require('../../utils/logger').child('tickets');

const META = { name: 'tickets', displayName: 'Tickety' };
const db = database.collection(META.name);
const ui = createUI({ title: META.displayName });
const settings = () => config.features?.tickets ?? {};
const lcSettings = () => config.features?.legitcheck ?? {};
const enabled = () => settings().enabled !== false;
const banner = () => settings().banner || undefined;

const ticketKey = (channelId) => `ticket:${channelId}`;
const staffKey = (guildId, userId) => `staff:${guildId}:${userId}`;
const txKey = (code) => `tx:${code}`;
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
  slug(member?.displayName) || slug(user?.globalName) || slug(user?.username) || 'klient';
const plDate = (ms) => formatDate(ms);

const MEMBER_PERMS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];
const MEMBER_PERMS_OBJ = { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true };

// ── ID transakcji ────────────────────────────────────────────
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez 0/O i 1/I
function newCode() {
  for (;;) {
    let code = 'SX-';
    for (let i = 0; i < 6; i++) code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    if (!db.has(txKey(code)) && !db.filter((t, key) => key.startsWith('ticket:') && t.code === code).length) return code;
  }
}
const normalizeCode = (text) => {
  const raw = String(text ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return raw ? `SX-${raw.replace(/^SX/, '')}` : '';
};

// ── Metody wymiany i kwoty ───────────────────────────────────
const methods = () => settings().methods ?? [];
const getMethod = (id) => methods().find((m) => m.id === id) ?? null;
const methodLabel = (id) => getMethod(id)?.label ?? String(id ?? '—');
/** „<emotka> **BLIK**” – do pól z raw: true */
const methodText = (id) => {
  const m = getMethod(id);
  return m ? `${icon(m.icon ?? 'pieniadze')} **${m.label}**` : f.code(id);
};
const routeText = (from, to) => `${methodText(from)} ${icon('strzalka')} ${methodText(to)}`;
const routePlain = (from, to) => `${methodLabel(from)} → ${methodLabel(to)}`;

const CURRENCIES = { ZL: 'PLN', ZŁ: 'PLN', PLN: 'PLN', '€': 'EUR', EUR: 'EUR', EURO: 'EUR', $: 'USD', USD: 'USD', USDT: 'USDT' };
function parseAmount(text) {
  const match = String(text ?? '').replace(/\s/g, '').match(/(\d+(?:[.,]\d+)?)([^\d.,]*)/);
  if (!match) return null;
  const value = Number(match[1].replace(',', '.'));
  const currency = CURRENCIES[match[2].toUpperCase()] ?? (match[2] ? match[2].toUpperCase().slice(0, 6) : 'PLN');
  return Number.isFinite(value) && value > 0 ? { value, currency } : null;
}
const money = (value, currency) =>
  `${value.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;

// ── Statystyki exchangerów ───────────────────────────────────
function staffStats(guildId, userId) {
  const s = db.get(staffKey(guildId, userId), null);
  return { done: 0, lc: 0, volume: {}, ...(typeof s === 'object' && s ? s : {}) };
}
function addStaffStat(guildId, userId, change) {
  return db.update(staffKey(guildId, userId), (s) => change({ done: 0, lc: 0, volume: {}, ...(s ?? {}) }), null);
}
const volumeText = (volume) =>
  Object.entries(volume ?? {})
    .filter(([, v]) => v > 0)
    .map(([c, v]) => f.code(money(v, c)))
    .join(' · ') || '`0,00 PLN`';

// ── Dane ─────────────────────────────────────────────────────
const getCategory = (id) => (settings().categories ?? []).find((c) => c.id === id) ?? null;
const getTicket = (channelId) => db.get(ticketKey(channelId), null);
const saveTicket = (ticket) => db.set(ticketKey(ticket.channelId), ticket);
const allTickets = () => db.filter((t, key) => key.startsWith('ticket:')).map(([, t]) => t);
const ticketsOf = (guildId, userId) => allTickets().filter((t) => t.guildId === guildId && t.ownerId === userId);
const isExchange = (ticket) => Boolean(getCategory(ticket.categoryId)?.exchange);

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

function assertOwnerOrStaff(interaction, ticket, action) {
  if (ticket.ownerId !== interaction.user.id && !isStaff(interaction.member)) {
    throw new UserError(`${action} może tylko właściciel ticketu albo exchanger.`);
  }
}

function readField(interaction, id) {
  const field = interaction.fields.fields.get(id);
  if (!field) return '';
  if (Array.isArray(field.values)) return field.values.join(', ');
  return String(field.value ?? '').trim();
}

// ── Formularze ───────────────────────────────────────────────
function methodSelect(customId, { placeholder, selected, required = true } = {}) {
  return new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder((placeholder ?? 'Wybierz metodę...').slice(0, 150))
    .setRequired(required)
    .setMinValues(required ? 1 : 0)
    .setMaxValues(1)
    .addOptions(
      methods()
        .slice(0, 25)
        .map((m) => ({ label: m.label.slice(0, 100), value: m.id, emoji: icon(m.icon ?? 'pieniadze'), default: m.id === selected })),
    );
}

function buildOpenModal(category) {
  const modal = new ModalBuilder()
    .setCustomId(`tickets:open:${category.id}`)
    .setTitle(`${category.label} ︲ Nowy ticket`.slice(0, 45));

  for (const q of (category.questions ?? []).slice(0, 5)) {
    const label = new LabelBuilder().setLabel(q.label.slice(0, 45));
    if (q.description) label.setDescription(q.description.slice(0, 100));
    const required = q.required !== false;
    if (q.type === 'method') {
      label.setStringSelectMenuComponent(methodSelect(q.id, { placeholder: q.placeholder, required }));
    } else if (q.type === 'select') {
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

/** Formularz „Wymiana zrealizowana” – wypełniony danymi z ticketu. */
function buildDoneModal(ticket) {
  const amount = new TextInputBuilder().setCustomId('amount').setStyle(TextInputStyle.Short).setMaxLength(50).setPlaceholder('np. 100 PLN');
  if (ticket.answers?.kwota) amount.setValue(String(ticket.answers.kwota).slice(0, 50));
  return new ModalBuilder()
    .setCustomId('tickets:done')
    .setTitle('Wymiana zrealizowana')
    .addLabelComponents(
      new LabelBuilder().setLabel('Klient wysłał').setStringSelectMenuComponent(methodSelect('from', { selected: ticket.answers?.from })),
      new LabelBuilder().setLabel('Klient otrzymał').setStringSelectMenuComponent(methodSelect('to', { selected: ticket.answers?.to })),
      new LabelBuilder().setLabel('Kwota').setDescription('Ile wysłał klient? Trafi do Legit Checka.').setTextInputComponent(amount),
    );
}

// ── Nazwa kanału ─────────────────────────────────────────────
const DEFAULT_NAMES = {
  open: '{emoji}︲{category}-{user}',
  exchange: '💱︲{from}-{to}-{user}',
  claimed: '🔒︲{staff}-{user}',
  completed: '✅︲zrealizowane-{user}',
};

function channelName(ticket) {
  const category = getCategory(ticket.categoryId);
  const state = ['completed', 'settled'].includes(ticket.status)
    ? 'completed'
    : ticket.claimedBy
      ? 'claimed'
      : category?.exchange && ticket.answers?.from
        ? 'exchange'
        : 'open';
  const template = settings().channelNames?.[state] ?? DEFAULT_NAMES[state];
  const exchange = ticket.exchange ?? {};
  return fillTemplate(template, {
    emoji: category?.emoji ?? '🎫',
    category: slug(category?.label ?? ticket.categoryId) || 'ticket',
    user: ticket.ownerName ?? 'klient',
    staff: ticket.claimedName ?? 'exchanger',
    from: slug(methodLabel(exchange.from ?? ticket.answers?.from)) || 'wymiana',
    to: slug(methodLabel(exchange.to ?? ticket.answers?.to)) || 'wymiana',
    code: ticket.code.toLowerCase(),
  })
    .replace(/\s+/g, '-')
    .slice(0, 100);
}

// Discord pozwala zmienić nazwę kanału 2× na 10 min – zmiana idzie w tle.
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
  return role?.name ?? 'Exchanger';
}

// Role do powiadomienia: exchangerzy metod z ticketu, a gdy ich brak – notify.roleIds.
function notifyRoles(guild, ticket) {
  const exists = (id) => isSnowflake(id) && (!guild?.roles?.cache || guild.roles.cache.has(id));
  const ex = ticket.exchange ?? ticket.answers ?? {};
  const byMethod = [ex.from, ex.to].flatMap((id) => getMethod(id)?.roleIds ?? []).filter(exists);
  const roles = byMethod.length ? byMethod : (settings().notify?.roleIds ?? []).filter(exists);
  return [...new Set(roles)];
}

// ── Wiadomość ticketu ────────────────────────────────────────
function statusText(ticket) {
  if (ticket.status === 'settled') return `${icon('legit_check')} Rozliczona – Legit Check **#${ticket.lc?.number}**`;
  if (ticket.status === 'completed') return `${icon('tak')} Zrealizowana – czeka na **Legit Check**`;
  if (ticket.claimedBy) return `${icon('korona')} W trakcie – <@${ticket.claimedBy}>`;
  return `${icon('klepsydra')} Czeka na exchangera`;
}

function manageSelect(ticket) {
  const exchange = isExchange(ticket);
  const options = [
    ticket.claimedBy
      ? { value: 'unclaim', emoji: icon('odswiez'), label: f.label('Odprzejmij ticket'), description: 'Exchanger: oddaj ticket komuś innemu' }
      : { value: 'claim', emoji: icon('korona'), label: f.label('Przejmij ticket'), description: 'Exchanger: zajmę się tym ticketem' },
    exchange && !['completed', 'settled'].includes(ticket.status)
      ? { value: 'done', emoji: icon('tak'), label: f.label('Wymiana zrealizowana'), description: 'Exchanger: klient dostanie wzór Legit Checka' }
      : null,
    { value: 'notify', emoji: icon('dzwonek'), label: f.label('Powiadom exchangerów'), description: 'Nikt nie odpisuje? Wezwij exchangerów' },
    { value: 'transcript', emoji: icon('zwoj'), label: f.label('Transkrypt'), description: 'Pobierz zapis rozmowy (HTML)' },
    { value: 'add', emoji: icon('plus'), label: f.label('Dodaj osobę'), description: 'Exchanger: daj komuś dostęp do ticketu' },
    { value: 'remove', emoji: icon('zakaz'), label: f.label('Usuń osobę'), description: 'Exchanger: zabierz komuś dostęp' },
    { value: 'close', emoji: icon('klodka_zamknieta'), label: f.label('Zamknij ticket'), description: 'Transkrypt trafi do logów i do klienta' },
  ].filter(Boolean);
  return new StringSelectMenuBuilder()
    .setCustomId('tickets:manage')
    .setPlaceholder(f.placeholder('⚙️', 'Zarządzaj ticketem...'))
    .addOptions(options);
}

function clientBlock(ticket) {
  return {
    thumbnail: ticket.ownerAvatar,
    text: [
      f.title('osoba', 'Informacje o kliencie'),
      f.field('strzalki', 'Klient', `<@${ticket.ownerId}> ${f.code(ticket.ownerTag)}`, { raw: true }),
      f.field('strzalki', 'ID użytkownika', ticket.ownerId),
      ticket.ownerCreatedAt ? f.field('strzalki', 'Konto założone', timestamp(ticket.ownerCreatedAt, 'R'), { raw: true }) : null,
      ticket.ownerJoinedAt ? f.field('strzalki', 'Na serwerze od', timestamp(ticket.ownerJoinedAt, 'R'), { raw: true }) : null,
    ],
  };
}

function renderTicket(ticket) {
  const category = getCategory(ticket.categoryId) ?? { label: ticket.categoryId, questions: [] };
  const questions = category.questions ?? [];
  const blocks = [clientBlock(ticket)];

  if (category.exchange) {
    const ex = ticket.exchange ?? {};
    const from = ex.from ?? ticket.answers?.from;
    const to = ex.to ?? ticket.answers?.to;
    blocks.push([
      f.title('strzalki', 'Szczegóły wymiany'),
      f.field('paragon', 'ID transakcji', ticket.code),
      f.field('portfel', 'Wysyłasz', methodText(from), { raw: true }),
      f.field('pieniadze', 'Otrzymujesz', methodText(to), { raw: true }),
      f.field('procent', 'Kwota', ex.amount ?? ticket.answers?.kwota),
      ticket.answers?.dane ? f.field('info', 'Dodatkowe informacje', ticket.answers.dane) : null,
      f.field('zegar', 'Utworzono', timestamp(ticket.createdAt, 'R'), { raw: true }),
      f.field('statystyki', 'Status', statusText(ticket), { raw: true }),
    ]);
  } else {
    const answers = Object.entries(ticket.answers ?? {})
      .filter(([, value]) => value)
      .map(([id, value]) => f.field('strzalki', questions.find((q) => q.id === id)?.label ?? id, value));
    blocks.push([
      f.title('lista', 'Informacje o zgłoszeniu'),
      f.field('paragon', 'ID ticketu', ticket.code),
      f.field('folder', 'Kategoria', category.label),
      ...answers,
      f.field('zegar', 'Utworzono', timestamp(ticket.createdAt, 'R'), { raw: true }),
      f.field('statystyki', 'Status', statusText(ticket), { raw: true }),
    ]);
  }

  // Reklamacja: dane transakcji z archiwum
  if (ticket.linkedTx) {
    const tx = ticket.linkedTx;
    blocks.push([
      f.title('gwarancja', `Transakcja ${tx.code}`),
      f.field('strzalki', 'Wymiana', routeText(tx.from, tx.to), { raw: true }),
      f.field('strzalki', 'Kwota', tx.amount),
      f.field('strzalki', 'Exchanger', tx.exchangerId ? `<@${tx.exchangerId}>` : '`—`', { raw: true }),
      f.field('strzalki', 'Zakończona', timestamp(tx.closedAt, 'D'), { raw: true }),
      tx.lc ? f.field('strzalki', 'Legit Check', `[#${tx.lc.number} – zobacz](${tx.lc.url})`, { raw: true }) : null,
    ]);
  } else if (ticket.answers?.kod) {
    blocks.push(f.note('ostrzezenie', `Nie znaleziono transakcji ${f.code(normalizeCode(ticket.answers.kod))} – exchanger sprawdzi ją ręcznie.`));
  }

  const hint = ticket.claimedBy
    ? f.note('czat', `Ticketem zajmuje się <@${ticket.claimedBy}> – pisz śmiało!`)
    : f.note('info', 'Exchanger zaraz się odezwie. Długo cisza? Wybierz „Powiadom exchangerów”.');
  blocks.push(
    category.exchange
      ? [hint, f.note('tarcza', '**Uwaga:** exchanger nigdy nie pisze pierwszy w DM. Środki wysyłaj tylko na dane podane w tym tickecie.')]
      : hint,
  );

  return { title: category.label, banner: banner(), blocks, select: manageSelect(ticket) };
}

async function refreshTicketMessage(channel, ticket) {
  if (!ticket.messageId) return;
  const message = await channel.messages.fetch(ticket.messageId).catch(() => null);
  if (message) await ui.edit(message, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
}

// ── Otwieranie ───────────────────────────────────────────────
async function createTicket(interaction, categoryId) {
  const { guild, user, member } = interaction;
  const category = getCategory(categoryId);
  if (!category) throw new UserError('Ta kategoria ticketów już nie istnieje.');
  assertCanOpen(guild, user);

  const answers = {};
  for (const q of category.questions ?? []) {
    const value = readField(interaction, q.id);
    if (value) answers[q.id] = value;
  }
  if (category.exchange && answers.from && answers.from === answers.to) {
    throw new UserError('Metoda wysyłki i odbioru jest taka sama – wybierz dwie różne metody.');
  }

  const s = settings();
  const staffRoles = (config.staffRoleIds ?? []).filter((id) => isSnowflake(id) && guild.roles.cache.has(id));
  const draft = {
    code: newCode(),
    guildId: guild.id,
    ownerId: user.id,
    ownerTag: user.tag,
    ownerName: nickOf(member, user),
    ownerAvatar: user.displayAvatarURL({ extension: 'png', size: 256 }),
    ownerCreatedAt: user.createdTimestamp ?? null,
    ownerJoinedAt: member?.joinedTimestamp ?? null,
    categoryId: category.id,
    answers,
    status: 'open',
    claimedBy: null,
    claimedName: null,
    exchange: null,
    lc: null,
    linkedTx: answers.kod ? db.get(txKey(normalizeCode(answers.kod)), null) : null,
    notifiedAt: 0,
    reminderAt: 0,
    reminderMessageId: null,
    reminderClosed: false,
    createdAt: Date.now(),
    messageId: null,
  };
  const exchangers = category.exchange ? notifyRoles(guild, draft) : [];

  const channel = await guild.channels.create({
    name: channelName(draft),
    type: ChannelType.GuildText,
    parent: isSnowflake(s.categoryId) ? s.categoryId : null,
    topic: `${category.label} • ${draft.code} • ${user.tag} (${user.id})`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
      { id: user.id, allow: MEMBER_PERMS },
      ...[...new Set([...staffRoles, ...exchangers])].map((id) => ({ id, allow: [...MEMBER_PERMS, PermissionFlagsBits.ManageMessages] })),
      { id: interaction.client.user.id, allow: [...MEMBER_PERMS, PermissionFlagsBits.ManageChannels] },
    ],
  });

  // Ping: exchangerzy metod (wymiana) albo obsługa; przy reklamacji – exchanger tej transakcji.
  const pingRoles = category.exchange && s.notify?.pingOnOpen !== false ? exchangers : category.exchange ? [] : staffRoles;
  const pingUsers = [user.id, ...(draft.linkedTx?.exchangerId ? [draft.linkedTx.exchangerId] : [])];
  const ticket = saveTicket({ ...draft, channelId: channel.id, notifiedAt: pingRoles.length && category.exchange ? Date.now() : 0 });
  const message = await ui.send(channel, {
    ...renderTicket(ticket),
    mention: [...pingUsers.map((id) => `<@${id}>`), ...pingRoles.map((id) => `<@&${id}>`)].join(' '),
    allowedMentions: { users: pingUsers, roles: pingRoles },
  });
  saveTicket({ ...ticket, messageId: message.id });

  await log(guild, [
    f.title('plus', `Otwarto ticket ${ticket.code}`),
    f.field('osoba', 'Klient', `${user}`, { raw: true }),
    f.field('folder', 'Kategoria', category.label),
    category.exchange ? f.field('strzalki', 'Wymiana', routeText(answers.from, answers.to), { raw: true }) : null,
    answers.kwota ? f.field('procent', 'Kwota', answers.kwota) : null,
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
  await disableReminder(channel, ticket, 'Ticket przejęty');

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
          f.field('osoba', 'Wymianą zajmuje się', `${user} ${f.code(staffRoleName(member))}`, { raw: true }),
          f.field('strzalki', 'Zrealizowane wymiany', `${f.code(stats.done)} · ${volumeText(stats.volume)}`, { raw: true }),
          f.field('legit_check', 'Legit Checki', String(stats.lc)),
        ],
      },
      f.note('tarcza', `${user} poda Ci dane do wymiany **w tym tickecie**. Nie wysyłaj środków nikomu innemu.`),
    ],
  });
  await log(channel.guild, [
    f.title('korona', `Przejęto ticket ${ticket.code}`),
    f.field('osoba', 'Exchanger', `${user}`, { raw: true }),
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
  if (['completed', 'settled'].includes(ticket.status)) throw new UserError('Wymiana jest już zrealizowana – nie można jej odprzejąć.');

  const previous = ticket.claimedBy;
  ticket.claimedBy = null;
  ticket.claimedName = null;
  saveTicket(ticket);
  await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
  renameChannel(channel, ticket);
  await ui.send(channel, {
    title: 'Ticket',
    allowedMentions: { parse: [] },
    content: [f.title('odswiez', 'Ticket odprzejęty'), f.line('osoba', `<@${previous}> nie zajmuje się już tym ticketem – zaraz przejmie go inny exchanger.`)],
  });
}

// ── 🔔 Powiadamianie exchangerów ─────────────────────────────
const reminderButton = (disabledLabel) => ({
  customId: 'tickets:notify',
  label: f.label(disabledLabel ?? 'Powiadom exchangerów'),
  emoji: icon(disabledLabel ? 'tak' : 'dzwonek'),
  disabled: Boolean(disabledLabel),
});

function renderReminder(disabledLabel) {
  return {
    title: 'Ticket',
    blocks: [
      {
        text: [
          f.title('klepsydra', 'Nikt jeszcze nie odpisał?'),
          f.line('info', 'Exchangerzy mogą być zajęci albo nie zauważyli ticketu.'),
          f.line('dzwonek', 'Kliknij przycisk poniżej, aby ich **powiadomić**.'),
        ],
        buttons: [reminderButton(disabledLabel)],
      },
    ],
  };
}

/** Wyłącza przycisk przypomnienia (tylko raz – pierwsza etykieta zostaje). */
async function disableReminder(channel, ticket, label) {
  if (!ticket.reminderMessageId || ticket.reminderClosed) return;
  ticket.reminderClosed = true;
  saveTicket(ticket);
  const message = await channel.messages.fetch(ticket.reminderMessageId).catch(() => null);
  if (message) await ui.edit(message, { ...renderReminder(label), allowedMentions: { parse: [] } }).catch(() => {});
}

/** Przypomnienie z przyciskiem, gdy nikt nie przejął ticketu (sprawdzane co minutę). */
async function checkReminders(client) {
  const after = Number(settings().notify?.remindAfterMinutes ?? 15);
  if (!(after > 0)) return 0;
  let sent = 0;
  for (const ticket of allTickets()) {
    if (ticket.claimedBy || ticket.status !== 'open' || ticket.reminderAt) continue;
    if (Date.now() - ticket.createdAt < after * 60_000) continue;
    const channel = await fetchChannel(client, ticket.channelId);
    if (!channel) continue;
    const message = await ui
      .send(channel, { ...renderReminder(), mention: `<@${ticket.ownerId}>`, allowedMentions: { users: [ticket.ownerId] } })
      .catch((e) => logger.warn(`Przypomnienie: ${e.message}`));
    saveTicket({ ...ticket, reminderAt: Date.now(), reminderMessageId: message?.id ?? null });
    sent++;
  }
  return sent;
}

async function notifyExchangers(interaction, { fromReminder = false } = {}) {
  const { channel, user, guild } = interaction;
  const ticket = assertTicket(channel.id);
  assertOwnerOrStaff(interaction, ticket, 'Wezwać exchangerów');
  if (['completed', 'settled'].includes(ticket.status)) throw new UserError('Ta wymiana jest już zrealizowana.');

  const roles = notifyRoles(guild, ticket);
  if (!roles.length) throw new UserError('Nie ustawiono roli exchangerów – zgłoś to administracji.');
  const cooldown = Math.max(1, Number(settings().notify?.cooldownMinutes) || 15) * 60_000;
  const next = (ticket.notifiedAt ?? 0) + cooldown;
  if (Date.now() < next) throw new UserError(`Exchangerzy zostali już powiadomieni. Kolejne wezwanie możliwe ${timestamp(next, 'R')}.`);

  ticket.notifiedAt = Date.now();
  if (fromReminder) ticket.reminderClosed = true;
  saveTicket(ticket);
  for (const id of roles) await channel.permissionOverwrites.edit(id, MEMBER_PERMS_OBJ).catch(() => {});
  if (fromReminder) await ui.update(interaction, { ...renderReminder('Exchangerzy powiadomieni'), allowedMentions: { parse: [] } });
  else {
    await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } });
    await disableReminder(channel, ticket, 'Exchangerzy powiadomieni');
  }

  const exchange = isExchange(ticket);
  await ui.send(channel, {
    title: 'Ticket',
    mention: roles.map((id) => `<@&${id}>`).join(' '),
    allowedMentions: { roles },
    blocks: [
      [
        f.title('dzwonek', 'Wezwano exchangerów!'),
        f.line('ogloszenie', `${user} czeka na exchangera w tym tickecie.`),
        exchange ? f.field('strzalki', 'Wymiana', routeText(ticket.answers?.from, ticket.answers?.to), { raw: true }) : null,
        exchange && ticket.answers?.kwota ? f.field('procent', 'Kwota', ticket.answers.kwota) : null,
        f.field('zegar', 'Czeka od', timestamp(ticket.createdAt, 'R'), { raw: true }),
      ],
      f.note('klepsydra', `Kolejne wezwanie będzie możliwe ${timestamp(Date.now() + cooldown, 'R')}.`),
    ],
  });
  await log(guild, [
    f.title('dzwonek', `Wezwano exchangerów – ${ticket.code}`),
    f.field('osoba', 'Przez', `${user}`, { raw: true }),
    f.field('hashtag', 'Kanał', `${channel}`, { raw: true }),
  ]);
}

// ── ✅ Wymiana zrealizowana → Legit Check ────────────────────
const LC_TEMPLATE = '+rep {exchanger} {from} → {to} [{amount}]';
function buildLcTemplate(guild, ex) {
  const member = guild?.members?.cache?.get(ex.by);
  const name = member?.user?.username ?? member?.displayName ?? 'exchanger';
  return fillTemplate(lcSettings().template ?? LC_TEMPLATE, {
    exchanger: `@${name}`,
    from: methodLabel(ex.from),
    to: methodLabel(ex.to),
    amount: ex.amount,
  });
}

function assertDone(interaction) {
  const ticket = assertTicket(interaction.channelId);
  if (!isExchange(ticket)) throw new UserError('Tylko tickety wymian można oznaczyć jako zrealizowane.');
  if (['completed', 'settled'].includes(ticket.status)) throw new UserError('Ta wymiana jest już oznaczona jako zrealizowana.');
  if (ticket.claimedBy && ticket.claimedBy !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
    throw new UserError(`Wymianę realizuje <@${ticket.claimedBy}> – tylko on może ją zakończyć.`);
  }
  return ticket;
}

async function markCompleted(interaction, { from, to, amount }) {
  const { channel, user, member } = interaction;
  const ticket = assertDone(interaction);
  if (from === to) throw new UserError('Metoda wysyłki i odbioru jest taka sama.');

  ticket.status = 'completed';
  ticket.exchange = { from, to, amount, by: user.id, at: Date.now() };
  if (!ticket.claimedBy) {
    ticket.claimedBy = user.id;
    ticket.claimedName = nickOf(member, user);
  }
  saveTicket(ticket);
  const parsed = parseAmount(amount);
  addStaffStat(ticket.guildId, user.id, (s) => ({
    ...s,
    done: s.done + 1,
    volume: parsed ? { ...s.volume, [parsed.currency]: (s.volume[parsed.currency] ?? 0) + parsed.value } : s.volume,
  }));
  renameChannel(channel, ticket);
  await disableReminder(channel, ticket, 'Wymiana zrealizowana');

  const lcChannelId = lcSettings().channelId;
  const lcChannel = isSnowflake(lcChannelId) ? `<#${lcChannelId}>` : '`#legit-check`';
  const closeAfter = Number(settings().closeAfterLcSeconds ?? 60);
  await ui.send(channel, {
    title: 'Legit Check',
    banner: lcSettings().banner || undefined,
    mention: `<@${ticket.ownerId}>`,
    allowedMentions: { users: [ticket.ownerId] },
    blocks: [
      [
        f.title('dziekujemy', 'Wymiana zrealizowana!'),
        f.line('serce', `Dziękujemy <@${ticket.ownerId}> za wymianę na **${channel.guild.name}**!`),
        f.line('legit_check', `Prosimy o wystawienie **Legit Checka** na kanale ${lcChannel}.`),
      ],
      [f.title('olowek', 'Wzór'), '```', buildLcTemplate(channel.guild, ticket.exchange), '```'],
      f.note(
        'info',
        closeAfter > 0
          ? 'Skopiuj wzór i wyślij go na kanale LC – ten ticket zamknie się wtedy sam.'
          : 'Skopiuj wzór i wyślij go na kanale LC – ticket zamknie exchanger.',
      ),
    ],
  });
  await refreshTicketMessage(channel, ticket);
  await log(channel.guild, [
    f.title('tak', `Wymiana ${ticket.code} zrealizowana`),
    f.field('osoba', 'Klient', `<@${ticket.ownerId}>`, { raw: true }),
    f.field('korona', 'Exchanger', `${user}`, { raw: true }),
    f.field('strzalki', 'Wymiana', routeText(from, to), { raw: true }),
    f.field('procent', 'Kwota', amount),
  ]);
}

/** Zrealizowany (czekający na LC) ticket klienta – do powiązania Legit Checka z ID transakcji. */
const completedTicketOf = (guildId, userId) => ticketsOf(guildId, userId).find((t) => t.status === 'completed') ?? null;

/** Wywoływane przez Legit Check: rozlicza zrealizowane tickety klienta. */
async function settleAfterLegitCheck(client, guildId, userId, { number, url }) {
  const completed = ticketsOf(guildId, userId).filter((t) => t.status === 'completed');
  const closeAfter = Number(settings().closeAfterLcSeconds ?? 60);
  for (const ticket of completed) {
    const channel = await fetchChannel(client, ticket.channelId);
    if (!channel) {
      db.delete(ticketKey(ticket.channelId));
      continue;
    }
    ticket.status = 'settled';
    ticket.lc = { number, url };
    saveTicket(ticket);
    const ex = ticket.exchange ?? {};
    await ui.send(channel, {
      title: 'Legit Check',
      allowedMentions: { parse: [] },
      blocks: [
        [
          f.title('legit_check', 'Ticket rozliczony!'),
          f.line('serce', `**Legit Check przyjęty** – dzięki, <@${ticket.ownerId}>! Do zobaczenia przy kolejnej wymianie.`),
        ],
        [
          f.title('gwarancja', `Transakcja ${ticket.code}`),
          f.field('strzalki', 'Wymiana', routeText(ex.from, ex.to), { raw: true }),
          f.field('strzalki', 'Kwota', ex.amount),
          f.field('strzalki', 'Exchanger', ex.by ? `<@${ex.by}>` : '`—`', { raw: true }),
          f.field('strzalki', 'Rozliczono', timestamp(Date.now(), 'f'), { raw: true }),
          f.field('strzalki', 'Legit Check', `[#${number} – zobacz](${url})`, { raw: true }),
        ],
        f.note(
          'klepsydra',
          closeAfter > 0
            ? `Ticket zamknie się ${timestamp(Date.now() + closeAfter * 1000, 'R')}. Zachowaj ID transakcji – przyda się przy reklamacji.`
            : 'Ticket zamknie exchanger. Zachowaj ID transakcji – przyda się przy reklamacji.',
        ),
      ],
    });
    await refreshTicketMessage(channel, ticket);
    if (closeAfter > 0) {
      await closeTicket(channel, { by: null, reason: `Rozliczony – Legit Check #${number}`, silent: true, delaySeconds: closeAfter });
    }
  }
  return completed.length;
}

// ── 📜 Transkrypt ────────────────────────────────────────────
function transcriptInfo(guild, ticket, extra = []) {
  const category = getCategory(ticket.categoryId);
  const name = (id) => (id ? (guild?.members?.cache?.get(id)?.displayName ?? id) : null);
  const ex = ticket.exchange ?? ticket.answers ?? {};
  return [
    ['ID transakcji', ticket.code],
    ['Kategoria', category?.label ?? ticket.categoryId],
    ['Klient', `${ticket.ownerTag} (${ticket.ownerId})`],
    category?.exchange ? ['Wymiana', routePlain(ex.from, ex.to)] : null,
    category?.exchange ? ['Kwota', ticket.exchange?.amount ?? ticket.answers?.kwota] : null,
    ['Exchanger', name(ticket.claimedBy) ?? 'Nikt'],
    ticket.lc ? ['Legit Check', `#${ticket.lc.number}`] : null,
    ['Otwarto', plDate(ticket.createdAt)],
    ...extra,
  ].filter(Boolean);
}

function buildTranscript(channel, ticket, extra) {
  const category = getCategory(ticket.categoryId);
  return createTranscript(channel, {
    title: `${category?.label ?? 'Ticket'} • ${ticket.code}`,
    fileName: `transkrypt-${ticket.code}.html`,
    info: transcriptInfo(channel.guild, ticket, extra),
    tags: {
      ...(ticket.claimedBy ? { [ticket.claimedBy]: { label: 'Exchanger', kind: 'staff' } } : {}),
      ...(ticket.exchange?.by ? { [ticket.exchange.by]: { label: 'Exchanger', kind: 'staff' } } : {}),
      [ticket.ownerId]: { label: 'Klient', kind: 'owner' },
    },
    max: Number(settings().transcript?.maxMessages) || 2000,
  });
}

async function sendTranscript(interaction) {
  const ticket = assertTicket(interaction.channelId);
  assertOwnerOrStaff(interaction, ticket, 'Pobrać transkrypt');
  await ui.update(interaction, { ...renderTicket(ticket), allowedMentions: { parse: [] } }); // reset wyboru w menu
  const file = await buildTranscript(interaction.channel, ticket, [['Pobrano', plDate(Date.now())]]);
  await ui.followUp(interaction, {
    title: 'Transkrypt',
    ephemeral: true,
    blocks: [
      [
        f.title('zwoj', 'Transkrypt gotowy!'),
        f.line('czat', `Zapis **${file.count}** wiadomości z ticketu ${f.code(ticket.code)}.`),
        f.line('lupa', 'Otwórz plik w przeglądarce – możesz w nim wyszukiwać wiadomości.'),
      ],
      { file: { name: file.name, data: file.html } },
    ],
  });
}

// ── Zamykanie ────────────────────────────────────────────────
async function closeTicket(channel, { by, reason, silent = false, delaySeconds }) {
  const ticket = assertTicket(channel.id);
  db.delete(ticketKey(channel.id));
  const { guild } = channel;
  const category = getCategory(ticket.categoryId);
  const s = settings();
  const delay = Math.max(3, Number(delaySeconds ?? s.closeDelaySeconds) || 10);
  const closedAt = Date.now();
  const sendToOwner = s.transcript?.sendToOwner !== false;
  const ex = ticket.exchange ?? (category?.exchange ? { from: ticket.answers?.from, to: ticket.answers?.to, amount: ticket.answers?.kwota } : null);

  // Archiwum transakcji – do reklamacji po ID
  db.set(txKey(ticket.code), {
    code: ticket.code,
    categoryId: ticket.categoryId,
    ownerId: ticket.ownerId,
    from: ex?.from ?? null,
    to: ex?.to ?? null,
    amount: ex?.amount ?? null,
    completed: ['completed', 'settled'].includes(ticket.status),
    exchangerId: ticket.exchange?.by ?? ticket.claimedBy ?? null,
    lc: ticket.lc,
    createdAt: ticket.createdAt,
    closedAt,
  });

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
        f.note('klepsydra', `Kanał zniknie ${timestamp(closedAt + delay * 1000, 'R')}.${sendToOwner ? ' Transkrypt wyślemy Ci w wiadomości prywatnej.' : ''}`),
      ],
    });
  }

  const file = await buildTranscript(channel, ticket, [
    ['Zamknął', by ? (guild.members?.cache?.get(by)?.displayName ?? by) : 'System'],
    ['Powód', reason || 'Brak'],
    ['Zamknięto', plDate(closedAt)],
  ]).catch((e) => {
    logger.warn(`Transkrypt: ${e.message}`);
    return null;
  });
  const fileBlock = file ? { file: { name: file.name, data: file.html } } : null;
  const lcButton = ticket.lc ? { buttons: [{ url: ticket.lc.url, label: f.label(`Legit Check #${ticket.lc.number}`), emoji: icon('legit_check') }] } : null;

  const details = [
    f.field('strzalki', 'ID transakcji', ticket.code),
    f.field('strzalki', 'Kategoria', category?.label ?? ticket.categoryId),
    ex?.from ? f.field('strzalki', 'Wymiana', routeText(ex.from, ex.to), { raw: true }) : null,
    ex?.amount ? f.field('strzalki', 'Kwota', ex.amount) : null,
    f.field('strzalki', 'Exchanger', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
    f.field('strzalki', 'Otwarto', timestamp(ticket.createdAt, 'f'), { raw: true }),
    f.field('strzalki', 'Zamknięto', timestamp(closedAt, 'f'), { raw: true }),
    f.field('strzalki', 'Zamknął', by ? `<@${by}>` : '`System`', { raw: true }),
    f.field('strzalki', 'Powód', reason || 'Brak'),
  ];

  // Kanał transkryptów (albo logów)
  const target = await fetchChannel(channel.client, s.transcript?.channelId || s.logChannelId);
  if (target) {
    await ui
      .send(target, {
        title: 'Transkrypty',
        allowedMentions: { parse: [] },
        blocks: [
          {
            thumbnail: ticket.ownerAvatar,
            text: [
              f.title('zwoj', `Transkrypt ${ticket.code}`),
              f.field('osoba', 'Klient', `<@${ticket.ownerId}> ${f.code(ticket.ownerTag)}`, { raw: true }),
              file ? f.field('czat', 'Wiadomości', String(file.count)) : null,
            ],
          },
          [f.title('info', 'Informacje o tickecie'), ...details],
          fileBlock,
          lcButton,
        ],
      })
      .catch((e) => logger.warn(`Wysyłka transkryptu: ${e.message}`));
  }

  // DM do klienta
  let dmSent = false;
  if (sendToOwner && file) {
    const owner = await channel.client.users.fetch(ticket.ownerId).catch(() => null);
    if (owner) {
      dmSent = await ui
        .dm(owner, {
          guild,
          title: 'Ticket zamknięty',
          blocks: [
            {
              thumbnail: guild.iconURL?.({ extension: 'png', size: 256 }) ?? null,
              text: [
                f.line('machanie', `**Hejka** <@${ticket.ownerId}>! Twój ticket został __zamknięty__.`),
                f.line(
                  'serce',
                  ticket.lc
                    ? `Dziękujemy za **wymianę** i Legit Checka na **${guild.name}**!`
                    : `Dziękujemy za **zaufanie** i kontakt z **${guild.name}**!`,
                ),
              ],
            },
            [f.title('info', 'Informacje o tickecie'), ...details],
            fileBlock,
            f.note('gwarancja', `Zachowaj ID ${f.code(ticket.code)} – przyda się przy reklamacji. W pliku masz zapis całej rozmowy.`),
          ],
        })
        .then(() => true)
        .catch(() => false);
    }
  }

  await log(guild, [
    f.title('klodka_zamknieta', `Zamknięto ticket ${ticket.code}`),
    f.field('osoba', 'Klient', `<@${ticket.ownerId}>`, { raw: true }),
    f.field('folder', 'Kategoria', category?.label ?? ticket.categoryId),
    f.field('korona', 'Exchanger', ticket.claimedBy ? `<@${ticket.claimedBy}>` : '`Nikt`', { raw: true }),
    f.field('zakaz', 'Zamknął', by ? `<@${by}>` : '`System`', { raw: true }),
    f.field('info', 'Powód', reason || 'Brak'),
    sendToOwner ? f.field('koperta', 'Transkrypt w DM', dmSent ? 'Wysłany' : 'Klient ma zamknięte DM') : null,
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
  getMethod,
  methodText,
  methodLabel,
  routeText,
  getTicket,
  assertTicket,
  isExchange,
  showOpenModal,
  buildDoneModal,
  assertDone,
  createTicket,
  renderTicket,
  claimTicket,
  unclaimTicket,
  checkReminders,
  notifyExchangers,
  markCompleted,
  settleAfterLegitCheck,
  completedTicketOf,
  sendTranscript,
  closeTicket,
  staffStats,
  addStaffStat,
  parseAmount,
  normalizeCode,
  MEMBER_PERMS_OBJ,
};
