// /drop start | zakoncz – drop z kodem rabatowym albo własną nagrodą (tylko administracja)
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const drop = require('../panels/drop.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('drop')
    .setDescription('Drop – kto pierwszy, ten lepszy')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Odpal drop')
        .addIntegerOption((o) => o.setName('rabat').setDescription('Kod rabatowy −X% (domyślnie 10)').setMinValue(1).setMaxValue(90))
        .addStringOption((o) => o.setName('nagroda').setDescription('Albo własna nagroda zamiast kodu, np. „Skrypt X gratis”').setMaxLength(80))
        .addIntegerOption((o) => o.setName('ilosc').setDescription('Ile osób zgarnia (domyślnie 1)').setMinValue(1).setMaxValue(20))
        .addIntegerOption((o) => o.setName('minuty').setDescription('Ile trwa (domyślnie 30)').setMinValue(1).setMaxValue(1440))
        .addChannelOption((o) => o.setName('kanal').setDescription('Gdzie? (domyślnie #dropy)').addChannelTypes(ChannelType.GuildText)),
    )
    .addSubcommand((s) => s.setName('zakoncz').setDescription('Zakończ trwające dropy')),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    if (interaction.options.getSubcommand() === 'zakoncz') {
      const lista = drop.aktywne();
      for (const d of lista) await drop.zakoncz(interaction.client, d);
      return interaction.reply(ui.notice(lista.length ? `**Zakończone:** ${ui.code(lista.length)}` : 'Nie ma teraz **żadnego** dropa.', 'ok'));
    }
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const d = await drop.startDrop(interaction.guild, {
      proc: interaction.options.getInteger('rabat') ?? 10,
      nagroda: interaction.options.getString('nagroda') || '',
      ilosc: interaction.options.getInteger('ilosc') ?? 1,
      minut: interaction.options.getInteger('minuty') ?? 30,
      kanal: interaction.options.getChannel('kanal') || null,
      by: interaction.user.id,
    });
    return interaction.editReply(ui.forEdit(d ? ui.notice(`**Drop #${d.id} leci!** <#${d.channelId}>`, 'ok') : ui.notice(config.texts.errors.noSetup, 'err')));
  },
};
