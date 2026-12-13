const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { Payout } = require('../models');
const payouts = require('../systems/payouts');
const { EPHEMERAL } = require('../utils/embeds');
const { requireAdmin } = require('../utils/command');
const { UserError } = require('../utils/reply');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('wyplata')
    .setDescription('💰 Wypłaty nagród')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('utworz').setDescription('Nowa wypłata (do zatwierdzenia)'))
    .addSubcommand((s) => s.setName('lista').setDescription('Wypłaty do realizacji'))
    .addSubcommand((s) =>
      s
        .setName('info')
        .setDescription('Szczegóły i historia wypłaty')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer wypłaty').setRequired(true).setMinValue(1)),
    ),

  async execute(interaction, { cfg }) {
    requireAdmin(interaction, cfg);
    const sub = interaction.options.getSubcommand();
    if (sub === 'utworz') return interaction.showModal(payouts.newModal());
    if (sub === 'lista') return interaction.reply({ embeds: [await payouts.listOpen(interaction.guild, cfg)], flags: EPHEMERAL, allowedMentions: { parse: [] } });
    const p = await Payout.findOne({ guildId: interaction.guildId, number: interaction.options.getInteger('numer', true) }).lean();
    if (!p) throw new UserError('Nie znaleziono wypłaty o tym numerze.');
    const view = payouts.render(cfg, p);
    return interaction.reply({ embeds: [...view.embeds, payouts.historyEmbed(cfg, p)], components: view.components, flags: EPHEMERAL, allowedMentions: { parse: [] } });
  },
};
