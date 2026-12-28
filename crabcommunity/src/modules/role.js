// 🦀 CrabCommunity︲WYBIERZ ROLE (#wybierz·role): menu kategorii (gry, sprzęt, wiek), a w prywatnej odpowiedzi zaznaczasz swoje role.
// Lista ról jest w config.selfRoles – „one: true” znaczy, że z tej kategorii można mieć tylko jedną.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');

const { e } = ui;
const TX = config.texts.roles;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj, TX.title);
const kategoria = (id) => config.selfRoles.find((k) => k.id === id);

registry.register('roles', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'paleta')],
    rows: [ui.select('rl:kat', TX.placeholder, config.selfRoles.map((k) => ({ label: k.label, value: k.id, emoji: e(k.icon) })))],
    banner: 'roles',
  }),
);
const wybor = (k, member) =>
  ui.panel({
    title: k.label.replace(/\?$/, ''),
    blocks: [ui.cta(k.one ? '**Zaznacz** jedną rolę __poniżej__!' : '**Zaznacz** wszystkie swoje role __poniżej__!')],
    rows: [ui.select(`rl:set:${k.id}`, TX.pick, k.roles.map((r) => ({ label: r.label, value: r.role, emoji: e(r.icon), default: ids.maRole(member, [r.role]) })), { min: 0, max: k.one ? 1 : k.roles.length })],
    ephemeral: true,
  });

async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  const k = kategoria(akcja === 'kat' ? i.values[0] : id);
  if (!k) return null;
  if (akcja === 'kat') {
    await i.deferReply({ flags: ui.EPH });
    await i.editReply(ui.forReply(wybor(k, await i.guild.members.fetch(i.user.id))));
    return registry.reset(i, 'roles');
  }
  if (akcja !== 'set') return null;
  await i.deferUpdate();
  const member = await i.guild.members.fetch(i.user.id);
  const chce = k.roles.filter((r) => i.values.includes(r.role));
  const [dodaj, usun] = [chce, k.roles.filter((r) => !chce.includes(r))].map((lista, n) => lista.map((r) => ids.roleId(i.guildId, r.role)).filter((x) => x && i.guild.roles.cache.has(x) && member.roles.cache.has(x) === Boolean(n)));
  if (chce.length && !chce.some((r) => ids.roleId(i.guildId, r.role))) return i.editReply(ui.forEdit(ODP(config.texts.errors.notSetup, 'err')));
  if (usun.length) await member.roles.remove(usun, 'Wybierz Role');
  if (dodaj.length) await member.roles.add(dodaj, 'Wybierz Role');
  return i.editReply(ui.forEdit(chce.length ? ODP(ui.fill(TX.saved, { roles: chce.map((r) => ui.code(r.label)).join(' ') })) : ODP(TX.cleared, 'info')));
}

module.exports = { name: 'wybierz role', prefix: 'rl', handle };
