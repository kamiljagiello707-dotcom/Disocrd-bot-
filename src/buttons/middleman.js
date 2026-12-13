const middleman = require('../systems/middleman');
const { assertNotBlacklisted } = require('../systems/blacklist');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { modal } = require('../utils/discord');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'mm',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    const userId = interaction.user.id;

    if (action === 'open') {
      await assertNotBlacklisted(guild.id, userId);
      return interaction.showModal(middleman.requestModal());
    }

    const r = await middleman.load(args[0], guild.id);
    const staff = isStaff(interaction.member, cfg, 'middleman');
    const party = [r.requesterId, r.otherPartyId].includes(userId);
    const channel = guild.channels.cache.get(r.channelId) || interaction.channel;

    switch (action) {
      case 'claim':
        if (!staff) throw new UserError('Zgłoszenie może przejąć tylko middleman.');
        await middleman.assign(guild, cfg, r, userId, userId);
        return interaction.reply(notice(`Przejąłeś zgłoszenie **${num(r.number)}**.`, 'success'));
      case 'start':
        if (r.assignedTo !== userId && !staff) throw new UserError('Realizację rozpoczyna przypisany middleman.');
        await middleman.start(guild, cfg, r, userId);
        return interaction.reply(notice('Rozpoczęto realizację. Po zakończeniu obie strony i middleman klikają **Potwierdź zakończenie**.', 'success', { ephemeral: false }));
      case 'confirm': {
        const upd = await middleman.confirm(guild, cfg, r, userId);
        return interaction.reply(
          notice(upd.status === 'completed' ? 'Wszyscy potwierdzili – wymiana zakończona! ✅' : 'Twoje potwierdzenie zostało zapisane.', 'success', { ephemeral: upd.status !== 'completed' }),
        );
      }
      case 'cancel':
        if (!staff && !party) throw new UserError('Brak uprawnień.');
        if (!staff && r.status !== 'pending') throw new UserError('Po przypisaniu middlemana anulować może tylko obsługa.');
        return interaction.showModal(modal(`mm:cancelform:${r._id}`, `Anuluj ${num(r.number)}`, [{ id: 'reason', label: 'Powód anulowania', style: 'paragraph', max: 300 }]));
      case 'history':
        if (!staff && !party) throw new UserError('Brak uprawnień.');
        return interaction.reply({ embeds: [middleman.historyEmbed(cfg, r)], flags: EPHEMERAL, allowedMentions: { parse: [] } });
      case 'close':
        if (!staff && !party) throw new UserError('Brak uprawnień.');
        if (!['completed', 'cancelled'].includes(r.status)) throw new UserError('Kanał można zamknąć po zakończeniu lub anulowaniu.');
        await interaction.reply(notice(`Zamykam kanał za ${cfg.settings?.closeDelaySeconds ?? 5} s…`, 'info', { ephemeral: false }));
        return middleman.close(guild, cfg, r, userId, channel);
      default:
        throw new UserError('Nieznana akcja.');
    }
  },
};
