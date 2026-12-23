// /kick osoba powod – wyrzuca z serwera
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy } = require('../services/moderacja.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Wyrzuca osobę z serwera')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300)),
  execute: (i) => zKomendy(i, 'kick'),
};
