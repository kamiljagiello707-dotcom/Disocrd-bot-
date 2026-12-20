// 🐼 PandaShop︲PANEL KLIENTA (1:1 jak BearShop): zaczepka na górze, „Wybierz…” na dole, menu z 3 opcjami.
// Twoje Statystyki (wydane złotówki, kupiona kasa, główna ranga, ile brakuje do kolejnej), Historia Zamówień, Topka Klientów, Moje Nagrody.
// Rangi za wydaną kaskę (config.clientRanks) nadają się same po każdym zrealizowanym zamówieniu.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const kasa = require('../services/kasa.js');
const { Ticket } = require('../db/models');
const { log, kto } = require('../logs.js');

const { e } = ui;
const RANGI = [...config.clientRanks].sort((a, b) => a.min - b.min);
const nazwaRangi = (key) => config.roles.find((r) => r.key === key)?.name || key;

// ───────────── PANEL ─────────────
async function panelKlienta() {
  const tx = config.texts.client;
  return ui.panel({
    title: tx.title,
    blocks: [[ui.quote(tx.body, e('dolar')), '', ui.cta(tx.cta)].join('\n')],
    rows: [
      ui.select('pk:opt', tx.placeholder, [
        { label: 'Twoje Statystyki', value: 'staty', emoji: e('chart') },
        { label: 'Historia Zamówień', value: 'historia', emoji: e('scroll') },
        { label: 'Topka Klientów', value: 'topka', emoji: e('crown') },
        { label: 'Moje Nagrody', value: 'nagrody', emoji: e('gift') },
      ]),
    ],
    banner: 'panel',
    footer: 'Panel Klienta',
  });
}
registry.register('client', panelKlienta);

// ───────────── DANE ─────────────
const ZREALIZOWANE = (guildId) => ({ guildId, type: 'zakup', realizedAt: { $ne: null } });

async function wydane(guildId, userId) {
  const [r] = await Ticket.aggregate([{ $match: { ...ZREALIZOWANE(guildId), userId } }, { $group: { _id: null, gr: { $sum: '$priceGr' }, n: { $sum: 1 }, kasa: { $sum: '$kasa' } } }]);
  return { gr: r?.gr || 0, n: r?.n || 0, kasa: r?.kasa || 0 };
}

// najwyższa zdobyta ranga i następna (progi w zł)
function rangaDla(gr) {
  const zl = gr / 100;
  let obecna = null;
  for (const r of RANGI) if (zl >= r.min) obecna = r;
  const nastepna = RANGI.find((r) => r.min > zl) || null;
  return { obecna, nastepna };
}

// po zakupie: najwyższa zdobyta ranga za kaskę, niższe (poza zwykłym Klientem) zdejmujemy – bez dublowania
async function nadajRangi(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!member) return null;
  const { gr } = await wydane(guild.id, userId);
  const { obecna } = rangaDla(gr);
  if (!obecna) return null;
  const zmiany = [];
  for (const r of RANGI) {
    const rola = ids.roleId(guild.id, r.key);
    if (!rola) continue;
    const ma = member.roles.cache.has(rola);
    const powinien = r.key === obecna.key || r.key === 'client';
    if (powinien && !ma) {
      await member.roles.add(rola, `Ranga klienta (wydane ${ui.zl(gr)})`).catch(() => {});
      if (r.key !== 'client') zmiany.push(r.key);
    } else if (!powinien && ma) await member.roles.remove(rola, 'Wyższa ranga klienta').catch(() => {});
  }
  // nowa ranga (nie zwykły Klient) → PV + log
  if (zmiany.length) {
    const nazwa = nazwaRangi(zmiany[zmiany.length - 1]);
    await member
      .send(ui.panel({ title: 'Nowa Ranga', small: true, blocks: [ui.quote(`**Level up!** Wbiłeś rangę **${nazwa}** - wydałeś u nas już ${ui.code(ui.zl(gr))}. **Dzięki**, że jesteś __z nami__!`, e('rocket'))], footer: 'Panel Klienta' }))
      .catch(() => {});
    await log(guild, 'ogolne', 'Nowa Ranga Klienta', [ui.row('Klient', kto(member.user)), ui.row('Ranga', ui.code(nazwa)), ui.row('Wydane', ui.code(ui.zl(gr)))], { user: member.user });
  }
  return obecna;
}

