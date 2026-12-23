// /ogloszenie [kanal] – okienko z ogłoszeniem (to samo co Panel Admina → Dodaj Ogłoszenie)
const { SlashCommandBuilder } = require('../lib.js');
const { okienko, CELE } = require('../modules/ogloszenia.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('ogloszenie')
    .setDescription('Nowe ogłoszenie (klienci, zespół, ADM, sprzedawcy)')
    .addStringOption((o) => o.setName('kanal').setDescription('Dla kogo? (domyślnie: klienci)').addChoices(...CELE.map((c) => ({ name: c.label, value: c.key })))),
  execute: (i) => i.showModal(okienko(i.options.getString('kanal') || undefined)),
};
