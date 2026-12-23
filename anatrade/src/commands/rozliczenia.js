// /rozliczenia – ile masz do oddania i płatność (LTC albo zgłoszenie wpłaty)
const { SlashCommandBuilder } = require('../lib.js');
const rozliczenia = require('../modules/settlements.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder().setName('rozliczenia').setDescription('Ile masz do oddania i jak zapłacić'),
  execute: (i) => rozliczenia.start(i),
};
