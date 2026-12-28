// /ogloszenie – okienko z ogłoszeniem dla wszystkich albo ekipy (ping i zdjęcia do wyboru)
const { SlashCommandBuilder } = require('../lib.js');
const { okienko } = require('../modules/ogloszenia.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('ogloszenie').setDescription('Nowe ogłoszenie dla wszystkich albo ekipy'),
  execute: (i) => i.showModal(okienko()),
};
