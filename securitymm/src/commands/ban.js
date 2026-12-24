// /ban osoba powod [wiadomosci] – ban (działa też po ID osoby, której już nie ma na serwerze)
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy } = require('../services/moderacja.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Banuje osobę')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto? (można wkleić ID)').setRequired(true))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300))
    .addBooleanOption((o) => o.setName('wiadomosci').setDescription('Skasować wiadomości z ostatnich 24 h?')),
  execute: (i) => zKomendy(i, 'ban'),
};
