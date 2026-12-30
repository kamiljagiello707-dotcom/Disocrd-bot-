// /ticket zamknij | przejmij | dodaj | usun | cena | wezwij – to samo co przyciski w tickecie, tylko szybciej (te same zasady)
const { SlashCommandBuilder } = require('../lib.js');
const tickets = require('../modules/tickets.js');

const osoba = (o) => o.setName('osoba').setDescription('Osoba').setRequired(true);
module.exports = {
  dostep: 'team',
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Zarządza bieżącym ticketem')
    .addSubcommand((s) => s.setName('zamknij').setDescription('Zamyka ticket (zespół)').addStringOption((o) => o.setName('powod').setDescription('Powód, np. rezygnacja klienta').setMaxLength(200)))
    .addSubcommand((s) => s.setName('przejmij').setDescription('Przejmuje lub oddaje ticket'))
    .addSubcommand((s) => s.setName('dodaj').setDescription('Dodaje osobę do ticketa').addUserOption(osoba))
    .addSubcommand((s) => s.setName('usun').setDescription('Usuwa osobę z ticketa').addUserOption(osoba))
    .addSubcommand((s) => s.setName('cena').setDescription('Ustala cenę zamówienia').addStringOption((o) => o.setName('kwota').setDescription('np. 50.00').setRequired(true).setMaxLength(12)))
    .addSubcommand((s) => s.setName('wezwij').setDescription('Wzywa klienta w tickecie i na PV')),
  execute: (i) => tickets.zKomendy(i),
};
