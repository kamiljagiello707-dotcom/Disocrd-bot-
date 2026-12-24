// /depozyt – kto ile teraz trzyma i które transakcje są w sporze (to samo co na #depozyt)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const escrow = require('../modules/escrow.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('depozyt').setDescription('Środki, które trzymają middlemani'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(await escrow.widok(i.guild)));
  },
};
