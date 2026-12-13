const { history } = require('../systems/clientPanel');

module.exports = {
  prefix: 'cp',
  async execute(interaction, { action, args, cfg }) {
    if (action === 'hist') {
      const { flags, ...payload } = await history(interaction.guild, cfg, interaction.user, Number(args[0]) || 0);
      return interaction.update(payload);
    }
  },
};
