// /restock produkt [miejsca] [info] – zwolniło się miejsce na projekt: ogłoszenie z pingiem na #restock (developerzy i administracja)
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy, podpowiedz } = require('../modules/restock.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder()
    .setName('restock')
    .setDescription('Znowu są wolne miejsca: ogłoszenie z pingiem')
    .addStringOption((o) => o.setName('produkt').setDescription('Zacznij pisać nazwę').setRequired(true).setAutocomplete(true).setMaxLength(80))
    .addIntegerOption((o) => o.setName('miejsca').setDescription('Ile takich projektów robimy naraz').setMinValue(1).setMaxValue(999))
    .addStringOption((o) => o.setName('info').setDescription('Dopisek, np. zaczynamy od jutra').setMaxLength(150)),
  execute: zKomendy,
  autocomplete: podpowiedz,
};
