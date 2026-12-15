// /setup – role, kategorie, kanały, uprawnienia i panele (tylko administrator, drugi raz nic nie dubluje)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const config = require('../config.js');
const ui = require('../style/ui.js');
const { setup } = require('../setup.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Tworzy role, kanały i wysyła panele Tanie Gierki (bez dublowania)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addBooleanOption((o) => o.setName('panele').setDescription('Wysłać / odświeżyć panele? (domyślnie tak)')),
  async execute(interaction) {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const w = await setup(interaction.guild, { panele: interaction.options.getBoolean('panele') ?? true });
    await interaction.editReply(
      ui.forEdit(ui.notice(`**Gotowe!** Nowe role: ${ui.code(w.role)} • nowe kanały: ${ui.code(w.kanaly)} • panele: ${ui.code(w.panele)}. Odpalisz drugi raz - __nic się nie zdubluje__! Przesuń rolę bota __najwyżej__, żeby mógł ustawiać nicki sprzedawców.`, 'ok', 'Setup')),
    );
    return log(interaction.guild, 'ogolne', 'Setup', [ui.row('Kto', `<@${interaction.user.id}>`), ui.row('Utworzono', ui.code(`${w.role} ról . ${w.kanaly} kanałów . ${w.panele} paneli`))]);
  },
};
