const { SlashCommandBuilder } = require('../lib.js');
const { okienko } = require('../modules/ogloszenia.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('ogloszenie').setDescription('Publikuje ogłoszenie'),
  execute: (i) => i.showModal(okienko()),
};
