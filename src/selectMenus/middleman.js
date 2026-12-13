const middleman = require('../systems/middleman');
const { notice } = require('../utils/embeds');
const { isStaff } = require('../utils/permissions');
const { UserError } = require('../utils/reply');

module.exports = {
  prefix: 'mm',
  async execute(interaction, { action, args, cfg }) {
    if (action !== 'assign') return;
    const r = await middleman.load(args[0], interaction.guildId);
    const allowed = isStaff(interaction.member, cfg, 'middleman') || [r.requesterId, r.otherPartyId].includes(interaction.user.id);
    if (!allowed) throw new UserError('Middlemana wybierają strony wymiany lub obsługa.');
    await middleman.assign(interaction.guild, cfg, r, interaction.values[0], interaction.user.id);
    return interaction.reply(notice(`Wybrano middlemana <@${interaction.values[0]}>.`, 'success'));
  },
};
