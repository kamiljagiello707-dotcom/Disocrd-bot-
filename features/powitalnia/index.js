// Funkcja: Powitalnia – wiadomość na kanale powitań po wejściu na serwer.
const config = require('../../config');
const builder = require('../../utils/messageBuilder');
const ui = require('../../utils/components');
const f = require('../../utils/format');
const { sendTo, channelUrl } = require('../../utils/feature');

const TITLE = 'Powitalnia';
const cfg = () => config.welcome;

function welcome(guild, member) {
  const text = [
    f.line(':machanie:', `Witaj <@${member.id}> w **${f.esc(guild.name)}**!`),
    f.field(':members:', 'Jesteś', `${f.number(guild.memberCount)}. osobą`),
    f.fieldRaw(':kalendarz:', 'Konto założone', f.ts(member.user.createdAt, 'R')),
  ].join('\n');
  const links = [];
  if (cfg().rulesChannelId) links.push(ui.button({ text: 'Regulamin', icon: 'regulamin', url: channelUrl(guild, cfg().rulesChannelId) }));
  if (cfg().shopChannelId) links.push(ui.button({ text: 'Nasze produkty', icon: 'koszyk', url: channelUrl(guild, cfg().shopChannelId) }));
  const avatar = member.user.displayAvatarURL?.({ size: 128, extension: 'png' });
  return builder.build({
    guild, title: TITLE, pings: [{ user: member.id }],
    blocks: [avatar ? { text, thumbnail: avatar } : text],
    image: cfg().banner,
    rows: links.length ? ui.buttonRows(links) : undefined,
  });
}

module.exports = {
  name: 'powitalnia',
  title: TITLE,
  views: { welcome },
  commands: [],
  interactions: {},
  events: {
    guildMemberAdd: (member) => {
      if (member.user.bot || (config.guildId && member.guild.id !== config.guildId)) return null;
      return sendTo(member.client, cfg().channelId, welcome(member.guild, member));
    },
  },
};
