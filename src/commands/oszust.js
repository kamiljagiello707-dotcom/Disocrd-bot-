const { SlashCommandBuilder } = require('discord.js');
const { ScamReport } = require('../models');
const scammers = require('../systems/scammers');
const { assertNotBlacklisted } = require('../systems/blacklist');
const { embed, theme, EPHEMERAL } = require('../utils/embeds');
const { requireStaff } = require('../utils/command');
const { num, ts, truncate } = require('../utils/format');

const STATUS = { pending: '⏳ do weryfikacji', approved: '✅ potwierdzone', rejected: '❌ odrzucone' };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('oszust')
    .setDescription('🚫 Zgłoszenia oszustów')
    .addSubcommand((s) => s.setName('zglos').setDescription('Zgłoś oszusta (z dowodami – weryfikuje obsługa)'))
    .addSubcommand((s) =>
      s
        .setName('lista')
        .setDescription('Zgłoszenia (obsługa)')
        .addStringOption((o) => o.setName('status').setDescription('Filtr').addChoices({ name: 'Do weryfikacji', value: 'pending' }, { name: 'Potwierdzone', value: 'approved' }, { name: 'Odrzucone', value: 'rejected' })),
    ),

  async execute(interaction, { cfg }) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'zglos') {
      await assertNotBlacklisted(interaction.guildId, interaction.user.id);
      return interaction.showModal(scammers.reportModal());
    }
    requireStaff(interaction, cfg, 'security');
    const status = interaction.options.getString('status') || 'pending';
    const list = await ScamReport.find({ guildId: interaction.guildId, status }).sort({ createdAt: -1 }).limit(20).lean();
    return interaction.reply({
      embeds: [
        embed(cfg, {
          emoji: '🚫',
          section: `ZGŁOSZENIA ︲ ${STATUS[status]}`,
          color: theme.colors.danger,
          description: list.length ? null : 'Brak zgłoszeń.',
          lines: list.map((r) => `> **${num(r.number)}** ︲ <@${r.suspectId}> ︲ zgłosił <@${r.reporterId}> ︲ ${ts(r.createdAt, 'R')}\n> 📝 *${truncate(r.description, 90)}* ︲ 📎 ${r.evidence.length}`),
        }),
      ],
      flags: EPHEMERAL,
      allowedMentions: { parse: [] },
    });
  },
};
