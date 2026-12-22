// 💙 kxnto™︲ID kanałów, kategorii i ról: najpierw config.js (ids), a jak puste – to, co /setup zapisał w bazie
const config = require('./config.js');
const state = require('./state.js');

const SNOWFLAKE = /^\d{17,20}$/;
const z = (guildId, typ, klucz) => config.ids[typ]?.[klucz] || state.get(guildId)[typ]?.[klucz] || '';
const channelId = (guildId, klucz) => z(guildId, 'channels', klucz);
const categoryId = (guildId, klucz) => z(guildId, 'categories', klucz);
const roleId = (guildId, klucz) => (SNOWFLAKE.test(String(klucz)) ? String(klucz) : z(guildId, 'roles', klucz));
const channelMention = (guildId, klucz, zapas) => (channelId(guildId, klucz) ? `<#${channelId(guildId, klucz)}>` : zapas || `#${klucz}`);
const roleMention = (guildId, klucz) => (roleId(guildId, klucz) ? `<@&${roleId(guildId, klucz)}>` : '');
const maRole = (member, klucze) => klucze.map((k) => roleId(member?.guild?.id, k)).filter(Boolean).some((r) => member?.roles?.cache?.has(r));

// właściciel = właściciel serwera albo rola „Właściciel”
const isOwner = (member) => Boolean(member && (member.guild?.ownerId === member.id || maRole(member, ['owner'])));
// administracja = właściciel, uprawnienie Administrator albo rola „Administracja”
const isAdmin = (member) => Boolean(member && (isOwner(member) || member.permissions?.has?.('Administrator') || maRole(member, ['admin'])));
// zespół = administracja, moderator, sprzedawcy, developerzy, graficy albo pomocnik (obsługa ticketów)
const isStaff = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['mod', 'support', ...config.team.sellerRanks])));
// sprzedawca = każdy, kto robi zlecenia (limit, rozliczenia, Panel Sprzedawcy)
const isSeller = (member) => Boolean(member && (isAdmin(member) || maRole(member, config.team.sellerRanks)));
const isRealizator = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['realizator'])));

module.exports = { SNOWFLAKE, channelId, categoryId, roleId, channelMention, roleMention, maRole, isOwner, isAdmin, isStaff, isSeller, isRealizator };
