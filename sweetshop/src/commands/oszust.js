// /oszust dodaj | usun – karta na #oszuści, dowody na #dowody, ranga Oszust zamiast Zweryfikowany
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy, komenda } = require('../modules/blacklist.js');

module.exports = {
  dostep: 'mod',
  data: komenda(new SlashCommandBuilder().setName('oszust').setDescription('Dodaje albo zdejmuje osobę z listy oszustów')),
  execute: (i) => zKomendy(i, 'oszust'),
};
