// /wydarzenie – lista trwających, przycisk do nowej karty i zakończenie przed czasem
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widok } = require('../modules/wydarzenia.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder().setName('wydarzenie').setDescription('Nowe wydarzenie albo odwołanie'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widok(i.guild)));
  },
};
