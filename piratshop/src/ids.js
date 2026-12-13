// 🏴‍☠️ PiratShop︲ID kanałów, kategorii i ról: najpierw config.js (ids), a jak puste – to, co /setup zapisał w bazie
const config = require('./config.js');
const state = require('./state.js');

const SNOWFLAKE = /^\d{17,20}$/;
const z = (guildId, typ, klucz) => config.ids[typ]?.[klucz] || state.get(guildId)[typ]?.[klucz] || '';
const channelId = (guildId, klucz) => z(guildId, 'channels', klucz);
const categoryId = (guildId, klucz) => z(guildId, 'categories', klucz);
const roleId = (guildId, klucz) => (SNOWFLAKE.test(String(klucz)) ? String(klucz) : z(guildId, 'roles', klucz));
const channelMention = (guildId, klucz, zapas) => (channelId(guildId, klucz) ? `<#${channelId(guildId, klucz)}>` : zapas || `#${klucz}`);
const maRole = (member, klucze) => klucze.map((k) => roleId(member?.guild?.id, k)).filter(Boolean).some((r) => member?.roles?.cache?.has(r));

// administracja = uprawnienie Administrator albo rola „Administracja”
const isAdmin = (member) => Boolean(member && (member.permissions?.has?.('Administrator') || maRole(member, ['admin'])));
// obsługa = administracja albo „Sprzedawca” (dodaje i anuluje zakupy)
const isStaff = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['seller'])));

module.exports = { channelId, categoryId, roleId, channelMention, maRole, isAdmin, isStaff };
