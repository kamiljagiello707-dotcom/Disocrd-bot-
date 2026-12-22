// 📢 Reklamuj™︲ID kanałów, kategorii i ról: najpierw config.js (ids), a jak puste – to, co /setup zapisał w bazie. Tu też „kto jest kim”.
const config = require('./config.js');
const state = require('./state.js');

const SNOWFLAKE = /^\d{17,20}$/;
const z = (guildId, typ, klucz) => config.ids[typ]?.[klucz] || state.get(guildId)[typ]?.[klucz] || '';
const channelId = (guildId, klucz) => z(guildId, 'channels', klucz);
const categoryId = (guildId, klucz) => z(guildId, 'categories', klucz);
const roleId = (guildId, klucz) => (SNOWFLAKE.test(String(klucz)) ? String(klucz) : z(guildId, 'roles', klucz));
const channelMention = (guildId, klucz, zapas) => (channelId(guildId, klucz) ? `<#${channelId(guildId, klucz)}>` : zapas || `#${klucz}`);
const roleMention = (guildId, klucz) => (roleId(guildId, klucz) ? `<@&${roleId(guildId, klucz)}>` : '');
const channelUrl = (guildId, klucz) => (channelId(guildId, klucz) ? `https://discord.com/channels/${guildId}/${channelId(guildId, klucz)}` : '');
const maRole = (member, klucze) => klucze.map((k) => roleId(member?.guild?.id, k)).filter(Boolean).some((r) => member?.roles?.cache?.has(r));

// właściciel = właściciel serwera albo rola „Właściciel”
const isOwner = (member) => Boolean(member && (member.guild?.ownerId === member.id || maRole(member, ['owner'])));
// administracja = właściciel, uprawnienie Administrator albo rola „Administrator”
const isAdmin = (member) => Boolean(member && (isOwner(member) || member.permissions?.has?.('Administrator') || maRole(member, ['admin'])));
// obsługa = administracja, moderator, support
const isStaff = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['mod', 'support'])));
// sprzedawca = ma limit w nicku, rozliczenia i Panel Sprzedawcy (administracja też może sprzedawać)
const isSeller = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['seller'])));
// zespół = obsługa albo sprzedawca (na takie osoby klienci wystawiają legit checki)
const isTeam = (member) => isStaff(member) || isSeller(member);

module.exports = { SNOWFLAKE, channelId, categoryId, roleId, channelMention, channelUrl, roleMention, maRole, isOwner, isAdmin, isStaff, isSeller, isTeam };
