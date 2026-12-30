const { SlashCommandBuilder } = require('../lib.js');
const { okienkoZmiany } = require('../modules/team.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder().setName('zmiana').setDescription('Publikuje zmianę dla zespołu'),
  execute: (i) => i.showModal(okienkoZmiany()),
};
