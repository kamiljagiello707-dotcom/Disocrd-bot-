// Rangi klientów: nadawanie za sumę wydatków i przenoszenie na nowe konto.
const config = require('../../config');
const shop = require('../../database/shop');
const { canManageRole } = require('../../utils/permissions');

const rankRoleIds = () => config.shop.clientRanks.map((r) => r.roleId).filter(Boolean);

// Nadaje klientowi rangę za sumę wydatków (i zdejmuje niższe rangi).
async function applyClientRank(guild, userId) {
  const member = guild.members.cache.get(userId) ?? await guild.members.fetch?.(userId).catch(() => null);
  if (!member) return null;
  const rank = shop.clientStats(userId).rank;
  for (const roleId of rankRoleIds()) {
    const role = guild.roles.cache.get(roleId);
    if (!role || !canManageRole(guild, role)) continue;
    const should = rank?.roleId === roleId;
    const has = member.roles.cache.has(roleId);
    if (should && !has) await member.roles.add(roleId, 'Ranga klienta').catch(() => {});
    if (!should && has) await member.roles.remove(roleId, 'Ranga klienta').catch(() => {});
  }
  return rank;
}

// Zdejmuje rangi klienta ze starego konta (po przeniesieniu).
async function stripClientRanks(guild, userId) {
  const member = guild.members.cache.get(userId) ?? await guild.members.fetch?.(userId).catch(() => null);
  if (!member) return;
  for (const roleId of rankRoleIds()) {
    const role = guild.roles.cache.get(roleId);
    if (role && member.roles.cache.has(roleId) && canManageRole(guild, role)) await member.roles.remove(roleId, 'Przeniesienie rang').catch(() => {});
  }
}

module.exports = { applyClientRank, stripClientRanks };
