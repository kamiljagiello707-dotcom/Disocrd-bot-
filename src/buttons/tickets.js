const { ActionRowBuilder, UserSelectMenuBuilder } = require('discord.js');
const tickets = require('../systems/tickets');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { btn, row, modal } = require('../utils/discord');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { buildTranscript } = require('../utils/transcript');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'tk',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    const t = await tickets.load(args[0], guild.id);
    const staff = isStaff(interaction.member, cfg, t.category === 'exchange' ? 'exchange' : 'ticket');
    const owner = t.ownerId === interaction.user.id;
    const channel = guild.channels.cache.get(t.channelId) || interaction.channel;

    switch (action) {
      case 'claim':
        if (!staff) throw new UserError('Ticket może przejąć tylko obsługa.');
        await tickets.claim(guild, cfg, t, interaction.user.id, channel);
        return interaction.reply(notice('Przejąłeś ticket.', 'success'));
      case 'add':
        if (!staff && !owner) throw new UserError('Brak uprawnień.');
        return interaction.reply({
          ...notice('Wybierz osoby, które chcesz dodać do ticketu:', 'info'),
          components: [new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(`tk:adduser:${t._id}`).setPlaceholder('👥 Wybierz użytkowników').setMinValues(1).setMaxValues(5))],
          flags: EPHEMERAL,
        });
      case 'close':
        if (!staff && !owner) throw new UserError('Brak uprawnień.');
        if (t.status !== 'open') throw new UserError('Ten ticket jest już zamknięty.');
        return interaction.reply({
          ...notice(`Zamknąć ticket **${num(t.number)}**? Transkrypt trafi do logów i do klienta.`, 'warning'),
          components: [row(btn(`tk:closeok:${t._id}`, 'Zamknij', '🔒', 'danger'), btn(`tk:closereason:${t._id}`, 'Zamknij z powodem', '📝'))],
          flags: EPHEMERAL,
        });
      case 'closeok':
        if (!staff && !owner) throw new UserError('Brak uprawnień.');
        await interaction.update({ ...notice(`Zamykam ticket za ${cfg.settings?.closeDelaySeconds ?? 5} s…`, 'info', { ephemeral: false }), components: [] });
        return tickets.close(guild, cfg, t, interaction.user.id, channel);
      case 'closereason':
        if (!staff && !owner) throw new UserError('Brak uprawnień.');
        return interaction.showModal(modal(`tk:reason:${t._id}`, 'Zamknij ticket', [{ id: 'reason', label: 'Powód zamknięcia', style: 'paragraph', max: 300 }]));
      case 'transcript': {
        if (!staff) throw new UserError('Transkrypt może zapisać tylko obsługa.');
        await interaction.deferReply({ flags: EPHEMERAL });
        const tr = await buildTranscript({ channel, cfg, title: `Ticket ${num(t.number)}` });
        return interaction.editReply({ ...notice('Transkrypt ticketu:', 'success', { ephemeral: false }), files: [tr.attachment()] });
      }
      default:
        throw new UserError('Nieznana akcja.');
    }
  },
};
