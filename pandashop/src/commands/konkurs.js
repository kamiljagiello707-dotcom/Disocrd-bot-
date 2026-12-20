// /konkurs start • zakoncz • reroll – konkursy na #konkursy (tylko administracja)
const { SlashCommandBuilder, ChannelType } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const kasa = require('../services/kasa.js');
const konkursy = require('../modules/konkursy.js');
const { czas } = require('../modules/rabaty.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('Konkursy na serwerze')
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Odpal nowy konkurs')
        .addStringOption((o) => o.setName('nagroda').setDescription('Co jest do wygrania? (np. 500k$ Na Lifesteal)').setRequired(true).setMaxLength(120))
        .addStringOption((o) => o.setName('czas').setDescription('Ile ma trwać? (np. 30m, 12h, 2d)').setRequired(true).setMaxLength(20))
        .addIntegerOption((o) => o.setName('zwyciezcy').setDescription('Ilu zwycięzców?').setMinValue(1).setMaxValue(config.giveaway.maxWinners))
        .addStringOption((o) => o.setName('kasa').setDescription('Kasa dla każdego zwycięzcy (np. 500k) - odbiór na tickecie').setMaxLength(20))
        .addChannelOption((o) => o.setName('kanal').setDescription('Gdzie? (puste = #konkursy)').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),
    )
    .addSubcommand((s) => s.setName('zakoncz').setDescription('Zakończ konkurs teraz').addStringOption((o) => o.setName('kod').setDescription('Kod konkursu (w stopce karty)').setRequired(true).setMaxLength(6)))
    .addSubcommand((s) =>
      s
        .setName('reroll')
        .setDescription('Wylosuj nowego zwycięzcę')
        .addStringOption((o) => o.setName('kod').setDescription('Kod konkursu (w stopce karty)').setRequired(true).setMaxLength(6))
        .addIntegerOption((o) => o.setName('ile').setDescription('Ilu nowych?').setMinValue(1).setMaxValue(10)),
    ),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const sub = interaction.options.getSubcommand();
    const kod = (interaction.options.getString('kod') || '').toUpperCase();
    await interaction.deferReply({ flags: ui.EPH });
    if (sub === 'start') {
      const ms = czas(interaction.options.getString('czas'));
      if (!ms) return interaction.editReply(ui.forEdit(ui.notice('Zły czas - wpisz np. __30m__, __12h__ albo __2d__.', 'err')));
      const kasaTxt = interaction.options.getString('kasa');
      let kasaIle = 0;
      if (kasaTxt) {
        kasaIle = kasa.liczba(kasaTxt);
        if (!kasaIle) return interaction.editReply(ui.forEdit(ui.notice('Kasę wpisz jako __kasę z gry__, np. 500k albo 1.5kk.', 'err')));
      }
      try {
        const k = await konkursy.start(interaction.guild, { prize: interaction.options.getString('nagroda'), ms, winners: interaction.options.getInteger('zwyciezcy') || 1, kasaIle, channelId: interaction.options.getChannel('kanal')?.id, by: interaction.user.id });
        return interaction.editReply(ui.forEdit(ui.notice(`**Konkurs odpalony!** Kod ${ui.code(k.code)} • koniec ${ui.ts(k.endAt)} na <#${k.channelId}>.`, 'ok', 'Konkurs')));
      } catch (err) {
        if (err.msg) return interaction.editReply(ui.forEdit(ui.notice(err.msg, 'err')));
        throw err;
      }
    }
    if (sub === 'zakoncz') {
      const k = await konkursy.zakoncz(interaction.guild, kod);
      return interaction.editReply(ui.forEdit(k ? ui.notice(`**Zakończono** konkurs ${ui.code(kod)} - zwycięzców: ${ui.code(k.winnerIds.length)}.`, 'ok', 'Konkurs') : ui.notice('Nie ma **trwającego** konkursu z tym kodem.', 'err')));
    }
    const r = await konkursy.reroll(interaction.guild, kod, interaction.options.getInteger('ile') || 1);
    if (!r) return interaction.editReply(ui.forEdit(ui.notice('Nie ma **zakończonego** konkursu z tym kodem.', 'err')));
    return interaction.editReply(ui.forEdit(r.nowi.length ? ui.notice(`**Nowi zwycięzcy:** ${r.nowi.map((id) => `<@${id}>`).join(' ')}`, 'ok', 'Konkurs') : ui.notice('Nie ma już **nikogo** do wylosowania.', 'err')));
  },
};
