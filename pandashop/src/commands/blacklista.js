// /blacklista user powod dowody – dodaje osobę na Black Listę (karta 1:1 jak BearShop na #blacklista). Tylko administracja.
// dowody: Tak → dorzuć pliki w opcjach dowod1-3 albo bot otworzy okienko „Dodaj pliki”.
const { SlashCommandBuilder } = require('../lib.js');
const bl = require('../modules/blacklist.js');

const DOWODY = [
  { name: 'Tak', value: 'tak' },
  { name: 'Nie', value: 'nie' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('blacklista')
    .setDescription('Dodaj osobę na Black Listę sklepu')
    .addUserOption((o) => o.setName('user').setDescription('Kogo dodać?').setRequired(true))
    .addStringOption((o) => o.setName('powod').setDescription('Za co?').setRequired(true).setMaxLength(400))
    .addStringOption((o) => o.setName('dowody').setDescription('Czy masz dowody?').setRequired(true).addChoices(...DOWODY))
    .addAttachmentOption((o) => o.setName('dowod1').setDescription('Dowód (screen / nagranie)'))
    .addAttachmentOption((o) => o.setName('dowod2').setDescription('Dowód (screen / nagranie)'))
    .addAttachmentOption((o) => o.setName('dowod3').setDescription('Dowód (screen / nagranie)')),
  execute: (interaction) => bl.zKomendy(interaction, 'blacklist'),
  DOWODY,
};
