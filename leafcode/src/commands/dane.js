// /dane – Twoje dane płatnicze (BLIK, konto…), które klient dostaje po przejęciu ticketu; widzi je tylko ich właściciel
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widokDanych } = require('../modules/payments.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder().setName('dane').setDescription('Twoje dane do płatności (BLIK, konto, PayPal)'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widokDanych(i)));
  },
};
