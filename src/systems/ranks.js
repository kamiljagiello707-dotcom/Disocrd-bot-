const { User } = require('../models');
const { fetchMember } = require('../utils/discord');

const sorted = (cfg) => [...(cfg.ranks || [])].sort((a, b) => a.minExchanges - b.minExchanges || a.minVolume - b.minVolume);

/** Najwyższa ranga spełniona przez statystyki (liczba wymian ORAZ wartość). */
function rankFor(cfg, stats) {
  let current = null;
  for (const r of sorted(cfg)) if ((stats.exchangesCount || 0) >= r.minExchanges && (stats.volume || 0) >= r.minVolume) current = r;
  return current;
}

/** Kolejna ranga i postęp do niej (0–1). */
function nextRank(cfg, stats) {
  const list = sorted(cfg);
  const cur = rankFor(cfg, stats);
  const idx = cur ? list.indexOf(cur) : -1;
  const next = list[idx + 1];
  if (!next) return { next: null, progress: 1 };
  const parts = [];
  if (next.minExchanges > 0) parts.push(Math.min(1, (stats.exchangesCount || 0) / next.minExchanges));
  if (next.minVolume > 0) parts.push(Math.min(1, (stats.volume || 0) / next.minVolume));
  const progress = parts.length ? Math.min(...parts) : 1;
  return { next, progress };
}

/** Zapisuje rangę i nadaje role (rangi + rola Klient po pierwszej wymianie). */
async function syncRank(guild, cfg, userId) {
  const user = await User.findOne({ guildId: guild.id, userId }).lean();
  if (!user) return null;
  const rank = rankFor(cfg, user);
  if (rank && user.rank !== rank.name) await User.updateOne({ _id: user._id }, { $set: { rank: rank.name } });
  const member = await fetchMember(guild, userId);
  if (!member) return rank;
  const rankRoles = (cfg.ranks || []).map((r) => r.roleId).filter((id) => id && guild.roles.cache.has(id));
  const add = [];
  const remove = [];
  for (const id of rankRoles) {
    if (rank?.roleId === id) {
      if (!member.roles.cache.has(id)) add.push(id);
    } else if (member.roles.cache.has(id)) remove.push(id);
  }
  const clientRole = cfg.roles?.client;
  if (clientRole && guild.roles.cache.has(clientRole) && user.exchangesCount > 0 && !member.roles.cache.has(clientRole)) add.push(clientRole);
  if (add.length) await member.roles.add(add, 'Ranga klienta').catch((e) => console.error('Rangi:', e.message));
  if (remove.length) await member.roles.remove(remove, 'Ranga klienta').catch((e) => console.error('Rangi:', e.message));
  return rank;
}

module.exports = { rankFor, nextRank, syncRank, sortedRanks: sorted };
