// /zaproszenia [osoba] – licznik zaproszeń; /zaproszenia bonus – dodaj/odejmij zaproszenia (administracja)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const invites = require('../modules/invites.js');
const { InviteBonus } = require('../db/models');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('zaproszenia')
    .setDescription('Zaproszenia na serwer')
    .addSubcommand((s) => s.setName('sprawdz').setDescription('Ile ktoś zaprosił?').addUserOption((o) => o.setName('osoba').setDescription('Kogo? (puste = Ty)')))
    .addSubcommand((s) =>
      s
        .setName('bonus')
        .setDescription('Dodaj albo odejmij zaproszenia (administracja)')
        .addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true))
        .addIntegerOption((o) => o.setName('ilosc').setDescription('Ile (minus = odejmij)').setRequired(true).setMinValue(-1000).setMaxValue(1000)),
    ),
  async execute(interaction) {
    const u = interaction.options.getUser('osoba') || interaction.user;
    if (interaction.options.getSubcommand() === 'sprawdz') return interaction.reply(await invites.widokMoje(interaction.guild, u));
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const ile = interaction.options.getInteger('ilosc');
    await InviteBonus.updateOne({ guildId: interaction.guildId, userId: u.id }, { $inc: { bonus: ile } }, { upsert: true });
    await invites.nagrody(interaction.guild, u.id);
    const s = await invites.liczba(interaction.guildId, u.id);
    await log(interaction.guild, 'zaproszenia', 'Bonus Zaproszeń', [ui.row('Osoba', `<@${u.id}>`), ui.row('Zmiana', ui.code(ile > 0 ? `+${ile}` : ile)), ui.row('Teraz', ui.code(s.razem)), ui.row('Kto', `<@${interaction.user.id}>`)]);
    return interaction.reply(ui.notice(`<@${u.id}> ma teraz ${ui.code(s.razem)} zaproszeń (bonus ${ui.code(s.bonus)}).`, 'ok', 'Zaproszenia'));
  },
};
