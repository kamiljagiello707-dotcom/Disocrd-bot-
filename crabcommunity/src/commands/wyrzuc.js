// /wyrzuc osoba powod – wyrzucenie (ta osoba może wrócić)
const { SlashCommandBuilder } = require('../lib.js');
const { ukarz } = require('../modules/kary.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('wyrzuc')
    .setDescription('Wyrzuca osobę z serwera')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(200)),
  execute: (i) => ukarz(i, i.options.getUser('osoba'), 'kick', { reason: i.options.getString('powod') }),
};
