// 🔮 MisticCommunity ˈ ID kanałów, kategorii i ról: najpierw config.js, a jak puste – to, co zapisał /setup (data/setup.json)
const config = require('./config.js');
const db = require('./db.js');

const z = (typ, klucz) => config.ids[typ]?.[klucz] || db.load('setup')[typ]?.[klucz] || '';
const channelId = (klucz) => z('channels', klucz);
const categoryId = (klucz) => z('categories', klucz);
const roleId = (klucz) => (/^\d{17,20}$/.test(String(klucz)) ? String(klucz) : z('roles', klucz));
const channelMention = (klucz) => (channelId(klucz) ? `<#${channelId(klucz)}>` : `#${klucz}`);
const channelUrl = (guildId, klucz) => (channelId(klucz) ? `https://discord.com/channels/${guildId}/${channelId(klucz)}` : null);

// obsługa = administrator albo rola „Obsługa” (albo role z kategorii ticketu)
function isStaff(member, extraRoles = []) {
  if (!member) return false;
  if (member.permissions?.has?.('Administrator')) return true;
  const role = [roleId('staff'), ...extraRoles.map(roleId)].filter(Boolean);
  return role.some((r) => member.roles?.cache?.has(r));
}
const isAdmin = (member) => Boolean(member?.permissions?.has?.('Administrator'));

module.exports = { channelId, categoryId, roleId, channelMention, channelUrl, isStaff, isAdmin };
