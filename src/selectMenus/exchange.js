const exchange = require('../systems/exchange');
const { readDefaults } = require('../utils/selectState');

module.exports = {
  prefix: 'ex',
  async execute(interaction, { action, args, cfg }) {
    if (action !== 'sel') return;
    const state = readDefaults(interaction.message, 'ex:sel:');
    state[args[0]] = interaction.values[0];
    return interaction.update(await exchange.renderStart(cfg, state));
  },
};
