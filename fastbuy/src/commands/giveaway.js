// /giveaway start | end | reroll – konkursy (administracja); konkurs wybiera się z podpowiedzi, bez kopiowania kodów
const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const giveaways = require('../modules/giveaways.js');
const { Giveaway } = require('../db/models');

const { ODP } = giveaways;
const konkurs = (o) => o.setName('giveaway').setDescription('Giveaway').setRequired(true).setAutocomplete(true);
const oznacz = (lista) => lista.map((id) => `<@${id}>`).join(' ');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Manage giveaways')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((s) =>
      s
        .setName('start')
        .setDescription('Start a giveaway')
        .addStringOption((o) => o.setName('prize').setDescription('Prize').setRequired(true).setMaxLength(100))
        .addStringOption((o) => o.setName('duration').setDescription('e.g. 24h, 3d, 90m').setRequired(true).setMaxLength(20))
        .addIntegerOption((o) => o.setName('winners').setDescription('Number of winners').setMinValue(1).setMaxValue(config.giveaway.maxWinners))
        .addChannelOption((o) => o.setName('channel').setDescription('Channel').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),
    )
    .addSubcommand((s) => s.setName('end').setDescription('End a giveaway now').addStringOption(konkurs))
    .addSubcommand((s) => s.setName('reroll').setDescription('Draw new winners').addStringOption(konkurs).addIntegerOption((o) => o.setName('winners').setDescription('Number of new winners').setMinValue(1).setMaxValue(config.giveaway.maxWinners))),
  async execute(i) {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    const sub = i.options.getSubcommand();
    const winners = i.options.getInteger('winners') || 1;
    if (sub === 'start')
      return giveaways.zKomendy(i, () => giveaways.start(i.guild, { prize: i.options.getString('prize'), ms: ui.czas(i.options.getString('duration')), winners, channelId: i.options.getChannel('channel')?.id, byId: i.user.id }));
    await i.deferReply({ flags: ui.EPH });
    const kod = i.options.getString('giveaway').toUpperCase();
    const koniec = (tresc, rodzaj) => i.editReply(ui.forEdit(ODP(tresc, rodzaj)));
    if (sub === 'end') return (await giveaways.zakoncz(i.guild, kod)) ? koniec('**The giveaway** has __ended__.') : koniec('This giveaway **is not** __active__.', 'err');
    const r = await giveaways.reroll(i.guild, kod, winners);
    if (!r) return koniec('This giveaway has **not ended** yet or does __not exist__.', 'err');
    return r.nowi.length ? koniec(`**New winners:** ${oznacz(r.nowi)}`) : koniec('There are **no more** eligible __entries__.', 'err');
  },
  async autocomplete(i) {
    const q = String(i.options.getFocused() || '').toLowerCase();
    const status = i.options.getSubcommand() === 'end' ? 'active' : 'ended';
    const lista = ids.isAdmin(i.member) ? await Giveaway.find({ guildId: i.guildId, status }).sort({ createdAt: -1 }).limit(100).lean() : [];
    return i.respond(lista.filter((g) => `${g.prize} ${g.code}`.toLowerCase().includes(q)).slice(0, 25).map((g) => ({ name: ui.tnij(`${g.prize} (${g.code})`, 100), value: g.code })));
  },
};
