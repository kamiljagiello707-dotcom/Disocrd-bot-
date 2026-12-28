// 🦀 CrabCommunity︲ID kanałów, kategorii i ról: najpierw config.js (ids), a jak puste – to, co /setup zapisał w bazie. Tu też „kto jest kim”.
const config = require('./config.js');
const state = require('./state.js');

const SNOWFLAKE = /^\d{17,20}$/;
const USUNIETE = 'usunięte'; // kanał, kategoria albo rola skasowana ręcznie (wpisuje to modules/porzadek.js)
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

// właściciel = właściciel serwera albo rola „Właściciel”
const isOwner = (member) => Boolean(member && (member.guild?.ownerId === member.id || maRole(member, ['owner'])));
// zarząd = właściciel i współwłaściciel (Panel Ownera)
const isBoss = (member) => Boolean(member && (isOwner(member) || maRole(member, ['coowner'])));
// administracja = zarząd, uprawnienie Administrator albo rola „Administrator”
const isAdmin = (member) => Boolean(member && (isBoss(member) || member.permissions?.has?.('Administrator') || maRole(member, ['admin'])));
// moderacja = administracja i moderatorzy
const isMod = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['mod'])));
// ekipa = moderacja, pomocnicy i okres próbny (prowadzą tickety); bot jej nie karze i nie pilnuje na czacie
const isTeam = (member) => Boolean(member && (isMod(member) || maRole(member, ['helper', 'trial'])));
// partnerstwa dodaje moderacja i Realizator Partnerstw
const isPartner = (member) => Boolean(member && (isMod(member) || maRole(member, ['partner'])));
// ticket zamyka administracja i role z config.tickets.closeBy – zwykła osoba nigdy
const canClose = (member) => Boolean(member && (isAdmin(member) || maRole(member, config.tickets.closeBy || [])));
module.exports = { SNOWFLAKE, USUNIETE, channelId, categoryId, roleId, channelMention, channelUrl, roleMention, maRole, isOwner, isBoss, isAdmin, isMod, isTeam, isPartner, canClose };
