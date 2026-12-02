// /lc top | ustaw – legit checki
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const legit = require('../panels/legit.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lc')
    .setDescription('Legit checki')
    .addSubcommand((s) => s.setName('top').setDescription('Topka sprzedawców wg legit checków'))
    .addSubcommand((s) => s.setName('ustaw').setDescription('Ustaw licznik legit checków (administracja)').addIntegerOption((o) => o.setName('liczba').setDescription('Ile LC?').setRequired(true).setMinValue(0))),
  async execute(interaction) {
    if (interaction.options.getSubcommand() === 'top') return interaction.reply(legit.buildTop(interaction.guild));
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const n = interaction.options.getInteger('liczba');
    await legit.ustawLicznik(interaction.guild, n);
    return interaction.reply(ui.notice(`Licznik LC ustawiony na ${ui.code(n)} – nazwa kanału zmieni się __za chwilę__ ✅`, 'ok'));
  },
};
