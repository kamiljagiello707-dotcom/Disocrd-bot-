const { SlashCommandBuilder } = require('discord.js');
const clientPanel = require('../systems/clientPanel');
const community = require('../systems/community');
const hunt = require('../systems/hunt');
const invites = require('../systems/invites');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ranking')
    .setDescription('🏆 Rankingi')
    .addStringOption((o) =>
      o
        .setName('typ')
        .setDescription('Który ranking')
        .setRequired(true)
        .addChoices({ name: '💱 Klienci (wartość wymian)', value: 'clients' }, { name: '⭐ Poziomy', value: 'levels' }, { name: '🦌 Polowanie', value: 'hunt' }, { name: '📩 Zaproszenia', value: 'invites' }),
    ),
  async execute(interaction, { cfg }) {
    const guild = interaction.guild;
    switch (interaction.options.getString('typ', true)) {
      case 'levels':
        return interaction.reply(await community.levelRanking(guild, cfg));
      case 'hunt':
        return interaction.reply(await hunt.ranking(guild, cfg, interaction.user.id));
      case 'invites':
        return interaction.reply(await invites.rankingView(guild, cfg));
      default:
        return interaction.reply(await clientPanel.ranking(guild, cfg, interaction.user));
    }
  },
};
