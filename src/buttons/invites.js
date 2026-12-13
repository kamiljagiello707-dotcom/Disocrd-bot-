const invites = require('../systems/invites');

module.exports = {
  prefix: 'iv',
  async execute(interaction, { action, cfg }) {
    if (action === 'me') return interaction.reply(await invites.statsView(interaction.guild, cfg, interaction.user.id));
    if (action === 'top') return interaction.reply(await invites.rankingView(interaction.guild, cfg));
  },
};
