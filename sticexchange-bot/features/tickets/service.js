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

// ── Metody wymiany i waluty ──────────────────────────────────
const methods = () => settings().methods ?? [];
const getMethod = (id) => methods().find((m) => m.id === id) ?? null;
const methodLabel = (id) => getMethod(id)?.label ?? String(id ?? '—');
/** „<emotka> **BLIK**” – do pól z raw: true */
const methodText = (id) => {
  const m = getMethod(id);
  return m ? `${icon(m.icon ?? 'pieniadze')} **${m.label}**` : f.under(id);
};
const routeText = (from, to) => `${methodText(from)} ${icon('strzalka')} ${methodText(to)}`;
const routePlain = (from, to) => `${methodLabel(from)} → ${methodLabel(to)}`;

const DEFAULT_CURRENCIES = [{ id: 'PLN', label: 'Polski złoty', icon: 'pln' }];
const currencies = () => (settings().currencies?.length ? settings().currencies : DEFAULT_CURRENCIES);
const getCurrency = (id) => currencies().find((c) => c.id === id) ?? null;

// ── Kwoty ────────────────────────────────────────────────────
/** „150”, „1 250,50”, „99.99 zł” → liczba albo null */
function parseNumber(text) {
  const match = String(text ?? '')
    .replace(/\s/g, '')
    .match(/\d+(?:[.,]\d{1,2})?/);
  const value = match ? Number(match[0].replace(',', '.')) : NaN;
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : null;
}

const CURRENCY_ALIASES = { ZL: 'PLN', ZŁ: 'PLN', PLN: 'PLN', '€': 'EUR', EUR: 'EUR', EURO: 'EUR', $: 'USD', USD: 'USD', USDT: 'USDT' };
/** „100 PLN” → { value, currency } (stare kwoty z waluty w tekście) */
function parseAmount(text) {
  const match = String(text ?? '').replace(/\s/g, '').match(/(\d+(?:[.,]\d+)?)([^\d.,]*)/);
  if (!match) return null;
  const value = Number(match[1].replace(',', '.'));
  const currency = CURRENCY_ALIASES[match[2].toUpperCase()] ?? (match[2] ? match[2].toUpperCase().slice(0, 6) : 'PLN');
  return Number.isFinite(value) && value > 0 ? { value, currency } : null;
}

const money = (value, currency) =>
  `${Number(value).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${currency}`;
const percent = (value) => `${Number(value).toLocaleString('pl-PL', { maximumFractionDigits: 2 })}%`;
const plural = (n, one, few, many) => {
  if (n === 1) return one;
  const d = n % 10;
  const t = n % 100;
  return d >= 2 && d <= 4 && (t < 12 || t > 14) ? few : many;
};

// ── 💸 Prowizje ──────────────────────────────────────────────
// Stawka dla pary „z czego>na co”: najpierw dokładna para, potem grupa 'crypto', potem '*'.
function feeRate(from, to) {
  const fees = settings().fees ?? {};
  const pairs = fees.pairs ?? {};
  const keys = (id) => [id, getMethod(id)?.crypto ? 'crypto' : null, '*'].filter(Boolean);
  for (const a of keys(from)) {
    for (const b of keys(to)) {
      const rate = pairs[`${a}>${b}`];
      if (rate != null && Number.isFinite(Number(rate))) return Number(rate);
    }
  }
  return Number(fees.default ?? 0) || 0;
}

/** Wycena wymiany: prowizja (z minimum) i kwota „Otrzymasz”. */
function quoteFor({ from, to, value, currency }) {
  const rate = feeRate(from, to);
  const minimum = Number(settings().fees?.minimum?.[currency] ?? 0) || 0;
  const byRate = Math.round(value * rate) / 100;
  const fee = Math.min(value, Math.max(byRate, minimum));
  const receive = Math.round((value - fee) * 100) / 100;
  return { from, to, value, currency, rate, minimum, fee, minApplied: minimum > byRate, receive };
}

/** Kwota z formularza → wycena; błąd, gdy kwota jest zła albo zbyt mała. */
function buildQuote(from, to, currencyId, amountText) {
  const value = parseNumber(amountText);
  if (!value) throw new UserError('Podaj kwotę liczbą, np. `150` albo `99,50`.');
  const currency = getCurrency(currencyId)?.id ?? currencies()[0]?.id ?? 'PLN';
  const quote = quoteFor({ from, to, value, currency });
  if (quote.receive <= 0) {
    throw new UserError(`Kwota jest za mała – minimalna prowizja to ${f.under(money(quote.minimum, currency))}.`);
  }
  return quote;
}

