// /awans osoba ranga [powod] – nowa ranga w ekipie (stara znika sama) i karta na #awanse
const { SlashCommandBuilder } = require('../lib.js');
const team = require('../modules/team.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('awans')
    .setDescription('Daje wyższą rangę w ekipie')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('ranga').setDescription('Jaka ranga?').setRequired(true).addChoices(...team.DO_WYBORU))
    .addStringOption((o) => o.setName('powod').setDescription('Za co? (opcjonalnie)').setMaxLength(200)),
  execute: (i) => team.zKomendy(i, true),
};
