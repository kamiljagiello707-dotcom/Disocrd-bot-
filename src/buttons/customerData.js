const customerData = require('../systems/customerData');
const { notice, EPHEMERAL } = require('../utils/embeds');
const { btn, row } = require('../utils/discord');
const { assertNotBlacklisted } = require('../systems/blacklist');

module.exports = {
  prefix: 'cd',
  async execute(interaction, { action, cfg }) {
    const { guildId, user } = interaction;
    switch (action) {
      case 'edit':
        await assertNotBlacklisted(guildId, user.id);
        return interaction.showModal(await customerData.editModal(cfg, guildId, user.id));
      case 'view':
        return interaction.reply(customerData.view(cfg, await customerData.read(guildId, user.id)));
      case 'delete':
        return interaction.reply({
          ...notice('Na pewno usunąć Twoje dane do wypłaty?', 'warning'),
          components: [row(btn('cd:deleteok', 'Tak, usuń', '🗑️', 'danger'))],
          flags: EPHEMERAL,
        });
      case 'deleteok': {
        const removed = await customerData.remove(guildId, user.id);
        return interaction.update({ ...notice(removed ? 'Twoje dane zostały usunięte.' : 'Nie masz zapisanych danych.', removed ? 'success' : 'info', { ephemeral: false }), components: [] });
      }
    }
  },
};
