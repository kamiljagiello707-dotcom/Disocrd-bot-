// /sprzedawca dodaj | limit | wyrzuc – to samo co w Panelu Admina, tylko szybciej (administracja)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');

const osobaOpt = (o) => o.setName('osoba').setDescription('Kto?').setRequired(true);
const limitOpt = (o) => o.setName('limit').setDescription('Limit w zł, np. 40').setRequired(true).setMinValue(1).setMaxValue(100000);
const ODP = (tresc, typ = 'ok') => ui.notice(tresc, typ, 'Sprzedawcy');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sprzedawca')
    .setDescription('Sprzedawcy z limitem w nicku')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaj sprzedawcę z limitem').addUserOption(osobaOpt).addIntegerOption(limitOpt))
    .addSubcommand((s) => s.setName('limit').setDescription('Zmień limit').addUserOption(osobaOpt).addIntegerOption(limitOpt))
    .addSubcommand((s) => s.setName('wyrzuc').setDescription('Zakończ współpracę (karta na #zmiany)').addUserOption(osobaOpt).addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(200))),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const { guild, member: ja, user } = interaction;
    const admin = require('../modules/admin.js');
    const team = require('../modules/team.js');
    const member = interaction.options.getMember('osoba');
    if (!member || member.user.bot) return interaction.reply(ODP('Wybierz **osobę z serwera** (nie bota)!', 'err'));
    const sub = interaction.options.getSubcommand();
    if (sub === 'wyrzuc') {
      const blad = team.mozna(ja, member);
      if (blad) return interaction.reply(ODP(blad, 'err'));
    }
    await interaction.deferReply({ flags: ui.EPH });
    let odp;
    if (sub === 'dodaj') odp = await admin.dodajSprzedawce(guild, member, interaction.options.getInteger('limit') * 100, user.id);
    if (sub === 'limit') odp = await admin.zmienLimit(guild, member, interaction.options.getInteger('limit') * 100, user.id);
    if (sub === 'wyrzuc') odp = (await team.wyrzuc(guild, member.id, { byId: user.id, powod: interaction.options.getString('powod') })) && `**Wyrzucono** <@${member.id}> z zespołu.`;
    return interaction.editReply(ui.forEdit(odp ? ODP(odp) : ODP(`<@${member.id}> **nie jest** sprzedawcą.`, 'err')));
  },
};
