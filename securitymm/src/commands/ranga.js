// /ranga daj | zabierz – rangi zespołu z config.team.manage (awans i degradacja jednym ruchem); middlemana dodaje /middleman
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const team = require('../modules/team.js');

const osoba = (o) => o.setName('osoba').setDescription('Kto?').setRequired(true);
const ranga = (o) => o.setName('ranga').setDescription('Jaka ranga?').setRequired(true).addChoices(...config.team.manage.map((k) => ({ name: team.nazwa(k), value: k })));
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('ranga')
    .setDescription('Daje i zabiera rangi w zespole')
    .addSubcommand((s) => s.setName('daj').setDescription('Daje rangę (stara znika sama)').addUserOption(osoba).addStringOption(ranga))
    .addSubcommand((s) => s.setName('zabierz').setDescription('Zabiera rangę').addUserOption(osoba).addStringOption(ranga).addStringOption((o) => o.setName('powod').setDescription('Powód').setMaxLength(200))),
  async execute(i) {
    const member = i.options.getMember('osoba');
    const klucz = i.options.getString('ranga');
    const zakaz = team.mozna(i.member, member) || (team.mozeDac(i.member, klucz) ? null : 'To jest **taka sama** albo __wyższa__ ranga niż Twoja.');
    if (zakaz) return i.reply(ODP(zakaz, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const w = i.options.getSubcommand() === 'daj' ? await team.dajRange(i.guild, member, klucz, i.user.id) : await team.zabierzRange(i.guild, member, klucz, i.user.id, ui.clean(i.options.getString('powod')));
    return i.editReply(ui.forEdit(w.blad ? ODP(w.blad, 'err') : ODP(w.tekst)));
  },
};
