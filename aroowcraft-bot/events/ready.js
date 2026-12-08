const { Events, ActivityType } = require('discord.js');
const config = require('../config');
const { deployCommands } = require('../handlers/commandDeployer');
const { collectCommandData } = require('../handlers/commandLoader');
const logger = require('../utils/logger');
const emojis = require('../utils/emojis');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    logger.success(`Zalogowano jako ${client.user.tag} (${config.botName}).`);
    client.user.setActivity(config.botName, { type: ActivityType.Watching });

    // Ikonki z assets/emojis → emotki aplikacji (przed wysłaniem pierwszych wiadomości).
    await emojis.setup(client);

    if (config.commands.registerOnStart) {
      try {
        const body = collectCommandData(client.features, client.coreCommands);
        await deployCommands(body);
        logger.success(`Zarejestrowano ${body.length} komend (${config.commands.scope}).`);
      } catch (error) {
        logger.error('Rejestracja komend nie powiodła się:', error.message);
      }
    }

    for (const { feature, ctx } of client.registry.features.values()) {
      if (!feature.init) continue;
      try {
        await feature.init(ctx);
      } catch (error) {
        logger.error(`Inicjalizacja funkcji ${feature.name} nie powiodła się:`, error);
      }
    }
    logger.success(`Gotowe – aktywne funkcje: ${client.registry.features.size}.`);
  },
};
