// /panel typ – wysyła wybrany panel na ten kanał (albo odświeża, jeśli już tu wisi; stary z innego kanału znika)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');

const TYPY = [
  { name: 'Panel klienta', value: 'client' },
  { name: 'Panel zarządzania', value: 'admin' },
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła panel PiratShop na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) => o.setName('typ').setDescription('Który panel?').setRequired(true).addChoices(...TYPY)),
  async execute(interaction) {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    const typ = interaction.options.getString('typ');
    if (!registry.builders[typ]) return interaction.reply(ui.notice(config.texts.errors.generic, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await registry.sendPanel(interaction.channel, typ);
    return interaction.editReply(ui.forEdit(ui.notice(`Panel **${TYPY.find((t) => t.value === typ).name}** wisi na tym kanale.`, 'ok')));
  },
};
