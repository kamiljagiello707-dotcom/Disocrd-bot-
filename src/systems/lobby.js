// 👋 Powitania i regulamin z akceptacją
const { User } = require('../models');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, sendTo } = require('../utils/discord');
const { UserError } = require('../utils/reply');

async function welcome(member, cfg, inviterId = null, invites = null) {
  if (cfg.settings?.welcomeEnabled === false) return;
  await sendTo(member.guild, cfg, 'welcome', {
    content: `<@${member.id}>`,
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        title: `❄️ WITAMY NA ${cfg.branding.name}!`.toUpperCase(),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
        description:
          '👋 **Hej! Widzę, że do nas wpadłeś!**\nRozgość się i zapoznaj z naszym regulaminem.\nMamy nadzieję, że zostaniesz z nami na dłużej i nie skończy się na jednej wymianie!',
        lines: [
          line('👤', 'Użytkownik', `<@${member.id}>`, { code: false }),
          line('👥', 'Jesteś naszym', `${member.guild.memberCount}. członkiem`),
          inviterId ? line('📩', 'Zaprosił', `<@${inviterId}>${invites ? ` (${invites} zaproszeń)` : ''}`, { code: false }) : null,
          cfg.channels?.rules ? quote('📜', `Regulamin: <#${cfg.channels.rules}>`) : null,
          cfg.channels?.exchange ? quote('💱', `Wymiana: <#${cfg.channels.exchange}>`) : null,
        ],
      }),
    ],
    allowedMentions: { users: [member.id] },
  });
}

function buildRulesPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '📜',
        section: 'REGULAMIN',
        banner: true,
        description: cfg.settings?.rulesText || 'Regulamin nie został jeszcze uzupełniony.',
        blocks: [quote('✅', 'Kliknij **Akceptuję regulamin**, aby uzyskać pełny dostęp do serwera.')],
      }),
    ],
    components: [row(btn('rl:accept', 'Akceptuję regulamin', '✅', 'success'))],
  };
}

async function acceptRules(member, cfg) {
  const roleId = cfg.roles?.verified;
  const role = roleId && member.guild.roles.cache.get(roleId);
  await User.updateOne({ guildId: member.guild.id, userId: member.id }, { $set: { rulesAcceptedAt: new Date() } }, { upsert: true });
  if (!role) return false;
  if (member.roles.cache.has(role.id)) throw new UserError('Regulamin został już przez Ciebie zaakceptowany. ❄️');
  await member.roles.add(role, 'Akceptacja regulaminu');
  return true;
}

module.exports = { welcome, buildRulesPanel, acceptRules, theme };
