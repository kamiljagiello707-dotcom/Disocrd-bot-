// Rejestracja komend slash:
//   npm run deploy           → komendy na serwerze z config.guildId (natychmiast)
//   npm run deploy:global    → komendy globalne (do ~1h)
//   npm run deploy:clear     → usuwa komendy serwera (dodaj --global, by usunąć globalne)

const config = require('./config');
const logger = require('./utils/logger').child('deploy');
const { loadFeatures } = require('./handlers/featureLoader');
const { loadCoreCommands, collectCommandData } = require('./handlers/commandLoader');
const { deployCommands } = require('./handlers/commandDeployer');

(async () => {
  const args = process.argv.slice(2);
  const scope = args.includes('--global') ? 'global' : args.includes('--guild') ? 'guild' : config.commands.scope;
  const body = args.includes('--clear') ? [] : collectCommandData(loadFeatures(), loadCoreCommands());

  try {
    const result = await deployCommands(body, scope);
    logger.success(`Zarejestrowano ${result.length} komend (${scope}).`);
    for (const command of result) logger.info(`  /${command.name}`);
  } catch (error) {
    logger.error('Rejestracja komend nie powiodła się:', error.message);
    process.exitCode = 1;
  }
})();
