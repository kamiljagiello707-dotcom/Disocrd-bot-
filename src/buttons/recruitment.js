const recruitment = require('../systems/recruitment');
const { assertNotBlacklisted } = require('../systems/blacklist');
const { modal } = require('../utils/discord');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');

module.exports = {
  prefix: 'rc',
  async execute(interaction, { action, args, cfg }) {
    if (action === 'apply') {
      await assertNotBlacklisted(interaction.guildId, interaction.user.id);
      return interaction.showModal(recruitment.applyModal(cfg));
    }
    if (action === 'accept' || action === 'reject') {
      if (!isAdmin(interaction.member, cfg)) throw new UserError('Zgłoszenia rozpatruje administracja.');
      return interaction.showModal(
        modal(`rc:decide:${action}:${args[0]}`, action === 'accept' ? 'Przyjmij kandydata' : 'Odrzuć zgłoszenie', [
          { id: 'note', label: 'Wiadomość do kandydata (opcjonalnie)', style: 'paragraph', required: false, max: 300 },
        ]),
      );
    }
  },
};
