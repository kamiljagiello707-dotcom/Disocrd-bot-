// /konkurs start | zakoncz | reroll | lista – konkursy (obsługa)
const { SlashCommandBuilder, ChannelType } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const giveaways = require('../panels/giveaways.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('Konkursy')
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Odpal nowy konkurs (obsługa)')
        .addStringOption((o) => o.setName('nagroda').setDescription('Co jest do wygrania?').setRequired(true).setMaxLength(100))
        .addStringOption((o) => o.setName('czas').setDescription('Ile trwa? np. 30m, 2h, 1d 12h, 7d').setRequired(true))
        .addIntegerOption((o) => o.setName('zwyciezcy').setDescription('Ilu zwycięzców? (domyślnie 1)').setMinValue(1).setMaxValue(20))
        .addIntegerOption((o) => o.setName('zaproszenia').setDescription('Ile zaproszeń trzeba mieć, żeby dołączyć?').setMinValue(1).setMaxValue(500))
        .addRoleOption((o) => o.setName('rola').setDescription('Jaką rolę trzeba mieć, żeby dołączyć?'))
        .addChannelOption((o) => o.setName('kanal').setDescription('Gdzie? (domyślnie #konkursy)').addChannelTypes(ChannelType.GuildText)),
    )
    .addSubcommand((s) => s.setName('zakoncz').setDescription('Zakończ konkurs teraz i wylosuj zwycięzców (obsługa)').addIntegerOption((o) => o.setName('numer').setDescription('Numer konkursu (#)').setRequired(true).setMinValue(1)))
    .addSubcommand((s) => s.setName('reroll').setDescription('Wylosuj nowych zwycięzców (obsługa)').addIntegerOption((o) => o.setName('numer').setDescription('Numer konkursu (#)').setRequired(true).setMinValue(1)))
    .addSubcommand((s) => s.setName('lista').setDescription('Aktywne konkursy')),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'lista') return interaction.reply(giveaways.buildLista());
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    if (sub === 'start') {
      const sek = giveaways.parseCzas(interaction.options.getString('czas'));
      if (sek < 60 || sek > (config.giveaways.maxDays || 30) * 86400)
        return interaction.reply(ui.notice(`Ups, coś tu nie gra 😅 - czas wpisz np. ${ui.code('30m')}, ${ui.code('2h')} albo ${ui.code('1d 12h')} (od __1 minuty__ do __${config.giveaways.maxDays || 30} dni__).`, 'err'));
      const channel = interaction.options.getChannel('kanal') || (ids.channelId('giveaways') && (await interaction.guild.channels.fetch(ids.channelId('giveaways')).catch(() => null))) || interaction.channel;
      await interaction.deferReply({ flags: ui.EPH });
      const g = await giveaways.start(interaction.guild, {
        channel,
        prize: interaction.options.getString('nagroda'),
        sekundy: sek,
        winners: interaction.options.getInteger('zwyciezcy') || 1,
        minInvites: interaction.options.getInteger('zaproszenia') || 0,
        roleId: interaction.options.getRole('rola')?.id || null,
        by: interaction.user.id,
      });
      return interaction.editReply(ui.forEdit(ui.notice(`**Konkurs ${ui.code(`#${g.num}`)} wystartował** na <#${channel.id}> - koniec ${ui.ts(g.endsAt, 'R')} 🎉`, 'ok')));
    }
    const g = giveaways.poNumerze(interaction.options.getInteger('numer'));
    if (!g) return interaction.reply(ui.notice('Nie ma **takiego** konkursu 🤔 Numer znajdziesz w __stopce__ konkursu.', 'err'));
    if (sub === 'zakoncz') {
      if (g.ended) return interaction.reply(ui.notice('Ten konkurs **już się skończył** - możesz zrobić __/konkurs reroll__.', 'info'));
      await interaction.deferReply({ flags: ui.EPH });
      await giveaways.zakoncz(interaction.client, g);
      return interaction.editReply(ui.forEdit(ui.notice(`Konkurs ${ui.code(`#${g.num}`)} **zakończony** - zwycięzcy wylosowani 🎉`, 'ok')));
    }
    if (!g.ended) return interaction.reply(ui.notice('Ten konkurs **jeszcze trwa** - reroll zrobisz __po końcu__.', 'err'));
    await interaction.deferReply({ flags: ui.EPH });
    const nowi = await giveaways.reroll(interaction.client, g);
    return interaction.editReply(ui.forEdit(nowi ? ui.notice(`**Nowi zwycięzcy:** ${nowi.map((id) => `<@${id}>`).join(', ')} 🎲`, 'ok') : ui.notice('Nie ma już **nikogo** do wylosowania 😕', 'err')));
  },
};
