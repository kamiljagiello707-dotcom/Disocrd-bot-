// Rejestracja komend slash w Discordzie (REST API).

const { REST, Routes } = require('discord.js');
const config = require('../config');

const SNOWFLAKE = /^\d{17,20}$/;

function assertConfig(scope) {
  if (!config.token) throw new Error('Brak DISCORD_TOKEN w pliku .env.');
  if (!SNOWFLAKE.test(String(config.applicationId))) {
    throw new Error('Nieprawidłowe applicationId w config.js (lub APPLICATION_ID w .env).');
  }
  if (scope === 'guild' && !SNOWFLAKE.test(String(config.guildId))) {
    throw new Error('Nieprawidłowe guildId w config.js (lub GUILD_ID w .env).');
  }
}

/**
 * @param {object[]} body   lista komend (JSON)
 * @param {'guild'|'global'} scope
 */
async function deployCommands(body, scope = config.commands.scope) {
  assertConfig(scope);
  const rest = new REST().setToken(config.token);
  const route =
    scope === 'global'
      ? Routes.applicationCommands(config.applicationId)
      : Routes.applicationGuildCommands(config.applicationId, config.guildId);
  return rest.put(route, { body });
}

module.exports = { deployCommands };
