// /dane – Twoje dane do wpłat (BLIK, PayPal, crypto…), które klient dostaje po przejęciu ticketa; widzi je tylko ich właściciel
const { SlashCommandBuilder } = require('../lib.js');
const ui = require('../style/ui.js');
const { widokDanych } = require('../modules/dane.js');

module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder().setName('dane').setDescription('Twoje dane do wpłat (BLIK, PayPal, crypto…)'),
  async execute(i) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await widokDanych(i)));
  },
};
