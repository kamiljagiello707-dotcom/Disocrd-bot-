// 💱 System wymian: formularz → wyliczenie → prywatny kanał → obsługa → potwierdzenie pracownika
const { Exchange, User, Transaction } = require('../models');
const { nextNumber } = require('../database/counter');
const { withTransaction } = require('../database/transaction');
const { platformOf, methodOf } = require('../database/guildConfig');
const { baseCurrency } = require('../config/bot');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, select, modal, sendTo, getChannel, createPrivateChannel } = require('../utils/discord');
const { money, num, ts, slug, clean, parseAmount } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { staffRoleIds } = require('../utils/permissions');
const { archiveAndDelete } = require('../utils/closeChannel');
const pricing = require('./pricing');
const discounts = require('./discounts');
const { assertNotBlacklisted } = require('./blacklist');
const { syncRank } = require('./ranks');

const STATUS = theme.exchangeStatus;
const DIR = theme.directions;
const OPEN = ['pending', 'in_progress', 'awaiting_confirmation'];
const channelUrl = (guildId, channelId) => `https://discord.com/channels/${guildId}/${channelId}`;

// ───────────── panel ─────────────
function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        section: 'WYMIANA',
        banner: true,
        description: '**Witaj! Chcesz wymienić swoje środki?**\nWybierz odpowiednie opcje, a nasz system przygotuje dla Ciebie zgłoszenie.',
        lines: [
          quote('⚡', 'Kurs i prowizja wyliczane **automatycznie**'),
          quote('🔐', 'Każda wymiana w **prywatnym kanale** z obsługą'),
          quote('✅', 'Realizację zawsze potwierdza **pracownik**'),
          cfg.channels?.commissionList ? quote('📊', `Aktualne stawki: <#${cfg.channels.commissionList}>`) : null,
        ],
      }),
    ],
    components: [row(btn('ex:start', 'Rozpocznij wymianę', '💱', 'primary'), btn('cc:open', 'Oblicz prowizję', '🧮', 'secondary'))],
  };
}

// ───────────── krok 1: wybór opcji (stan trzymany w menu) ─────────────
async function renderStart(cfg, state = {}) {
  const platforms = cfg.platforms.filter((p) => p.enabled);
  const methods = cfg.methods.filter((m) => m.enabled);
  const offer = state.platform && state.direction ? await pricing.getOffer(cfg, state.platform, state.direction) : null;
  const p = platformOf(cfg, state.platform);
  const c = offer?.commission;

  const lines = [
    line('💠', 'Co wymieniasz', p ? p.name : null),
    line('🔁', 'Kierunek', state.direction ? DIR[state.direction].short : null),
    line('💳', 'Metoda płatności', methodOf(cfg, state.pay)?.name),
    line('🎯', 'Otrzymasz na', methodOf(cfg, state.recv)?.name),
  ];
  const info = [];
  if (state.platform && state.direction) {
    if (!offer) info.push(quote('⚠️', 'Ta platforma nie obsługuje obecnie tego kierunku wymiany. Wybierz inny.'));
    else {
      const hh = pricing.happyHourPercent(cfg, state.platform);
      info.push(
        line('💱', 'Kurs', pricing.rateLine(offer)),
        line('📉', 'Prowizja', `${hh ?? c.percent}%${c.fixed ? ` + ${money(c.fixed, offer.give)}` : ''}${hh !== null ? ' • Happy Hour ❄️' : ''}`),
        c.minAmount ? line('⬇️', 'Minimum', money(c.minAmount, offer.give)) : null,
        c.maxAmount ? line('⬆️', 'Maksimum', money(c.maxAmount, offer.give)) : null,
        c.conditions ? quote('📝', clean(c.conditions)) : null,
      );
    }
  }
  const ready = !!(offer && state.pay && state.recv);
  return {
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        section: 'NOWA WYMIANA',
        description: 'Wybierz opcje z listy poniżej, a potem kliknij **Dalej**, aby podać kwotę.',
        blocks: [lines, info],
      }),
    ],
    components: [
      row(select('ex:sel:platform', '💠 Co chcesz wymienić?', platforms.map((x) => ({ label: x.name, value: x.key, emoji: x.emoji, description: `Waluta: ${x.currency}`, default: state.platform === x.key })))),
      row(
        select(
          'ex:sel:direction',
          '🔁 Kierunek wymiany',
          Object.entries(DIR).map(([k, d]) => ({ label: d.label, value: k, emoji: d.emoji, default: state.direction === k })),
        ),
      ),
      row(select('ex:sel:pay', '💳 Jaką metodą płacisz?', methods.map((m) => ({ label: m.name, value: m.key, emoji: m.emoji, default: state.pay === m.key })))),
      row(select('ex:sel:recv', '🎯 Na jaką metodę chcesz otrzymać środki?', methods.map((m) => ({ label: m.name, value: m.key, emoji: m.emoji, default: state.recv === m.key })))),
      row(btn('ex:next', 'Dalej – podaj kwotę', '➡️', 'success', !ready), btn('ex:abort', 'Anuluj', '✖️', 'secondary')),
    ],
  };
}

