// /warn add | list – ostrzeżenia członków serwera (obsługa); progi kar w config.warns
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const warns = require('../modules/warns.js');

const osoba = (o) => o.setName('member').setDescription('Member').setRequired(true);
module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Member warnings')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((s) => s.setName('add').setDescription('Issue a warning').addUserOption(osoba).addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(true).setMaxLength(300)))
    .addSubcommand((s) => s.setName('list').setDescription('View the active warnings of a member').addUserOption(osoba)),
  async execute(i) {
    const { id } = i.options.getUser('member');
    if (i.options.getSubcommand() === 'add') return warns.wystaw(i, id, i.options.getString('reason'));
    if (!ids.isStaff(i.member)) return i.reply(ui.notice(config.texts.errors.noStaff, 'err'));
    return i.reply(await warns.widok(i.guild, id));
  },
};
