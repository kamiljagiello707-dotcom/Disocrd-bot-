// Sprawdzanie uprawnień exchangerów / obsługi (administrator lub rola z config.staffRoleIds).

const { PermissionFlagsBits } = require('discord.js');
const config = require('../config');
const { UserError } = require('./errors');

function isStaff(member) {
  if (!member?.permissions) return false;
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;
  return (config.staffRoleIds ?? []).some((id) => member.roles.cache.has(id));
}

function assertStaff(member) {
  if (!isStaff(member)) throw new UserError('Ta akcja jest dostępna tylko dla exchangerów.');
}

module.exports = { isStaff, assertStaff };
