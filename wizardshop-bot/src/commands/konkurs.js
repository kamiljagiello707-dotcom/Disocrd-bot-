// /konkurs – trwające konkursy: nowy, koniec przed czasem i losowanie nowej osoby
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widok } = require('../modules/konkursy.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('konkurs').setDescription('Nowy konkurs, koniec albo nowe losowanie'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widok(i.guild)));
  },
};
