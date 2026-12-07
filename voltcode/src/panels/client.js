// ⚡ VoltCode ▸ PANEL KLIENTA – Moje statystyki (wydane, zamówienia, ranga z paskiem postępu), Historia zamówień,
// Topka klientów i Moje kody. Rangi za wydane PLN nadają się same po każdym zrealizowanym zamówieniu.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const codes = require('../codes.js');
const registry = require('./registry.js');
const { log } = require('../logs.js');

const T = () => config.texts.client;
const zamowienia = () => db.load('orders').done || [];
const moje = (uid) => zamowienia().filter((o) => o.userId === uid);
const wydal = (uid) => Math.round(moje(uid).reduce((a, o) => a + o.pln, 0) * 100) / 100;
const ranga = (kwota) => [...config.ranks].reverse().find((r) => kwota >= r.min) || null;
const nastepna = (kwota) => config.ranks.find((r) => kwota < r.min) || null;
function topka() {
  const suma = {};
  for (const o of zamowienia()) suma[o.userId] = (suma[o.userId] || 0) + o.pln;
  return Object.entries(suma).sort((a, b) => b[1] - a[1]);
}

const OPCJE = [
  { label: 'Moje statystyki', value: 'stats', emoji: 'chart' },
  { label: 'Historia zamówień', value: 'history', emoji: 'list' },
  { label: 'Topka klientów', value: 'top', emoji: 'crown' },
  { label: 'Moje kody rabatowe', value: 'codes', emoji: 'gift' },
];
function buildClientPanel() {
  const lista = zamowienia();
  return ui.panel({
    title: T().title,
    lead: T().lead,
    blocks: [[ui.row(ui.e('users'), 'Klientów', ui.code(new Set(lista.map((o) => o.userId)).size)), ui.row(ui.e('cart'), 'Zamówień', ui.code(lista.length))].join('\n'), ui.cta(T().cta)],
    rows: [ui.select('kl:menu', `${ui.raw('search')} ${T().placeholder}`, OPCJE.map((o) => ({ ...o, emoji: ui.e(o.emoji) })))],
    banner: 'klient',
    footer: 'Panel Klienta',
  });
}
registry.register('client', () => buildClientPanel());

