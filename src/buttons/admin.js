const admin = require('../systems/admin');
const { PANELS, refresh } = require('../systems/panels');
const { getConfig } = require('../database/guildConfig');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');

module.exports = {
  prefix: 'adm',
  async execute(interaction, { action, cfg }) {
    if (!isAdmin(interaction.member, cfg)) throw new UserError('Panel administracyjny jest dostępny tylko dla administracji.');
    switch (action) {
      case 'refresh': {
        await interaction.deferReply({ flags: EPHEMERAL });
        const fresh = await getConfig(interaction.guildId, { fresh: true });
        const types = Object.keys(PANELS).filter((t) => fresh.panels?.[t]?.messageId);
        await refresh(interaction.guild, ...types);
        await audit(interaction.guild, interaction.user.id, 'Odświeżenie paneli', `${types.length} paneli`);
        return interaction.editReply(notice(`Odświeżono **${types.length}** paneli.`, 'success', { ephemeral: false }));
      }
      case 'branding':
        return interaction.showModal(admin.brandingModal(cfg));
      case 'settings':
        return interaction.showModal(admin.settingsModal(cfg));
      case 'rules':
        return interaction.showModal(admin.rulesModal(cfg));
      case 'reactions':
        return interaction.showModal(admin.reactionsModal(cfg));
      default:
        throw new UserError('Nieznana akcja panelu.');
    }
  },
};
