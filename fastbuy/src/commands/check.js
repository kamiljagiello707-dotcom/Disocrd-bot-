// /check person – od ręki sprawdza osobę w naszych danych (ID, nick, telefon, konto, e-mail, link); każdy może
const { SlashCommandBuilder } = require('../lib.js');
const checks = require('../modules/checks.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('check')
    .setDescription('Check whether a person is a known scammer')
    .addStringOption((o) => o.setName('person').setDescription('Discord ID, username, phone number or link').setRequired(true).setMaxLength(100)),
  execute: (i) => checks.odpowiedz(i, i.options.getString('person')),
};
