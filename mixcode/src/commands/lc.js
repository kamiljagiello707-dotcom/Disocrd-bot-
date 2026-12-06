// /lc ustaw – ręczna zmiana licznika legit checków (np. po przenosinach z innego bota)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const legit = require('../panels/legit.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lc')
    .setDescription('Legit checki')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) => s.setName('ustaw').setDescription('Ustaw licznik legit checków').addIntegerOption((o) => o.setName('liczba').setDescription('Ile LC?').setRequired(true).setMinValue(0))),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const n = interaction.options.getInteger('liczba');
    await legit.ustawLicznik(interaction.guild, n);
    return interaction.reply(ui.notice(`Licznik LC ustawiony na ${ui.code(n)} - nazwa kanału zmieni się __za chwilę__ ✅`, 'ok'));
  },
};
