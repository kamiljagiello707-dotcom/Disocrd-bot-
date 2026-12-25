// /restock – produkt znowu jest: wraca do sprzedaży i leci ogłoszenie z pingiem na #restock (sprzedawcy i administracja)
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy, podpowiedz } = require('../modules/restock.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder()
    .setName('restock')
    .setDescription('Produkt znowu jest: ogłoszenie z pingiem')
    .addStringOption((o) => o.setName('produkt').setDescription('Zacznij pisać nazwę').setRequired(true).setAutocomplete(true).setMaxLength(80))
    .addStringOption((o) => o.setName('info').setDescription('Dopisek, np. wpadło 20 sztuk').setMaxLength(150)),
  execute: zKomendy,
  autocomplete: podpowiedz,
};
