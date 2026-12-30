// /termin usluga [miejsca] [info] – wolny termin: ogłoszenie z pingiem na #wolne·terminy (developerzy i administracja)
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy, podpowiedz } = require('../modules/restock.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder()
    .setName('termin')
    .setDescription('Publikuje informację o wolnym terminie')
    .addStringOption((o) => o.setName('usluga').setDescription('Usługa z cennika').setRequired(true).setAutocomplete(true).setMaxLength(80))
    .addIntegerOption((o) => o.setName('miejsca').setDescription('Liczba wolnych miejsc').setMinValue(1).setMaxValue(9999))
    .addStringOption((o) => o.setName('info').setDescription('Dodatkowa informacja, np. start od poniedziałku').setMaxLength(150)),
  execute: zKomendy,
  autocomplete: podpowiedz,
};
