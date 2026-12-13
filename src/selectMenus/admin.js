const admin = require('../systems/admin');
const { isAdmin } = require('../utils/permissions');
const { UserError } = require('../utils/reply');

module.exports = {
  prefix: 'adm',
  async execute(interaction, { action, cfg }) {
    if (!isAdmin(interaction.member, cfg)) throw new UserError('Panel administracyjny jest dostępny tylko dla administracji.');
    if (action !== 'section') throw new UserError('Nieznana akcja panelu.');
    const { flags, ...payload } = await admin.view(interaction.guild, cfg, interaction.values[0]);
    return interaction.update(payload);
  },
};
