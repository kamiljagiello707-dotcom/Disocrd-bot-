// 👋 Powitalnia – wiadomość powitalna dla nowych członków.
//  • /powitalnia test – podgląd powitania (wysyła powitanie dla Ciebie)

const { SlashCommandBuilder, PermissionFlagsBits, Events } = require('discord.js');
const { UserError } = require('../../utils/errors');
const { fetchChannel, fillTemplate } = require('../../utils/helpers');

async function sendWelcome(ctx, member) {
  const channel = await fetchChannel(ctx.client, ctx.settings.channelId);
  if (!channel) {
    ctx.logger.warn('Kanał powitań (welcome.channelId) nie jest ustawiony lub nie istnieje.');
    return null;
  }
  return ctx.ui.send(channel, {
    content: fillTemplate(ctx.settings.message ?? 'Witaj {user}!', {
      user: `${member}`,
      username: member.user.username,
      server: member.guild.name,
      memberCount: member.guild.memberCount,
    }),
    image: ctx.settings.image || undefined,
    allowedMentions: { users: [member.id] },
  });
}

const command = {
  data: new SlashCommandBuilder()
    .setName('powitalnia')
    .setDescription('Powitania nowych członków')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand((s) => s.setName('test').setDescription('Wysyła testowe powitanie dla Ciebie')),

  async execute(interaction, ctx) {
    const message = await sendWelcome(ctx, interaction.member);
    if (!message) throw new UserError('Ustaw poprawny kanał powitań (welcome.channelId) w config.js.');
    await ctx.ui.reply(interaction, { content: `✅ Wysłano testowe powitanie: ${message.url}`, ephemeral: true });
  },
};

module.exports = {
  name: 'welcome',
  displayName: 'Powitalnia',
  emoji: '👋',
  intents: ['GuildMembers'],
  commands: [command],
  events: [{ name: Events.GuildMemberAdd, execute: (ctx, member) => sendWelcome(ctx, member) }],
};
