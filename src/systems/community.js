// 💬 Community: poziomy za aktywność, ochrona przed spamem, statystyki serwera
const crypto = require('crypto');
const { User, Exchange, LegitCheck, Review } = require('../models');
const { embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { getChannel } = require('../utils/discord');
const { money, bar, ts } = require('../utils/format');
const { isStaff } = require('../utils/permissions');
const { audit } = require('../utils/audit');
const { baseCurrency } = require('../config/bot');

// XP potrzebne do przejścia z poziomu L na L+1
const xpForLevel = (l) => 5 * l * l + 50 * l + 100;
function levelFromXp(xp) {
  let level = 0;
  let rest = xp;
  while (rest >= xpForLevel(level)) {
    rest -= xpForLevel(level);
    level++;
  }
  return { level, current: rest, needed: xpForLevel(level) };
}

/** Przyznaje XP (z cooldownem zapisanym w bazie). Zwraca nowy poziom przy awansie. */
async function grantXp(message, cfg) {
  const lv = cfg.settings?.levels;
  if (!lv?.enabled) return null;
  const now = new Date();
  const gain = crypto.randomInt(lv.xpMin, lv.xpMax + 1);
  const cutoff = new Date(now.getTime() - lv.cooldownSeconds * 1000);
  const user = await User.findOneAndUpdate(
    { guildId: message.guildId, userId: message.author.id, $or: [{ lastXpAt: null }, { lastXpAt: { $lte: cutoff } }] },
    { $inc: { xp: gain, messages: 1 }, $set: { lastXpAt: now } },
    { returnDocument: 'after' },
  ).catch(() => null);
  if (!user) {
    // cooldown – liczymy tylko wiadomość; brak dokumentu – pierwsza wiadomość też daje XP
    const res = await User.updateOne({ guildId: message.guildId, userId: message.author.id }, { $inc: { messages: 1 } }).catch(() => null);
    if (res?.matchedCount) return null;
    await User.create({ guildId: message.guildId, userId: message.author.id, xp: gain, messages: 1, lastXpAt: now }).catch(() => null);
    const { level } = levelFromXp(gain);
    if (level > 0) {
      await User.updateOne({ guildId: message.guildId, userId: message.author.id }, { $set: { level } }).catch(() => {});
      return level;
    }
    return null;
  }
  const { level } = levelFromXp(user.xp);
  if (level > user.level) {
    await User.updateOne({ _id: user._id }, { $set: { level } });
    return level;
  }
  return null;
}

async function announceLevel(message, cfg, level) {
  const target = getChannel(message.guild, cfg, 'chat') || message.channel;
  await target
    .send({
      embeds: [embed(cfg, { emoji: '⭐', section: 'NOWY POZIOM', color: theme.colors.gold, title: null, description: `> ⭐ ︲ <@${message.author.id}> wbija **poziom ${level}**! ❄️` })],
      allowedMentions: { parse: [] },
    })
    .catch(() => {});
}

// ───────────── anty-spam (pamięć ulotna – po restarcie liczniki od zera) ─────────────
const recent = new Map(); // guildId:userId → [timestamps]

async function antiSpam(message, cfg) {
  const as = cfg.settings?.antiSpam;
  if (!as?.enabled || !message.member || isStaff(message.member, cfg, 'any')) return false;
  const key = `${message.guildId}:${message.author.id}`;
  const now = Date.now();
  const list = (recent.get(key) || []).filter((t) => now - t < as.intervalSeconds * 1000);
  list.push(now);
  recent.set(key, list);
  const mentions = message.mentions.users.size + message.mentions.roles.size;
  const flood = list.length > as.maxMessages;
  const massMention = mentions >= as.maxMentions || message.mentions.everyone;
  if (!flood && !massMention) return false;
  recent.delete(key);
  await message.delete().catch(() => {});
  if (message.member.moderatable) await message.member.timeout(as.timeoutMinutes * 60000, flood ? 'Anty-spam: flood' : 'Anty-spam: masowe oznaczenia').catch(() => {});
  await message.channel
    .send({ content: `> 🛡️ ︲ <@${message.author.id}> dostał wyciszenie na **${as.timeoutMinutes} min** (${flood ? 'spam' : 'masowe oznaczenia'}).`, allowedMentions: { parse: [] } })
    .then((m) => setTimeout(() => m.delete().catch(() => {}), 10000))
    .catch(() => {});
  await audit(message.guild, 'system', `Anty-spam: ${flood ? 'flood' : 'masowe oznaczenia'}`, `#${message.channel.name}`, { target: `<@${message.author.id}>`, color: theme.colors.warning });
  return true;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of recent) if (!v.length || now - v[v.length - 1] > 60000) recent.delete(k);
}, 60000).unref();

