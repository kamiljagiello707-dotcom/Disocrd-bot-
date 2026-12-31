// /restock produkt [sztuki] [info] – świeża dostawa: ogłoszenie z pingiem na #restock (sprzedawcy i administracja)
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy, podpowiedz } = require('../modules/restock.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder()
    .setName('restock')
    .setDescription('Świeża dostawa: ogłoszenie z pingiem')
    .addStringOption((o) => o.setName('produkt').setDescription('Zacznij pisać nazwę').setRequired(true).setAutocomplete(true).setMaxLength(80))
    .addIntegerOption((o) => o.setName('sztuki').setDescription('Ile sztuk jest teraz na stanie').setMinValue(1).setMaxValue(9999))
    .addStringOption((o) => o.setName('info').setDescription('Dopisek, np. tylko do jutra').setMaxLength(150)),
  execute: zKomendy,
  autocomplete: podpowiedz,
};
