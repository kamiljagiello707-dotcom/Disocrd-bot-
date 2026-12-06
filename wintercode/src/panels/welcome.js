// ❄️ WinterCode︲POWITALNIA (jak w AquaCode): nagłówek → 1 zdanie z numerem członka i awatarem → szare wezwanie →
// baner → jeden przycisk „Zweryfikuj się” (reszta serwera i tak jest ukryta do weryfikacji) → stopka
const config = require('../config.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');

const T = () => config.texts.welcome;

function buildPowitanie(member) {
  const g = member.guild;
  const url = ids.channelUrl(g.id, 'verify');
  const tekst = [ui.quote(ui.e('wave'), ui.fill(T().p1, { user: `<@${member.id}>`, marka: ui.marka(), numer: ui.code(`#${g.memberCount || 1}`) })), '', ui.cta(T().cta)].join('\n');
  return ui.panel({
    title: T().title,
    blocks: [{ text: tekst, thumbnail: member.user.displayAvatarURL({ extension: 'png', size: 256 }) }],
    rows: url ? [ui.buttons(ui.linkButton(url, T().button, ui.e('ok')))] : [],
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
