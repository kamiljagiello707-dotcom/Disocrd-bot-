// /zwrot id powod [screen] – zwrot za oddany projekt, także gdy ticket jest już zamknięty (na otwartym: Ustawienia Ticketa)
const { SlashCommandBuilder } = require('../lib.js');
const tickets = require('../modules/tickets.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('zwrot')
    .setDescription('Zapisuje zwrot za projekt')
    .addStringOption((o) => o.setName('id').setDescription('ID ticketa (jest na transkrypcie)').setRequired(true).setMinLength(10).setMaxLength(12))
    .addStringOption((o) => o.setName('powod').setDescription('np. klient zrezygnował po wpłacie').setRequired(true).setMaxLength(200))
    .addAttachmentOption((o) => o.setName('screen').setDescription('Screen zwrotu')),
  execute: (i) => tickets.zwrotZKomendy(i),
};
