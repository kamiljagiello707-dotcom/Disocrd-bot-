// 👋 Powitalnia – wiadomość powitalna dla każdej nowej osoby na serwerze.

const { Events } = require('discord.js');
const { fetchChannel, fillTemplate, isSnowflake, timestamp } = require('../../utils/helpers');
const { fillIcons } = require('../../utils/emojis');
const f = require('../../utils/format');

const META = { name: 'welcome', displayName: 'Powitalnia' };

function renderWelcome(ctx, member) {
  const { guild, user } = member;
  const vars = { user: `${user}`, username: user.username, server: guild.name, memberCount: guild.memberCount };
  return {
    mention: `${user}`,
    allowedMentions: { users: [user.id] },
    banner: ctx.settings.banner || undefined,
    blocks: [
      {
        thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }),
        text: [
          f.title('machanie', `Witaj na ${guild.name}!`),
          f.field('osoba', 'Użytkownik', `${user}`, { raw: true }),
          f.field('members', 'Jesteś naszym', `${guild.memberCount}. członkiem`),
          f.field('kalendarz', 'Konto założone', timestamp(user.createdTimestamp, 'R'), { raw: true }),
        ],
      },
      fillIcons(fillTemplate(ctx.settings.message ?? '', vars)),
    ],
  };
}

module.exports = {
  name: META.name,
  displayName: META.displayName,
  intents: ['GuildMembers'],
  events: [
    {
      name: Events.GuildMemberAdd,
      async execute(ctx, member) {
        if (member.user.bot) return;
        const channel = await fetchChannel(member.client, ctx.settings.channelId);
        if (!channel) return ctx.logger.warn('Kanał powitań nie istnieje lub nie jest ustawiony (welcome.channelId).');
        await ctx.ui.send(channel, renderWelcome(ctx, member));
      },
    },
  ],
  init(ctx) {
    if (!isSnowflake(ctx.settings.channelId)) ctx.logger.warn('Nie ustawiono kanału powitań (welcome.channelId).');
  },
  renderWelcome,
};
