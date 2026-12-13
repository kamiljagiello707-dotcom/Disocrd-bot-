// ✅ Legit checki: prośba po realizacji wymiany, jeden LC na jedną wymianę
const { LegitCheck, Exchange, User } = require('../models');
const { nextNumber } = require('../database/counter');
const { withTransaction } = require('../database/transaction');
const { embed, line, quote, theme } = require('../utils/embeds');
const { sendTo, getChannel } = require('../utils/discord');
const { money, num, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');

const DIR = theme.directions;

function lcEmbed(cfg, lc, ex) {
  return embed(cfg, {
    emoji: '✅',
    section: `LEGIT CHECK ${num(lc.number)}`,
    color: theme.colors.success,
    lines: [
      line('👤', 'Klient', `<@${lc.userId}>`, { code: false }),
      line('🔢', 'Wymiana', num(ex.number)),
      line('💠', 'Platforma', `${ex.platformName} • ${DIR[ex.direction].short}`),
      line('💸', 'Kwota', money(ex.amount, ex.currency)),
      lc.comment ? quote('💬', `*${lc.comment}*`) : null,
      line('🛡️', 'Status', `Zweryfikowany • powiązany z wymianą ${num(ex.number)}`),
    ],
  });
}

async function give(guild, cfg, exchangeId, userId, comment) {
  const ex = await Exchange.findById(exchangeId).lean();
  if (!ex || ex.userId !== userId) throw new UserError('To nie jest Twoja wymiana.');
  if (ex.status !== 'completed') throw new UserError('Legit check można wystawić tylko po zrealizowanej wymianie.');
  if (ex.lcStatus === 'done') throw new UserError('Legit check dla tej wymiany został już wystawiony.');

  const lc = await withTransaction(async (session) => {
    const upd = await Exchange.updateOne({ _id: ex._id, lcStatus: { $in: ['requested', 'skipped'] } }, { $set: { lcStatus: 'done' } }, { session });
    if (!upd.modifiedCount) return null;
    const number = await nextNumber(ex.guildId, 'legitcheck', session);
    const [doc] = await LegitCheck.create(
      [{ guildId: ex.guildId, number, exchangeId: ex._id, exchangeNumber: ex.number, userId, comment: clean(comment).slice(0, 500) }],
      { session },
    );
    await User.updateOne({ guildId: ex.guildId, userId }, { $inc: { legitChecksCount: 1 } }, { upsert: true, session });
    return doc;
  }).catch((e) => {
    if (e?.code === 11000) return null;
    throw e;
  });
  if (!lc) throw new UserError('Legit check dla tej wymiany został już wystawiony.');

  const msg = await sendTo(guild, cfg, 'legitChecks', { embeds: [lcEmbed(cfg, lc, ex)], allowedMentions: { users: [userId] } });
  if (msg) {
    await LegitCheck.updateOne({ _id: lc._id }, { $set: { messageId: msg.id } });
    msg.react('✅').catch(() => {});
  }
  return lc;
}

async function skip(exchangeId, userId) {
  const res = await Exchange.updateOne({ _id: exchangeId, userId, lcStatus: 'requested' }, { $set: { lcStatus: 'skipped' } });
  return res.modifiedCount > 0;
}

/** Usunięcie LC przez administrację (np. fałszywy) – zachowujemy wpis ze statusem removed. */
async function removeLc(guild, cfg, number, actorId) {
  const lc = await LegitCheck.findOneAndUpdate({ guildId: guild.id, number, status: 'verified' }, { $set: { status: 'removed', removedBy: actorId } }, { returnDocument: 'after' });
  if (!lc) throw new UserError('Nie znaleziono aktywnego legit checka o tym numerze.');
  await User.updateOne({ guildId: guild.id, userId: lc.userId, legitChecksCount: { $gt: 0 } }, { $inc: { legitChecksCount: -1 } });
  const ch = getChannel(guild, cfg, 'legitChecks');
  const msg = lc.messageId && (await ch?.messages.fetch(lc.messageId).catch(() => null));
  await msg?.delete().catch(() => {});
  await audit(guild, actorId, `Usunięto legit check ${num(lc.number)}`, '', { target: `<@${lc.userId}>`, color: theme.colors.danger });
  return lc;
}

module.exports = { give, skip, removeLc, lcEmbed };