async function assertCanStart(guild, cfg, userId) {
  await assertNotBlacklisted(guild.id, userId);
  if (!cfg.platforms.some((p) => p.enabled)) throw new UserError('Administracja nie dodała jeszcze żadnej platformy wymiany. Spróbuj później.');
  if (!cfg.methods.some((m) => m.enabled)) throw new UserError('Administracja nie dodała jeszcze metod płatności. Spróbuj później.');
  const open = await Exchange.find({ guildId: guild.id, userId, status: { $in: OPEN } }).select('number channelId').lean();
  const max = cfg.settings?.maxOpenExchanges ?? 2;
  if (open.length >= max) {
    throw new UserError(`Masz już ${open.length} otwarte wymiany (limit: ${max}): ${open.map((e) => (e.channelId ? `<#${e.channelId}>` : num(e.number))).join(', ')}`);
  }
}

function amountModal(cfg, state, offer) {
  const c = offer.commission;
  const limits = [c.minAmount ? `min ${money(c.minAmount, offer.give)}` : null, c.maxAmount ? `max ${money(c.maxAmount, offer.give)}` : null].filter(Boolean).join(' • ');
  return modal(`ex:form:${state.platform}:${state.direction}:${state.pay}:${state.recv}`, `💱 Wymiana – ${offer.platform.name}`, [
    { id: 'amount', label: `Jaką kwotę chcesz wymienić? (${offer.give})`, placeholder: `np. 100${limits ? ` • ${limits}` : ''}`, max: 20 },
    { id: 'origin', label: 'Z jakiego serwera / platformy są środki?', placeholder: 'np. nazwa serwera, konto, portfel', max: 100 },
    { id: 'code', label: 'Kod rabatowy (opcjonalnie)', placeholder: 'np. ZIMA10', required: false, max: 20 },
  ]);
}

// ───────────── wygląd wymiany ─────────────
function detailLines(cfg, ex) {
  return [
    line('👤', 'Klient', `<@${ex.userId}>`, { code: false }),
    line('🆔', 'ID', ex.userId),
    line('💠', 'Wymiana', `${ex.platformName} • ${DIR[ex.direction].short}`),
    line('💸', 'Kwota', money(ex.amount, ex.currency)),
    line('💱', 'Kurs', `1 ${ex.currency} = ${String(ex.rate).replace('.', ',')} ${ex.receiveCurrency}`),
    line('📉', 'Prowizja', `${ex.commissionPercent}%${ex.commissionFixed ? ` + ${money(ex.commissionFixed, ex.currency)}` : ''} (${money(ex.commissionAmount, ex.currency)})${ex.happyHour ? ' • Happy Hour' : ''}`),
    ex.discountCode ? line('🎁', 'Zniżka', `${ex.discountCode} (−${money(ex.discountAmount, ex.currency)})`) : null,
    line('💰', 'Do otrzymania', money(ex.receiveAmount, ex.receiveCurrency)),
    line('💳', 'Metoda płatności', methodOf(cfg, ex.payMethod)?.name || ex.payMethod),
    line('🎯', 'Wypłata na', methodOf(cfg, ex.receiveMethod)?.name || ex.receiveMethod),
    line('📍', 'Platforma', ex.origin || null),
  ];
}

function statusLines(ex) {
  const s = STATUS[ex.status];
  return [
    line('📊', 'Status', `${s.emoji} ${s.label}`),
    line('🙋', 'Obsługuje', ex.assignedTo ? `<@${ex.assignedTo}>` : null, { code: !ex.assignedTo }),
    ex.clientConfirmedAt ? line('📨', 'Klient potwierdził odbiór', ts(ex.clientConfirmedAt, 'R'), { code: false }) : null,
    line('📅', 'Utworzono', ts(ex.createdAt), { code: false }),
    ex.completedAt ? line('✅', 'Zrealizowano', `${ts(ex.completedAt)} przez <@${ex.completedBy}>`, { code: false }) : null,
    ex.cancelReason ? line('❌', 'Powód anulowania', ex.cancelReason) : null,
  ];
}

function components(ex) {
  const id = ex._id.toString();
  switch (ex.status) {
    case 'pending':
      return [row(btn(`ex:claim:${id}`, 'Przejmij', '📋', 'primary'), btn(`ex:data:${id}`, 'Dane klienta', '📝'), btn(`ex:cancel:${id}`, 'Anuluj', '❌', 'danger'))];
    case 'in_progress':
      return [
        row(
          btn(`ex:await:${id}`, 'Wysłano – czekam na potwierdzenie', '📨', 'primary'),
          btn(`ex:complete:${id}`, 'Zrealizuj', '✅', 'success'),
          btn(`ex:data:${id}`, 'Dane klienta', '📝'),
          btn(`ex:cancel:${id}`, 'Anuluj', '❌', 'danger'),
        ),
      ];
    case 'awaiting_confirmation':
      return [
        row(
          btn(`ex:clientok:${id}`, 'Otrzymałem środki', '🙌', 'primary', !!ex.clientConfirmedAt),
          btn(`ex:complete:${id}`, 'Zrealizuj', '✅', 'success'),
          btn(`ex:data:${id}`, 'Dane klienta', '📝'),
          btn(`ex:cancel:${id}`, 'Anuluj', '❌', 'danger'),
        ),
      ];
    default:
      return [row(btn(`ex:close:${id}`, 'Zamknij kanał', '🔒', 'danger'), btn(`ex:transcript:${id}`, 'Transkrypt', '📄'))];
  }
}

function render(cfg, ex) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '💱',
        section: `SZCZEGÓŁY WYMIANY ${num(ex.number)}`,
        color: STATUS[ex.status].color,
        blocks: [detailLines(cfg, ex), statusLines(ex)],
      }),
    ],
    components: components(ex),
  };
}

