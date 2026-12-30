const state = require('../state.js');
const { USUNIETE } = require('../ids.js');
const { pracuje } = require('../setup.js');

async function sprawdz(guild) {
  if (!guild || guild.available === false || !guild.channels.cache.size) return;
  if (pracuje(guild.id)) return;
  const s = state.get(guild.id);
  for (const [gdzie, { cache }] of [['channels', guild.channels], ['categories', guild.channels], ['roles', guild.roles]])
    for (const [klucz, id] of Object.entries(s[gdzie])) if (id !== USUNIETE && !cache.has(id)) await state.ustaw(guild.id, gdzie, klucz, USUNIETE);
}
async function onReady(client) {
  for (const gid of state.guildIds()) await sprawdz(client.guilds.cache.get(gid));
}
const poUsunieciu = (co) => sprawdz(co.guild);

module.exports = { name: 'porządek', onReady, events: { channelDelete: poUsunieciu, roleDelete: poUsunieciu } };
