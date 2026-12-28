// /ankieta – lista trwających, przycisk do nowej karty i zakończenie przed czasem
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widok } = require('../modules/ankiety.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder().setName('ankieta').setDescription('Nowa ankieta albo koniec trwającej'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widok(i.guild)));
  },
};
