// /seller add | limit | remove – to samo co Admin Panel → Sellers And Balances, tylko szybciej (administracja)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const sellers = require('../modules/sellers.js');
const team = require('../modules/team.js');

const osoba = (o) => o.setName('member').setDescription('Member').setRequired(true);
const limit = (o) => o.setName('limit').setDescription(`Limit in ${config.currency}, e.g. 20`).setRequired(true).setMinValue(1).setMaxValue(100000);
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : 'Verified Sellers');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('seller')
    .setDescription('Manage verified sellers')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addSubcommand((s) => s.setName('add').setDescription('Add a seller and set their limit').addUserOption(osoba).addIntegerOption(limit).addStringOption((o) => o.setName('offer').setDescription('What do they sell? (public)').setMaxLength(100)))
    .addSubcommand((s) => s.setName('limit').setDescription("Change a seller's limit").addUserOption(osoba).addIntegerOption(limit))
    .addSubcommand((s) => s.setName('remove').setDescription('Remove a seller').addUserOption(osoba).addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(true).setMaxLength(200))),
  async execute(i) {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    const sub = i.options.getSubcommand();
    const member = i.options.getMember('member');
    const zakaz = sub === 'remove' ? team.mozna(i.member, member) : await sellers.nieWolno(i.guild, member);
    if (zakaz) return i.reply(ODP(zakaz, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const limitGr = (i.options.getInteger('limit') || 0) * 100;
    const RUCHY = {
      add: () => sellers.dodaj(i.guild, member, { limitGr, offer: i.options.getString('offer') || '', byId: i.user.id }),
      limit: () => sellers.zmienLimit(i.guild, member, limitGr, i.user.id),
      remove: async () => {
        const r = await team.wyrzuc(i.guild, member.id, { byId: i.user.id, powod: ui.clean(i.options.getString('reason')) });
        return r && `<@${member.id}> is **no longer** a __verified seller__.${r.doZaplatyGr ? ` Outstanding balance: ${ui.code(ui.zl(r.doZaplatyGr))}` : ''}`;
      },
    };
    const wynik = await RUCHY[sub]();
    return i.editReply(ui.forEdit(wynik ? ODP(wynik) : ODP(`<@${member.id}> **is not** a verified seller.`, 'err')));
  },
};
