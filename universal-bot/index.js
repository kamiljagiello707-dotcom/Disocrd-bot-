// ╭──────────────────────────────────────────────────────────╮
// │                     Start bota                            │
// ╰──────────────────────────────────────────────────────────╯

const { Client, GatewayIntentBits, Partials } = require('discord.js');
const config = require('./config');
const logger = require('./utils/logger');
const { loadFeatures } = require('./handlers/featureLoader');
const { loadCoreCommands } = require('./handlers/commandLoader');
const { loadCoreEvents, bindFeatureEvents } = require('./handlers/eventLoader');
const { createContext } = require('./handlers/context');
const { Registry } = require('./handlers/registry');

process.on('unhandledRejection', (error) => logger.error('Nieobsłużony błąd:', error));
process.on('uncaughtException', (error) => logger.error('Nieprzechwycony wyjątek:', error));

if (!config.token) {
  logger.error('Brak DISCORD_TOKEN w pliku .env – skopiuj .env.example do .env i uzupełnij token.');
  process.exit(1);
}

const features = loadFeatures();
const coreCommands = loadCoreCommands();

// Intencje i partiale zbierane z wymagań wszystkich funkcji.
const resolve = (value, enumObject, kind) => {
  const resolved = typeof value === 'string' ? enumObject[value] : value;
  if (resolved === undefined) throw new Error(`Nieznany ${kind}: ${value}`);
  return resolved;
};
const intents = new Set([GatewayIntentBits.Guilds]);
const partials = new Set();
for (const feature of features) {
  feature.intents.forEach((i) => intents.add(resolve(i, GatewayIntentBits, 'intent')));
  feature.partials.forEach((p) => partials.add(resolve(p, Partials, 'partial')));
}

const client = new Client({ intents: [...intents], partials: [...partials] });
const registry = new Registry();
client.registry = registry;
client.features = features;
client.coreCommands = coreCommands;

for (const command of coreCommands) {
  const ctx = createContext(
    client,
    { name: 'core', displayName: command.title ?? config.botName, emoji: command.emoji ?? config.design.headerEmoji },
    { store: false },
  );
  registry.addCommand(command, ctx);
}

for (const feature of features) {
  const ctx = createContext(client, feature);
  registry.addFeature(feature, ctx);
  bindFeatureEvents(client, feature, ctx);
}

loadCoreEvents(client);

client.login(config.token).catch((error) => {
  logger.error('Logowanie nie powiodło się:', error.message);
  process.exit(1);
});
