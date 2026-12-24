// /unban osoba – zdejmuje bana
const { SlashCommandBuilder } = require('../lib.js');
const { odbanuj } = require('../services/moderacja.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Zdejmuje bana')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto? (wklej ID)').setRequired(true)),
  execute: (i) => odbanuj(i),
};
