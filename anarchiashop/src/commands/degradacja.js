// /degradacja osoba [ranga] [powod] – niższa ranga albo (bez rangi) koniec w ekipie; karta leci na #awanse
const { SlashCommandBuilder } = require('../lib.js');
const team = require('../modules/team.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('degradacja')
    .setDescription('Daje niższą rangę albo usuwa z ekipy')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('ranga').setDescription('Nowa ranga (puste = koniec w ekipie)').addChoices(...team.DO_WYBORU))
    .addStringOption((o) => o.setName('powod').setDescription('Za co? (opcjonalnie)').setMaxLength(200)),
  execute: (i) => team.zKomendy(i, false),
};
