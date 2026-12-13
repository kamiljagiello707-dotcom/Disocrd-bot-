const { PermissionFlagsBits } = require('discord.js');

const STAFF_ROLES = {
  exchange: ['exchanger'],
  middleman: ['middleman'],
  ticket: ['support', 'exchanger', 'middleman'],
  recruitment: [],
  payouts: [],
  security: ['support'],
  any: ['exchanger', 'middleman', 'support'],
};

const roleIdsOf = (member) => {
  if (!member) return [];
  if (member.roles?.cache) return [...member.roles.cache.keys()];
  return Array.isArray(member.roles) ? member.roles : [];
};

const hasAdminPerm = (member) => {
  const p = member?.permissions;
  if (!p) return false;
  if (typeof p.has === 'function') return p.has(PermissionFlagsBits.Administrator);
  try {
    return (BigInt(p) & PermissionFlagsBits.Administrator) === PermissionFlagsBits.Administrator;
  } catch {
    return false;
  }
};

/** Administrator = uprawnienie Administrator albo rola admin z konfiguracji. */
function isAdmin(member, cfg) {
  if (!member) return false;
  if (hasAdminPerm(member)) return true;
  const r = cfg?.roles?.admin;
  return !!r && roleIdsOf(member).includes(r);
}

/** Obsługa danego działu (admin zawsze ma dostęp). */
function isStaff(member, cfg, kind = 'any') {
  if (isAdmin(member, cfg)) return true;
  const ids = roleIdsOf(member);
  return (STAFF_ROLES[kind] || STAFF_ROLES.any).some((key) => {
    const r = cfg?.roles?.[key];
    return r && ids.includes(r);
  });
}

/** ID ról, które mają widzieć prywatne kanały danego działu. */
function staffRoleIds(cfg, kind = 'any') {
  const keys = ['admin', ...(STAFF_ROLES[kind] || STAFF_ROLES.any)];
  return [...new Set(keys.map((k) => cfg?.roles?.[k]).filter(Boolean))];
}

module.exports = { isAdmin, isStaff, staffRoleIds, roleIdsOf };
