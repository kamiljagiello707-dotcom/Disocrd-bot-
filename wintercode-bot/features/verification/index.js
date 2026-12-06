// 🛡️ Weryfikacja – przycisk na panelu nadaje rolę zweryfikowanego.
//  • /weryfikacja panel – wysyła panel na ten kanał

const { SlashCommandBuilder, PermissionFlagsBits, MessageFlags } = require('discord.js');
const { UserError } = require('../../utils/errors');
const { isSnowflake, timestamp } = require('../../utils/helpers');
const { icon, fillIcons } = require('../../utils/emojis');
const f = require('../../utils/format');

const META = { name: 'verification', displayName: 'Weryfikacja' };

function renderPanel(ctx) {
  return {
    banner: ctx.settings.banner || undefined,
    content: fillIcons(ctx.settings.message ?? ''),
    buttons: [{ customId: ctx.customId('verify'), label: f.label('Zweryfikuj się'), emoji: icon('tak') }],
  };
}

const command = {
  data: new SlashCommandBuilder()
    .setName('weryfikacja')
    .setDescription('Weryfikacja')
    .setDMPermission(false)
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .addSubcommand((s) => s.setName('panel').setDescription('Wysyła panel weryfikacji na ten kanał')),

  async execute(interaction, ctx) {
    if (!isSnowflake(ctx.settings.roleId)) throw new UserError('Ustaw rolę weryfikacji w config.js (verification.roleId).');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await ctx.ui.send(interaction.channel, renderPanel(ctx));
    await ctx.ui.reply(interaction, { content: f.line('tak', 'Panel weryfikacji został wysłany.') });
  },
};

module.exports = {
  name: META.name,
  displayName: META.displayName,
  commands: [command],

  buttons: [
    {
      id: 'verify',
      async execute(interaction, ctx) {
        const { roleId, removeRoleId } = ctx.settings;
        const role = isSnowflake(roleId) ? interaction.guild.roles.cache.get(roleId) : null;
        if (!role) throw new UserError('Rola weryfikacji nie istnieje – zgłoś to administracji.');
        if (interaction.member.roles.cache.has(role.id)) throw new UserError('Jesteś już zweryfikowany!');

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });
        try {
          await interaction.member.roles.add(role, 'Weryfikacja');
          if (isSnowflake(removeRoleId)) await interaction.member.roles.remove(removeRoleId, 'Weryfikacja').catch(() => {});
        } catch {
          throw new UserError('Nie mogę nadać roli – rola bota musi być wyżej niż rola weryfikacji.');
        }

        await ctx.ui.reply(interaction, {
          blocks: [
            {
              thumbnail: interaction.user.displayAvatarURL({ extension: 'png', size: 256 }),
              text: [
                f.title('weryfikacja', 'Weryfikacja zakończona!'),
                f.field('osoba', 'Użytkownik', `${interaction.user}`, { raw: true }),
                f.field('tarcza', 'Nadana rola', `${role}`, { raw: true }),
                f.field('kalendarz', 'Data', timestamp(Date.now(), 'f'), { raw: true }),
              ],
            },
            f.line('iskry', `**Miłego pobytu** na __${interaction.guild.name}__!`),
          ],
        });
      },
    },
  ],

  init(ctx) {
    if (!isSnowflake(ctx.settings.roleId)) ctx.logger.warn('Nie ustawiono roli weryfikacji (verification.roleId).');
  },
  renderPanel,
};
