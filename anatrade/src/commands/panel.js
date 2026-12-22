// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi; stary z innego kanału znika)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const nazwa = (klucz) => config.texts[klucz === 'lcInfo' ? 'lc' : klucz]?.title || klucz;

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...Object.keys(config.panels).map((k) => ({ name: nazwa(k), value: k })))),
  async execute(i) {
    if (!i.member?.permissions?.has(PermissionFlagsBits.Administrator)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const typ = i.options.getString('typ');
    await i.deferReply({ flags: ui.EPH });
    await registry.sendPanel(i.channel, typ);
    return i.editReply(ui.forEdit(ui.notice(`**${nazwa(typ)}** jest już na __tym kanale__.`, 'ok')));
  },
};
