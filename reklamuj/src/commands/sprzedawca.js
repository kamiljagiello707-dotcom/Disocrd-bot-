// /sprzedawca dodaj | limit | usun – to samo co Panel Admina → Sprzedawcy, tylko szybciej (administracja)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const sellers = require('../modules/sellers.js');
const team = require('../modules/team.js');

const osoba = (o) => o.setName('osoba').setDescription('Kto?').setRequired(true);
const limit = (o) => o.setName('limit').setDescription(`Limit w ${config.currency}, np. 20`).setRequired(true).setMinValue(1).setMaxValue(100000);
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sprzedawca')
    .setDescription('Sprzedawcy i ich limity')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaje sprzedawcę z limitem w nicku').addUserOption(osoba).addIntegerOption(limit))
    .addSubcommand((s) => s.setName('limit').setDescription('Zmienia limit sprzedawcy').addUserOption(osoba).addIntegerOption(limit))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa sprzedawcę').addUserOption(osoba).addStringOption((o) => o.setName('powod').setDescription('Powód').setRequired(true).setMaxLength(200))),
  async execute(i) {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    const sub = i.options.getSubcommand();
    const member = i.options.getMember('osoba');
    const zakaz = sub === 'usun' ? team.mozna(i.member, member) : sellers.nieWolno(member);
    if (zakaz) return i.reply(ODP(zakaz, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const limitGr = (i.options.getInteger('limit') || 0) * 100;
    const RUCHY = {
      dodaj: () => sellers.dodaj(i.guild, member, limitGr, i.user.id),
      limit: () => sellers.zmienLimit(i.guild, member, limitGr, i.user.id),
      usun: () => sellers.usun(i.guild, member.id, { byId: i.user.id, powod: ui.clean(i.options.getString('powod')) }),
    };
    const wynik = await RUCHY[sub]();
    return i.editReply(ui.forEdit(wynik ? ODP(wynik) : ODP(`<@${member.id}> **nie jest** __sprzedawcą__.`, 'err')));
  },
};
