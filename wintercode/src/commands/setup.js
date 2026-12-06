// /setup - tworzy role, kanały w stylu marki i wysyła wszystkie panele (tylko administrator)
const config = require('../config.js');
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
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const w = await setup(interaction.guild, { panele: interaction.options.getBoolean('panele') ?? true });
    const ukryte = w.ukryte ? ` . ukryte przed weryfikacją ${ui.code(w.ukryte)}` : '';
    await interaction.editReply(ui.forEdit(ui.notice(`**Gotowe** - nowe rangi ${ui.code(w.role)} . kanały ${ui.code(w.kanaly)} . panele ${ui.code(w.panele)} . poprawione uprawnienia ${ui.code(w.uprawnienia)}${ukryte}. Drugi raz __nic się nie zdubluje__.`, 'ok')));
    return log(interaction.guild, 'Setup', [
      ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`),
      ui.row(ui.e('plus'), 'Utworzono', ui.code(`${w.role} rang • ${w.kanaly} kanałów • ${w.panele} paneli`)),
      ui.row(ui.e('lock'), 'Uprawnienia', ui.code(`${w.uprawnienia} poprawionych • ${w.ukryte} ukrytych kanałów`)),
    ]);
  },
};
