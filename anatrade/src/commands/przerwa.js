// /przerwa osoba czas powod – ta osoba przez chwilę nic nie napisze (przerwa Discorda)
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy } = require('../services/moderacja.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('przerwa')
    .setDescription('Wycisza osobę na jakiś czas')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('czas').setDescription('np. 30m, 24h albo 3d').setRequired(true).setMaxLength(12))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300)),
  execute: (i) => zKomendy(i, 'timeout'),
};
