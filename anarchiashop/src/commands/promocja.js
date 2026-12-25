// /promocja – więcej kaski za tę samą cenę na czas (ogłoszenie, ceny i koniec robią się same)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widok } = require('../modules/promos.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('promocja').setDescription('Nowa promocja na cenniki albo jej koniec'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widok(i.guild)));
  },
};
