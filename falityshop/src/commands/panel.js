// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const TYPY = [
  { name: 'Weryfikacja', value: 'verify' },
  { name: 'Regulamin', value: 'rules' },
  { name: 'Zaznacz role (reakcje)', value: 'reactions' },
  { name: 'Kalkulator i kursy serwerów', value: 'calc' },
  { name: 'Tickety', value: 'tickets' },
  { name: 'Panel klienta', value: 'client' },
  { name: 'Legit check', value: 'legit' },
  { name: 'Wystaw opinię', value: 'opinie' },
  { name: 'Czy legit?', value: 'czylegit' },
  { name: 'Dzienne LC', value: 'daily' },
  { name: 'Nasza kadra', value: 'team' },
  { name: 'Statystyki', value: 'stats' },
  { name: 'Zaproszenia', value: 'invites' },
  { name: 'Partnerstwa', value: 'partners' },
  { name: 'Panel zarządzania', value: 'admin' },
  { name: 'Rozliczenia', value: 'settle' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...TYPY)),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice('Hola hola - to **tylko dla __administratora__**.', 'err'));
    const typ = interaction.options.getString('typ');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const msg = await registry.sendPanel(interaction.channel, typ);
    if (typ === 'reactions') await require('../panels/reactions.js').dodajReakcje(msg);
    if (typ === 'czylegit') await require('../panels/czylegit.js').dodajReakcje(msg);
    return interaction.editReply(ui.forEdit(ui.notice(`Panel **${TYPY.find((t) => t.value === typ).name}** wisi na tym kanale`, 'ok')));
  },
};
