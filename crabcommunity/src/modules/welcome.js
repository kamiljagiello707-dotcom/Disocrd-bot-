// 🦀 CrabCommunity︲POWITANIA (#witamy): karta z awatarem nowej osoby, którędy dalej i przycisk do regulaminu.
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
      {
        text: [
          `### ${ui.linia(e('osoba'), ui.fill(TX.hello, { name: ui.doslownie(ui.tnij(member.displayName, 32)) })).replace(/^> /, '')}`,
          ui.quote(ui.fill(TX.body, { user: `<@${member.id}>`, roles: ids.channelMention(member.guild.id, 'roles', '#wybierz-role'), chat: ids.channelMention(member.guild.id, 'chat', '#czat') })),
        ].join('\n'),
        thumbnail: member.user.displayAvatarURL({ size: 256 }),
      },
      ...sekcja(member.guild.id),
    ],
    rows: [ui.buttons(ui.wynik('x:osoba', ui.fill(TX.count, { n: member.guild.memberCount }), e('osoby')))],
    banner: 'lobby',
    top: `<@${member.id}>`,
    mentions: { users: [member.id] },
  });

async function guildMemberAdd(member) {
  if (member.user.bot || wyrzucony(member.id)) return;
  const id = ids.channelId(member.guild.id, 'welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(karta(member)).catch((err) => console.error('⚠️ Powitanie:', err.message));
}

module.exports = { name: 'powitania', events: { guildMemberAdd } };
