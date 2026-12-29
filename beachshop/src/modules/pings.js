// 🌴 BeachShop︲PINGI (#wybierz·pingi): menu włącza i wyłącza role pingów – dzięki nim ogłoszenia, restock i konkursy
// pingują tylko chętnych, a nie cały serwer. Ten sam przełącznik jest pod ogłoszeniem o restocku („Otrzymuj Pingi”).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.pings;
const PINGI = config.pings;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TX.title);

// ile osób ma już ten ping („12 osób”)
const maja = (guild, p) => guild.roles.cache.get(ids.roleId(guild.id, p.role))?.members?.size || 0;
registry.register('pings', async (guild) =>
  ui.panel({
    title: TX.title,
    // nazwa pingu, a pod nią szare zdanie
    blocks: ui.uklad(TX, 'dzwonek', { tytul: TX.info, wiersze: [PINGI.map((p) => `${ui.linia(e(p.emoji), `**${p.label}**${maja(guild, p) ? ` - ${ui.code(ui.odm(maja(guild, p), 'osoba', 'osoby', 'osób'))}` : ''}`)}\n${ui.cta(p.text, '')}`).join('\n\n')] }),
    rows: [ui.select('pg:sel', TX.placeholder, PINGI.map((p) => ({ label: p.label, value: p.role, emoji: e(p.emoji) })), { min: 1, max: PINGI.length })],
    banner: 'pings',
    footer: TX.title,
  }),
);

// ping roli nad ramką ogłoszenia: { top, mentions } (rola nie istnieje = bez pingu)
function naGore(guildId, klucz) {
  const rola = ids.roleId(guildId, klucz);
  return rola ? { top: `<@&${rola}>`, mentions: { roles: [rola] } } : {};
}
// przycisk „Otrzymuj Pingi” pod ogłoszeniem (jeden konkretny ping)
const przycisk = (klucz, napis) => ui.button(`pg:one:${klucz}`, napis, e('pinezka'));

async function przelacz(i, wybrane) {
  await i.deferReply({ flags: ui.EPH });
  const member = await i.guild.members.fetch(i.user.id);
  for (const p of wybrane) {
    const rola = ids.roleId(i.guildId, p.role);
    if (member.roles.cache.has(rola)) await member.roles.remove(rola, 'Wybierz Pingi');
    else await member.roles.add(rola, 'Wybierz Pingi');
  }
  return member;
}
async function handle(i) {
  const [, akcja, klucz] = i.customId.split(':');
  const chce = akcja === 'one' ? [klucz] : akcja === 'sel' ? i.values : [];
  const wybrane = PINGI.filter((p) => chce.includes(p.role) && ids.roleId(i.guildId, p.role));
  if (!wybrane.length) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  const member = await przelacz(i, wybrane);
  if (akcja === 'one') {
    const ma = ids.maRole(member, [klucz]);
    return i.editReply(ui.forReply(ODP(ma ? `**Ping** __${wybrane[0].label}__ jest już Twój!` : `**Ping** __${wybrane[0].label}__ jest wyłączony.`, ma ? 'ok' : 'info')));
  }
  const teraz = PINGI.filter((p) => ids.maRole(member, [p.role])).map((p) => ui.code(p.label));
  await i.editReply(ui.forReply(ODP(teraz.length ? `**Twoje pingi:** ${teraz.join(' ')}` : '**Pingi** są teraz __wyłączone__.', teraz.length ? 'ok' : 'info')));
  return registry.reset(i, 'pings');
}

module.exports = { name: 'pingi', prefix: 'pg', handle, naGore, przycisk };
