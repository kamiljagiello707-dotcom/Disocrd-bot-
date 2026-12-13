const { REST, Routes } = require('discord.js');

/** Rejestruje komendy slash: na serwerze GUILD_ID (natychmiast) albo globalnie (do 1 h). */
async function deployCommands(commands, { token, clientId, guildId }) {
  const body = [...commands.values()].map((c) => c.data.toJSON());
  const rest = new REST({ version: '10' }).setToken(token);
  const route = guildId ? Routes.applicationGuildCommands(clientId, guildId) : Routes.applicationCommands(clientId);
  await rest.put(route, { body });
  console.log(`✅ Zarejestrowano ${body.length} komend ${guildId ? 'na serwerze' : 'globalnie'}`);
  return body.length;
}

module.exports = { deployCommands };
