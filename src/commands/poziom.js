const { SlashCommandBuilder } = require('discord.js');
const community = require('../systems/community');
const { UserError } = require('../utils/reply');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('poziom')
    .setDescription('⭐ Poziom i XP za aktywność')
    .addUserOption((o) => o.setName('uzytkownik').setDescription('Czyj poziom (domyślnie Twój)')),
  async execute(interaction, { cfg }) {
    if (cfg.settings?.levels?.enabled === false) throw new UserError('System poziomów jest wyłączony.');
    return interaction.reply(await community.levelView(interaction.guild, cfg, interaction.options.getUser('uzytkownik') || interaction.user));
  },
};
