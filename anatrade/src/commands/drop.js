// /drop nagroda [osoby] [czas] – szybki drop na #drop: kto pierwszy, ten lepszy
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const drop = require('../modules/drop.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('drop')
    .setDescription('Szybki drop: kto pierwszy, ten lepszy')
    .addStringOption((o) => o.setName('nagroda').setDescription('np. 100k$').setRequired(true).setMaxLength(100))
    .addIntegerOption((o) => o.setName('osoby').setDescription('Dla ilu osób? (domyślnie: 1)').setMinValue(1).setMaxValue(config.giveaway.maxWinners))
    .addStringOption((o) => o.setName('czas').setDescription('Jak długo? (domyślnie: 24h)').setMaxLength(12)),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    const w = await drop.rzuc(i.guild, { prize: i.options.getString('nagroda'), ile: i.options.getInteger('osoby') || 1, czas: i.options.getString('czas') || '24h' }, i.user.id);
    return i.editReply(ui.forEdit(drop.poRzucie(w)));
  },
};
