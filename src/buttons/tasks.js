const tasks = require('../systems/tasks');

module.exports = {
  prefix: 'ts',
  async execute(interaction, { action, cfg }) {
    if (action === 'progress') return interaction.reply(await tasks.progressView(interaction.guild, cfg, interaction.user.id));
  },
};
