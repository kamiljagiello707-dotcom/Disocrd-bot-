// /kod stworz | sprawdz – kody rabatowe (tylko administracja)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const codes = require('../codes.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kod')
    .setDescription('Kody rabatowe')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('stworz')
        .setDescription('Nowy kod rabatowy')
        .addIntegerOption((o) => o.setName('rabat').setDescription('Ile % zniżki?').setRequired(true).setMinValue(1).setMaxValue(90))
        .addIntegerOption((o) => o.setName('uzycia').setDescription('Ile razy można go użyć? (domyślnie 1)').setMinValue(1).setMaxValue(1000))
        .addIntegerOption((o) => o.setName('dni').setDescription('Ile dni ważny? (domyślnie 7)').setMinValue(1).setMaxValue(365))
        .addStringOption((o) => o.setName('nazwa').setDescription('Własny kod, np. VOLT20 (puste = losowy)').setMaxLength(20))
        .addUserOption((o) => o.setName('dla').setDescription('Tylko dla tej osoby')),
    )
    .addSubcommand((s) => s.setName('sprawdz').setDescription('Sprawdź kod').addStringOption((o) => o.setName('kod').setDescription('Jaki kod?').setRequired(true))),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    if (interaction.options.getSubcommand() === 'sprawdz') {
      const s = codes.sprawdz(interaction.options.getString('kod'), null);
      const k = s.k || null;
      if (!k) return interaction.reply(ui.notice('Nie ma takiego kodu.', 'err'));
      return interaction.reply(ui.panel({ title: k.kod, section: 'Kody', thumb: false, blocks: [[ui.row(ui.e('money'), 'Rabat', ui.code(codes.rabatTxt(k))), ui.row(ui.e('list'), 'Użyty', ui.code(`${k.used.length}/${k.limit}`)), ui.row(ui.e('clock'), 'Ważny do', ui.ts(k.until, 'f')), ui.row(ui.e('user'), 'Dla', k.owner ? `<@${k.owner}>` : ui.code('każdego'))].join('\n')], footer: 'Kody', ephemeral: true }));
    }
    const dla = interaction.options.getUser('dla');
    const nazwa = interaction.options.getString('nazwa');
    if (nazwa && codes.sprawdz(nazwa.toUpperCase().replace(/[^A-Z0-9-]/g, ''), null).k) return interaction.reply(ui.notice('Taki kod **już istnieje** – wybierz inną nazwę.', 'err'));
    const k = codes.generuj({ proc: interaction.options.getInteger('rabat'), limit: interaction.options.getInteger('uzycia') ?? 1, dni: interaction.options.getInteger('dni') ?? 7, kod: nazwa, owner: dla?.id || null, opis: 'ręcznie' });
    await interaction.reply(ui.notice(`**Kod gotowy:** ${ui.code(k.kod)} ${ui.code(codes.rabatTxt(k))} – ${ui.code(`${k.limit}×`)}, ważny do ${ui.ts(k.until, 'd')}`, 'ok'));
    return log(interaction.guild, 'Nowy Kod Rabatowy', [ui.row(ui.e('gift'), 'Kod', ui.code(k.kod)), ui.row(ui.e('money'), 'Rabat', ui.code(codes.rabatTxt(k))), ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
  },
};
