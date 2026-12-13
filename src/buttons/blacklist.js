const { ActionRowBuilder, UserSelectMenuBuilder } = require('discord.js');
const { notice, EPHEMERAL } = require('../utils/embeds');

module.exports = {
  prefix: 'bl',
  async execute(interaction, { action }) {
    if (action !== 'check') return;
    return interaction.reply({
      ...notice('Wybierz osobę, którą chcesz sprawdzić:', 'info'),
      components: [new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId('bl:checkuser').setPlaceholder('🔍 Wybierz użytkownika'))],
      flags: EPHEMERAL,
    });
  },
};
