// /ostrzezenie dodaj | lista – PV do osoby, automatyczne kary po progach z configu; w liście zdejmujesz ostrzeżenie
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy } = require('../modules/warns.js');

const osoba = (o) => o.setName('osoba').setDescription('Kto?').setRequired(true);
module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('ostrzezenie')
    .setDescription('Daje i zdejmuje ostrzeżenia')
    .addSubcommand((s) => s.setName('dodaj').setDescription('Daje ostrzeżenie').addUserOption(osoba).addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300)))
    .addSubcommand((s) => s.setName('lista').setDescription('Ostrzeżenia osoby i zdejmowanie').addUserOption(osoba)),
  execute: (i) => zKomendy(i),
};
