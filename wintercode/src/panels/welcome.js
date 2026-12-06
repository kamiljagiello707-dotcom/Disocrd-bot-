// ❄️ WinterCode︲POWITALNIA – karta powitalna (jak w AquaCode): awatar nowej osoby, numer na serwerze, wiek konta,
// baner i przyciski-linki do weryfikacji, cennika i ticketów
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');

const T = () => config.texts.welcome;
// klucz kanału → [napis na przycisku, emotka]
const PRZYCISKI = {
  verify: ['Weryfikacja', 'ok'],
  pricing: ['Cennik', 'price'],
  tickets: ['Stwórz Ticket', 'ticket'],
  reviews: ['Opinie', 'star'],
  legit: ['Legit Check', 'legit'],
};

function buildPowitanie(member) {
  const g = member.guild;
  const przyciski = (config.welcome.buttons || [])
    .map((k) => {
      const url = ids.channelUrl(g.id, k);
      return url && PRZYCISKI[k] ? ui.linkButton(url, PRZYCISKI[k][0], ui.e(PRZYCISKI[k][1])) : null;
    })
    .filter(Boolean);
  const tekst = [
    ui.quote(ui.e('wave'), ui.fill(T().p1, { user: `<@${member.id}>`, marka: ui.marka() })),
    '',
    ui.dane('Numer Na Serwerze', ui.code(`#${g.memberCount || 1}`)),
    ui.dane('Konto Założone', ui.ts(Math.floor((member.user.createdTimestamp || Date.now()) / 1000), 'R')),
    '',
    ui.cta(T().cta),
  ].join('\n');
  return ui.panel({
    title: T().title,
    blocks: [{ text: tekst, thumbnail: member.user.displayAvatarURL({ extension: 'png', size: 256 }) }],
    rows: przyciski.length ? [ui.buttons(...przyciski)] : [],
    banner: 'powitalnia',
    footer: T().footer,
    mentions: config.welcome.ping ? { users: [member.id] } : { parse: [] },
  });
}

async function onJoin(member) {
  if (!config.welcome.enabled || member.user?.bot) return null;
  const id = ids.channelId('welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  if (!ch) return null;
  return ch.send(buildPowitanie(member)).catch((e) => console.error('⚠️ Powitanie:', e.message));
}

module.exports = { buildPowitanie, onJoin };
