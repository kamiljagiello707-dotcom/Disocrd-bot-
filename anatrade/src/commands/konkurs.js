// /konkurs start | lista – w liście kończysz konkurs wcześniej albo losujesz nową osobę
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const konkursy = require('../modules/konkursy.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('Konkursy')
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Nowy konkurs')
        .addStringOption((o) => o.setName('nagroda').setDescription('np. 500k$ albo Nitro').setRequired(true).setMaxLength(100))
        .addStringOption((o) => o.setName('czas').setDescription('np. 24h albo 3d').setRequired(true).setMaxLength(12))
        .addIntegerOption((o) => o.setName('zwyciezcy').setDescription('Ilu? (domyślnie: 1)').setMinValue(1).setMaxValue(config.giveaway.maxWinners)),
    )
    .addSubcommand((s) => s.setName('lista').setDescription('Zakończ konkurs albo wylosuj nową osobę')),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    if (i.options.getSubcommand() === 'lista') return i.editReply(ui.forEdit(await konkursy.widok(i.guild)));
    const w = await konkursy.start(i.guild, { prize: i.options.getString('nagroda'), czas: i.options.getString('czas'), winners: i.options.getInteger('zwyciezcy') || 1 }, i.user.id);
    return i.editReply(ui.forEdit(konkursy.poStarcie(w)));
  },
};
