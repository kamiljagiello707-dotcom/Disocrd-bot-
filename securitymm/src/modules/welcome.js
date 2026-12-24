// 🛡️ SecurityMm™︲POWITALNIA: karta „Nowa Osoba” na #nowe-osoby – układ 1:1 jak na zdjęciu wzoru
// (awatar po prawej, dwa cytaty, szare przypomnienie, regulamin z przyciskiem, licznik osób w wyszarzonym przycisku).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { sekcja } = require('./rules.js');

const { e } = ui;
const TX = config.texts.welcome;
const ODSTEP = '\n\u200b'; // pusta linia pod cytatami

const karta = (member) =>
  ui.panel({
    title: TX.title,
    blocks: [
      { text: `${ui.linia(e('osoba'), ui.fill(TX.body, { user: `<@${member.id}>` }))}\n\n${ui.linia(e('serce'), TX.body2)}${ODSTEP}`, thumbnail: member.user.displayAvatarURL({ size: 256 }) },
      `-# ${ui.S(e('pinezka'))}${TX.remind}`,
      ...sekcja(member.guild.id),
    ],
    rows: [ui.buttons(ui.button('wl:nr', ui.fill(TX.count, { n: member.guild.memberCount }), e('osoba'), 'gray', true))],
    banner: 'welcome',
    mentions: { users: [member.id] },
  });

async function guildMemberAdd(member) {
  if (member.user.bot) return;
  const id = ids.channelId(member.guild.id, 'welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(karta(member)).catch((err) => console.error('⚠️ Powitanie:', err.message));
}

module.exports = { name: 'powitalnia', events: { guildMemberAdd }, karta };
