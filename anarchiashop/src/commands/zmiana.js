// /zmiana – własny wpis na #zmiany (zmiany w cennikach i składzie bot dodaje tam sam)
const { SlashCommandBuilder } = require('../lib.js');
const { okienkoZmiany } = require('../modules/team.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('zmiana').setDescription('Dodaje zmianę dla ekipy na #zmiany'),
  execute: (i) => i.showModal(okienkoZmiany()),
};
