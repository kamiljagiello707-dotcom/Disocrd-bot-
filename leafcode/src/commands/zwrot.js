// /zwrot id powod [screen] – zwrot za wydane zamówienie, także gdy ticket jest już zamknięty (na otwartym: Ustawienia)
const { SlashCommandBuilder } = require('../lib.js');
const tickets = require('../modules/tickets.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('zwrot')
    .setDescription('Rejestruje zwrot za zamówienie')
    .addStringOption((o) => o.setName('id').setDescription('ID ticketu (widoczne w transkrypcie)').setRequired(true).setMinLength(10).setMaxLength(12))
    .addStringOption((o) => o.setName('powod').setDescription('Powód, np. rezygnacja przed rozpoczęciem prac').setRequired(true).setMaxLength(200))
    .addAttachmentOption((o) => o.setName('screen').setDescription('Potwierdzenie zwrotu')),
  execute: (i) => tickets.zwrotZKomendy(i),
};
