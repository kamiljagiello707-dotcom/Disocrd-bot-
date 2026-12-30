// /degradacja osoba [ranga] [powod] – niższa ranga albo (bez rangi) koniec w zespole; karta leci na #awanse
const { SlashCommandBuilder } = require('../lib.js');
const team = require('../modules/team.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('degradacja')
    .setDescription('Nadaje niższą rangę lub usuwa z zespołu')
    .addUserOption((o) => o.setName('osoba').setDescription('Osoba').setRequired(true))
    .addStringOption((o) => o.setName('ranga').setDescription('Nowa ranga (puste = usunięcie z zespołu)').addChoices(...team.DO_WYBORU))
    .addStringOption((o) => o.setName('powod').setDescription('Powód (opcjonalnie)').setMaxLength(200)),
  execute: (i) => team.zKomendy(i, false),
};
