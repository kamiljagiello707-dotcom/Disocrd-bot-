const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const ui = require('../style/ui');
const registry = require('../panels/registry');
const { odp } = require('../util');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panele')
    .setDescription('Odświeża wszystkie panele (brakujące wysyła od nowa)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),
  async execute(i) {
    await i.deferReply({ flags: MessageFlags.Ephemeral });
    const ile = await registry.refreshAll(i.guild, { wyslij: true });
    return odp(i, ui.notice(`**Gotowe!** Odświeżone panele: ${ui.code(ile)}.`, 'ok'));
  },
};
