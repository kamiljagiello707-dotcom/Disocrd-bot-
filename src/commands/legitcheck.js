const { SlashCommandBuilder } = require('discord.js');
const { LegitCheck } = require('../models');
const legitCheck = require('../systems/legitCheck');
const { embed, notice, EPHEMERAL } = require('../utils/embeds');
const { requireStaff, requireAdmin } = require('../utils/command');
const { num, ts, truncate } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('legitcheck')
    .setDescription('✅ Legit checki')
    .addSubcommand((s) =>
      s
        .setName('lista')
        .setDescription('Ostatnie legit checki')
        .addUserOption((o) => o.setName('uzytkownik').setDescription('Tylko tego klienta')),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń legit check (np. fałszywy) – administracja')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer LC').setRequired(true).setMinValue(1)),
    ),

  async execute(interaction, { cfg }) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'usun') {
      requireAdmin(interaction, cfg);
      const lc = await legitCheck.removeLc(interaction.guild, cfg, interaction.options.getInteger('numer', true), interaction.user.id);
      return interaction.reply(notice(`Usunięto legit check **${num(lc.number)}** (wymiana ${num(lc.exchangeNumber)}).`, 'success'));
    }
    requireStaff(interaction, cfg);
    const user = interaction.options.getUser('uzytkownik');
    const list = await LegitCheck.find({ guildId: interaction.guildId, status: 'verified', ...(user ? { userId: user.id } : {}) })
      .sort({ createdAt: -1 })
      .limit(15)
      .lean();
    return interaction.reply({
      embeds: [
        embed(cfg, {
          emoji: '✅',
          section: user ? `LEGIT CHECKI ︲ ${user.username}` : 'OSTATNIE LEGIT CHECKI',
          description: list.length ? null : 'Brak legit checków.',
          lines: list.map((l) => `> ✅ **${num(l.number)}** ︲ <@${l.userId}> ︲ wymiana ${num(l.exchangeNumber)} ︲ ${ts(l.createdAt, 'R')}${l.comment ? `\n> 💬 *${truncate(l.comment, 80)}*` : ''}`),
        }),
      ],
      flags: EPHEMERAL,
      allowedMentions: { parse: [] },
    });
  },
};
