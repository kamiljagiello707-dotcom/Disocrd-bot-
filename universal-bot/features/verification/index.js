// ✅ Weryfikacja – przycisk nadaje rolę zweryfikowanego.
//  • /weryfikacja panel – wysyła wiadomość z przyciskiem weryfikacji

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { UserError } = require('../../utils/errors');
const { isSnowflake } = require('../../utils/helpers');

const command = {
  data: new SlashCommandBuilder()
    .setName('weryfikacja')
    .setDescription('System weryfikacji')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła wiadomość weryfikacji na ten kanał')),

  async execute(interaction, ctx) {
    if (!isSnowflake(ctx.settings.roleId)) throw new UserError('Ustaw rolę weryfikacji (verification.roleId) w config.js.');
    await ctx.ui.send(interaction.channel, {
      content: ctx.settings.message,
      image: ctx.settings.image || undefined,
      buttons: [{ customId: ctx.customId('verify'), label: 'Zweryfikuj się', emoji: '✅', style: 'Success' }],
    });
    await ctx.ui.reply(interaction, { content: '✅ Wiadomość weryfikacji została wysłana.', ephemeral: true });
  },
};

module.exports = {
  name: 'verification',
  displayName: 'Weryfikacja',
  emoji: '✅',
  commands: [command],
  buttons: [
    {
      id: 'verify',
      async execute(interaction, ctx) {
        const { roleId, removeRoleId } = ctx.settings;
        const role = interaction.guild.roles.cache.get(roleId);
        if (!role) throw new UserError('Rola weryfikacji nie istnieje – skontaktuj się z administracją.');
        if (interaction.member.roles.cache.has(role.id)) throw new UserError('Jesteś już zweryfikowany(a)! 🍃');

        try {
          await interaction.member.roles.add(role, 'Weryfikacja');
          if (isSnowflake(removeRoleId) && interaction.member.roles.cache.has(removeRoleId)) {
            await interaction.member.roles.remove(removeRoleId, 'Weryfikacja');
          }
        } catch (error) {
          ctx.logger.error('Nie udało się nadać roli:', error.message);
          throw new UserError('Nie udało się nadać roli – rola bota musi być wyżej niż rola weryfikacji.');
        }

        await ctx.ui.reply(interaction, {
          ephemeral: true,
          content: [`### ✅ Weryfikacja zakończona`, `Otrzymujesz rolę ${role}. Miłego pobytu na **${interaction.guild.name}**! 🍃`],
        });
      },
    },
  ],
};
