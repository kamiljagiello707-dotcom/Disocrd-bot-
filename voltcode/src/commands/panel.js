// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const TYPY = [
  { name: 'Weryfikacja', value: 'verify' },
  { name: 'Produkty', value: 'products' },
  { name: 'Tickety', value: 'tickets' },
  { name: 'Panel klienta', value: 'client' },
  { name: 'Opinie', value: 'reviews' },
  { name: 'Legit check', value: 'legit' },
  { name: 'Rekrutacja', value: 'recruitment' },
  { name: 'Panel admina', value: 'admin' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...TYPY)),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice('Hola hola 😅 – to **tylko dla administratora**.', 'err'));
    const typ = interaction.options.getString('typ');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await registry.sendPanel(interaction.channel, typ);
    return interaction.editReply(ui.forEdit(ui.notice(`Panel **${TYPY.find((t) => t.value === typ).name}** wisi na tym kanale ✅`, 'ok')));
  },
};
