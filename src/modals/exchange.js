const exchange = require('../systems/exchange');
const { field } = require('../utils/discord');
const { notice, embed, line, theme } = require('../utils/embeds');
const { btn, row } = require('../utils/discord');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num, money } = require('../utils/format');

module.exports = {
  prefix: 'ex',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;

    if (action === 'form') {
      const [platform, direction, pay, recv] = args;
      // walidacja przed zamknięciem formularza – błąd nie kasuje wybranych opcji
      const prepared = await exchange.prepare(guild, cfg, interaction.user.id, {
        platform,
        direction,
        pay,
        recv,
        amountRaw: field(interaction, 'amount'),
        origin: field(interaction, 'origin'),
        code: field(interaction, 'code'),
      });
      if (interaction.isFromMessage()) await interaction.deferUpdate();
      else await interaction.deferReply({ flags: 64 });
      const { ex, channel } = await exchange.create(interaction, cfg, prepared);
      return interaction.editReply({
        embeds: [
          embed(cfg, {
            emoji: '✅',
            section: `WYMIANA ${num(ex.number)} UTWORZONA`,
            color: theme.colors.success,
            lines: [
              line('💸', 'Kwota', money(ex.amount, ex.currency)),
              line('💰', 'Do otrzymania', money(ex.receiveAmount, ex.receiveCurrency)),
              line('📁', 'Kanał', `<#${channel.id}>`, { code: false }),
            ],
          }),
        ],
        components: [row(btn(exchange.channelUrl(guild.id, channel.id), 'Przejdź do wymiany', '↗️', 'link'))],
      });
    }

    if (action === 'cancelform') {
      const ex = await exchange.load(args[0]);
      const staff = isStaff(interaction.member, cfg, 'exchange');
      if (!staff && ex.userId !== interaction.user.id) throw new UserError('Brak uprawnień.');
      const reason = field(interaction, 'reason') || 'Brak powodu';
      await exchange.cancel(guild, cfg, ex._id, interaction.user.id, reason, { staff });
      return interaction.reply(notice(`Wymiana **${num(ex.number)}** została anulowana. Powód: ${reason}`, 'success', { ephemeral: false }));
    }
  },
};
