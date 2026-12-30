// /promocja – niższe prowizje na czas (ogłoszenie, przeliczanie i koniec robią się same)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widok } = require('../modules/promos.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('promocja').setDescription('Niższe prowizje na czas albo koniec promocji'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widok(i.guild)));
  },
};