const feeText = (q) =>
  q.minApplied
    ? `${f.under(money(q.fee, q.currency))} ︲ minimalna prowizja`
    : `${f.under(percent(q.rate))} ︲ ${f.under(money(q.fee, q.currency))}`;

// ── Statystyki exchangerów i klientów ────────────────────────
function staffStats(guildId, userId) {
  const s = db.get(staffKey(guildId, userId), null);
  return { done: 0, lc: 0, volume: {}, ...(typeof s === 'object' && s ? s : {}) };
}
function addStaffStat(guildId, userId, change) {
  return db.update(staffKey(guildId, userId), (s) => change({ done: 0, lc: 0, volume: {}, ...(s ?? {}) }), null);
}
const clientKey = (guildId, userId) => `client:${guildId}:${userId}`;
function clientStats(guildId, userId) {
  const s = db.get(clientKey(guildId, userId), null);
  return { count: 0, volume: {}, ...(typeof s === 'object' && s ? s : {}) };
}
function addClientExchange(guildId, userId, value, currency) {
  return db.update(
    clientKey(guildId, userId),
    (s) => {
      const c = { count: 0, volume: {}, ...(s ?? {}) };
      return { ...c, count: c.count + 1, volume: { ...c.volume, [currency]: (c.volume[currency] ?? 0) + value } };
    },
    null,
  );
}
const volumeText = (volume) =>
  Object.entries(volume ?? {})
    .filter(([, v]) => v > 0)
    .map(([c, v]) => f.under(money(v, c)))
    .join(' + ') || f.under(money(0, currencies()[0]?.id ?? 'PLN'));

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
function listSelect(customId, options, { selected, required = true } = {}) {
  return new StringSelectMenuBuilder()
    .setCustomId(customId)
    .setPlaceholder(f.placeholder())
    .setRequired(required)
    .setMinValues(required ? 1 : 0)
    .setMaxValues(1)
    .addOptions(options.slice(0, 25).map((o) => ({ ...o, default: o.value === selected })));
}

const methodSelect = (customId, opts) =>
  listSelect(
    customId,
    methods().map((m) => ({ label: f.label(m.label), value: m.id, emoji: icon(m.icon ?? 'pieniadze') })),
    opts,
  );

const currencySelect = (customId, opts) =>
  listSelect(
    customId,
    currencies().map((c) => ({
      label: f.label(c.id),
      value: c.id,
      emoji: icon(c.icon ?? 'pieniadze'),
      ...(c.label ? { description: c.label.slice(0, 100) } : {}),
    })),
    { ...opts, selected: opts?.selected ?? currencies()[0]?.id },
  );

