// 🔥 Codzienny raport (dzienne LC) – raz dziennie o ustalonej godzinie, bez duplikatów po restarcie
const { Exchange, LegitCheck, GuildConfig } = require('../models');
const { getConfig } = require('../database/guildConfig');
const { embed, line, quote, theme } = require('../utils/embeds');
const { sendTo } = require('../utils/discord');
const { money } = require('../utils/format');
const { dayKey, dayRange, minuteOfDay, parseHHMM } = require('../utils/time');
const { baseCurrency, timezone } = require('../config/bot');

async function stats(guildId, date = new Date()) {
  const { start, end } = dayRange(date);
  const [agg] = await Exchange.aggregate([
    { $match: { guildId, status: 'completed', completedAt: { $gte: start, $lt: end } } },
    { $group: { _id: null, count: { $sum: 1 }, volume: { $sum: '$volume' } } },
  ]);
  const top = await Exchange.aggregate([
    { $match: { guildId, status: 'completed', completedAt: { $gte: start, $lt: end } } },
    { $group: { _id: '$platformName', n: { $sum: 1 } } },
    { $sort: { n: -1 } },
    { $limit: 1 },
  ]);
  const lc = await LegitCheck.countDocuments({ guildId, status: 'verified', createdAt: { $gte: start, $lt: end } });
  return { count: agg?.count || 0, volume: agg?.volume || 0, lc, topPlatform: top[0]?._id || null };
}

function reportEmbed(cfg, s, date = new Date()) {
  return embed(cfg, {
    emoji: '📊',
    section: 'PODSUMOWANIE DNIA',
    color: theme.colors.ice,
    description: `**${date.toLocaleDateString('pl-PL', { timeZone: timezone, day: '2-digit', month: 'long', year: 'numeric' })}**`,
    blocks: [
      [
        line('💱', 'Zrealizowane wymiany', s.count),
        line('💰', 'Łączna kwota', money(s.volume, baseCurrency)),
        line('⭐', 'Wystawione LC', s.lc),
        s.topPlatform ? line('🏆', 'Najpopularniejsza platforma', s.topPlatform) : null,
      ],
      quote('❄️', `Zespół **${cfg.branding.name}** dziękuje wszystkim klientom za zaufanie!`),
    ],
  });
}

/** Wysyła raport, jeśli minęła godzina raportu i dziś jeszcze go nie było (atomowa blokada w bazie). */
async function tick(guild, cfg, now = new Date()) {
  const at = parseHHMM(cfg.settings?.dailyReportTime || '23:55') ?? 1435;
  if (minuteOfDay(now) < at) return false;
  const today = dayKey(now);
  const locked = await GuildConfig.findOneAndUpdate(
    { guildId: guild.id, 'settings.lastDailyReport': { $ne: today } },
    { $set: { 'settings.lastDailyReport': today } },
    { returnDocument: 'after' },
  );
  if (!locked) return false;
  await getConfig(guild.id, { fresh: true }); // odśwież cache
  const s = await stats(guild.id, now);
  await sendTo(guild, cfg, 'dailyLc', { embeds: [reportEmbed(cfg, s, now)] });
  return true;
}

module.exports = { tick, stats, reportEmbed };
