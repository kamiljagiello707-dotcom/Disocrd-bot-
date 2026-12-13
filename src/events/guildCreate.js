const { Events } = require('discord.js');
const invites = require('../systems/invites');
const { getConfig } = require('../database/guildConfig');

module.exports = {
  name: Events.GuildCreate,
  async execute(guild) {
    console.log(`➕ Dodano bota na serwer ${guild.name}`);
    await getConfig(guild.id);
    await invites.cacheGuild(guild).catch(() => {});
  },
};
