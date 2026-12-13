const commission = require('../systems/commission');
const pricing = require('../systems/pricing');
const { readDefaults } = require('../utils/selectState');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { UserError } = require('../utils/reply');

module.exports = {
  prefix: 'cc',
  async execute(interaction, { action, cfg }) {
    if (action === 'open') {
      if (!cfg.platforms.some((p) => p.enabled)) return interaction.reply(notice('Administracja nie dodała jeszcze żadnej platformy.', 'info'));
      return interaction.reply({ ...(await commission.renderCalcStart(cfg)), flags: EPHEMERAL });
    }
    if (action === 'next') {
      const state = readDefaults(interaction.message, 'cc:sel:');
      const offer = state.platform && state.direction ? await pricing.getOffer(cfg, state.platform, state.direction) : null;
      if (!offer) throw new UserError('Wybierz dostępną platformę i kierunek wymiany.');
      return interaction.showModal(commission.calcModal(offer, state));
    }
  },
};
