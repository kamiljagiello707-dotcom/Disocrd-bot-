const { Events } = require('discord.js');
const invites = require('../systems/invites');
const { setupProfile, updateActivity } = require('../systems/profile');
const { startScheduler } = require('../systems/scheduler');
const { getConfig } = require('../database/guildConfig');
const { deployCommands } = require('../handlers/deploy');

module.exports = {
  name: Events.ClientReady,
  once: true,
  async execute(client) {
    console.log(`❄️ Zalogowano jako ${client.user.tag} (${client.guilds.cache.size} serwerów)`);

    if (process.env.AUTO_DEPLOY_COMMANDS !== 'false') {
      await deployCommands(client.commands, { token: process.env.TOKEN, clientId: client.user.id, guildId: process.env.GUILD_ID }).catch((e) =>
        console.error('❌ Rejestracja komend nieudana:', e.message),
      );
    }

    for (const guild of client.guilds.cache.values()) {
      await getConfig(guild.id).catch((e) => console.error(`Konfiguracja ${guild.name}:`, e.message));
      await guild.members.fetch().catch(() => console.warn(`⚠️ ${guild.name}: nie mogę pobrać członków – włącz „Server Members Intent”`));
      await invites.cacheGuild(guild).catch(() => {});
    }

    await setupProfile(client).catch((e) => console.error('Opis bota:', e.message));
    updateActivity(client);
    startScheduler(client);
  },
};
