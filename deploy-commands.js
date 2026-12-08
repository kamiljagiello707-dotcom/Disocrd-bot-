// Rejestruje komendy wszystkich funkcji na serwerze z config.guildId.
require('dotenv').config();
const { REST, Routes } = require('discord.js');
const config = require('./config');
const { loadFeatures, collectCommands } = require('./handlers/loader');

(async () => {
  if (!process.env.DISCORD_TOKEN || !config.clientId || !config.guildId) {
    console.error('Uzupełnij DISCORD_TOKEN w .env oraz clientId i guildId w config.js.');
    process.exit(1);
  }
  const body = [...collectCommands(loadFeatures()).values()].map(({ command }) => command.data.toJSON());
  const rest = new REST().setToken(process.env.DISCORD_TOKEN);
  await rest.put(Routes.applicationGuildCommands(config.clientId, config.guildId), { body });
  console.log(`Zarejestrowano komendy: ${body.length ? body.map((c) => '/' + c.name).join(', ') : 'brak (wyczyszczono stare)'}.`);
})().catch((err) => {
  console.error('Rejestracja komend nie powiodła się:', err.message);
  process.exit(1);
});