function renderStaff(cfg, ex) {
  const s = STATUS[ex.status];
  const comps = [];
  const buttons = [];
  if (ex.channelId) buttons.push(btn(channelUrl(ex.guildId, ex.channelId), 'Przejdź do wymiany', '↗️', 'link'));
  if (ex.status === 'pending') buttons.push(btn(`ex:claim:${ex._id}`, 'Przejmij', '📋', 'primary'));
  if (buttons.length) comps.push(row(buttons));
  return {
    embeds: [
      embed(cfg, {
        emoji: '📥',
        section: `ZGŁOSZENIE WYMIANY ${num(ex.number)}`,
        color: s.color,
        lines: [
          line('👤', 'Klient', `<@${ex.userId}>`, { code: false }),
          line('💠', 'Wymiana', `${ex.platformName} • ${DIR[ex.direction].short}`),
          line('💸', 'Kwota', money(ex.amount, ex.currency)),
          line('💰', 'Do wypłaty', money(ex.receiveAmount, ex.receiveCurrency)),
          line('📊', 'Status', `${s.emoji} ${s.label}`),
          line('🙋', 'Obsługuje', ex.assignedTo ? `<@${ex.assignedTo}>` : null, { code: !ex.assignedTo }),
        ],
      }),
    ],
    components: comps,
    allowedMentions: { parse: [] },
  };
}

