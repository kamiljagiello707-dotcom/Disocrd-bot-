// 🔮 WizardShop︲ID kanałów, kategorii i ról: najpierw config.js (ids), a jak puste – to, co /setup zapisał w bazie. Tu też „kto jest kim”.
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
// zarząd = właściciel i współwłaściciel (Panel Ownera: ceny i produkty, metody płatności, skład ekipy)
const isBoss = (member) => Boolean(member && (isOwner(member) || maRole(member, ['coowner'])));
// administracja = zarząd, uprawnienie Administrator albo rola „Administrator”
const isAdmin = (member) => Boolean(member && (isBoss(member) || member.permissions?.has?.('Administrator') || maRole(member, ['admin'])));
// moderacja = administracja i moderatorzy
const isMod = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['mod'])));
// obsługa = moderacja i support
const isStaff = (member) => Boolean(member && (isMod(member) || maRole(member, ['support'])));
// sprzedawca = realizuje zamówienia na ticketach (administracja też może)
const isSeller = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['seller'])));
// realizator = robi partnerstwa (administracja też może)
const isRealizator = (member) => Boolean(member && (isAdmin(member) || maRole(member, ['realizator'])));
// ekipa = obsługa, pomocnik, okres próbny, sprzedawca albo realizator (na takie osoby klienci wystawiają legit checki)
const isTeam = (member) => isStaff(member) || isSeller(member) || maRole(member, ['helper', 'trial', 'realizator']);
// ticket zamyka administracja i role z config.tickets.closeBy – klient i Użytkownik nigdy
const canClose = (member) => Boolean(member && (isAdmin(member) || maRole(member, config.tickets.closeBy || [])));
// rozliczenia i zwolnienia z opłaty nikt nie ustawia sam sobie – poza właścicielem
const swojeKonto = (member, userId) => Boolean(member && member.id === userId && !isOwner(member));

module.exports = { SNOWFLAKE, USUNIETE, channelId, categoryId, roleId, channelMention, channelUrl, roleMention, maRole, isOwner, isBoss, isAdmin, isMod, isStaff, isSeller, isRealizator, isTeam, canClose, swojeKonto };
