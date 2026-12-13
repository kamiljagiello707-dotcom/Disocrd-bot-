const { SlashCommandBuilder } = require('discord.js');
const clientPanel = require('../systems/clientPanel');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('profil')
    .setDescription('👤 Profil klienta: ranga, wymiany, statystyki')
    .addUserOption((o) => o.setName('uzytkownik').setDescription('Czyj profil (domyślnie Twój)')),
  async execute(interaction, { cfg }) {
    const user = interaction.options.getUser('uzytkownik') || interaction.user;
    return interaction.reply(await clientPanel.profile(interaction.guild, cfg, user));
  },
};
