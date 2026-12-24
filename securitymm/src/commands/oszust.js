// /oszust dodaj | usun – karta na #oszuści, dowody na #dowody, ranga Oszust zamiast Członka
const { SlashCommandBuilder } = require('../lib.js');
const { zKomendy } = require('../modules/oszusci.js');

const osoba = (o) => o.setName('osoba').setDescription('Kto? (można wkleić ID)').setRequired(true);
const dowody = (s) => ['dowod1', 'dowod2', 'dowod3'].reduce((x, n) => x.addAttachmentOption((o) => o.setName(n).setDescription('Screen albo film')), s);
module.exports = {
  dostep: 'mod',
  data: new SlashCommandBuilder()
    .setName('oszust')
    .setDescription('Dodaje na listę oszustów albo z niej zdejmuje')
    .addSubcommand((s) =>
      dowody(
        s
          .setName('dodaj')
          .setDescription('Dodaje osobę na listę')
          .addUserOption(osoba)
          .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(300))
          .addStringOption((o) => o.setName('kwota').setDescription('Na ile? np. 100 PLN').setMaxLength(40)),
      ),
    )
    .addSubcommand((s) => s.setName('usun').setDescription('Zdejmuje osobę z listy').addUserOption(osoba)),
  execute: (i) => zKomendy(i),
};
