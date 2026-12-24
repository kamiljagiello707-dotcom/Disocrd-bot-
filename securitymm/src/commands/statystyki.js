// /statystyki – zrealizowane tickety, wydana kaska i prowizje (to samo co na #statystyki)
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const stats = require('../modules/stats.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('statystyki').setDescription('Zrealizowane tickety, wydana kaska i prowizje'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forEdit(await stats.widok(i.guild)));
  },
};
