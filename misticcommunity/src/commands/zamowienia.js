// /zamowienia – aktywne zamówienia (kto obsługuje, które wolne)
const { SlashCommandBuilder } = require('../lib.js');
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const orders = require('../panels/orders.js');

module.exports = {
  data: new SlashCommandBuilder().setName('zamowienia').setDescription('Aktywne zamówienia (obsługa)'),
  async execute(interaction) {
    if (!ids.isStaff(interaction.member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
    return interaction.reply(orders.buildLista(interaction.guild.id));
  },
};
