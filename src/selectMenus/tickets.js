const tickets = require('../systems/tickets');
const { notice } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');

module.exports = {
  prefix: 'tk',
  async execute(interaction, { action, args, cfg }) {
    if (action === 'open') {
      const category = interaction.values[0];
      await tickets.assertCanOpen(interaction.guild, cfg, interaction.user.id);
      await interaction.showModal(tickets.ticketModal(category));
      // reset menu, żeby kategorię można było wybrać ponownie
      interaction.message.edit({ components: interaction.message.components }).catch(() => {});
      return;
    }
    if (action === 'adduser') {
      const t = await tickets.load(args[0], interaction.guildId);
      if (!isStaff(interaction.member, cfg, 'ticket') && t.ownerId !== interaction.user.id) throw new UserError('Brak uprawnień.');
      const channel = interaction.guild.channels.cache.get(t.channelId);
      if (!channel) throw new UserError('Kanał ticketu już nie istnieje.');
      for (const userId of interaction.values) await tickets.addMember(interaction.guild, cfg, t, userId, interaction.user.id, channel);
      return interaction.update({ ...notice(`Dodano: ${interaction.values.map((id) => `<@${id}>`).join(', ')}`, 'success', { ephemeral: false }), components: [] });
    }
  },
};
