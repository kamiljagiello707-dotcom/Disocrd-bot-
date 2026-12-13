const commission = require('../systems/commission');
const { readDefaults } = require('../utils/selectState');

module.exports = {
  prefix: 'cc',
  async execute(interaction, { action, args, cfg }) {
    if (action !== 'sel') return;
    const state = readDefaults(interaction.message, 'cc:sel:');
    state[args[0]] = interaction.values[0];
    return interaction.update(await commission.renderCalcStart(cfg, state));
  },
};
