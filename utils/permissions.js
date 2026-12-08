// Sprawdzanie uprawnień użytkowników i bota.
const { PermissionFlagsBits } = require('discord.js');

const NAMES = {
  ManageChannels: 'Zarządzanie kanałami',
  ManageRoles: 'Zarządzanie rolami',
  ViewChannel: 'Wyświetlanie kanału',
  SendMessages: 'Wysyłanie wiadomości',
  ReadMessageHistory: 'Czytanie historii wiadomości',
  AttachFiles: 'Załączanie plików',
};

// Obsługa: jedna z ról z listy albo Administrator.
function isStaff(member, roleIds = []) {
  if (!member) return false;
  if (member.permissions?.has?.(PermissionFlagsBits.Administrator)) return true;
  return roleIds.some((id) => member.roles?.cache?.has(id));
}

// Zwraca polskie nazwy brakujących uprawnień bota (w kanale albo na serwerze).
function missingBotPermissions(target, perms) {
  const me = target.guild ? target.guild.members.me : target.members?.me;
  const has = target.permissionsFor ? target.permissionsFor(me) : me?.permissions;
  return perms.filter((p) => !has?.has?.(PermissionFlagsBits[p])).map((p) => NAMES[p] ?? p);
}

// Czy bot może nadać/zdjąć rolę (uprawnienie + pozycja roli).
function canManageRole(guild, role) {
  const me = guild.members.me;
  if (!role || !me?.permissions?.has?.(PermissionFlagsBits.ManageRoles)) return false;
  return me.roles.highest.comparePositionTo(role) > 0 && !role.managed;
}

module.exports = { isStaff, missingBotPermissions, canManageRole };
