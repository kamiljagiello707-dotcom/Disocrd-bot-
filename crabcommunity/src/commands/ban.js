// /ban osoba powod [czas] – ban; z czasem bot sam go potem zdejmuje. Działa też na osoby spoza serwera (wklej ID)
const { SlashCommandBuilder } = require('../lib.js');
const { ukarz } = require('../modules/kary.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Banuje osobę na zawsze albo na czas')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(200))
    .addStringOption((o) => o.setName('czas').setDescription('np. 7d (puste = na zawsze)').setMaxLength(12)),
  execute: (i) => ukarz(i, i.options.getUser('osoba'), 'ban', { reason: i.options.getString('powod'), czas: i.options.getString('czas') }),
};
