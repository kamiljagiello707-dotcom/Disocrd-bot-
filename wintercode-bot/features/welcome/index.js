// 👋 Powitalnia – wiadomość powitalna dla każdej nowej osoby na serwerze.
//  • powitanie z avatarem i krótkie przypomnienie o regulaminie
//  • blok „Sprawdź nasz regulamin” z przyciskami Regulamin / Weryfikacja (linki do kanałów)
//  • szary przycisk z numerem członka, baner, stopka

const { Events } = require('discord.js');
const { fetchChannel, fillTemplate, isSnowflake } = require('../../utils/helpers');
const { icon, fillIcons } = require('../../utils/emojis');
const f = require('../../utils/format');

const META = { name: 'welcome', displayName: 'Powitalnia' };

function renderWelcome(ctx, member) {
  const { guild, user } = member;
  const vars = { user: `${user}`, username: user.username, server: guild.name, memberCount: guild.memberCount };
  const text = (value) => fillIcons(fillTemplate(value ?? '', vars));
  const { rulesChannelId, verificationChannelId } = ctx.settings;
  const channelLink = (id) => `https://discord.com/channels/${guild.id}/${id}`;

  const links = [];
  if (isSnowflake(rulesChannelId)) {
    links.push({ url: channelLink(rulesChannelId), label: f.label('Regulamin'), emoji: icon('regulamin') });
  }
  if (isSnowflake(verificationChannelId)) {
    links.push({ url: channelLink(verificationChannelId), label: f.label('Weryfikacja'), emoji: icon('weryfikacja') });
  }

  return {
    allowedMentions: { users: [user.id] },
    banner: ctx.settings.banner || undefined,
    blocks: [
      {
        thumbnail: user.displayAvatarURL({ extension: 'png', size: 256 }),
        text: text(ctx.settings.message),
        below: text(ctx.settings.reminder),
      },
      { text: text(ctx.settings.rulesText), buttons: links },
      // Szary, nieklikalny przycisk z numerem członka.
      {
        buttons: [
          {
            customId: ctx.customId('count'),
            label: f.label(`Jesteś naszym ${guild.memberCount}. członkiem!`),
            emoji: icon('members'),
            disabled: true,
          },
        ],
      },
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