async function refreshMessages(guild, cfg, ex) {
  const ch = ex.channelId && guild.channels.cache.get(ex.channelId);
  if (ch && ex.messageId) {
    const msg = await ch.messages.fetch(ex.messageId).catch(() => null);
    await msg?.edit(render(cfg, ex)).catch((e) => console.error('Wymiana (edycja):', e.message));
  }
  const q = getChannel(guild, cfg, 'staffQueue');
  if (q && ex.staffMessageId) {
    const msg = await q.messages.fetch(ex.staffMessageId).catch(() => null);
    await msg?.edit(renderStaff(cfg, ex)).catch(() => {});
  }
}

// ───────────── tworzenie ─────────────
/** Walidacja i wyliczenie (bez zapisu) – błędy pokazujemy, zanim formularz zniknie. */
async function prepare(guild, cfg, userId, { platform, direction, pay, recv, amountRaw, origin, code }) {
  await assertCanStart(guild, cfg, userId);
  if (!methodOf(cfg, pay)?.enabled || !methodOf(cfg, recv)?.enabled) throw new UserError('Wybrana metoda płatności jest już niedostępna. Zacznij od nowa.');
  const offer = await pricing.getOffer(cfg, platform, direction);
  if (!offer) throw new UserError('Ta platforma lub kierunek wymiany jest już niedostępny. Zacznij od nowa.');
  const amount = parseAmount(amountRaw);
  if (!amount) throw new UserError('Podaj poprawną kwotę, np. `100` albo `99,50`.');
  const originText = clean(origin).slice(0, 100);
  if (originText.length < 2) throw new UserError('Napisz, z jakiego serwera / platformy pochodzą środki.');
  const discount = code ? await discounts.findUsable(guild.id, code, userId, platform) : null;
  const calc = pricing.calculate(cfg, offer, amount, discount);
  if (calc.receiveAmount <= 0) throw new UserError('Po odjęciu prowizji kwota do otrzymania wynosi 0. Podaj wyższą kwotę.');
  return { platform, direction, pay, recv, offer, amount, originText, discount, calc };
}

