const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const ui = require('../style/ui');
const { setup } = require('../setup');
const { odp } = require('../util');
const { log } = require('../logs');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Stawia cały sklep: role, kanały, uprawnienia i panele (bez dublowania)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .setDMPermission(false),
  async execute(i) {
    if (!i.memberPermissions?.has(PermissionFlagsBits.Administrator)) return odp(i, ui.notice('Hola hola! To **tylko dla __administracji__**.', 'err'));
    await i.deferReply({ flags: MessageFlags.Ephemeral });
    const w = await setup(i.guild, { wykonawca: i.member });
    await odp(
      i,
      ui.panel({
        title: 'Setup',
        small: true,
        emoji: '🧩',
        blocks: [
          ui.quote('**Gotowe!** Sklep __stoi__.', 'gotowe'),
          ui.row('Role', ui.code(w.role), 'ludzie'),
          ui.row('Kanały', ui.code(w.kanaly + w.kategorie), 'lista'),
          ui.row('Panele', ui.code(w.panele), 'pin'),
          ui.row('Nowe Rzeczy', ui.code(w.nowe), 'iskry'),
        ],
        ephemeral: true,
      }),
    );
    return log(i.guild, 'system', 'Setup', [
      ['Kto', `${i.user}`],
      ['Panele', ui.code(w.panele)],
      ['Nowe Rzeczy', ui.code(w.nowe)],
    ]);
  },
};
