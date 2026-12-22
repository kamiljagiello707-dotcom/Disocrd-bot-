// 💧 FastBuy™︲NOTIFICATIONS: menu z powiadomieniami (Announcements, Scam Alerts, New Sellers, Giveaways) – wybór przełącza rangę
// (masz → zdejmuje, nie masz → daje). Bot pinguje je sam: nowy oszust, nowy sprzedawca, konkurs, ogłoszenie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { log } = require('../logs.js');

const { e } = ui;
const pigulki = (lista) => lista.map((x) => ui.code(x)).join(' . ');

registry.register('pings', async () => {
  const tx = config.texts.pings;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'bell')],
    rows: [ui.select('pg:sel', tx.placeholder, config.pings.map((p) => ({ label: p.label, value: p.role, emoji: e(p.emoji) })), { min: 1, max: config.pings.length })],
    banner: 'notifications',
    footer: 'Notifications',
  });
});

async function handle(i) {
  if (i.customId !== 'pg:sel') return null;
  await i.deferReply({ flags: ui.EPH });
  const member = await i.guild.members.fetch(i.user.id);
  const dodane = [];
  const zdjete = [];
  for (const klucz of i.values) {
    const p = config.pings.find((x) => x.role === klucz);
    const rola = p && ids.roleId(i.guildId, klucz);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    await member.roles[ma ? 'remove' : 'add'](rola, 'Notifications');
    (ma ? zdjete : dodane).push(p.label);
  }
  await registry.reset(i, 'pings');
  if (!dodane.length && !zdjete.length) return i.editReply(ui.forEdit(ui.notice(config.texts.errors.notSetup, 'err')));
  const aktywne = config.pings.filter((p) => member.roles.cache.has(ids.roleId(i.guildId, p.role))).map((p) => p.label);
  await log(i.guild, 'ogolne', 'Notifications Updated', [ui.row('Member', `<@${i.user.id}>`), dodane.length ? ui.row('Enabled', pigulki(dodane)) : null, zdjete.length ? ui.row('Disabled', pigulki(zdjete)) : null], { user: i.user });
  return i.editReply(ui.forEdit(ui.panel({ title: 'Notifications', blocks: [ui.zaczepka({ body: '**Your notifications** have been __updated__.' }, 'ok', aktywne.length ? ui.row('Active', pigulki(aktywne)) : null)], ephemeral: true })));
}

module.exports = { name: 'powiadomienia', prefix: 'pg', handle };