const brak = () => ui.notice(ui.fill(T().none, { produkty: ids.channelMention('products') }), 'info');
function buildStats(user) {
  const lista = moje(user.id);
  if (!lista.length) return brak();
  const kwota = wydal(user.id);
  const r = ranga(kwota);
  const n = nastepna(kwota);
  const miejsce = topka().findIndex(([id]) => id === user.id) + 1;
  const postep = n ? `${ui.code(ui.pasek((kwota - (r?.min || 0)) / (n.min - (r?.min || 0))))} ${ui.code(`${ui.kwota(n.min - kwota)} do ${n.name}`)}` : ui.code('maksymalna ranga 🔥');
  return ui.panel({
    title: 'Moje Statystyki',
    section: 'Panel Klienta',
    lead: `Dzięki, że kupujesz w ${ui.marka()} 💛`,
    thumb: user.displayAvatarURL({ extension: 'png', size: 256 }),
    blocks: [
      [ui.row(ui.e('money'), 'Wydałeś', ui.code(ui.kwota(kwota))), ui.row(ui.e('cart'), 'Zamówienia', ui.code(lista.length)), ui.row(ui.e('crown'), 'Ranga', ui.code(r?.name || 'Klient')), ui.row(ui.e('medal'), 'Miejsce w topce', ui.code(`#${miejsce}`)), ui.row(ui.e('calendar'), 'Ostatni zakup', ui.ts(lista[lista.length - 1].at, 'R'))].join('\n'),
      ui.row(ui.e('rocket'), 'Następna ranga', postep),
    ],
    footer: 'Panel Klienta',
    ephemeral: true,
  });
}
function buildHistory(user) {
  const lista = moje(user.id).slice(-10).reverse();
  if (!lista.length) return brak();
  return ui.panel({
    title: 'Historia Zamówień',
    section: 'Panel Klienta',
    lead: `Twoje ostatnie ${ui.odm(lista.length, 'zamówienie', 'zamówienia', 'zamówień')}.`,
    thumb: false,
    blocks: [lista.map((o, i) => `${ui.item(i + 1, o.product, ui.code(ui.kwota(o.pln)))} ${ui.sep()} ${ui.ts(o.at, 'd')}`).join('\n')],
    footer: 'Panel Klienta',
    ephemeral: true,
  });
}
function buildTop(user) {
  const t = topka().slice(0, 10);
  if (!t.length) return brak();
  const ja = topka().findIndex(([id]) => id === user.id) + 1;
  return ui.panel({
    title: 'Topka Klientów',
    section: 'Panel Klienta',
    lead: ja ? `Jesteś na miejscu ${ui.code(`#${ja}`)} – tak trzymaj!` : 'Kup coś i wskocz do topki 😎',
    thumb: false,
    blocks: [t.map(([id, kw], i) => ui.item(i + 1, `<@${id}>`, ui.code(ui.kwota(kw)))).join('\n')],
    footer: 'Panel Klienta',
    ephemeral: true,
  });
}
function buildCodes(user) {
  const lista = codes.moje(user.id);
  if (!lista.length) return ui.notice('Nie masz teraz **żadnych kodów** – łap je w dropach i za boosta 🎁', 'info');
  return ui.panel({
    title: 'Moje Kody',
    section: 'Panel Klienta',
    lead: 'Wpisz kod w formularzu zakupu – cena przeliczy się sama.',
    thumb: false,
    blocks: [lista.map((k, i) => `${ui.item(i + 1, k.kod, ui.code(codes.rabatTxt(k)))} ${ui.sep()} do ${ui.ts(k.until, 'd')}`).join('\n')],
    footer: 'Panel Klienta',
    ephemeral: true,
  });
}

// po zrealizowanym zamówieniu: rola Klient + ranga za wydane PLN (niższe rangi zdejmujemy)
async function poZakupie(guild, userId, kanal) {
  const m = await guild.members.fetch(userId).catch(() => null);
  if (!m) return;
  const klient = ids.roleId('client');
  if (klient && !m.roles.cache.has(klient)) await m.roles.add(klient, 'Pierwszy zakup').catch(() => {});
  const r = ranga(wydal(userId));
  if (!r) return;
  const rola = ids.roleId(r.key);
  if (!rola || m.roles.cache.has(rola)) return;
  await m.roles.add(rola, `Ranga za zakupy: ${r.name}`).catch(() => {});
  for (const x of config.ranks) if (x.key !== r.key && ids.roleId(x.key) && m.roles.cache.has(ids.roleId(x.key))) await m.roles.remove(ids.roleId(x.key)).catch(() => {});
  if (kanal) await kanal.send(ui.info(`${ui.e('rocket')} ${ui.fill(T().newRank, { user: `<@${userId}>`, ranga: `<@&${rola}>` })}`, { footer: 'Panel Klienta', mentions: { users: [userId] } })).catch(() => {});
  await log(guild, 'Nowa Ranga Klienta', [ui.row(ui.e('user'), 'Klient', `<@${userId}>`), ui.row(ui.e('crown'), 'Ranga', `<@&${rola}>`), ui.row(ui.e('money'), 'Wydał', ui.code(ui.kwota(wydal(userId))))]);
}

async function handle(interaction) {
  const [, akcja] = interaction.customId.split(':');
  if (akcja !== 'menu') return null;
  const v = interaction.values[0];
  const widok = { stats: buildStats, history: buildHistory, top: buildTop, codes: buildCodes }[v];
  await interaction.reply(widok ? widok(interaction.user) : ui.notice(config.texts.errors.generic, 'err'));
  return registry.reset(interaction, 'client');
}

module.exports = { buildClientPanel, buildStats, buildHistory, buildTop, buildCodes, poZakupie, handle, wydal, ranga, topka };
