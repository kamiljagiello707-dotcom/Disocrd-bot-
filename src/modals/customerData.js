const customerData = require('../systems/customerData');
const { field } = require('../utils/discord');
const { notice } = require('../utils/embeds');

module.exports = {
  prefix: 'cd',
  async execute(interaction, { action, cfg }) {
    if (action !== 'form') return;
    await customerData.save(interaction.guildId, interaction.user.id, cfg, {
      method: field(interaction, 'method'),
      account: field(interaction, 'account'),
      holder: field(interaction, 'holder'),
      nick: field(interaction, 'nick'),
      notes: field(interaction, 'notes'),
    });
    return interaction.reply(notice('Dane zapisane i zaszyfrowane 🔐 Obsługa zobaczy je w Twoich wymianach.', 'success'));
  },
};
