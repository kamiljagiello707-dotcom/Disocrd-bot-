// /zaproszenia sprawdz [osoba] – licznik zaproszeń (każdy) • /zaproszenia bonus – ręczna poprawka (administracja)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const invites = require('../modules/invites.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('zaproszenia')
    .setDescription('Zaproszenia na serwer')
    .addSubcommand((s) => s.setName('sprawdz').setDescription('Pokazuje zaproszenia').addUserOption((o) => o.setName('osoba').setDescription('Osoba (puste = Ty)')))
    .addSubcommand((s) =>
      s
        .setName('bonus')
        .setDescription('Koryguje liczbę zaproszeń (administracja)')
        .addUserOption((o) => o.setName('osoba').setDescription('Osoba').setRequired(true))
        .addIntegerOption((o) => o.setName('ile').setDescription('Liczba zaproszeń (ujemna = odjęcie)').setRequired(true).setMinValue(-1000).setMaxValue(1000)),
    ),
  async execute(i) {
    const user = i.options.getUser('osoba') || i.user;
    const bonus = i.options.getSubcommand() === 'bonus';
    if (bonus && !ids.isAdmin(i.member)) return i.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await i.deferReply({ flags: ui.EPH });
    if (!bonus) return i.editReply(ui.forReply(await invites.widokMoje(i.guild, user, user.id === i.user.id ? 'Twoje zaproszenia' : 'Zaproszenia')));
    const razem = await invites.bonus(i.guild, user, i.options.getInteger('ile'), i.user.id);
    return i.editReply(ui.forReply(ui.notice(`Zaproszenia <@${user.id}>: ${ui.code(ui.odm(razem, 'zaproszenie', 'zaproszenia', 'zaproszeń'))}`)));
  },
};
