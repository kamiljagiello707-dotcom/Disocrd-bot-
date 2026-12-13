const { Exchange } = require('../models');
const legitCheck = require('../systems/legitCheck');
const { getConfig } = require('../database/guildConfig');
const { field } = require('../utils/discord');
const { notice } = require('../utils/embeds');
const { UserError } = require('../utils/reply');
const { num } = require('../utils/format');

module.exports = {
  prefix: 'lc',
  allowDM: true,
  async execute(interaction, { action, args }) {
    if (action !== 'form') return;
    const ex = /^[a-f0-9]{24}$/.test(args[0] || '') ? await Exchange.findById(args[0]).lean() : null;
    if (!ex) throw new UserError('Nie znaleziono wymiany.');
    const guild = interaction.client.guilds.cache.get(ex.guildId);
    if (!guild) throw new UserError('Bot nie jest już na tym serwerze.');
    const cfg = await getConfig(ex.guildId);
    const lc = await legitCheck.give(guild, cfg, ex._id, interaction.user.id, field(interaction, 'comment'));
    const payload = { ...notice(`Dziękujemy! Twój legit check **${num(lc.number)}** został opublikowany ✅`, 'success', { ephemeral: false }), components: [] };
    if (interaction.isFromMessage()) return interaction.update(payload);
    return interaction.reply({ ...payload, flags: 64 });
  },
};
