// /licznik co liczba – ręczna zmiana licznika legit checków albo opinii (np. po przenosinach z innego serwera)
const config = require('../config.js');
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const ui = require('../style/ui.js');
const legit = require('../panels/legit.js');
const reviews = require('../panels/reviews.js');
const { log } = require('../logs.js');

const CO = { legit: ['Legit checki', legit], opinie: ['Opinie', reviews] };

module.exports = {
  data: new SlashCommandBuilder()
    .setName('licznik')
    .setDescription('Ustaw licznik legit checków albo opinii')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('co').setDescription('Który licznik?').setRequired(true).addChoices({ name: 'Legit checki', value: 'legit' }, { name: 'Opinie', value: 'opinie' }))
    .addIntegerOption((o) => o.setName('liczba').setDescription('Nowa wartość').setRequired(true).setMinValue(0).setMaxValue(1000000)),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const co = interaction.options.getString('co');
    const liczba = interaction.options.getInteger('liczba');
    const [nazwa, modul] = CO[co];
    await modul.ustawLicznik(interaction.guild, liczba);
    await interaction.reply(ui.notice(`**${nazwa}**: licznik ustawiony na ${ui.code(liczba)} - nazwa kanału zmieni się __sama__ (Discord pozwala na 2 zmiany / 10 min).`, 'ok'));
    return log(interaction.guild, 'Zmiana Licznika', [ui.row(ui.e('chart'), nazwa, ui.code(liczba)), ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
  },
};
