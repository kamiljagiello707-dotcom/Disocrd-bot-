// /muszelki stan | dzien | polow | sklepik | wyslij – to samo co menu na #muszelki, tylko szybciej
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const M = require('../modules/muszelki.js');

const { min, max } = config.shells.transfer;
module.exports = {
  data: new SlashCommandBuilder()
    .setName('muszelki')
    .setDescription('Twoje muszelki')
    .addSubcommand((s) => s.setName('stan').setDescription('Ile muszelek jest na koncie').addUserOption((o) => o.setName('osoba').setDescription('Czyje? (puste = Twoje)')))
    .addSubcommand((s) => s.setName('dzien').setDescription('Odbiera nagrodę dnia'))
    .addSubcommand((s) => s.setName('polow').setDescription('Zarzuca wędkę'))
    .addSubcommand((s) => s.setName('sklepik').setDescription('Otwiera sklepik'))
    .addSubcommand((s) =>
      s
        .setName('wyslij')
        .setDescription('Wysyła muszelki innej osobie')
        .addUserOption((o) => o.setName('osoba').setDescription('Dla kogo?').setRequired(true))
        .addIntegerOption((o) => o.setName('ile').setDescription('Ile muszelek?').setRequired(true).setMinValue(min).setMaxValue(max)),
    ),
  async execute(i) {
    const user = i.options.getUser('osoba') || i.user;
    await i.deferReply({ flags: ui.EPH });
    const co = {
      stan: () => M.widokStan(i.guild, user, user.id === i.user.id),
      dzien: () => M.nagrodaDnia(i),
      polow: () => M.polow(i),
      sklepik: () => M.widokSklepu(i),
      wyslij: () => M.wyslij(i, i.options.getUser('osoba').id, i.options.getInteger('ile')),
    }[i.options.getSubcommand()];
    return i.editReply(ui.forReply(await co()));
  },
};
