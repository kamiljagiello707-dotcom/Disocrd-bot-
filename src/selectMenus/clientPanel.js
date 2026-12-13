const { VIEWS } = require('../systems/clientPanel');
const { UserError } = require('../utils/reply');

module.exports = {
  prefix: 'cp',
  async execute(interaction, { action, cfg }) {
    if (action !== 'menu') return;
    const view = VIEWS[interaction.values[0]];
    if (!view) throw new UserError('Nieznana opcja.');
    await interaction.reply(await view(interaction.guild, cfg, interaction.user));
    // reset menu w panelu, żeby można było wybrać tę samą opcję ponownie
    interaction.message.edit({ components: interaction.message.components }).catch(() => {});
  },
};