function buildOpenModal(category) {
  const modal = new ModalBuilder()
    .setCustomId(`tickets:open:${category.id}`)
    .setTitle(`${category.label} ︲ Nowy ticket`.slice(0, 45));

  for (const q of (category.questions ?? []).slice(0, 5)) {
    const label = new LabelBuilder().setLabel(q.label.slice(0, 45));
    if (q.description) label.setDescription(q.description.slice(0, 100));
    const required = q.required !== false;
    if (q.type === 'method') {
      label.setStringSelectMenuComponent(methodSelect(q.id, { required }));
    } else if (q.type === 'currency') {
      label.setStringSelectMenuComponent(currencySelect(q.id, { required }));
    } else if (q.type === 'select') {
      label.setStringSelectMenuComponent(
        listSelect(
          q.id,
          (q.options ?? []).map((option) => {
            const o = typeof option === 'string' ? { label: option } : option;
            return { label: f.label(o.label).slice(0, 100), value: (o.value ?? o.label).slice(0, 100) };
          }),
          { required },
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

const quoteOf = (ticket) => ticket.exchange?.quote ?? ticket.quote ?? null;
const amountInput = (value) => String(value).replace('.', ',');

/** Formularz „Wymiana zrealizowana” – wypełniony danymi z ticketu. */
function buildDoneModal(ticket) {
  const q = quoteOf(ticket);
  const amount = new TextInputBuilder().setCustomId('amount').setStyle(TextInputStyle.Short).setMaxLength(20).setPlaceholder('np. 150');
  if (q) amount.setValue(amountInput(q.value));
  return new ModalBuilder()
    .setCustomId('tickets:done')
    .setTitle('Wymiana zrealizowana')
    .addLabelComponents(
      new LabelBuilder().setLabel('Klient wysłał').setStringSelectMenuComponent(methodSelect('from', { selected: q?.from ?? ticket.answers?.from })),
      new LabelBuilder().setLabel('Klient otrzymał').setStringSelectMenuComponent(methodSelect('to', { selected: q?.to ?? ticket.answers?.to })),
      new LabelBuilder().setLabel('Waluta').setStringSelectMenuComponent(currencySelect('currency', { selected: q?.currency })),
      new LabelBuilder()
        .setLabel('Kwota')
        .setDescription('Ile wysłał klient? Bot przeliczy prowizję i wpisze kwotę do Legit Checka.')
        .setTextInputComponent(amount),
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
    .setPlaceholder(f.placeholder())
    .addOptions(options);
}

const exchangesText = (n) => `${n} ${plural(n, 'wymiana', 'wymiany', 'wymian')}`;

function clientBlock(ticket) {
  // Stan sprzed tej wymiany – zapisany przy otwarciu ticketu
  const stats = ticket.clientBefore ?? clientStats(ticket.guildId, ticket.ownerId);
  return {
    thumbnail: ticket.ownerAvatar,
    text: [
      f.title('osoba', 'Informacje o kliencie'),
      f.field('strzalki', 'Klient', `<@${ticket.ownerId}> ${f.DIVIDER} ${f.under(ticket.ownerTag)}`, { raw: true }),
      f.field('strzalki', 'ID', ticket.ownerId, { code: true }),
      ticket.ownerCreatedAt ? f.field('kalendarz', 'Konto założone', timestamp(ticket.ownerCreatedAt, 'R'), { raw: true }) : null,
      ticket.ownerJoinedAt ? f.field('members', 'Na serwerze od', timestamp(ticket.ownerJoinedAt, 'R'), { raw: true }) : null,
      stats.count
        ? f.line('pieniadze', `Ten klient wymienił już łącznie ${volumeText(stats.volume)} ${f.DIVIDER} ${exchangesText(stats.count)}.`)
        : f.line('iskry', 'To **pierwsza wymiana** tego klienta.'),
    ],
  };
}

/** Pola z wyceną: kwota, kierunek, prowizja, „Otrzymasz”. */
function quoteFields(q) {
  return [
    f.field('pieniadze', 'Kwota', money(q.value, q.currency)),
    f.field('strzalki', 'Kierunek', routeText(q.from, q.to), { raw: true }),
    f.field('procent', 'Prowizja', feeText(q), { raw: true }),
    f.field('iskry', 'Otrzymasz', `**${f.under(money(q.receive, q.currency))}**`, { raw: true }),
  ];
}

function renderTicket(ticket) {
  const category = getCategory(ticket.categoryId) ?? { label: ticket.categoryId, questions: [] };
  const questions = category.questions ?? [];
  const blocks = [clientBlock(ticket)];

  if (category.exchange) {
    const q = quoteOf(ticket);
    blocks.push([
      f.title('portfel', 'Szczegóły wymiany'),
      f.field('paragon', 'ID transakcji', ticket.code, { code: true }),
      ...(q
        ? quoteFields(q)
        : [
            f.field('strzalki', 'Kierunek', routeText(ticket.answers?.from, ticket.answers?.to), { raw: true }),
            f.field('pieniadze', 'Kwota', ticket.answers?.kwota),
          ]),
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
      f.field('paragon', 'ID ticketu', ticket.code, { code: true }),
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
      f.field('strzalki', 'Exchanger', tx.exchangerId ? `<@${tx.exchangerId}>` : f.under('Nieznany'), { raw: true }),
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
      ? [
          hint,
          quoteOf(ticket) ? f.note('procent', '„Otrzymasz” to kwota po prowizji – exchanger potwierdzi ją przed wymianą.') : null,
          f.note('tarcza', '**Uwaga:** exchanger nigdy nie pisze pierwszy w DM. Środki wysyłaj tylko na dane podane w tym tickecie.'),
        ]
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
  let quote = null;
  if (category.exchange) {
    if (answers.from && answers.from === answers.to) {
      throw new UserError('Metoda wysyłki i odbioru jest taka sama – wybierz dwie różne metody.');
    }
    quote = buildQuote(answers.from, answers.to, answers.waluta, answers.kwota);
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
    quote,
    clientBefore: clientStats(guild.id, user.id),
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
    ...(quote ? quoteFields(quote) : []),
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
          f.field('osoba', 'Wymianą zajmuje się', `${user} ${f.DIVIDER} ${f.under(staffRoleName(member))}`, { raw: true }),
          f.field('statystyki', 'Zrealizowane wymiany', `${f.under(stats.done)} ${f.DIVIDER} ${volumeText(stats.volume)}`, { raw: true }),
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
        exchange ? f.field('strzalki', 'Kierunek', routeText(ticket.answers?.from, ticket.answers?.to), { raw: true }) : null,
        exchange && quoteOf(ticket) ? f.field('pieniadze', 'Kwota', money(quoteOf(ticket).value, quoteOf(ticket).currency)) : null,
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

async function markCompleted(interaction, { from, to, currency, amount }) {
  const { channel, user, member } = interaction;
  const ticket = assertDone(interaction);
  if (from === to) throw new UserError('Metoda wysyłki i odbioru jest taka sama.');
  const quote = buildQuote(from, to, currency, amount);

  ticket.status = 'completed';
  ticket.exchange = { from, to, amount: money(quote.value, quote.currency), quote, by: user.id, at: Date.now() };
  if (!ticket.claimedBy) {
    ticket.claimedBy = user.id;
    ticket.claimedName = nickOf(member, user);
  }
  saveTicket(ticket);
  addStaffStat(ticket.guildId, user.id, (s) => ({
    ...s,
    done: s.done + 1,
    volume: { ...s.volume, [quote.currency]: (s.volume[quote.currency] ?? 0) + quote.value },
  }));
  addClientExchange(ticket.guildId, ticket.ownerId, quote.value, quote.currency);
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
    ...quoteFields(quote),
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
          f.field('strzalki', 'Kierunek', routeText(ex.from, ex.to), { raw: true }),
          f.field('strzalki', 'Kwota', ex.amount),
          ex.quote ? f.field('strzalki', 'Otrzymałeś', money(ex.quote.receive, ex.quote.currency)) : null,
          f.field('strzalki', 'Exchanger', ex.by ? `<@${ex.by}>` : f.under('Nieznany'), { raw: true }),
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
  const q = quoteOf(ticket);
  return [
    ['ID transakcji', ticket.code],
    ['Kategoria', category?.label ?? ticket.categoryId],
    ['Klient', `${ticket.ownerTag} (${ticket.ownerId})`],
    category?.exchange ? ['Wymiana', routePlain(ex.from, ex.to)] : null,
    category?.exchange && q ? ['Kwota', money(q.value, q.currency)] : null,
    category?.exchange && q ? ['Prowizja', money(q.fee, q.currency)] : null,
    category?.exchange && q ? ['Do wypłaty', money(q.receive, q.currency)] : null,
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
  const q = quoteOf(ticket);
  const ex =
    ticket.exchange ??
    (category?.exchange
      ? { from: ticket.answers?.from, to: ticket.answers?.to, amount: q ? money(q.value, q.currency) : ticket.answers?.kwota }
      : null);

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
          f.field('osoba', 'Zamknął', by ? `<@${by}>` : f.under('System'), { raw: true }),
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
    f.field('strzalki', 'ID transakcji', ticket.code, { code: true }),
    f.field('strzalki', 'Kategoria', category?.label ?? ticket.categoryId),
    ex?.from ? f.field('strzalki', 'Kierunek', routeText(ex.from, ex.to), { raw: true }) : null,
    ex?.amount ? f.field('strzalki', 'Kwota', ex.amount) : null,
    q ? f.field('strzalki', 'Do wypłaty', money(q.receive, q.currency)) : null,
    f.field('strzalki', 'Exchanger', ticket.claimedBy ? `<@${ticket.claimedBy}>` : f.under('Nikt'), { raw: true }),
    f.field('strzalki', 'Otwarto', timestamp(ticket.createdAt, 'f'), { raw: true }),
    f.field('strzalki', 'Zamknięto', timestamp(closedAt, 'f'), { raw: true }),
    f.field('strzalki', 'Zamknął', by ? `<@${by}>` : f.under('System'), { raw: true }),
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
              f.field('osoba', 'Klient', `<@${ticket.ownerId}> ${f.DIVIDER} ${f.under(ticket.ownerTag)}`, { raw: true }),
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
    f.field('korona', 'Exchanger', ticket.claimedBy ? `<@${ticket.claimedBy}>` : f.under('Nikt'), { raw: true }),
    f.field('zakaz', 'Zamknął', by ? `<@${by}>` : f.under('System'), { raw: true }),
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
  parseNumber,
  money,
  feeRate,
  quoteFor,
  clientStats,
  normalizeCode,
  MEMBER_PERMS_OBJ,
};
