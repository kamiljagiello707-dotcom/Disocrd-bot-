// 💧 FastBuy™︲CLIENT PANEL: menu z 3 opcjami – My Statistics (zawsze 3 wiersze: ile wydane, ranga, ile brakuje),
// Purchase History i Top Clients. Rangi za wydaną kwotę (config.clientRanks) nadają się same po każdym zakończonym zakupie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const RANGI = [...config.clientRanks].sort((a, b) => a.min - b.min);
const nazwaRangi = (key) => config.roles.find((r) => r.key === key)?.name || key;
const wzmianka = (guildId, key) => ids.roleMention(guildId, key) || ui.code(nazwaRangi(key));

registry.register('client', async () => {
  const tx = config.texts.client;
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'money')],
    rows: [
      ui.select('cl:opt', tx.placeholder, [
        { label: 'My Statistics', value: 'stats', emoji: e('chart') },
        { label: 'Purchase History', value: 'history', emoji: e('bag') },
        { label: 'Top Clients', value: 'top', emoji: e('crown') },
      ]),
    ],
    banner: 'client',
    footer: 'Client Panel',
  });
});

// ───────────── DANE ─────────────
const ZAKUPY = config.tickets.types.filter((t) => t.order).map((t) => t.id);
const zakonczone = (guildId, dalej = {}) => ({ guildId, type: { $in: ZAKUPY }, realizedAt: { $ne: null }, ...dalej });
async function wydane(guildId, userId) {
  const [r] = await Ticket.aggregate([{ $match: zakonczone(guildId, { userId }) }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 } } }]);
  return { gr: r?.gr || 0, n: r?.n || 0 };
}
// najwyższa zdobyta ranga i następna (progi w walucie bota)
const rangaDla = (gr) => ({ obecna: RANGI.filter((r) => gr >= r.min * 100).pop() || null, nastepna: RANGI.find((r) => r.min * 100 > gr) || null });

// po zakończonym zakupie: najwyższa zdobyta ranga, niższe (poza zwykłym Client) zdejmujemy
async function nadajRangi(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return null;
  const { gr } = await wydane(guild.id, userId);
  const { obecna } = rangaDla(gr);
  if (!obecna) return null;
  let nowa = null;
  for (const r of RANGI) {
    const rola = ids.roleId(guild.id, r.key);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    const powinien = r.key === obecna.key || r.key === RANGI[0].key;
    if (powinien && !ma) {
      await member.roles.add(rola, `Client rank (spent ${ui.zl(gr)})`).catch(() => {});
      if (r.key !== RANGI[0].key) nowa = r.key;
    } else if (!powinien && ma) await member.roles.remove(rola, 'Higher client rank').catch(() => {});
  }
  if (nowa) {
    await member.send(ui.panel({ title: 'New Rank', small: true, blocks: [ui.quote(`**Congratulations!** You have reached the __${nazwaRangi(nowa)}__ rank.`, e('medal'))], footer: 'Client Panel' })).catch(() => {});
    await log(guild, 'ogolne', 'New Client Rank', [ui.row('Client', kto(member.user)), ui.row('Rank', ui.code(nazwaRangi(nowa))), ui.row('Total Spent', ui.code(ui.zl(gr)))], { user: member.user });
  }
  return obecna;
}

// ───────────── WIDOKI (prywatne) ─────────────
async function statystyki(i) {
  const { gr, n } = await wydane(i.guildId, i.user.id);
  const { obecna, nastepna } = rangaDla(gr);
  const linie = [
    ui.row('Total Spent', ui.code(ui.zl(gr)), e('money')),
    ui.row('Your Rank', n && obecna ? wzmianka(i.guildId, obecna.key) : ui.code('No Rank Yet'), e('medal')),
    // „Client” dostaje się za pierwszy zakup, a nie za kwotę
    ui.row('Next Rank', !n ? wzmianka(i.guildId, RANGI[0].key) : nastepna ? `${wzmianka(i.guildId, nastepna.key)} in ${ui.code(ui.zl(nastepna.min * 100 - gr))}` : ui.code('Highest Rank Reached'), e('chart')),
  ];
  return ui.panel({ title: 'My Statistics', blocks: [{ text: linie.join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) }], ephemeral: true });
}

async function historia(i) {
  const lista = await Ticket.find(zakonczone(i.guildId, { userId: i.user.id })).sort({ realizedAt: -1 }).limit(10).lean();
  if (!lista.length) return ui.notice('You have **not made** any __purchases__ yet.', 'info', 'Purchase History');
  return ui.panel({ title: 'Purchase History', blocks: [lista.map((t) => ui.li(`${ui.code(ui.tnij(t.product || 'Purchase', 60))} ${ui.code(ui.zl(t.priceGr))} ${ui.ts(t.realizedAt, 'D')}`)).join('\n')], ephemeral: true });
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: zakonczone(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $sort: { gr: -1, _id: 1 } }, { $limit: 10 }]);
  if (!top.length) return ui.notice('The ranking is **empty**. Be the __first__ on the list.', 'info', 'Top Clients');
  return ui.panel({ title: 'Top Clients', blocks: [top.map((r, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${r._id}> ${ui.code(ui.zl(r.gr))}`, e(['crown', 'medal', 'star'][n] || 'arrow'))).join('\n')], ephemeral: true });
}

const WIDOKI = { stats: statystyki, history: historia, top: topka };
async function handle(i) {
  const widok = i.customId === 'cl:opt' && WIDOKI[i.values[0]];
  if (!widok) return null;
  await i.reply(await widok(i));
  return registry.reset(i, 'client');
}

module.exports = { name: 'panel klienta', prefix: 'cl', handle, nadajRangi, wydane };
