// /kary osoba – historia kar i cofanie wybranej
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widok } = require('../modules/kary.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder().setName('kary').setDescription('Historia kar tej osoby').addUserOption((o) => o.setName('osoba').setDescription('Czyja?').setRequired(true)),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widok(i.guild, i.options.getUser('osoba'))));
  },
};
