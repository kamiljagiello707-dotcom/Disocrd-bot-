// /produkt dodaj | edytuj | usun | lista – zarządzanie produktami z Discorda (tylko administracja)
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const products = require('../panels/products.js');
const registry = require('../panels/registry.js');
const { log } = require('../logs.js');

const wyborProduktu = (o) => o.setName('produkt').setDescription('Który produkt?').setRequired(true).setAutocomplete(true);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('produkt')
    .setDescription('Produkty w sklepie')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj nowy produkt')
        .addStringOption((o) => o.setName('kategoria').setDescription('Do której kategorii?').setRequired(true).addChoices(...config.products.categories.map((k) => ({ name: k.name, value: k.id })))),
    )
    .addSubcommand((s) => s.setName('edytuj').setDescription('Zmień produkt (cena, opis, promocja)').addStringOption(wyborProduktu))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuń produkt').addStringOption(wyborProduktu))
    .addSubcommand((s) => s.setName('lista').setDescription('Wszystkie produkty')),
  async autocomplete(interaction) {
    const q = String(interaction.options.getFocused() || '').toLowerCase();
    const lista = products.wszystkie().filter((p) => p.name.toLowerCase().includes(q) || p.id.includes(q));
    return interaction.respond(lista.slice(0, 25).map((p) => ({ name: ui.tnij(`${p.name} – ${ui.kwota(p.price)}`, 100), value: p.id })));
  },
  async execute(interaction) {
    if (!ids.isAdmin(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    const sub = interaction.options.getSubcommand();
    if (sub === 'dodaj') return interaction.showModal(products.modalProduktu(null, interaction.options.getString('kategoria')));
    if (sub === 'lista') {
      const bloki = products.kategorie().map((k) => [ui.sub(ui.e(k.emoji), k.name), ...products.wKategorii(k.id).map((p, i) => ui.item(i + 1, p.name, `${products.cenaTxt(p)} ${ui.sep()} ${ui.code(`${p.sold || 0} szt.`)}`))].join('\n'));
      return interaction.reply(ui.panel({ title: 'Wszystkie Produkty', section: 'Produkty', lead: `${ui.odm(products.wszystkie().length, 'produkt', 'produkty', 'produktów')} w sklepie.`, thumb: false, blocks: bloki, footer: 'Produkty', ephemeral: true }));
    }
    const p = products.produkt(interaction.options.getString('produkt'));
    if (!p) return interaction.reply(ui.notice('Nie ma takiego produktu – wybierz go z listy podpowiedzi.', 'err'));
    if (sub === 'edytuj') return interaction.showModal(products.modalProduktu(p));
    if (sub === 'usun') {
      products.usun(p.id);
      registry.refreshSoon(interaction.client, 'products', 500);
      await interaction.reply(ui.notice(`**Usunięte:** ${ui.code(p.name)}`, 'ok'));
      return log(interaction.guild, 'Produkt Usunięty', [ui.row(ui.e('box'), 'Produkt', ui.code(p.name)), ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`)]);
    }
    return null;
  },
};
