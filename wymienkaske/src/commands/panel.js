// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi; stary z innego kanału znika)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const TYTUL = (k) => (k === 'lcInfo' ? config.texts.lc : config.texts[k]).title;

module.exports = {
  dostep: 'setup',
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel na ten kanał')
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...Object.keys(config.panels).map((k) => ({ name: TYTUL(k), value: k })))),
  async execute(i) {
    const typ = i.options.getString('typ');
    await i.deferReply({ flags: ui.EPH });
    await registry.sendPanel(i.channel, typ);
    return i.editReply(ui.forReply(ui.notice(`**${TYTUL(typ)}** wisi już na __tym kanale__.`)));
  },
};
