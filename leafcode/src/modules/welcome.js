// 🍂 LeafCode︲POWITANIA: karta z awatarem nowej osoby, droga do cennika i ticketów, regulamin z przyciskiem obok.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { wyrzucony } = require('./antyraid.js');
const { sekcja } = require('./rules.js');

const { e } = ui;
const TX = config.texts.welcome;

const karta = (member) =>
  ui.panel({
    title: TX.title,
    blocks: [
      { text: [ui.quote(ui.fill(TX.body, { user: `<@${member.id}>` }), e('osoba')), '', ui.linia(e('metka'), ui.fill(TX.body2, { channel: ids.channelMention(member.guild.id, 'products', '#cennik') })), ui.linia(e('ticket'), ui.fill(TX.body3, { tickets: ids.channelMention(member.guild.id, 'tickets', '#stwórz-ticket') }))].join('\n'), thumbnail: member.user.displayAvatarURL({ size: 256 }) },
      ui.cta(TX.remind),
      ...sekcja(member.guild.id),
    ],
    rows: [ui.buttons(ui.button('x:osoba', ui.fill(TX.count, { n: member.guild.memberCount }), e('osoby'), 'gray', true))],
    banner: 'lobby',
    footer: TX.title,
    mentions: { users: [member.id] },
  });

async function guildMemberAdd(member) {
  if (member.user.bot || wyrzucony(member.id)) return;
  const id = ids.channelId(member.guild.id, 'welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(karta(member)).catch((err) => console.error('⚠️ Powitanie:', err.message));
}

module.exports = { name: 'powitania', events: { guildMemberAdd } };
