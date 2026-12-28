// /zmiana – własny wpis na #zmiany (zmiany w składzie bot sam wrzuca na #awanse)
const { SlashCommandBuilder } = require('../lib.js');
const { okienkoZmiany } = require('../modules/team.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('zmiana').setDescription('Dodaje zmianę dla ekipy na #zmiany'),
  execute: (i) => i.showModal(okienkoZmiany()),
};
