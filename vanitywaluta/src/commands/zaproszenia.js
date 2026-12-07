// /zaproszenia sprawdz | top | bonus | reset
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const invites = require('../panels/invites.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('zaproszenia')
    .setDescription('Zaproszenia na serwer')
    .addSubcommand((s) => s.setName('sprawdz').setDescription('Ile ktoś zaprosił osób').addUserOption((o) => o.setName('osoba').setDescription('Kogo sprawdzić? (puste = Ty)')))
    .addSubcommand((s) => s.setName('top').setDescription('Topka zapraszających'))
    .addSubcommand((s) =>
      s
        .setName('bonus')
        .setDescription('Dodaj / odejmij zaproszenia (administracja)')
        .addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true))
        .addIntegerOption((o) => o.setName('ilosc').setDescription('Ile? (minus odejmuje)').setRequired(true)),
    )
    .addSubcommand((s) => s.setName('reset').setDescription('Wyzeruj czyjeś zaproszenia (administracja)').addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true))),
  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    if (sub === 'sprawdz') {
      const u = interaction.options.getUser('osoba') || interaction.user;
      return interaction.reply(invites.buildMoje(u.id, u.displayAvatarURL({ extension: 'png', size: 256 }), u.id !== interaction.user.id));
    }
    if (sub === 'top') return interaction.reply(invites.buildTop(interaction.user.id));
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const u = interaction.options.getUser('osoba');
    if (sub === 'bonus') {
      const ile = interaction.options.getInteger('ilosc');
      const teraz = await invites.bonus(interaction.guild, u.id, ile);
      await interaction.reply(ui.notice(`${ile >= 0 ? '**Dodano**' : '**Odjęto**'} ${ui.code(Math.abs(ile))} zaproszeń dla <@${u.id}> - ma teraz ${ui.code(teraz)} ✅`, 'ok'));
      return log(interaction.guild, 'Bonus Zaproszeń', [ui.row(ui.e('user'), 'Osoba', `<@${u.id}>`), ui.row(ui.e('plus'), 'Bonus', ui.code(ile)), ui.row(ui.e('claim'), 'Kto', `<@${interaction.user.id}>`)]);
    }
    invites.reset(u.id);
    await interaction.reply(ui.notice(`Zaproszenia <@${u.id}> **wyzerowane** ✅`, 'ok'));
    return log(interaction.guild, 'Reset Zaproszeń', [ui.row(ui.e('user'), 'Osoba', `<@${u.id}>`), ui.row(ui.e('claim'), 'Kto', `<@${interaction.user.id}>`)]);
  },
};
