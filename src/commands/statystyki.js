const { SlashCommandBuilder } = require('discord.js');
const community = require('../systems/community');

module.exports = {
  data: new SlashCommandBuilder().setName('statystyki').setDescription('📊 Statystyki sklepu: wymiany, legit checki, opinie'),
  async execute(interaction, { cfg }) {
    return interaction.reply(await community.serverStats(interaction.guild, cfg));
  },
};