// ───────────── WIDOKI (prywatne) ─────────────
async function twojeStaty(i) {
  const { gr, n, kasa: kupiona } = await wydane(i.guildId, i.user.id);
  const { obecna, nastepna } = rangaDla(gr);
  const rolaNastepnej = nastepna && ids.roleId(i.guildId, nastepna.key);
  const linie = [
    ui.row(`Wydałeś __u nas__ łącznie`, ui.code(ui.zl(gr))),
    ui.row('Zrealizowane zamówienia', ui.code(ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień'))),
    ui.row('Kupiona kaska', ui.code(kasa.pelna(kupiona))),
    '',
    ui.row('Twoja główna ranga', n && obecna ? (ids.roleId(i.guildId, obecna.key) ? `<@&${ids.roleId(i.guildId, obecna.key)}>` : ui.code(nazwaRangi(obecna.key))) : ui.code('Brak - kup pierwszą kaskę!')),
    nastepna
      ? ui.row(`Do kolejnej rangi (${rolaNastepnej ? `<@&${rolaNastepnej}>` : nazwaRangi(nastepna.key)})`, `brakuje ${ui.code(ui.zl(nastepna.min * 100 - gr))}`)
      : ui.row('Do kolejnej rangi', ui.code('Masz najwyższą rangę!')),
  ];
  return ui.panel({
    title: 'Twoje Statystyki',
    blocks: [{ text: linie.join('\n'), thumbnail: i.user.displayAvatarURL({ size: 256 }) }],
    ephemeral: true,
    mentions: { roles: [] },
    footer: 'Twoje Statystyki',
  });
}

async function historia(i) {
  const lista = await Ticket.find({ ...ZREALIZOWANE(i.guildId), userId: i.user.id }).sort({ realizedAt: -1 }).limit(10).lean();
  if (!lista.length) return ui.notice('**Pusto!** Nie masz jeszcze __żadnego__ zamówienia - wbijaj na **ticket** i zgarnij __kaskę__!', 'info', 'Historia Zamówień');
  const linie = lista.map((t) => ui.li(`**${ui.tnij(t.kasa ? `${kasa.krotka(t.kasa, t.currency)} ${t.trybName || ''}` : t.product || 'Zamówienie', 60)}** - ${ui.code(ui.zl(t.priceGr))} ${ui.ts(t.realizedAt)}`));
  return ui.panel({ title: 'Historia Zamówień', blocks: [linie.join('\n')], ephemeral: true, footer: 'Historia Zamówień' });
}

async function topka(i) {
  const top = await Ticket.aggregate([{ $match: ZREALIZOWANE(i.guildId) }, { $group: { _id: '$userId', gr: { $sum: '$priceGr' } } }, { $sort: { gr: -1 } }, { $limit: 10 }]);
  if (!top.length) return ui.notice('**Topka jest jeszcze pusta!** Zostań __pierwszym__ klientem na liście!', 'info', 'Topka Klientów');
  const linie = top.map((r, n) => ui.li(`${ui.code(`${n + 1}.`)} <@${r._id}> - ${ui.code(ui.zl(r.gr))}`));
  const moje = top.findIndex((r) => r._id === i.user.id);
  const blocks = [linie.join('\n')];
  if (moje < 0) {
    const { gr } = await wydane(i.guildId, i.user.id);
    blocks.push('sep', ui.cta(gr ? `**Twoje wydatki:** ${ui.code(ui.zl(gr))} - jeszcze trochę i **wbijasz** do __topki__!` : '**Nie ma Cię** jeszcze w __topce__ - kup kaskę i **wbijaj**!'));
  }
  return ui.panel({ title: 'Topka Klientów', blocks, ephemeral: true, mentions: { users: [] }, footer: 'Topka Klientów' });
}

async function handle(i) {
  const akcja = i.customId.split(':')[1];
  if (akcja !== 'opt') return null;
  const v = i.values[0];
  if (v === 'staty') await i.reply(await twojeStaty(i));
  else if (v === 'historia') await i.reply(await historia(i));
  else if (v === 'topka') await i.reply(await topka(i));
  else if (v === 'nagrody') await i.reply(await require('./nagrody.js').widokMoje(i.guild, i.user));
  return registry.reset(i, 'client');
}

module.exports = { name: 'panel klienta', prefix: 'pk', handle, nadajRangi, wydane, rangaDla };
