// ❄️ Exchange Shop – bot Discord (WinterCode × monkey)
require('dotenv').config();
const { Client, GatewayIntentBits, Partials } = require('discord.js');
const mongoose = require('mongoose');
const { connectDatabase } = require('./database/connect');
const { loadCommands } = require('./handlers/commandHandler');
const { loadComponents } = require('./handlers/componentHandler');
const { loadEvents } = require('./handlers/eventHandler');

for (const key of ['TOKEN', 'MONGODB_URI']) {
  if (!process.env[key]) {
    console.error(`❌ Brak ${key} w pliku .env (skopiuj .env.example do .env i uzupełnij)`);
    process.exit(1);
  }
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction, Partials.User, Partials.GuildMember],
  allowedMentions: { parse: ['users'], repliedUser: false },
});

client.commands = loadCommands();
client.components = loadComponents();
loadEvents(client);

process.on('unhandledRejection', (e) => console.error('Nieobsłużony błąd:', e));
process.on('uncaughtException', (e) => console.error('Nieobsłużony wyjątek:', e));

async function shutdown(signal) {
  console.log(`${signal} – zamykam bota…`);
  await client.destroy().catch(() => {});
  await mongoose.disconnect().catch(() => {});
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

(async () => {
  await connectDatabase();
  console.log(`📦 Komendy: ${client.commands.size} ︲ przyciski: ${client.components.buttons.size} ︲ menu: ${client.components.selectMenus.size} ︲ formularze: ${client.components.modals.size}`);
  await client.login(process.env.TOKEN);
})().catch((e) => {
  console.error('❌ Nie udało się uruchomić bota:', e.message);
  process.exit(1);
});
