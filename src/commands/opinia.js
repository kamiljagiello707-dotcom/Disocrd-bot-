const { SlashCommandBuilder } = require('discord.js');
const reviews = require('../systems/reviews');
const { notice } = require('../utils/embeds');
const { requireAdmin } = require('../utils/command');
const { num } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('opinia')
    .setDescription('🌟 Opinie klientów')
    .addSubcommand((s) => s.setName('wystaw').setDescription('Wystaw opinię o serwerze'))
    .addSubcommand((s) =>
      s
        .setName('ukryj')
        .setDescription('Ukryj opinię (administracja)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer opinii').setRequired(true).setMinValue(1)),
    ),

  async execute(interaction, { cfg }) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'wystaw') {
      await reviews.assertCanReview(interaction.guildId, cfg, interaction.user.id);
      return interaction.showModal(reviews.reviewModal());
    }
    requireAdmin(interaction, cfg);
    const r = await reviews.hide(interaction.guild, cfg, interaction.options.getInteger('numer', true), interaction.user.id);
    return interaction.reply(notice(`Opinia **${num(r.number)}** została ukryta.`, 'success'));
  },
};
