// /statystyki – liczby serwera (to samo co na #statystyki)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const stats = require('../modules/stats.js');

module.exports = {
  data: new SlashCommandBuilder().setName('statystyki').setDescription('Ile już razem zrobiliśmy'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(await stats.widok(i.guild)));
  },
};
