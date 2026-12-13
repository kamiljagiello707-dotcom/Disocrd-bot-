const middleman = require('../systems/middleman');
const { field, fieldUser, btn, row } = require('../utils/discord');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'mm',
  async execute(interaction, { action, args, cfg }) {
    const guild = interaction.guild;
    if (action === 'form') {
      await interaction.deferReply({ flags: EPHEMERAL });
      const { request, channel } = await middleman.create(guild, cfg, interaction.user, {
        other: fieldUser(interaction, 'other'),
        subject: field(interaction, 'subject'),
        value: field(interaction, 'value'),
        details: field(interaction, 'details'),
      });
      return interaction.editReply({
        ...notice(`Zgłoszenie **${num(request.number)}** utworzone ➜ <#${channel.id}>`, 'success', { ephemeral: false }),
        components: [row(btn(`https://discord.com/channels/${guild.id}/${channel.id}`, 'Przejdź do zgłoszenia', '↗️', 'link'))],
      });
    }
    if (action === 'cancelform') {
      const r = await middleman.load(args[0], guild.id);
      const staff = isStaff(interaction.member, cfg, 'middleman');
      if (!staff && ![r.requesterId, r.otherPartyId].includes(interaction.user.id)) throw new UserError('Brak uprawnień.');
      const reason = field(interaction, 'reason') || 'Brak powodu';
      await middleman.cancel(guild, cfg, r, interaction.user.id, reason);
      return interaction.reply(notice(`Zgłoszenie **${num(r.number)}** anulowane. Powód: ${reason}`, 'success', { ephemeral: false }));
    }
  },
};