async function levelView(guild, cfg, target) {
  const u = (await User.findOne({ guildId: guild.id, userId: target.id }).lean()) || { xp: 0, messages: 0 };
  const { level, current, needed } = levelFromXp(u.xp);
  const position = (await User.countDocuments({ guildId: guild.id, xp: { $gt: u.xp } })) + 1;
  return {
    embeds: [
      embed(cfg, {
        emoji: '⭐',
        section: 'POZIOM',
        thumbnail: target.displayAvatarURL({ size: 128 }),
        lines: [
          line('👤', 'Użytkownik', `<@${target.id}>`, { code: false }),
          line('⭐', 'Poziom', level),
          line('✨', 'XP', `${current}/${needed}`),
          `> ${bar(current, needed)}`,
          line('💬', 'Wiadomości', u.messages),
          line('🏆', 'Miejsce', position),
        ],
      }),
    ],
    allowedMentions: { parse: [] },
  };
}

async function serverStats(guild, cfg) {
  const [exAgg] = await Exchange.aggregate([{ $match: { guildId: guild.id, status: 'completed' } }, { $group: { _id: null, n: { $sum: 1 }, v: { $sum: '$volume' } } }]);
  const [lc, reviews, avg] = await Promise.all([
    LegitCheck.countDocuments({ guildId: guild.id, status: 'verified' }),
    Review.countDocuments({ guildId: guild.id, hidden: false }),
    Review.aggregate([{ $match: { guildId: guild.id, hidden: false } }, { $group: { _id: null, a: { $avg: '$rating' } } }]),
  ]);
  return {
    embeds: [
      embed(cfg, {
        emoji: '📊',
        section: 'STATYSTYKI',
        thumbnail: guild.iconURL({ size: 128 }),
        blocks: [
          [line('👥', 'Członkowie', guild.memberCount), line('💬', 'Kanały', guild.channels.cache.size), line('📅', 'Serwer od', ts(guild.createdAt, 'D'), { code: false })],
          [
            line('💱', 'Zrealizowane wymiany', exAgg?.n || 0),
            line('💰', 'Łączna wartość', money(exAgg?.v || 0, baseCurrency)),
            line('✅', 'Legit checki', lc),
            line('⭐', 'Opinie', reviews ? `${reviews} (śr. ${avg[0]?.a?.toFixed(2) || '—'}/5)` : 0),
          ],
        ],
      }),
    ],
  };
}

function serverInfo(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        section: 'SERWER',
        thumbnail: guild.iconURL({ size: 128 }),
        lines: [
          line('🏷️', 'Nazwa', guild.name),
          line('🆔', 'ID', guild.id),
          line('👑', 'Właściciel', `<@${guild.ownerId}>`, { code: false }),
          line('👥', 'Członkowie', guild.memberCount),
          line('🎭', 'Role', guild.roles.cache.size),
          line('🚀', 'Boosty', `${guild.premiumSubscriptionCount || 0} (poziom ${guild.premiumTier})`),
          line('📅', 'Utworzono', ts(guild.createdAt, 'D'), { code: false }),
        ],
        blocks: [quote('💱', `Obsługuje nas **${cfg.branding.name}** – wymiany, middleman i eventy w jednym miejscu.`)],
      }),
    ],
    allowedMentions: { parse: [] },
  };
}

async function levelRanking(guild, cfg) {
  const top = await User.find({ guildId: guild.id, xp: { $gt: 0 } }).sort({ xp: -1 }).limit(10).lean();
  return {
    embeds: [
      embed(cfg, {
        emoji: '⭐',
        section: 'RANKING POZIOMÓW',
        color: theme.colors.gold,
        description: top.length ? null : 'Ranking jest pusty.',
        lines: top.map((u, i) => `> ${['🥇', '🥈', '🥉'][i] || `\`${i + 1}.\``} <@${u.userId}> ︲ poziom \`${levelFromXp(u.xp).level}\` ︲ \`${u.xp} XP\``),
      }),
    ],
    allowedMentions: { parse: [] },
    flags: EPHEMERAL,
  };
}

module.exports = { xpForLevel, levelFromXp, grantXp, announceLevel, antiSpam, levelView, serverStats, serverInfo, levelRanking };
