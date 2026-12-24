// /middleman dodaj | limit | usun | lista – to samo co Panel Admina → Middlemani, tylko szybciej (te same zasady)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const mmTeam = require('../modules/mmTeam.js');
const team = require('../modules/team.js');
const admin = require('../modules/admin.js');
const middlemani = require('../services/middlemani.js');

const osoba = (o) => o.setName('osoba').setDescription('Kto?').setRequired(true);
const RANGI = config.team.mm.map((k) => ({ name: team.nazwa(k), value: k }));
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('middleman')
    .setDescription('Skład middlemanów i limity')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaje middlemana albo zmienia jego rangę')
        .addUserOption(osoba)
        .addStringOption((o) => o.setName('ranga').setDescription('Jaka ranga?').setRequired(true).addChoices(...RANGI))
        .addStringOption((o) => o.setName('limit').setDescription('np. 1000 (puste = limit z rangi)').setMaxLength(10)),
    )
    .addSubcommand((s) => s.setName('limit').setDescription('Zmienia limit').addUserOption(osoba).addStringOption((o) => o.setName('limit').setDescription('np. 1500').setRequired(true).setMaxLength(10)))
    .addSubcommand((s) => s.setName('usun').setDescription('Kończy współpracę').addUserOption(osoba).addStringOption((o) => o.setName('powod').setDescription('np. brak aktywności').setMaxLength(150)))
    .addSubcommand((s) => s.setName('lista').setDescription('Middlemani, limity i rozliczenia')),
  async execute(i) {
    const akcja = i.options.getSubcommand();
    if (akcja === 'lista') {
      await i.deferReply({ flags: ui.EPH });
      return i.editReply(ui.forEdit(await admin.widokListy(i.guild)));
    }
    const user = i.options.getUser('osoba');
    const member = await i.guild.members.fetch(user.id).catch(() => null);
    // usunąć da się też osobę, której już nie ma na serwerze
    const zakaz = akcja === 'usun' && !member ? null : mmTeam.nieWolno(i.member, member);
    if (zakaz) return i.reply(ODP(zakaz, 'err'));
    const jest = await middlemani.aktywny(i.guildId, user.id);
    if (akcja !== 'dodaj' && !jest) return i.reply(ODP(`<@${user.id}> **nie jest** __middlemanem__.`, 'err'));
    if (akcja === 'usun') {
      const n = await mmTeam.zeSrodkami(i.guildId, user.id);
      if (n) return i.reply(ODP(mmTeam.zajety(n), 'err'));
      await i.deferReply({ flags: ui.EPH });
      const tekst = await mmTeam.usun(i.guild, user.id, { byId: i.user.id, powod: ui.clean(i.options.getString('powod')) });
      return i.editReply(ui.forEdit(ODP(tekst || `<@${user.id}> **nie jest** już __middlemanem__.`)));
    }
    const ranga = akcja === 'dodaj' ? i.options.getString('ranga') : mmTeam.rangaMm(member) || config.team.mm.at(-1);
    const { limitGr, blad } = mmTeam.limitZ(i.options.getString('limit'), ranga);
    if (blad) return i.reply(ODP(blad, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const w = await mmTeam.dodaj(i.guild, member, { ranga, limitGr, byId: i.user.id });
    return i.editReply(ui.forEdit(w.blad ? ODP(w.blad, 'err') : ODP(w.tekst)));
  },
};
