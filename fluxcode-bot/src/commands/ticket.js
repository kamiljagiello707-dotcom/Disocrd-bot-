// /ticket zamknij | przejmij | dodaj | usun | cena | wezwij – to samo co przyciski na tickecie, tylko szybciej (te same zasady)
const { SlashCommandBuilder } = require('../lib.js');
const tickets = require('../modules/tickets.js');

const osoba = (o) => o.setName('osoba').setDescription('Kto?').setRequired(true);
module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Ticket, na którym jesteś')
    .addSubcommand((s) => s.setName('zamknij').setDescription('Zamyka ticketa (administracja)').addStringOption((o) => o.setName('powod').setDescription('np. klient zrezygnował').setMaxLength(200)))
    .addSubcommand((s) => s.setName('przejmij').setDescription('Przejmuje ticketa albo go oddaje'))
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaje osobę do ticketa').addUserOption(osoba))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa osobę z ticketa').addUserOption(osoba))
    .addSubcommand((s) => s.setName('cena').setDescription('Ustala albo zmienia cenę projektu').addStringOption((o) => o.setName('kwota').setDescription('np. 50.00').setRequired(true).setMaxLength(12)))
    .addSubcommand((s) => s.setName('wezwij').setDescription('Wzywa klienta na tickecie i na PV')),
  execute: (i) => tickets.zKomendy(i),
};
