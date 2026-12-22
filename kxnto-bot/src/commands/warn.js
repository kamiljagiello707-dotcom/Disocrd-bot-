// /warn osoba powód – ostrzeżenie (zespół); /warn sprawdz osoba – lista z możliwością zdjęcia
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const warns = require('../modules/warns.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Ostrzeżenia kxnto™')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((s) =>
      s
        .setName('daj')
        .setDescription('Daj ostrzeżenie')
        .addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true))
        .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300)),
    )
    .addSubcommand((s) => s.setName('sprawdz').setDescription('Ostrzeżenia osoby').addUserOption((o) => o.setName('osoba').setDescription('Kogo?').setRequired(true))),
  async execute(interaction) {
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noStaff, 'err'));
    const u = interaction.options.getUser('osoba');
    if (interaction.options.getSubcommand() === 'sprawdz') return interaction.reply(await warns.widok(interaction.guild, u.id));
    if (u.bot) return interaction.reply(ui.notice('Botów **nie ostrzegamy** - my je __kodujemy__!', 'err'));
    const { liczba, kara } = await warns.dodaj(interaction.guild, u, interaction.user.id, interaction.options.getString('powod'));
    return interaction.reply(ui.notice(`**Ostrzeżenie dla** <@${u.id}> - aktywne: ${ui.code(liczba)}, kara: ${ui.code(kara)}.`, 'ok', 'Ostrzeżenie'));
  },
};
