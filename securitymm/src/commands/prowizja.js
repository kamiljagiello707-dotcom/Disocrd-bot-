// /prowizja kwota [placi] – ile wyniesie prowizja (to samo co „Oblicz Prowizję” na #prowizje)
const { SlashCommandBuilder } = require('../lib.js');
const { wynik, PLACI } = require('../modules/fees.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('prowizja')
    .setDescription('Oblicza prowizję za transakcję')
    .addStringOption((o) => o.setName('kwota').setDescription('np. 250').setRequired(true).setMaxLength(12))
    .addStringOption((o) => o.setName('placi').setDescription('Kto pokrywa prowizję? (domyślnie: kupujący)').addChoices(...PLACI.map((p) => ({ name: p.label, value: p.value })))),
  execute: (i) => i.reply(wynik(i.guildId, i.options.getString('kwota'), i.options.getString('placi') || 'buyer')),
};
