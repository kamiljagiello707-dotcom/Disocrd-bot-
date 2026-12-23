// /nagroda osoba co [za] – prezent od administracji: osoba dostaje PV i odbiera nagrodę na tickecie
const { SlashCommandBuilder } = require('../lib.js');
const nagrody = require('../modules/nagrody.js');

module.exports = {
  dostep: 'admin',
  data: new SlashCommandBuilder()
    .setName('nagroda')
    .setDescription('Daje komuś nagrodę do odebrania')
    .addUserOption((o) => o.setName('osoba').setDescription('Komu?').setRequired(true))
    .addStringOption((o) => o.setName('co').setDescription('np. 500k$ albo Nitro').setRequired(true).setMaxLength(100))
    .addStringOption((o) => o.setName('za').setDescription('Za co? np. pomoc na serwerze').setMaxLength(150)),
  execute: (i) => nagrody.prezent(i, { user: i.options.getUser('osoba'), co: i.options.getString('co'), za: i.options.getString('za') }),
};
