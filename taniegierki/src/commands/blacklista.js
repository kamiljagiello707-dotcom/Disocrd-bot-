// /blacklista dodaj | usun | sprawdz – szybka obsługa black listy (dodawanie i zdejmowanie: administracja)
const { SlashCommandBuilder, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const bl = require('../modules/blacklist.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('blacklista')
    .setDescription('Black lista Tanie Gierki')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj osobę (administracja)')
        .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
        .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(400))
        .addStringOption((o) => o.setName('dowod').setDescription('Link do dowodu').setMaxLength(400)),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('Zdejmij osobę (administracja)').addStringOption((o) => o.setName('id').setDescription('ID osoby').setRequired(true)))
    .addSubcommand((s) => s.setName('sprawdz').setDescription('Sprawdź osobę').addStringOption((o) => o.setName('kto').setDescription('ID albo nick').setRequired(true))),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'sprawdz') {
      const b = await bl.znajdz(interaction.guildId, interaction.options.getString('kto'));
      return interaction.reply(b ? ui.notice(`<@${b.userId}> **jest** na __Black Liście__ - powód: ${ui.code(b.reason)}`, 'err', 'Black Lista') : ui.notice('**Czysto** - tej osoby nie ma na liście.', 'ok', 'Black Lista'));
    }
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (sub === 'usun') {
      const id = interaction.options.getString('id').replace(/\D/g, '');
      const b = ids.SNOWFLAKE.test(id) && (await bl.usun(interaction.guild, id, interaction.user.id));
      return interaction.editReply(ui.forEdit(b ? ui.notice(`**Zdjęto** <@${id}> z listy.`, 'ok', 'Black Lista') : ui.notice('Tej osoby **nie ma** na liście.', 'err')));
    }
    const u = interaction.options.getUser('osoba');
    await bl.dodaj(interaction.guild, { userId: u.id, tag: u.username, reason: interaction.options.getString('powod'), proof: interaction.options.getString('dowod') || '', addedBy: interaction.user.id });
    return interaction.editReply(ui.forEdit(ui.notice(`**Dodano** <@${u.id}> na black listę.`, 'ok', 'Black Lista')));
  },
};
