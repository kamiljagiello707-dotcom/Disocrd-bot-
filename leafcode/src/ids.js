const config = require('./config.js');
const state = require('./state.js');

const SNOWFLAKE = /^\d{17,20}$/;
const USUNIETE = 'usunięte';
const z = (guildId, typ, klucz) => {
  const id = config.ids[typ]?.[klucz] || state.get(guildId)[typ]?.[klucz] || '';
  return id === USUNIETE ? '' : id;
};
const channelId = (guildId, klucz) => z(guildId, 'channels', klucz);
const categoryId = (guildId, klucz) => z(guildId, 'categories', klucz);
const roleId = (guildId, klucz) => (SNOWFLAKE.test(String(klucz)) ? String(klucz) : z(guildId, 'roles', klucz));
const channelMention = (guildId, klucz, zapas) => (channelId(guildId, klucz) ? `<#${channelId(guildId, klucz)}>` : zapas || `#${klucz}`);
const roleMention = (guildId, klucz) => (roleId(guildId, klucz) ? `<@&${roleId(guildId, klucz)}>` : '');
const channelUrl = (guildId, klucz) => (channelId(guildId, klucz) ? `https://discord.com/channels/${guildId}/${channelId(guildId, klucz)}` : '');
const maRole = (member, klucze) => klucze.map((k) => roleId(member?.guild?.id, k)).filter(Boolean).some((r) => member?.roles?.cache?.has(r));

const isOwner = (member) => Boolean(member && (member.guild?.ownerId === member.id || maRole(member, ['owner'])));
const isBoss = (member) => Boolean(member && (isOwner(member) || maRole(member, ['coowner'])));
const isAdmin = (member) => Boolean(member && (isBoss(member) || member.permissions?.has?.('Administrator') || maRole(member, ['admin'])));
const isMod = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['mod'])));
const isStaff = (member) => Boolean(member && (isMod(member) || maRole(member, ['support'])));
const isSeller = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['seller'])));
const isTeam = (member) => isStaff(member) || isSeller(member) || maRole(member, ['helper', 'trial', 'middleman']);
const canClose = (member) => Boolean(member && (isAdmin(member) || maRole(member, config.tickets.closeBy || [])));
const swojeKonto = (member, userId) => Boolean(member && member.id === userId && !isOwner(member));

module.exports = { SNOWFLAKE, USUNIETE, channelId, categoryId, roleId, channelMention, channelUrl, roleMention, maRole, isOwner, isBoss, isAdmin, isMod, isStaff, isSeller, isTeam, canClose, swojeKonto };
