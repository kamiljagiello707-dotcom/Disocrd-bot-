// /blacklista dodaj | usun – karta na #blacklista, dowody na #dowody, ranga Blacklista zamiast Zweryfikowany
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy, komenda } = require('../modules/blacklist.js');

module.exports = {
  dostep: 'mod',
  data: komenda(new SlashCommandBuilder().setName('blacklista').setDescription('Zarządza blacklistą')),
  execute: (i) => zKomendy(i, 'blacklist'),
};
