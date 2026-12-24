// 🛡️ SecurityMm™︲POWIADOMIENIA: menu włącza i wyłącza role pingów – dzięki nim ogłoszenia, nowi oszuści i rekrutacja
// pingują tylko chętnych, a nie cały serwer.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.pings;
const PINGI = config.pings;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TX.title);

registry.register('pings', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'dzwonek', PINGI.map((p) => `${ui.linia(e(p.emoji), `**${p.label}**`)}\n> -# ${p.text}`).join('\n'))],
    rows: [ui.select('pg:sel', TX.placeholder, PINGI.map((p) => ({ label: p.label, value: p.role, emoji: e(p.emoji) })), { min: 1, max: PINGI.length })],
    banner: 'pings',
  }),
);

// ping roli nad ramką: { top, mentions } (rola nie istnieje = bez pingu)
function naGore(guildId, klucz) {
  const rola = klucz && ids.roleId(guildId, klucz);
  return rola ? { top: `<@&${rola}>`, mentions: { roles: [rola] } } : {};
}

async function handle(i) {
  if (i.customId !== 'pg:sel') return null;
  const wybrane = PINGI.filter((p) => i.values.includes(p.role) && ids.roleId(i.guildId, p.role));
  if (!wybrane.length) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const member = await i.guild.members.fetch(i.user.id);
  for (const p of wybrane) {
    const rola = ids.roleId(i.guildId, p.role);
    if (member.roles.cache.has(rola)) await member.roles.remove(rola, 'Powiadomienia');
    else await member.roles.add(rola, 'Powiadomienia');
  }
  const teraz = PINGI.filter((p) => ids.maRole(member, [p.role])).map((p) => ui.code(p.label));
  await i.editReply(ui.forEdit(ODP(teraz.length ? `**Twoje powiadomienia:** ${teraz.join(' ')}` : '**Powiadomienia** są teraz __wyłączone__.', teraz.length ? 'ok' : 'info')));
  return registry.reset(i, 'pings');
}

module.exports = { name: 'pingi', prefix: 'pg', handle, naGore };
