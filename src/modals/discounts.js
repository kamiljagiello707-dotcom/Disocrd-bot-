const discounts = require('../systems/discounts');
const { field } = require('../utils/discord');
const { embed, theme, EPHEMERAL } = require('../utils/embeds');

module.exports = {
  prefix: 'dc',
  async execute(interaction, { action, cfg }) {
    if (action !== 'checkform') return;
    const d = await discounts.findUsable(interaction.guildId, field(interaction, 'code'), interaction.user.id, null);
    return interaction.reply({
      embeds: [embed(cfg, { emoji: '🎁', section: `KOD ${d.code}`, color: theme.colors.success, description: '✅ Kod jest **aktywny** i możesz go użyć w formularzu wymiany.', lines: discounts.describe(d, cfg.platforms) })],
      flags: EPHEMERAL,
    });
  },
};
