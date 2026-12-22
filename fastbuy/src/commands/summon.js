// /summon member [deadline] [reason] – wezwanie na ticket, w którym wpisano komendę (obsługa)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const summons = require('../modules/summons.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('summon')
    .setDescription('Summon a person to this ticket')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption((o) => o.setName('member').setDescription('Member').setRequired(true))
    .addIntegerOption((o) => o.setName('deadline').setDescription(`Deadline (default: ${ui.odm(config.summons.defaultH, 'hour')})`).addChoices(...config.summons.hours.map((h) => ({ name: ui.odm(h, 'hour'), value: h }))))
    .addStringOption((o) => o.setName('reason').setDescription('Reason').setMaxLength(300)),
  execute: (i) => summons.wezwij(i, { userId: i.options.getUser('member').id, hours: i.options.getInteger('deadline') || undefined, reason: i.options.getString('reason') || '' }),
};
