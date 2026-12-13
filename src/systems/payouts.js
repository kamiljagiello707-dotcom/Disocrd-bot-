// 💰 Wypłaty: oczekuje → zatwierdzona → zrealizowana / odrzucona. Każdy krok z historią i pracownikiem.
const { Payout, Transaction } = require('../models');
const { nextNumber } = require('../database/counter');
const { withTransaction } = require('../database/transaction');
const { embed, line, theme } = require('../utils/embeds');
const { btn, row, modal, sendTo, getChannel } = require('../utils/discord');
const { money, num, ts, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { baseCurrency } = require('../config/bot');

const STATUS = theme.payoutStatus;
const SOURCES = { manual: 'Ręczna', event: 'Nagroda z eventu', task: 'Nagroda za zadanie' };

async function buildPanel(guild, cfg) {
  const counts = Object.fromEntries((await Payout.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: '$status', n: { $sum: 1 } } }])).map((x) => [x._id, x.n]));
  return {
    embeds: [
      embed(cfg, {
        emoji: '💰',
        section: 'WYPŁATY',
        color: theme.colors.gold,
        description: 'Panel wypłat dla uprawnionej obsługi. Każda zmiana statusu jest zapisywana z nazwiskiem pracownika.',
        lines: Object.entries(STATUS).map(([k, s]) => `> ${s.emoji} ︲ **${s.label}:** \`${counts[k] || 0}\``),
      }),
    ],
    components: [row(btn('po:new', 'Nowa wypłata', '➕', 'success'), btn('po:list', 'Do realizacji', '📋', 'secondary'))],
  };
}

function newModal() {
  return modal('po:form', '💰 Nowa wypłata', [
    { id: 'user', type: 'user', label: 'Odbiorca' },
    { id: 'amount', label: `Kwota (${baseCurrency})`, max: 20, placeholder: 'np. 50' },
    { id: 'method', label: 'Metoda wypłaty', max: 60, placeholder: 'np. BLIK' },
    { id: 'reason', label: 'Tytuł / powód', max: 200, placeholder: 'np. nagroda za event' },
  ]);
}

function render(cfg, p) {
  const s = STATUS[p.status];
  const id = p._id.toString();
  const buttons = [];
  if (p.status === 'pending') buttons.push(btn(`po:approve:${id}`, 'Zatwierdź', '☑️', 'primary'), btn(`po:reject:${id}`, 'Odrzuć', '❌', 'danger'));
  if (p.status === 'approved') buttons.push(btn(`po:done:${id}`, 'Zrealizowana', '💸', 'success'), btn(`po:reject:${id}`, 'Odrzuć', '❌', 'danger'));
  buttons.push(btn(`po:history:${id}`, 'Historia', '📜'));
  return {
    embeds: [
      embed(cfg, {
        emoji: '💰',
        section: `WYPŁATA ${num(p.number)}`,
        color: s.color,
        lines: [
          line('👤', 'Odbiorca', `<@${p.userId}>`, { code: false }),
          line('💸', 'Kwota', money(p.amount, p.currency)),
          line('💳', 'Metoda', p.method || null),
          line('📝', 'Tytuł', p.reason),
          line('🏷️', 'Źródło', SOURCES[p.source]),
          line('📊', 'Status', `${s.emoji} ${s.label}`),
          line('🛡️', 'Utworzył', p.createdBy === 'system' ? 'System' : `<@${p.createdBy}>`, { code: p.createdBy === 'system' }),
          line('📅', 'Data', ts(p.createdAt), { code: false }),
        ],
      }),
    ],
    components: [row(buttons)],
    allowedMentions: { parse: [] },
  };
}

/** Tworzy wypłatę. sourceRef chroni przed zdublowaniem nagrody (np. ten sam event dwa razy). */
async function create(guild, cfg, { userId, amount, method = '', reason, source = 'manual', sourceRef = null, createdBy }) {
  if (!amount || amount <= 0) throw new UserError('Kwota wypłaty musi być większa od zera.');
  const number = await nextNumber(guild.id, 'payout');
  let p;
  try {
    p = await Payout.create({
      guildId: guild.id,
      number,
      userId,
      amount,
      currency: baseCurrency,
      method: clean(method).slice(0, 60),
      reason: clean(reason).slice(0, 200),
      source,
      sourceRef,
      createdBy,
      history: [{ status: 'pending', by: createdBy, note: 'Utworzono' }],
    });
  } catch (e) {
    if (e?.code === 11000) return null; // ta nagroda ma już wypłatę
    throw e;
  }
  const msg = await sendTo(guild, cfg, 'payouts', render(cfg, p));
  if (msg) await Payout.updateOne({ _id: p._id }, { $set: { channelId: msg.channelId, messageId: msg.id } });
  await audit(guild, createdBy, `Nowa wypłata ${num(number)}`, `${money(amount)} – ${p.reason}`, { target: `<@${userId}>` });
  require('./panels')
    .refresh(guild, 'wyplaty')
    .catch(() => {});
  return p;
}

