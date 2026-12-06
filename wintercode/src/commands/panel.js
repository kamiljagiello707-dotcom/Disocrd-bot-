// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi). „Powitanie” = podgląd karty powitalnej na Tobie.
const config = require('../config.js');
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const welcome = require('../panels/welcome.js');

const TYPY = [
  { name: 'Weryfikacja', value: 'verify' },
  { name: 'Cennik', value: 'pricing' },
  { name: 'Tickety', value: 'tickets' },
  { name: 'Opinie', value: 'reviews' },
  { name: 'Legit check', value: 'legit' },
  { name: 'Regulamin', value: 'rules' },
  { name: 'Panel Klienta', value: 'clientPanel' },
  { name: 'Portfolio', value: 'portfolio' },
  { name: 'Nasza Kadra', value: 'team' },
  { name: 'Zaproszenia', value: 'invites' },
  { name: 'Propozycje', value: 'ideas' },
  { name: 'Wysyłka (ekipa)', value: 'shipping' },
  { name: 'Dane Płatności (ekipa)', value: 'paydata' },
  { name: 'Dodaj Portfolio (ekipa)', value: 'portfolioAdmin' },
  { name: 'Dodaj Konkurs (ekipa)', value: 'giveawayAdmin' },
  { name: 'Dodaj Promocję (ekipa)', value: 'promoAdmin' },
  { name: 'Kody Rabatowe (ekipa)', value: 'codesAdmin' },
  { name: 'Ustawienia Bota (ekipa)', value: 'botSettings' },
  { name: 'Powitanie (podgląd na Tobie)', value: 'powitanie' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...TYPY)),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const typ = interaction.options.getString('typ');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (typ === 'powitanie') await interaction.channel.send(welcome.buildPowitanie(interaction.member));
    else await registry.sendPanel(interaction.channel, typ);
    return interaction.editReply(ui.forEdit(ui.notice(`Panel **${TYPY.find((t) => t.value === typ).name}** wisi na tym kanale.`, 'ok')));
  },
};
