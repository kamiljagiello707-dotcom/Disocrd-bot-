// /topka co – najwyższe poziomy albo najwięcej muszelek
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const poziomy = require('../modules/poziomy.js');
const muszelki = require('../modules/muszelki.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('topka')
    .setDescription('Najlepsze osoby na serwerze')
    .addStringOption((o) => o.setName('czego').setDescription('Która topka?').setRequired(true).addChoices({ name: 'Poziomy', value: 'poziomy' }, { name: 'Muszelki', value: 'muszelki' })),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await (i.options.getString('czego') === 'muszelki' ? muszelki : poziomy).widokTopka(i.guild)));
  },
};
