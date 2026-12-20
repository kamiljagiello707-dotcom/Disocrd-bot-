// /sprzedawca dodaj | limit | usun – to samo co w Panelu Admina, tylko szybciej (administracja)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const sellers = require('../services/sellers.js');
const { Seller } = require('../db/models');
const { log } = require('../logs.js');

const limitOpt = (o) => o.setName('limit').setDescription('Limit w zł, np. 30').setRequired(true).setMinValue(1).setMaxValue(100000);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('sprzedawca')
    .setDescription('Sprzedawcy z limitem w nicku')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaj sprzedawcę z limitem').addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true)).addIntegerOption(limitOpt))
    .addSubcommand((s) => s.setName('limit').setDescription('Zmień limit').addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true)).addIntegerOption(limitOpt))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuń sprzedawcę').addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const sub = interaction.options.getSubcommand();
    const member = interaction.options.getMember('osoba');
    if (!member || member.user.bot) return interaction.reply(ui.notice('Wybierz **osobę z serwera** (nie bota)!', 'err'));
    if (sub === 'usun') {
      const s = await sellers.usun(interaction.guild, member.id);
      return interaction.reply(s ? ui.notice(`**Usunięto** sprzedawcę <@${member.id}>.`, 'ok', 'Sprzedawcy') : ui.notice('Ta osoba **nie jest** sprzedawcą.', 'err'));
    }
    const gr = interaction.options.getInteger('limit') * 100;
    if (sub === 'limit') {
      const s = await Seller.findOneAndUpdate({ guildId: interaction.guildId, userId: member.id, active: true }, { limitGr: gr }, { new: true }).lean();
      if (!s) return interaction.reply(ui.notice('Ta osoba **nie jest** sprzedawcą - użyj __/sprzedawca dodaj__.', 'err'));
      await sellers.wymus(member, s);
      await log(interaction.guild, 'zmiany', 'Zmiana Limitu', [ui.row('Sprzedawca', `<@${member.id}>`), ui.row('Nowy Limit', ui.code(ui.zl(gr))), ui.row('Zmienił', `<@${interaction.user.id}>`)]);
      return interaction.reply(ui.notice(`**Limit** <@${member.id}>: ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(s))}.`, 'ok', 'Sprzedawcy'));
    }
    const { seller } = await sellers.dodaj(interaction.guild, member, gr, interaction.user.id);
    await log(interaction.guild, 'sprzedawcy', 'Nowy Sprzedawca', [ui.row('Sprzedawca', `<@${member.id}>`), ui.row('Limit', ui.code(ui.zl(gr))), ui.row('Dodał', `<@${interaction.user.id}>`)]);
    return interaction.reply(ui.notice(`**Dodano** <@${member.id}> z limitem ${ui.code(ui.zl(gr))} - nick ${ui.code(sellers.nickDla(seller))}.${member.manageable ? '' : ' **Uwaga:** przesuń rolę bota __wyżej__, żeby mógł zmienić nick!'}`, 'ok', 'Sprzedawcy'));
  },
};
