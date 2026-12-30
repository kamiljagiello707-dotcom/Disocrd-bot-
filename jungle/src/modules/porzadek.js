// 🐒 JungleExchange︲PORZĄDEK: kanał, kategoria albo rola bota skasowana ręcznie (także wtedy, gdy bot był wyłączony) → bot zapamiętuje, że jej nie ma:
// nie linkuje do niej, nie pinguje i sam jej nie wskrzesza. Wraca dopiero po ręcznym /setup.
const state = require('../state.js');
const { USUNIETE } = require('../ids.js');
const { pracuje } = require('../setup.js');

async function sprawdz(guild) {
  if (!guild || guild.available === false || !guild.channels.cache.size) return; // awaria Discorda to nie skasowane kanały
  if (pracuje(guild.id)) return; // /setup właśnie wymienia kanały i sam zapisze nowe
  const s = state.get(guild.id);
  for (const [gdzie, { cache }] of [['channels', guild.channels], ['categories', guild.channels], ['roles', guild.roles]])
    for (const [klucz, id] of Object.entries(s[gdzie])) if (id !== USUNIETE && !cache.has(id)) await state.ustaw(guild.id, gdzie, klucz, USUNIETE);
}
async function onReady(client) {
  for (const gid of state.guildIds()) await sprawdz(client.guilds.cache.get(gid));
}
const poUsunieciu = (co) => sprawdz(co.guild);

module.exports = { name: 'porządek', onReady, events: { channelDelete: poUsunieciu, roleDelete: poUsunieciu } };
