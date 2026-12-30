// 🐒 JungleExchange︲BOOSTY (#boosty): ktoś daje serwerowi boosta → karta z podziękowaniem, awatarem i liczbą boostów
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');

const TX = config.texts.boosts;

async function guildMemberUpdate(stary, nowy) {
  if (stary.partial || stary.premiumSinceTimestamp || !nowy.premiumSinceTimestamp) return; // tylko początek boosta
  const id = ids.channelId(nowy.guild.id, 'boosts');
  const ch = id && (await nowy.guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  const ile = Math.max(1, nowy.guild.premiumSubscriptionCount || 0);
  const msg = await ch.send(ui.panel({
    title: TX.title,
    blocks: [{ text: ui.quote(ui.fill(TX.body, { user: `<@${nowy.id}>`, n: ui.odm(ile, 'boost', 'boosty', 'boostów') }), ui.e('boost')), thumbnail: nowy.user.displayAvatarURL({ size: 256 }) }],
    banner: 'boosts',
    footer: 'Boosty',
    top: `<@${nowy.id}>`,
    mentions: { users: [nowy.id] },
  }));
  await msg.react(ui.reakcja('boost', '💎')).catch(() => {});
}

module.exports = { name: 'boosty', events: { guildMemberUpdate } };