async function create(interaction, cfg, prepared) {
  const guild = interaction.guild;
  const userId = interaction.user.id;
  const { platform, direction, pay, recv, offer, amount, originText, discount, calc } = prepared;

  // zapis w bazie (numer + wymiana + rezerwacja kodu) w jednej transakcji
  const ex = await withTransaction(async (session) => {
    const number = await nextNumber(guild.id, 'exchange', session);
    const [doc] = await Exchange.create(
      [
        {
          guildId: guild.id,
          number,
          userId,
          platform,
          platformName: offer.platform.name,
          direction,
          origin: originText,
          payMethod: pay,
          receiveMethod: recv,
          amount,
          currency: offer.give,
          receiveCurrency: offer.get,
          rate: offer.rate,
          commissionPercent: calc.effectivePercent,
          commissionFixed: calc.fixed,
          commissionAmount: calc.commissionAmount,
          happyHour: calc.happyHour,
          discountCode: discount?.code || null,
          discountAmount: calc.discountAmount,
          receiveAmount: calc.receiveAmount,
          volume: calc.volume,
          history: [{ status: 'pending', action: 'created', by: userId }],
        },
      ],
      { session },
    );
    if (discount) await discounts.reserve(discount, userId, doc, calc.discountAmount, session);
    return doc;
  });

  // prywatny kanał
  let channel;
  try {
    channel = await createPrivateChannel(guild, {
      name: `💱・${String(ex.number).padStart(4, '0')}-${slug(interaction.user.username, 16)}`,
      parentKey: 'catExchanges',
      cfg,
      topic: `💱 Wymiana ${num(ex.number)} ︲ ${interaction.user.tag} (${userId})`,
      userIds: [userId],
      roleIds: staffRoleIds(cfg, 'exchange'),
    });
  } catch (e) {
    await Exchange.updateOne({ _id: ex._id }, { $set: { status: 'cancelled', cancelReason: 'Nie udało się utworzyć kanału' }, $push: { history: { status: 'cancelled', action: 'channel_failed', by: 'system' } } });
    if (ex.discountCode) await discounts.release(guild.id, ex.discountCode, ex._id);
    throw e;
  }

  ex.channelId = channel.id;
  const msg = await channel.send(render(cfg, ex));
  const staffMsg = await sendTo(guild, cfg, 'staffQueue', renderStaff(cfg, ex));
  await Exchange.updateOne({ _id: ex._id }, { $set: { channelId: channel.id, messageId: msg.id, staffMessageId: staffMsg?.id || null } });

  const pings = [`<@${userId}>`, ...staffRoleIds(cfg, 'exchange').map((r) => `<@&${r}>`)].join(' ');
  channel
    .send({ content: `${pings}\n> 👋 Obsługa zaraz przejmie zgłoszenie. Nie wysyłaj środków, dopóki pracownik nie potwierdzi szczegółów.` })
    .catch(() => {});
  await audit(guild, userId, `Nowa wymiana ${num(ex.number)}`, `${offer.platform.name} • ${money(amount, offer.give)} → ${money(calc.receiveAmount, offer.get)}`, {
    target: `<#${channel.id}>`,
  });
  return { ex, channel };
}

// ───────────── zmiany statusu ─────────────
async function load(id) {
  if (!/^[a-f0-9]{24}$/.test(id)) throw new UserError('Nieprawidłowe zgłoszenie.');
  const ex = await Exchange.findById(id);
  if (!ex) throw new UserError('Nie znaleziono tej wymiany.');
  return ex;
}

/** Warunkowa zmiana statusu – zwraca null, jeśli ktoś zmienił ją wcześniej. */
async function transition(id, from, to, by, set = {}, note = '') {
  return Exchange.findOneAndUpdate(
    { _id: id, status: { $in: from } },
    { $set: { status: to, ...set }, $push: { history: { status: to, action: 'status', by, note } } },
    { returnDocument: 'after' },
  );
}

async function claim(guild, cfg, id, staffId) {
  const ex = await transition(id, ['pending'], 'in_progress', staffId, { assignedTo: staffId });
  if (!ex) throw new UserError('Ta wymiana została już przejęta albo zamknięta.');
  await refreshMessages(guild, cfg, ex);
  await audit(guild, staffId, `Przejęto wymianę ${num(ex.number)}`, '', { target: `<#${ex.channelId}>` });
  return ex;
}

async function markAwaiting(guild, cfg, id, staffId) {
  const ex = await transition(id, ['in_progress'], 'awaiting_confirmation', staffId);
  if (!ex) throw new UserError('Status tej wymiany już się zmienił.');
  await refreshMessages(guild, cfg, ex);
  const ch = guild.channels.cache.get(ex.channelId);
  ch?.send({ content: `<@${ex.userId}>\n> 📨 Obsługa wysłała środki. Sprawdź je i kliknij **Otrzymałem środki** w wiadomości wymiany.` }).catch(() => {});
  await audit(guild, staffId, `Wymiana ${num(ex.number)}: oczekuje na potwierdzenie`);
  return ex;
}

