// 👋 Powitalnia – wiadomość powitalna dla każdej nowej osoby na serwerze.
//  • powitanie z avatarem, przypomnienie o regulaminie, baner
//  • przycisk „Sprawdź regulamin!” (link do kanału) + licznik członków na szarym przycisku

const { Events } = require('discord.js');
const { fetchChannel, fillTemplate, isSnowflake } = require('../../utils/helpers');
const { icon, fillIcons } = require('../../utils/emojis');
const f = require('../../utils/format');

const META = { name: 'welcome', displayName: 'Powitalnia' };

function renderWelcome(ctx, member) {
  const { guild, user } = member;
  const vars = { user: `${user}`, username: user.username, server: guild.name, memberCount: guild.memberCount };
  const text = (value) => fillIcons(fillTemplate(value ?? '', vars));
  const { rulesChannelId } = ctx.settings;

  const buttons = [];
  if (isSnowflake(rulesChannelId)) {
    buttons.push({
      url: `https://discord.com/channels/${guild.id}/${rulesChannelId}`,
      label: f.label('Sprawdź regulamin!'),
      emoji: icon('regulamin'),
    });
  }
  // Szary, nieklikalny przycisk z numerem członka.
  buttons.push({
    customId: ctx.customId('count'),
    label: f.label(`Dzięki, że wbiłeś! Jesteś naszym ${guild.memberCount}. członkiem!`),
    emoji: icon('serce'),
    disabled: true,
  });

  return {
    allowedMentions: { users: [user.id] },
    banner: ctx.settings.banner || undefined,
    blocks: [
      {
        thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }),
        text: [f.title('machanie', text(ctx.settings.greeting ?? 'Hejka, {user}!')), text(ctx.settings.message)],
      },
      text(ctx.settings.rulesText),
    ],
    buttons,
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
