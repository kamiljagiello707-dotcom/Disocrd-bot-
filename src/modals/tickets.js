const tickets = require('../systems/tickets');
const { field, btn, row } = require('../utils/discord');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { clean } = require('../utils/format');

module.exports = {
  prefix: 'tk',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    if (action === 'form') {
      await interaction.deferReply({ flags: EPHEMERAL });
      const { channel } = await tickets.create(guild, cfg, interaction.user, args[0], {
        topic: clean(field(interaction, 'topic')).slice(0, 80),
        description: clean(field(interaction, 'description')).slice(0, 1000),
      });
      return interaction.editReply({
        ...notice(`Twój ticket został utworzony ➜ <#${channel.id}>`, 'success', { ephemeral: false }),
        components: [row(btn(`https://discord.com/channels/${guild.id}/${channel.id}`, 'Przejdź do ticketu', '↗️', 'link'))],
      });
    }
    if (action === 'reason') {
      const t = await tickets.load(args[0], guild.id);
      const staff = isStaff(interaction.member, cfg, 'ticket');
      if (!staff && t.ownerId !== interaction.user.id) throw new UserError('Brak uprawnień.');
      const reason = clean(field(interaction, 'reason'));
      await interaction.reply(notice(`Zamykam ticket za ${cfg.settings?.closeDelaySeconds ?? 5} s. Powód: ${reason}`, 'info', { ephemeral: false }));
      return tickets.close(guild, cfg, t, interaction.user.id, guild.channels.cache.get(t.channelId) || interaction.channel, reason);
    }
  },
};
