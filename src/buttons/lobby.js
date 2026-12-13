const lobby = require('../systems/lobby');
const { notice } = require('../utils/embeds');

module.exports = {
  prefix: 'rl',
  async execute(interaction, { action, cfg }) {
    if (action !== 'accept') return;
    const gaveRole = await lobby.acceptRules(interaction.member, cfg);
    return interaction.reply(notice(gaveRole ? 'Dziękujemy! Regulamin zaakceptowany – masz pełny dostęp do serwera. ❄️' : 'Dziękujemy za akceptację regulaminu! ❄️', 'success'));
  },
};
