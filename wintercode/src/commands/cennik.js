// /cennik ustaw | reset – zmiana ceny paczki (bot albo strona) bez restartu: panel cennika i otwarte (nieopłacone) tickety przeliczają się same
const { SlashCommandBuilder, PermissionFlagsBits } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const pricing = require('../panels/pricing.js');
const tickets = require('../panels/tickets.js');
const { log } = require('../logs.js');

const PACZKI = config.products.map((p) => ({ name: p.name, value: p.id })).slice(0, 25);

module.exports = {
  data: new SlashCommandBuilder()
    .setName('cennik')
    .setDescription('Zmiana cen w cenniku')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('ustaw')
        .setDescription('Ustaw nową cenę paczki')
        .addStringOption((o) => o.setName('paczka').setDescription('Która paczka?').setRequired(true).addChoices(...PACZKI))
        .addNumberOption((o) => o.setName('cena').setDescription(`Nowa cena w ${config.currency} (0 = wycena na tickecie)`).setRequired(true).setMinValue(0)),
    )
    .addSubcommand((s) =>
      s
        .setName('reset')
        .setDescription('Przywróć cenę z config.js')
        .addStringOption((o) => o.setName('paczka').setDescription('Która paczka?').setRequired(true).addChoices(...PACZKI)),
    ),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice('Hola hola 😅 - to **tylko dla __administratora__**.', 'err'));
    const id = interaction.options.getString('paczka');
    const sub = interaction.options.getSubcommand();
    const stara = pricing.cenaTxt(pricing.produkt(id));
    if (sub === 'ustaw') {
      const cena = interaction.options.getNumber('cena');
      await pricing.ustawCene(interaction.client, id, cena > 0 ? Math.round(cena * 100) / 100 : null);
    } else await pricing.ustawCene(interaction.client, id, undefined);
    await tickets.przeliczCeny(interaction.client, id);
    const p = pricing.produkt(id);
    await interaction.reply(ui.notice(`**${p.name}** kosztuje teraz ${ui.code(pricing.cenaTxt(p))} - cennik i otwarte tickety __już się odświeżyły__ ✅`, 'ok'));
    return log(interaction.guild, 'Zmiana Ceny', [
      ui.row(ui.e(p.emoji), 'Paczka', ui.code(p.name)),
      ui.row(ui.e('price'), 'Cena', `${ui.code(stara)} ➜ ${ui.code(pricing.cenaTxt(p))}`),
      ui.row(ui.e('user'), 'Kto', `<@${interaction.user.id}>`),
    ]);
  },
};