async function clientConfirm(guild, cfg, id, userId) {
  const ex = await Exchange.findOneAndUpdate(
    { _id: id, userId, status: 'awaiting_confirmation', clientConfirmedAt: null },
    { $set: { clientConfirmedAt: new Date() }, $push: { history: { status: 'awaiting_confirmation', action: 'client_confirmed', by: userId } } },
    { returnDocument: 'after' },
  );
  if (!ex) throw new UserError('Nie możesz teraz potwierdzić tej wymiany.');
  await refreshMessages(guild, cfg, ex);
  const ch = guild.channels.cache.get(ex.channelId);
  ch?.send({ content: `${ex.assignedTo ? `<@${ex.assignedTo}>` : ''}\n> 🙌 Klient potwierdził otrzymanie środków. Pracownik może zakończyć wymianę.` }).catch(() => {});
  return ex;
}

/**
 * Realizacja wymiany – wyłącznie przez pracownika. W jednej transakcji:
 * status (warunkowo), wpis w księdze (unikalny klucz), statystyki klienta, kod rabatowy.
 */
async function complete(guild, cfg, id, staffId) {
  const ex = await withTransaction(async (session) => {
    const doc = await Exchange.findOneAndUpdate(
      { _id: id, status: { $in: ['in_progress', 'awaiting_confirmation'] } },
      {
        $set: { status: 'completed', completedAt: new Date(), completedBy: staffId, lcStatus: 'requested' },
        $push: { history: { status: 'completed', action: 'status', by: staffId } },
      },
      { returnDocument: 'after', session },
    );
    if (!doc) return null;
    await Transaction.create(
      [{ guildId: doc.guildId, key: `exchange:${doc._id}:completed`, type: 'exchange_completed', refId: doc._id.toString(), userId: doc.userId, amount: doc.volume, currency: baseCurrency, by: staffId }],
      { session },
    );
    await User.updateOne({ guildId: doc.guildId, userId: doc.userId }, { $inc: { exchangesCount: 1, volume: doc.volume } }, { upsert: true, session });
    if (doc.discountCode) {
      await discounts.markUsed(doc.guildId, doc.discountCode, doc._id, session);
      await Transaction.create(
        [{ guildId: doc.guildId, key: `discount:${doc._id}`, type: 'discount_used', refId: doc._id.toString(), userId: doc.userId, amount: doc.discountAmount, currency: doc.currency, by: staffId }],
        { session },
      );
    }
    return doc;
  }).catch((e) => {
    if (e?.code === 11000) return null; // już zaksięgowana
    throw e;
  });
  if (!ex) throw new UserError('Ta wymiana została już zrealizowana albo anulowana.');

  await refreshMessages(guild, cfg, ex);
  await syncRank(guild, cfg, ex.userId).catch((e) => console.error('Ranga:', e.message));
  await publishFeed(guild, cfg, ex);
  await requestLegitCheck(guild, cfg, ex);
  require('./tasks')
    .addProgress(guild, 'exchanges', ex.userId, 1)
    .catch((e) => console.error('Zadania:', e.message));
  await audit(guild, staffId, `Zrealizowano wymianę ${num(ex.number)}`, `${money(ex.amount, ex.currency)} → ${money(ex.receiveAmount, ex.receiveCurrency)}`, {
    target: `<@${ex.userId}>`,
    color: theme.colors.success,
  });
  return ex;
}

