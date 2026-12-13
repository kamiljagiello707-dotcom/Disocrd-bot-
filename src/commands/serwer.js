const { SlashCommandBuilder } = require('discord.js');
const community = require('../systems/community');

module.exports = {
  data: new SlashCommandBuilder().setName('serwer').setDescription('ℹ️ Informacje o serwerze'),
  async execute(interaction, { cfg }) {
    return interaction.reply(community.serverInfo(interaction.guild, cfg));
  },
};
