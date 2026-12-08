require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const { loadFeatures, collectCommands } = require('./handlers/loader');
const { createRouter } = require('./handlers/router');
const { registerEvents } = require('./handlers/events');

if (!process.env.DISCORD_TOKEN) {
  console.error('Brak DISCORD_TOKEN w pliku .env (skopiuj .env.example).');
  process.exit(1);
}

// Tylko potrzebne intencje:
// Guilds – serwer, kanały, interakcje; GuildMembers – powitalnia, weryfikacja, kadra, zaproszenia;
// GuildMessages + MessageContent – legit checki, partnerstwa, transkrypty; GuildInvites – licznik zaproszeń.
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, GatewayIntentBits.GuildInvites,
  ],
  partials: [Partials.Channel],
});

const features = loadFeatures();
const commands = collectCommands(features);
const route = createRouter(features, commands);
registerEvents(client, { features, commands, route });

console.log(`[bot] Funkcje: ${[...features.keys()].join(', ')}.`);
client.login(process.env.DISCORD_TOKEN);
