// /dane – Twoje dane płatnicze (BLIK, konto…), które klient dostaje po przejęciu ticketu; widzi je tylko ich właściciel
const { SlashCommandBuilder } = require('../lib.js');
const { widokDanych } = require('../modules/payments.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder().setName('dane').setDescription('Twoje dane płatnicze (BLIK, konto, PayPal…)'),
  execute: async (i) => i.reply(await widokDanych(i)),
};
