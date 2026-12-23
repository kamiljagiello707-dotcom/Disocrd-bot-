// /zwrot id powod [screen] – zwrot za wydane zamówienie, także gdy ticket jest już zamknięty (na otwartym: Ustawienia Ticketa → Zwrot Dla Klienta)
const { SlashCommandBuilder } = require('../lib.js');
const tickets = require('../modules/tickets.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('zwrot')
    .setDescription('Zapisuje zwrot za zamówienie')
    .addStringOption((o) => o.setName('id').setDescription('ID ticketa, np. Kq7TzR2mWx').setRequired(true).setMinLength(10).setMaxLength(12))
    .addStringOption((o) => o.setName('powod').setDescription('np. kaska nie doszła na konto').setRequired(true).setMaxLength(200))
    .addAttachmentOption((o) => o.setName('screen').setDescription('Screen zwrotu')),
  execute: (i) => tickets.zwrotZKomendy(i),
};
