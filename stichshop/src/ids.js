// 💙 StichShop ˈ ID kanałów, kategorii i ról: najpierw config.js, a jak puste – to, co zapisał /setup (data/setup.json)
const config = require('./config.js');
const db = require('./db.js');

const z = (typ, klucz) => config.ids[typ]?.[klucz] || db.load('setup')[typ]?.[klucz] || '';
const channelId = (klucz) => z('channels', klucz);
const categoryId = (klucz) => z('categories', klucz);
const roleId = (klucz) => (/^\d{17,20}$/.test(String(klucz)) ? String(klucz) : z('roles', klucz));
const channelMention = (klucz) => (channelId(klucz) ? `<#${channelId(klucz)}>` : `#${klucz}`);
const channelUrl = (guildId, klucz) => (channelId(klucz) ? `https://discord.com/channels/${guildId}/${channelId(klucz)}` : null);
const maRole = (member, klucze) => klucze.map(roleId).filter(Boolean).some((r) => member?.roles?.cache?.has(r));

// administracja = uprawnienie Administrator albo rola „Administracja”
const isAdmin = (member) => Boolean(member && (member.permissions?.has?.('Administrator') || maRole(member, ['admin'])));
// obsługa = administracja albo „Sprzedawca” (albo role z kategorii ticketu)
const isStaff = (member, extraRoles = []) => Boolean(member && (isAdmin(member) || maRole(member, ['seller', ...extraRoles])));

// obsługa konkretnego ticketu = administracja albo rola z kategorii ticketu (np. Współpraca → tylko administracja)
const isTicketStaff = (member, roles) => Boolean(member && (isAdmin(member) || (roles?.length ? maRole(member, roles) : maRole(member, ['seller']))));

module.exports = { channelId, categoryId, roleId, channelMention, channelUrl, isStaff, isAdmin, isTicketStaff };