async function load(id, guildId) {
  if (!/^[a-f0-9]{24}$/.test(id || '')) throw new UserError('Nieprawidłowa wypłata.');
  const p = await Payout.findOne({ _id: id, guildId });
  if (!p) throw new UserError('Nie znaleziono wypłaty.');
  return p;
}

async function refreshMessage(guild, cfg, p) {
  const ch = guild.channels.cache.get(p.channelId) || getChannel(guild, cfg, 'payouts');
  const msg = p.messageId && (await ch?.messages.fetch(p.messageId).catch(() => null));
  await msg?.edit(render(cfg, p)).catch(() => {});
}

async function notifyUser(guild, cfg, p, text) {
  const user = await guild.client.users.fetch(p.userId).catch(() => null);
  await user?.send({ embeds: [embed(cfg, { emoji: '💰', section: `WYPŁATA ${num(p.number)}`, description: text, lines: [line('💸', 'Kwota', money(p.amount, p.currency)), line('📝', 'Tytuł', p.reason)] })] }).catch(() => {});
}

/** Zmiana statusu z warunkiem (nie da się zrealizować tej samej wypłaty dwa razy). */
async function transition(guild, cfg, id, from, to, actorId, note = '') {
  const p = await withTransaction(async (session) => {
    const doc = await Payout.findOneAndUpdate(
      { _id: id, guildId: guild.id, status: { $in: from } },
      { $set: { status: to }, $push: { history: { status: to, by: actorId, note } } },
      { returnDocument: 'after', session },
    );
    if (doc && to === 'completed') {
      await Transaction.create(
        [{ guildId: guild.id, key: `payout:${doc._id}:completed`, type: 'payout_completed', refId: doc._id.toString(), userId: doc.userId, amount: doc.amount, currency: doc.currency, by: actorId }],
        { session },
      );
    }
    return doc;
  }).catch((e) => {
    if (e?.code === 11000) return null;
    throw e;
  });
  if (!p) throw new UserError('Status tej wypłaty już się zmienił.');
  await refreshMessage(guild, cfg, p);
  const texts = {
    approved: 'Twoja wypłata została **zatwierdzona** i czeka na realizację.',
    completed: 'Twoja wypłata została **zrealizowana**! 🎉',
    rejected: `Twoja wypłata została **odrzucona**.${note ? `\n> 📝 ${note}` : ''}`,
  };
  await notifyUser(guild, cfg, p, texts[to]);
  await audit(guild, actorId, `Wypłata ${num(p.number)}: ${STATUS[to].label}`, note, { target: `<@${p.userId}>`, color: STATUS[to].color });
  require('./panels')
    .refresh(guild, 'wyplaty')
    .catch(() => {});
  return p;
}

function historyEmbed(cfg, p) {
  return embed(cfg, {
    emoji: '📜',
    section: `HISTORIA WYPŁATY ${num(p.number)}`,
    lines: p.history.map((h) => `> ${ts(h.at)} ︲ ${STATUS[h.status]?.emoji || '•'} ${STATUS[h.status]?.label || h.status} ︲ ${h.by === 'system' ? '`System`' : `<@${h.by}>`}${h.note ? ` – *${h.note}*` : ''}`),
  });
}

async function listOpen(guild, cfg) {
  const list = await Payout.find({ guildId: guild.id, status: { $in: ['pending', 'approved'] } }).sort({ createdAt: 1 }).limit(20).lean();
  return embed(cfg, {
    emoji: '📋',
    section: 'WYPŁATY DO REALIZACJI',
    description: list.length ? null : 'Brak wypłat do realizacji. ✅',
    lines: list.map((p) => `> ${STATUS[p.status].emoji} **${num(p.number)}** ︲ <@${p.userId}> ︲ \`${money(p.amount, p.currency)}\` ︲ ${p.reason}${p.messageId && p.channelId ? ` ︲ [link](https://discord.com/channels/${guild.id}/${p.channelId}/${p.messageId})` : ''}`),
  });
}

module.exports = { buildPanel, newModal, render, create, load, transition, historyEmbed, listOpen };
