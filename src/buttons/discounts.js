const { modal } = require('../utils/discord');

module.exports = {
  prefix: 'dc',
  async execute(interaction, { action }) {
    if (action !== 'check') return;
    return interaction.showModal(modal('dc:checkform', '🔍 Sprawdź kod rabatowy', [{ id: 'code', label: 'Kod', max: 20, placeholder: 'np. ZIMA10' }]));
  },
};
