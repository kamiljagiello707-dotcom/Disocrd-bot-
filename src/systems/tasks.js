// 🎅 Zadania społeczności: zaproszenia, aktywność, wymiany, zadania ręczne
const { Task, TaskProgress, User } = require('../models');
const { nextNumber } = require('../database/counter');
const { embed, line, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row, sendTo } = require('../utils/discord');
const { money, num, ts, bar, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { baseCurrency } = require('../config/bot');

const TYPES = {
  invites: { label: 'Zaproś nowych członków', emoji: '📩', unit: 'zaproszeń' },
  messages: { label: 'Aktywność na czacie', emoji: '💬', unit: 'wiadomości' },
  exchanges: { label: 'Wykonaj wymiany', emoji: '💱', unit: 'wymian' },
  manual: { label: 'Zadanie specjalne', emoji: '⭐', unit: 'pkt' },
};

const refreshPanels = (guild) =>
  require('./panels')
    .refresh(guild, 'zadania', 'kalendarz')
    .catch(() => {});

function rewardText(t) {
  return [t.reward, t.rewardPoints ? `${t.rewardPoints} pkt polowania` : null, t.rewardAmount ? money(t.rewardAmount, baseCurrency) : null].filter(Boolean).join(' + ') || 'Satysfakcja ❄️';
}

async function buildPanel(guild, cfg) {
  const list = await Task.find({ guildId: guild.id, status: 'active' }).sort({ createdAt: 1 }).limit(15).lean();
  return {
    embeds: [
      embed(cfg, {
        emoji: '🎅',
        section: 'ZADANIA',
        color: theme.colors.danger,
        banner: true,
        description: list.length ? 'Wykonuj zadania i zgarniaj nagrody! Postęp liczy się **automatycznie**.' : 'Brak aktywnych zadań. Wkrótce pojawią się nowe! ❄️',
        fields: list.map((t) => ({
          name: `${TYPES[t.type].emoji} ${num(t.number)} ${t.title}`,
          value: [
            t.description ? `> ${clean(t.description).slice(0, 200)}` : null,
            `> 🎯 **Cel:** \`${t.target} ${TYPES[t.type].unit}\` ︲ 🎁 **Nagroda:** \`${rewardText(t)}\``,
            `> ✅ **Ukończyło:** \`${t.completions}${t.maxCompletions ? `/${t.maxCompletions}` : ''}\`${t.endsAt ? ` ︲ ⏳ ${ts(t.endsAt, 'R')}` : ''}`,
          ]
            .filter(Boolean)
            .join('\n'),
        })),
      }),
    ],
    components: [row(btn('ts:progress', 'Mój postęp', '📊', 'primary'))],
  };
}

async function create(guild, cfg, input, actorId) {
  if (!TYPES[input.type]) throw new UserError('Nieznany typ zadania.');
  const number = await nextNumber(guild.id, 'task');
  const t = await Task.create({ guildId: guild.id, number, ...input, title: clean(input.title).slice(0, 80), description: clean(input.description).slice(0, 500), createdBy: actorId });
  await audit(guild, actorId, `Dodano zadanie ${num(number)}`, `${t.title} – cel ${t.target}`);
  await refreshPanels(guild);
  return t;
}

async function endTask(guild, number, actorId) {
  const t = await Task.findOneAndUpdate({ guildId: guild.id, number, status: 'active' }, { $set: { status: 'ended' } }, { returnDocument: 'after' });
  if (!t) throw new UserError('Nie ma aktywnego zadania o tym numerze.');
  await audit(guild, actorId, `Zakończono zadanie ${num(number)}`, t.title);
  await refreshPanels(guild);
  return t;
}

/** Zalicza nagrodę dokładnie raz (atomowe ustawienie rewarded). */
async function reward(guild, cfg, task, userId) {
  const prog = await TaskProgress.findOneAndUpdate({ taskId: task._id, userId, completedAt: { $ne: null }, rewarded: false }, { $set: { rewarded: true } }, { returnDocument: 'after' });
  if (!prog) return;
  const t = await Task.findOneAndUpdate(
    { _id: task._id, $or: [{ maxCompletions: 0 }, { $expr: { $lt: ['$completions', '$maxCompletions'] } }] },
    { $inc: { completions: 1 } },
    { returnDocument: 'after' },
  );
  if (!t) {
    await TaskProgress.updateOne({ _id: prog._id }, { $set: { rewarded: false, completedAt: null } });
    return;
  }
  if (t.maxCompletions && t.completions >= t.maxCompletions) await Task.updateOne({ _id: t._id, status: 'active' }, { $set: { status: 'ended' } });
  if (t.rewardPoints) await User.updateOne({ guildId: guild.id, userId }, { $inc: { huntPoints: t.rewardPoints } }, { upsert: true });
  if (t.rewardAmount) {
    await require('./payouts').create(guild, cfg, { userId, amount: t.rewardAmount, reason: `Zadanie: ${t.title}`, source: 'task', sourceRef: `task:${t._id}`, createdBy: 'system' });
  }
  await sendTo(guild, cfg, 'tasks', {
    content: `<@${userId}>`,
    embeds: [embed(cfg, { emoji: '🎅', section: 'ZADANIE UKOŃCZONE', color: theme.colors.success, description: `<@${userId}> ukończył zadanie **${t.title}**! 🎉`, lines: [line('🎁', 'Nagroda', rewardText(t))] })],
    allowedMentions: { users: [userId] },
  });
  await refreshPanels(guild);
}

/** Dodaje postęp we wszystkich aktywnych zadaniach danego typu. */
async function addProgress(guild, type, userId, amount = 1) {
  const now = new Date();
  const tasks = await Task.find({ guildId: guild.id, status: 'active', type, startsAt: { $lte: now }, $or: [{ endsAt: null }, { endsAt: { $gt: now } }] }).lean();
  if (!tasks.length) return;
  const { getConfig } = require('../database/guildConfig');
  const cfg = await getConfig(guild.id);
  for (const t of tasks) {
    const p = await TaskProgress.findOneAndUpdate(
      { taskId: t._id, userId, completedAt: null },
      { $inc: { value: amount }, $setOnInsert: { guildId: guild.id } },
      { upsert: true, returnDocument: 'after' },
    ).catch((e) => (e?.code === 11000 ? null : Promise.reject(e))); // już ukończone
    if (!p || p.value < t.target) continue;
    const done = await TaskProgress.findOneAndUpdate({ _id: p._id, completedAt: null }, { $set: { completedAt: new Date() } }, { returnDocument: 'after' });
    if (done) await reward(guild, cfg, t, userId);
  }
}

/** Zadania ręczne zalicza obsługa. */
async function complete(guild, cfg, number, userId, actorId) {
  const t = await Task.findOne({ guildId: guild.id, number, status: 'active' }).lean();
  if (!t) throw new UserError('Nie ma aktywnego zadania o tym numerze.');
  const p = await TaskProgress.findOneAndUpdate(
    { taskId: t._id, userId },
    { $setOnInsert: { guildId: guild.id }, $max: { value: t.target } },
    { upsert: true, returnDocument: 'after' },
  );
  if (p.completedAt) throw new UserError('Ta osoba ma już zaliczone to zadanie.');
  await TaskProgress.updateOne({ _id: p._id, completedAt: null }, { $set: { completedAt: new Date() } });
  await reward(guild, cfg, t, userId);
  await audit(guild, actorId, `Zaliczono zadanie ${num(number)}`, t.title, { target: `<@${userId}>` });
  return t;
}

async function progressView(guild, cfg, userId) {
  const tasks = await Task.find({ guildId: guild.id, status: 'active' }).sort({ createdAt: 1 }).limit(20).lean();
  const progress = await TaskProgress.find({ userId, taskId: { $in: tasks.map((t) => t._id) } }).lean();
  return {
    embeds: [
      embed(cfg, {
        emoji: '📊',
        section: 'MÓJ POSTĘP',
        description: tasks.length ? null : 'Brak aktywnych zadań.',
        lines: tasks.map((t) => {
          const p = progress.find((x) => x.taskId.equals(t._id));
          const v = Math.min(p?.value || 0, t.target);
          return p?.completedAt ? `> ✅ **${t.title}** ︲ ukończone!` : `> ${TYPES[t.type].emoji} **${t.title}**\n> ${bar(v, t.target)} \`${v}/${t.target}\``;
        }),
      }),
    ],
    flags: EPHEMERAL,
  };
}

/** Kończy zadania po terminie. */
async function tick(guild) {
  const res = await Task.updateMany({ guildId: guild.id, status: 'active', endsAt: { $ne: null, $lte: new Date() } }, { $set: { status: 'ended' } });
  if (res.modifiedCount) await refreshPanels(guild);
}

module.exports = { TYPES, buildPanel, create, endTask, addProgress, complete, progressView, tick, rewardText };
