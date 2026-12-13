const events = require('../systems/events');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');

module.exports = {
  prefix: 'evt',
  async execute(interaction, { action, cfg }) {
    if (action !== 'pick') return;
    if (!isAdmin(interaction.member, cfg)) throw new UserError('Brak uprawnień.');
    const e = await events.load(interaction.values[0], interaction.guildId);
    return interaction.update(events.manageView(cfg, e));
  },
};
