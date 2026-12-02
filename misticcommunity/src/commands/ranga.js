// /ranga nadaj | zabierz | lista – ręczne zarządzanie rangami (bot i tak nadaje je sam po realizacji zamówienia)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const ranks = require('../panels/ranks.js');

const wybor = (o) => o.setName('ranga').setDescription('Która ranga?').setRequired(true).addChoices(...config.ranks.map((r) => ({ name: r.name, value: r.id })));

module.exports = {
  data: new SlashCommandBuilder()
    .setName('ranga')
    .setDescription('Rangi na serwerze')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles)
    .addSubcommand((s) =>
      s
        .setName('nadaj')
        .setDescription('Nadaj albo przedłuż rangę')
        .addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true))
        .addStringOption(wybor)
        .addIntegerOption((o) => o.setName('dni').setDescription('Na ile dni? (puste = jak w configu, 0 = na zawsze)').setMinValue(0)),
    )
    .addSubcommand((s) => s.setName('zabierz').setDescription('Zabierz rangę').addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true)).addStringOption(wybor))
    .addSubcommand((s) => s.setName('lista').setDescription('Aktywne rangi').addUserOption((o) => o.setName('osoba').setDescription('Tylko tej osoby'))),
  async execute(interaction) {
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const sub = interaction.options.getSubcommand();
    if (sub === 'lista') return interaction.reply(ranks.buildLista(interaction.guild.id, interaction.options.getUser('osoba')?.id));
    const u = interaction.options.getUser('osoba');
    const r = ranks.ranga(interaction.options.getString('ranga'));
    if (sub === 'nadaj') {
      const dni = interaction.options.getInteger('dni');
      const w = await ranks.grant(interaction.guild, u.id, r.id, { dni: dni === null ? undefined : dni, by: interaction.user.id });
      return interaction.reply(ui.notice(`<@${u.id}> ma rangę **${r.name}** ${w.expiresAt ? `do ${ui.ts(w.expiresAt, 'f')}` : '**na zawsze**'} ✅`, 'ok'));
    }
    const ok = await ranks.revoke(interaction.guild, u.id, r.id, `zabrana przez ${interaction.user.username}`);
    return interaction.reply(ok ? ui.notice(`Ranga **${r.name}** zabrana <@${u.id}> ✅`, 'ok') : ui.notice(`<@${u.id}> **nie ma** rangi ${r.name} 🤔`, 'err'));
  },
};
