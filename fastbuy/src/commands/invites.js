// /invites check [member] – licznik zaproszeń (każdy); /invites bonus – ręczna korekta (administracja)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const invites = require('../modules/invites.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('invites')
    .setDescription('Server invites')
    .addSubcommand((s) => s.setName('check').setDescription('View invites').addUserOption((o) => o.setName('member').setDescription('Member (empty = you)')))
    .addSubcommand((s) =>
      s
        .setName('bonus')
        .setDescription('Add or subtract invites (administrators only)')
        .addUserOption((o) => o.setName('member').setDescription('Member').setRequired(true))
        .addIntegerOption((o) => o.setName('amount').setDescription('Use a negative number to subtract').setRequired(true).setMinValue(-1000).setMaxValue(1000)),
    ),
  async execute(i) {
    const user = i.options.getUser('member') || i.user;
    if (i.options.getSubcommand() === 'check') return i.reply(await invites.widokMoje(i.guild, user, user.id === i.user.id ? 'My Invites' : 'Invites'));
    if (!ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const razem = await invites.bonus(i.guild, user, i.options.getInteger('amount'), i.user.id);
    return i.editReply(ui.forEdit(ui.notice(`<@${user.id}> now has ${ui.code(ui.odm(razem, 'invite'))}.`, 'ok', 'Invites')));
  },
};
