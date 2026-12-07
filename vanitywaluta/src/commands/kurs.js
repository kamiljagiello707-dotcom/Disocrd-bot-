// /kurs – zmiana kursu i minimum bez panelu (zapas – normalnie: #panel-admina → Zmień Kurs)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const S = require('../settings.js');
const registry = require('../panels/registry.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('kurs')
    .setDescription('Zmień kurs waluty (ile waluty za 1 PLN) i minimum zamówienia')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addStringOption((o) => o.setName('kurs').setDescription('Ile waluty za 1 PLN? np. 13000 albo 13k').setRequired(true))
    .addStringOption((o) =>
      o
        .setName('serwer')
        .setDescription('Który serwer? (domyślnie pierwszy)')
        .addChoices(...config.shop.servers.slice(0, 25).map((s) => ({ name: s.name, value: s.id }))),
    )
    .addNumberOption((o) => o.setName('minimum').setDescription('Minimalne zamówienie w PLN (0 = brak)').setMinValue(0)),
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const srv = S.serwer(interaction.options.getString('serwer')) || S.serwery()[0];
    const r = S.walutaZ(interaction.options.getString('kurs'));
    if (!r) return interaction.reply(ui.notice('Ups, coś tu nie gra 😅 - kurs to __liczba__, np. `13000` albo `13k`.', 'err'));
    const stary = S.kursTxt(srv);
    S.ustawKurs(srv.id, r);
    const min = interaction.options.getNumber('minimum');
    if (min !== null) S.ustaw('min', Math.round(min * 100) / 100);
    await interaction.reply(ui.notice(`**Zapisane!** ${ui.code(srv.short || srv.name)} ${ui.code(S.kursTxt(srv))}${min !== null ? ` . minimum ${ui.code(ui.kwota(S.min()))}` : ''} - cennik odświeży się __sam__ 💸`, 'ok'));
    for (const k of ['cennik', 'admin']) await registry.refresh(interaction.client, k);
    return log(interaction.guild, 'Zmiana Kursu', [ui.row(ui.e(srv.emoji), srv.short || srv.name, `${ui.code(stary)} ➜ ${ui.code(S.kursTxt(srv))}`), ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
  },
};
