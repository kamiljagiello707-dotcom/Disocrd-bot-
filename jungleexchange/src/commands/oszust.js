// /oszust dodaj | usun | sprawdz | lista – lista oszustów
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const scammers = require('../panels/scammers.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('oszust')
    .setDescription('Lista oszustów')
    .addSubcommand((s) => s.setName('sprawdz').setDescription('Sprawdź, czy ktoś jest na liście oszustów').addStringOption((o) => o.setName('kto').setDescription('ID, nick, mail PayPal, numer albo adres portfela').setRequired(true).setMinLength(3).setMaxLength(100)))
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj oszusta na listę (obsługa)')
        .addStringOption((o) => o.setName('powod').setDescription('Co zrobił?').setRequired(true).setMaxLength(900))
        .addUserOption((o) => o.setName('osoba').setDescription('Kto? (albo wpisz ID / nick niżej)'))
        .addStringOption((o) => o.setName('id').setDescription('ID oszusta (jeśli go nie ma na serwerze)').setMaxLength(20))
        .addStringOption((o) => o.setName('nick').setDescription('Nick oszusta').setMaxLength(60))
        .addStringOption((o) => o.setName('kwota').setDescription('Na ile oszukał? np. 50 PLN').setMaxLength(40))
        .addStringOption((o) => o.setName('dane').setDescription('Jego mail / numer / adres portfela').setMaxLength(200)),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('Usuń z listy oszustów (obsługa)').addStringOption((o) => o.setName('kto').setDescription('Numer z listy (#), ID albo nick').setRequired(true)))
    .addSubcommand((s) => s.setName('lista').setDescription('Ostatnio dodani oszuści')),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'sprawdz') return interaction.reply(scammers.buildWynik(interaction.options.getString('kto')));
    if (sub === 'lista') return interaction.reply(scammers.buildLista());
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    if (sub === 'dodaj') {
      const osoba = interaction.options.getUser('osoba');
      return scammers.dodajZFormularza(interaction, {
        id: osoba?.id || interaction.options.getString('id') || '',
        nick: interaction.options.getString('nick') || osoba?.username || '',
        powod: interaction.options.getString('powod'),
        kwota: interaction.options.getString('kwota') || '',
        dane: interaction.options.getString('dane') || '',
      });
    }
    await interaction.deferReply({ flags: ui.EPH });
    const x = await scammers.usun(interaction.guild, interaction.options.getString('kto'), interaction.user.id);
    return interaction.editReply(ui.forEdit(x ? ui.notice(`${ui.code(`#${x.num}`)} ${ui.code(x.tag || 'nieznany')} **usunięty** z listy${x.userId && config.scammers.action === 'ban' ? ' i __odbanowany__' : ''} ✅`, 'ok') : ui.notice('Nie ma **nikogo takiego** na liście 🤔', 'err')));
  },
};
