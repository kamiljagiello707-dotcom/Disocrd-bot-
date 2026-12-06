// /setup - tworzy role, kanały w stylu marki i wysyła wszystkie panele (tylko administrator)
const config = require('../config.js');
const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('../lib.js');
const ui = require('../style/ui.js');
const { setup } = require('../setup.js');
const { log } = require('../logs.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Tworzy role i kanały, usuwa stare panele i wysyła nowe')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addBooleanOption((o) => o.setName('panele').setDescription('Wysłać nowe panele w miejsce starych? (domyślnie tak)')),
  async execute(interaction) {
    if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) return interaction.reply(ui.notice(config.texts.errors.noAdmin, 'err'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const w = await setup(interaction.guild, { panele: interaction.options.getBoolean('panele') ?? true });
    // każda liczba w osobnym wierszu, z własną emotką
    const wiersze = [
      ui.listRow('Nowe Rangi', ui.code(w.role), 'crown'),
      ui.listRow('Nowe Kanały', ui.code(w.kanaly), 'chat'),
      ui.listRow('Nowe Panele', ui.code(w.panele), 'list'),
      w.usuniete ? ui.listRow('Usunięte Stare Panele', ui.code(w.usuniete), 'refresh') : null,
      ui.listRow('Poprawione Uprawnienia', ui.code(w.uprawnienia), 'lock'),
      w.ukryte ? ui.listRow('Ukryte Przed Weryfikacją', ui.code(w.ukryte), 'shield') : null,
      w.nazwy ? ui.listRow('Nowe Nazwy', ui.code(w.nazwy), 'pencil') : null,
      w.ikony ? ui.listRow('Ikony Rang', ui.code(w.ikony), 'star') : null,
    ].filter(Boolean);
    await interaction.editReply(ui.forEdit(ui.notice(`**Gotowe!** Stare panele __usunięte__, nowe już wiszą.\n\n${wiersze.join('\n')}`, 'ok')));
    return log(interaction.guild, 'Setup', [
      ui.row(ui.e('settings'), 'Kto', `<@${interaction.user.id}>`),
      ui.row(ui.e('crown'), 'Nowe Rangi', ui.code(w.role)),
      ui.row(ui.e('chat'), 'Nowe Kanały', ui.code(w.kanaly)),
      ui.row(ui.e('list'), 'Nowe Panele', ui.code(w.panele)),
      ui.row(ui.e('refresh'), 'Usunięte Stare Panele', ui.code(w.usuniete || 0)),
      ui.row(ui.e('lock'), 'Poprawione Uprawnienia', ui.code(w.uprawnienia)),
      ui.row(ui.e('shield'), 'Ukryte Kanały', ui.code(w.ukryte)),
      ui.row(ui.e('pencil'), 'Nowe Nazwy', ui.code(w.nazwy || 0)),
      ui.row(ui.e('star'), 'Ikony Rang', ui.code(w.ikony || 0)),
    ]);
  },
};
