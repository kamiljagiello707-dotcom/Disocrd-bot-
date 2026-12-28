// /wycisz osoba czas powod – cisza na czacie i głosowych (najwyżej 28 dni)
const { SlashCommandBuilder } = require('../lib.js');
const { ukarz } = require('../modules/kary.js');

module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('wycisz')
    .setDescription('Wycisza osobę na jakiś czas')
    .addUserOption((o) => o.setName('osoba').setDescription('Kto?').setRequired(true))
    .addStringOption((o) => o.setName('czas').setDescription('np. 10m, 2h albo 7d').setRequired(true).setMaxLength(12))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(200)),
  execute: (i) => ukarz(i, i.options.getUser('osoba'), 'timeout', { reason: i.options.getString('powod'), czas: i.options.getString('czas') }),
};
