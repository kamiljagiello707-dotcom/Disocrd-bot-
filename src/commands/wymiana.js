const { SlashCommandBuilder } = require('discord.js');
const { Exchange } = require('../models');
const exchange = require('../systems/exchange');
const { embed, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row } = require('../utils/discord');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { money, num, ts } = require('../utils/format');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('wymiana')
    .setDescription('💱 Wymiany')
    .addSubcommand((s) => s.setName('start').setDescription('Rozpocznij nową wymianę'))
    .addSubcommand((s) =>
      s
        .setName('info')
        .setDescription('Szczegóły wymiany')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer wymiany, np. 12').setRequired(true).setMinValue(1)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Otwarte wymiany (obsługa) lub Twoje wymiany')),

  async execute(interaction, { cfg }) {
    const guild = interaction.guild;
    const sub = interaction.options.getSubcommand();
    const staff = isStaff(interaction.member, cfg, 'exchange');

    if (sub === 'start') {
      await exchange.assertCanStart(guild, cfg, interaction.user.id);
      return interaction.reply({ ...(await exchange.renderStart(cfg)), flags: EPHEMERAL });
    }

    if (sub === 'info') {
      const ex = await Exchange.findOne({ guildId: guild.id, number: interaction.options.getInteger('numer', true) }).lean();
      if (!ex || (!staff && ex.userId !== interaction.user.id)) throw new UserError('Nie znaleziono wymiany o tym numerze (albo nie należy do Ciebie).');
      const view = exchange.render(cfg, ex);
      const links = [];
      if (ex.channelId && guild.channels.cache.has(ex.channelId)) links.push(btn(`https://discord.com/channels/${guild.id}/${ex.channelId}`, 'Przejdź do kanału', '↗️', 'link'));
      return interaction.reply({ embeds: view.embeds, components: links.length ? [row(links)] : [], flags: EPHEMERAL, allowedMentions: { parse: [] } });
    }

    if (sub === 'lista') {
      const filter = staff ? { guildId: guild.id, status: { $in: exchange.OPEN } } : { guildId: guild.id, userId: interaction.user.id };
      const list = await Exchange.find(filter).sort({ createdAt: staff ? 1 : -1 }).limit(20).lean();
      return interaction.reply({
        embeds: [
          embed(cfg, {
            emoji: '📋',
            section: staff ? 'OTWARTE WYMIANY' : 'MOJE WYMIANY',
            description: list.length ? null : staff ? 'Brak otwartych wymian. ✅' : 'Nie masz jeszcze żadnych wymian.',
            lines: list.map((e) => {
              const s = theme.exchangeStatus[e.status];
              return `> ${s.emoji} **${num(e.number)}** ︲ ${staff ? `<@${e.userId}> ︲ ` : ''}${e.platformName} ︲ \`${money(e.amount, e.currency)}\` ︲ ${e.assignedTo ? `🙋 <@${e.assignedTo}>` : '`wolna`'} ︲ ${ts(e.createdAt, 'R')}${e.channelId ? ` ︲ <#${e.channelId}>` : ''}`;
            }),
          }),
        ],
        flags: EPHEMERAL,
        allowedMentions: { parse: [] },
      });
    }
  },
};
