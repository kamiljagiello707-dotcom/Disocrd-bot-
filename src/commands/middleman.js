const { SlashCommandBuilder } = require('discord.js');
const { MiddlemanRequest } = require('../models');
const middleman = require('../systems/middleman');
const { embed, theme, EPHEMERAL } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');
const { requireStaff } = require('../utils/command');
const { UserError } = require('../utils/reply');
const { num, ts, truncate } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('middleman')
    .setDescription('🤝 Zgłoszenia middleman')
    .addSubcommand((s) => s.setName('lista').setDescription('Aktywne zgłoszenia (obsługa)'))
    .addSubcommand((s) =>
      s
        .setName('info')
        .setDescription('Szczegóły i historia zgłoszenia')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zgłoszenia').setRequired(true).setMinValue(1)),
    ),

  async execute(interaction, { cfg }) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'lista') {
      requireStaff(interaction, cfg, 'middleman');
      const list = await MiddlemanRequest.find({ guildId: interaction.guildId, status: { $in: ['pending', 'assigned', 'in_progress'] } }).sort({ createdAt: 1 }).limit(20).lean();
      return interaction.reply({
        embeds: [
          embed(cfg, {
            emoji: '🤝',
            section: 'AKTYWNE ZGŁOSZENIA MIDDLEMAN',
            description: list.length ? null : 'Brak aktywnych zgłoszeń. ✅',
            lines: list.map((r) => {
              const s = theme.middlemanStatus[r.status];
              return `> ${s.emoji} **${num(r.number)}** ︲ <@${r.requesterId}> ↔ <@${r.otherPartyId}> ︲ ${truncate(r.subject, 40)} ︲ ${r.assignedTo ? `🛡️ <@${r.assignedTo}>` : '`wolne`'} ︲ ${ts(r.createdAt, 'R')}${r.channelId ? ` ︲ <#${r.channelId}>` : ''}`;
            }),
          }),
        ],
        flags: EPHEMERAL,
        allowedMentions: { parse: [] },
      });
    }
    const r = await MiddlemanRequest.findOne({ guildId: interaction.guildId, number: interaction.options.getInteger('numer', true) }).lean();
    const allowed = r && (isStaff(interaction.member, cfg, 'middleman') || [r.requesterId, r.otherPartyId].includes(interaction.user.id));
    if (!allowed) throw new UserError('Nie znaleziono zgłoszenia o tym numerze (albo nie bierzesz w nim udziału).');
    const view = middleman.render(interaction.guild, cfg, r);
    return interaction.reply({ embeds: [...view.embeds, middleman.historyEmbed(cfg, r)], flags: EPHEMERAL, allowedMentions: { parse: [] } });
  },
};
