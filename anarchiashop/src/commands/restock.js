// /restock – kaska znowu jest: tryb wraca do sprzedaży i leci ogłoszenie z pingiem na #restock (sprzedawcy i administracja)
const { SlashCommandBuilder } = require('../lib.js');
const { okienko } = require('../modules/restock.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder().setName('restock').setDescription('Kaska znowu jest: ogłoszenie z pingiem'),
  execute: okienko,
};
