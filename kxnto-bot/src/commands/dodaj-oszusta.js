// /dodaj-oszusta oszust powod dowody – dodaje oszusta (karta 1:1 jak BearShop na #oszusci + ranga „Oszust”). Tylko administracja.
const { SlashCommandBuilder } = require('../lib.js');
const bl = require('../modules/blacklist.js');
const { DOWODY } = require('./blacklista.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('dodaj-oszusta')
    .setDescription('Dodaj oszusta na listę oszustów')
    .addUserOption((o) => o.setName('oszust').setDescription('Kto oszukał?').setRequired(true))
    .addStringOption((o) => o.setName('powod').setDescription('Co zrobił?').setRequired(true).setMaxLength(400))
    .addStringOption((o) => o.setName('dowody').setDescription('Czy masz dowody?').setRequired(true).addChoices(...DOWODY))
    .addAttachmentOption((o) => o.setName('dowod1').setDescription('Dowód (screen / nagranie)'))
    .addAttachmentOption((o) => o.setName('dowod2').setDescription('Dowód (screen / nagranie)'))
    .addAttachmentOption((o) => o.setName('dowod3').setDescription('Dowód (screen / nagranie)')),
  execute: (interaction) => bl.zKomendy(interaction, 'oszust'),
};
