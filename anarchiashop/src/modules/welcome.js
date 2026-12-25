// ⚔️ AnarchiaShop︲POWITALNIA: karta „Nowa Osoba” z awatarem, przypomnienie o regulaminie z przyciskiem obok i podziękowanie w wyszarzonym przycisku.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { sekcja } = require('./rules.js');

const { e } = ui;
const TX = config.texts.welcome;

const karta = (member) =>
  ui.panel({
    title: TX.title,
    blocks: [
      // pusta linia na końcu = odstęp przed szarym dopiskiem
      { text: [ui.linia(e('osoba'), ui.fill(TX.body, { user: `<@${member.id}>` })), ui.linia(e('iskry'), TX.body2), '\u200b'].join('\n'), thumbnail: member.user.displayAvatarURL({ size: 256 }) },
      `-# ${ui.S(e('pinezka'))}${TX.remind}`,
      ...sekcja(member.guild.id),
    ],
    rows: [ui.buttons(ui.button('wl:nr', ui.fill(TX.thanks, { name: config.brandText }), e('osoba'), 'gray', true))],
    banner: 'lobby',
    footer: TX.title,
    mentions: { users: [member.id] },
  });

async function guildMemberAdd(member) {
  if (member.user.bot) return;
  const id = ids.channelId(member.guild.id, 'welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  if (ch) await ch.send(karta(member)).catch((err) => console.error('⚠️ Powitanie:', err.message));
}

module.exports = { name: 'powitalnia', events: { guildMemberAdd } };