async function cancel(guild, cfg, id, actorId, reason, { staff }) {
  const filter = staff ? { _id: id, status: { $in: OPEN } } : { _id: id, userId: actorId, status: 'pending' };
  const ex = await Exchange.findOneAndUpdate(
    filter,
    { $set: { status: 'cancelled', cancelReason: reason }, $push: { history: { status: 'cancelled', action: 'status', by: actorId, note: reason } } },
    { returnDocument: 'after' },
  );
  if (!ex) throw new UserError(staff ? 'Tej wymiany nie można już anulować.' : 'Możesz anulować tylko wymianę, której nikt jeszcze nie przejął.');
  if (ex.discountCode) await discounts.release(guild.id, ex.discountCode, ex._id);
  await refreshMessages(guild, cfg, ex);
  await audit(guild, actorId, `Anulowano wymianę ${num(ex.number)}`, reason, { target: `<@${ex.userId}>`, color: theme.colors.danger });
  return ex;
}

async function close(guild, cfg, ex, actorId, channel) {
  const updated = await Exchange.findOneAndUpdate({ _id: ex._id, closedAt: null, status: { $in: ['completed', 'cancelled'] } }, { $set: { closedAt: new Date() } }, { returnDocument: 'after' });
  if (!updated) throw new UserError('Ten kanał jest już zamykany.');
  await archiveAndDelete({
    guild,
    cfg,
    channel,
    title: `Wymiana ${num(ex.number)}`,
    info: [
      ['Klient', guild.members.cache.get(ex.userId)?.displayName || ex.userId],
      ['Status', STATUS[ex.status].label],
      ['Kwota', money(ex.amount, ex.currency)],
    ],
    dmUserIds: [ex.userId],
    actorId,
  });
}

// ───────────── po realizacji ─────────────
async function publishFeed(guild, cfg, ex) {
  const minutes = Math.max(1, Math.round((ex.completedAt - ex.createdAt) / 60000));
  const msg = await sendTo(guild, cfg, 'exchangesFeed', {
    embeds: [
      embed(cfg, {
        emoji: '💰',
        section: 'WYMIANA ZREALIZOWANA',
        color: theme.colors.success,
        lines: [
          line('🔢', 'Numer', num(ex.number)),
          line('💠', 'Platforma', `${ex.platformName} • ${DIR[ex.direction].short}`),
          line('💸', 'Kwota', money(ex.amount, ex.currency)),
          line('💰', 'Wypłacono', money(ex.receiveAmount, ex.receiveCurrency)),
          line('⏱️', 'Czas realizacji', minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`),
        ],
        footer: `${cfg.branding.footer} ︲ dziękujemy za zaufanie!`,
      }),
    ],
  });
  if (msg) await Exchange.updateOne({ _id: ex._id }, { $set: { feedMessageId: msg.id } });
}

async function requestLegitCheck(guild, cfg, ex) {
  const payload = {
    embeds: [
      embed(cfg, {
        emoji: '✅',
        section: 'LEGIT CHECK',
        description: `Twoja wymiana **${num(ex.number)}** została zrealizowana! 🎉\nPomóż innym klientom i wystaw nam **legit check** – zajmie to kilka sekund.`,
        lines: [line('💠', 'Wymiana', `${ex.platformName} • ${money(ex.amount, ex.currency)}`), line('💰', 'Otrzymałeś', money(ex.receiveAmount, ex.receiveCurrency))],
      }),
    ],
    components: [row(btn(`lc:give:${ex._id}`, 'Wystaw legit check', '✅', 'success'), btn(`lc:skip:${ex._id}`, 'Pomiń', '⏭️', 'secondary'))],
  };
  const user = await guild.client.users.fetch(ex.userId).catch(() => null);
  const sent = await user?.send(payload).catch(() => null);
  if (!sent) {
    const ch = guild.channels.cache.get(ex.channelId);
    await ch?.send({ content: `<@${ex.userId}>`, ...payload }).catch(() => {});
  }
}

module.exports = {
  OPEN,
  buildPanel,
  renderStart,
  assertCanStart,
  amountModal,
  render,
  renderStaff,
  refreshMessages,
  prepare,
  create,
  load,
  claim,
  markAwaiting,
  clientConfirm,
  complete,
  cancel,
  close,
  detailLines,
  channelUrl,
};
