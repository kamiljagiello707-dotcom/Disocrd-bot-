// /setup - tworzy role, kategorie i kanały w stylu marki i wysyła wszystkie panele (tylko administrator)
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const ui = require('../style/ui.js');
const { setup } = require('../setup.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Tworzy role, kanały i wysyła wszystkie panele (bez dublowania)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addBooleanOption((o) => o.setName('panele').setDescription('Wysłać / odświeżyć panele? (domyślnie tak)')),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice('Hola hola 😅 - to **tylko dla __administratora__**.', 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const w = await setup(interaction.guild, { panele: interaction.options.getBoolean('panele') ?? true });
    await interaction.editReply(
      ui.forEdit(ui.notice(`**Gotowe!** Nowe role: ${ui.code(w.role)} • nowe kanały: ${ui.code(w.kanaly)} • panele: ${ui.code(w.panele)}${w.zweryfikowani ? ` • zweryfikowani od razu: ${ui.code(w.zweryfikowani)}` : ''}. Odpalisz drugi raz - __nic się nie zdubluje__ 😉`, 'ok')),
    );
    return log(interaction.guild, 'Setup', [ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`), ui.row(ui.e('plus'), 'Utworzono', ui.code(`${w.role} ról • ${w.kanaly} kanałów • ${w.panele} paneli`))]);
  },
};
