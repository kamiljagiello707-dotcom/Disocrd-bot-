// /ostrzez osoba powod – ostrzeżenie; za kolejne bot sam daje mocniejszą karę (config.punish.auto)
const { SlashCommandBuilder } = require('../lib.js');
const { ukarz } = require('../modules/kary.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('ostrzez')
    .setDescription('Daje ostrzeżenie')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(200)),
  execute: (i) => ukarz(i, i.options.getUser('osoba'), 'warn', { reason: i.options.getString('powod') }),
};
