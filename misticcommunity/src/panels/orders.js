// 🔮 MisticCommunity ˈ ZAMÓWIENIA NA PV (custom) –
// • obsługa dostaje na PV kartę „Nowe Zamówienie” z przyciskiem „Biorę” (kto pierwszy, ten realizuje – u reszty karta sama się zmienia)
// • klient dostaje na PV kartę „Twoje Zamówienie” ze statusem, który zmienia się sam (Przyjęte → W realizacji → Zrealizowane)
// • zamówienie można przekazać na PV innej osobie z obsługi (Ustawienia Ticketa → Wyślij Zamówienie Na PV)
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const ranks = require('./ranks.js');
const { log } = require('../logs.js');

const O = () => config.texts.orders;
const D = () => db.load('orders');
const zapisz = () => db.save('orders');
const hooks = { odswiezTicket: null }; // ustawia tickets.js
const ranga = (id) => config.ranks.find((r) => r.id === id);
const platnosc = (id) => config.payments.find((p) => p.id === id);
const czasRangi = (r) => (r?.days ? `${r.days} dni` : 'na zawsze');
const ticketUrl = (t) => `https://discord.com/channels/${t.guildId}/${t.channelId}`;
const zamowienie = (t) => D().list?.[t.id];

const STATUSY = [
  ['nowe', 'Przyjęte'],
  ['realizacja', 'W realizacji'],
  ['zrealizowane', 'Zrealizowane'],
];
const etap = (status) => STATUSY.findIndex(([k]) => k === status);
// pasek statusu: `✅ Przyjęte` ➜ `⏳ W realizacji` ➜ `⏳ Zrealizowane`
function pasekStatusu(o) {
  if (o.status === 'zamkniete') return ui.code('❌ Ticket zamknięty bez realizacji');
  const i = etap(o.status);
  return STATUSY.map(([, nazwa], k) => ui.code(`${k <= i ? '✅' : '⏳'} ${nazwa}`)).join(' ➜ ');
}
function wierszeZamowienia(o, t) {
  const r = ranga(o.rankId);
  const p = platnosc(o.paymentId);
  return [
    ui.row(ui.e('number'), 'ID Zamówienia', ui.code(o.id)),
    ui.row(ui.e('user'), 'Klient', `<@${o.clientId}> ${ui.code(o.clientTag)}`),
    r ? ui.row(ui.e(r.emoji), 'Ranga', `${ui.code(r.name)} • ${ui.code(czasRangi(r))}`) : null,
    ui.row(ui.e('money'), 'Do zapłaty', ui.code(t?.price ? ui.kwota(t.price) : 'do ustalenia')),
    p ? ui.row(ui.e(p.emoji), 'Płatność', ui.code(p.name)) : null,
    ui.row(ui.e('ticket'), 'Ticket', `<#${o.channelId}>`),
  ]
    .filter(Boolean)
    .join('\n');
}

// karta dla obsługi
function buildKartaObslugi(o, t, { odKogo } = {}) {
  const wziete = Boolean(o.sellerId);
  const koniec = o.status === 'zrealizowane' || o.status === 'zamkniete';
  return ui.panel({
    title: O().staffTitle,
    blocks: [
      ui.quote(ui.e('box'), odKogo ? ui.fill(O().handover, { od: `<@${odKogo}>` }) : ui.fill(O().staffP1, { serwer: config.name })),
      wierszeZamowienia(o, t),
      [ui.row(ui.e('claim'), 'Obsługuje', wziete ? `<@${o.sellerId}>` : ui.code('nikt – czeka na Ciebie')), ui.row(ui.e('chart'), 'Status', pasekStatusu(o))].join('\n'),
      wziete || koniec ? null : ui.cta('**Kliknij** __**Biorę Zamówienie**__ – ticket przejmie się sam, a klient dostanie info na PV.'),
    ],
    rows: [ui.buttons(ui.button(`or:take:${o.id}`, wziete ? 'Zamówienie wzięte' : 'Biorę Zamówienie', ui.e('claim'), wziete ? 'gray' : 'green', wziete || koniec), ui.linkButton(ticketUrl(o), 'Przejdź Do Ticketu', ui.e('link')))],
    footer: 'Zamówienia',
  });
}
// karta dla klienta
function buildKartaKlienta(o, t) {
  return ui.panel({
    title: O().clientTitle,
    blocks: [
      ui.quote(ui.e('box'), ui.fill(O().clientP1, { serwer: config.name })),
      wierszeZamowienia(o, t),
      [ui.row(ui.e('claim'), 'Obsługuje', o.sellerId ? `<@${o.sellerId}>` : ui.code('zaraz ktoś przejmie')), ui.row(ui.e('chart'), 'Status', pasekStatusu(o))].join('\n'),
      o.status === 'zrealizowane' ? `${ui.cta(`**Dzięki za zakup!** Wystaw __**legit checka**__ ➜ ${ids.channelMention('legit')}`)}\n\`\`\`\n${config.legit.template}\n\`\`\`` : null,
    ],
    rows: [ui.buttons(ui.linkButton(ticketUrl(o), 'Przejdź Do Ticketu', ui.e('link')))],
    footer: 'Twoje Zamówienie',
  });
}

// członkowie obsługi (role z kategorii ticketu) – max config.orders.maxDm
async function obsluga(guild, t) {
  const kat = config.tickets.categories.find((c) => c.id === t.cat);
  const role = (kat?.roles?.length ? kat.roles : ['staff']).map(ids.roleId).filter(Boolean);
  const wszyscy = await guild.members.fetch().catch(() => guild.members.cache);
  return [...wszyscy.values()].filter((m) => !m.user?.bot && role.some((r) => m.roles?.cache?.has(r))).slice(0, config.orders.maxDm || 10);
}

async function wyslijPV(client, userId, payload) {
  const u = await client.users.fetch(userId).catch(() => null);
  const m = u && (await u.send(payload).catch(() => null));
  return m ? { userId, messageId: m.id, channelId: m.channelId } : null;
}
// odśwież wszystkie karty na PV (obsługa + klient)
async function odswiezKarty(client, o, t) {
  for (const k of o.staffDms || []) {
    const u = await client.users.fetch(k.userId).catch(() => null);
    const dm = u && (await u.createDM().catch(() => null));
    const m = dm && (await dm.messages.fetch(k.messageId).catch(() => null));
    if (m) await m.edit(ui.forEdit(buildKartaObslugi(o, t, { odKogo: k.odKogo }))).catch(() => {});
  }
  if (o.clientDm) {
    const u = await client.users.fetch(o.clientId).catch(() => null);
    const dm = u && (await u.createDM().catch(() => null));
    const m = dm && (await dm.messages.fetch(o.clientDm.messageId).catch(() => null));
    if (m) await m.edit(ui.forEdit(buildKartaKlienta(o, t))).catch(() => {});
  }
}

// ───────────── nowe zamówienie (z ticketu zakupu) ─────────────
async function create(guild, t) {
  const d = D();
  d.list ||= {};
  const o = { id: t.id, guildId: guild.id, channelId: t.channelId, clientId: t.ownerId, clientTag: t.ownerTag, rankId: t.rankId, paymentId: t.paymentId, status: 'nowe', sellerId: null, staffDms: [], clientDm: null, createdAt: ui.now() };
  d.list[o.id] = o;
  zapisz();
  if (config.orders.dmClient) {
    const k = await wyslijPV(guild.client, t.ownerId, buildKartaKlienta(o, t));
    if (k) o.clientDm = k;
  }
  if (config.orders.dmStaff) for (const m of await obsluga(guild, t)) {
    const k = await wyslijPV(guild.client, m.id, buildKartaObslugi(o, t));
    if (k) o.staffDms.push(k);
  }
  zapisz();
  return o;
}

// przypisz zamówienie (przycisk „Biorę” na PV albo „Przejmij Ticketa”)
async function assign(guild, t, userId, { zTicketu = false } = {}) {
  t.claimedBy = userId;
  db.save('tickets');
  const o = zamowienie(t);
  if (!o) return null;
  o.sellerId = userId;
  o.takenAt = ui.now();
  if (o.status === 'nowe') o.status = 'realizacja';
  zapisz();
  await odswiezKarty(guild.client, o, t);
  if (!zTicketu) {
    if (hooks.odswiezTicket) await hooks.odswiezTicket(guild.client, t);
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (ch) await ch.send(ui.info(ui.quote(ui.e('claim'), ui.fill(config.texts.tickets.claimed, { staff: `<@${userId}>` })))).catch(() => {});
  }
  await log(guild, 'Zamówienie Wzięte', [ui.row(ui.e('number'), 'Zamówienie', ui.code(o.id)), ui.row(ui.e('claim'), 'Wziął', `<@${userId}>`)]);
  return o;
}

// przekaż zamówienie na PV wybranym osobom
async function sendTo(guild, t, userIds, odKogo) {
  const o = zamowienie(t);
  if (!o) return 0;
  let ile = 0;
  for (const id of userIds) {
    const k = await wyslijPV(guild.client, id, buildKartaObslugi(o, t, { odKogo }));
    if (k) {
      o.staffDms.push({ ...k, odKogo });
      ile += 1;
    }
  }
  zapisz();
  await log(guild, 'Zamówienie Przekazane', [ui.row(ui.e('number'), 'Zamówienie', ui.code(o.id)), ui.row(ui.e('send'), 'Do', userIds.map((id) => `<@${id}>`).join(', ')), ui.row(ui.e('claim'), 'Przekazał', `<@${odKogo}>`)]);
  return ile;
}

// zrealizowane: status, karty, ranga na konto klienta
async function complete(guild, t) {
  const o = zamowienie(t);
  if (o) {
    o.status = 'zrealizowane';
    o.doneAt = ui.now();
    zapisz();
    await odswiezKarty(guild.client, o, t);
  }
  if (t.rankId) await ranks.grant(guild, t.ownerId, t.rankId, { by: t.done?.by });
}
async function refresh(guild, t) {
  const o = zamowienie(t);
  if (o) await odswiezKarty(guild.client, o, t);
}
async function onTicketClosed(guild, t) {
  const o = zamowienie(t);
  if (!o || o.status === 'zrealizowane') return;
  o.status = 'zamkniete';
  zapisz();
  await odswiezKarty(guild.client, o, t);
}

// ───────────── przycisk „Biorę Zamówienie” (na PV) ─────────────
async function handle(interaction) {
  const [, akcja, id] = interaction.customId.split(':');
  if (akcja !== 'take') return null;
  const o = D().list?.[id];
  const t = o && db.load('tickets').open[o.channelId];
  if (!o || !t) return interaction.reply(ui.notice('To zamówienie jest już **zamknięte** 🤷', 'err'));
  if (o.sellerId) return interaction.reply(ui.notice(`Za późno 😅 – zamówienie **wziął** już <@${o.sellerId}>.`, 'info'));
  const guild = interaction.client.guilds.cache.get(o.guildId);
  const member = await guild.members.fetch(interaction.user.id).catch(() => null);
  if (!ids.isStaff(member)) return interaction.reply(ui.notice(config.texts.errors.noPerm, 'err'));
  await interaction.deferUpdate();
  await assign(guild, t, interaction.user.id);
  return interaction.followUp(ui.notice(`**Twoje!** Zamówienie ${ui.code(o.id)} jest Twoje – klient już wie 😎 Wbijaj ➜ <#${o.channelId}>`, 'ok'));
}

function buildLista(guildId) {
  const lista = Object.values(D().list || {}).filter((o) => o.guildId === guildId && ['nowe', 'realizacja'].includes(o.status));
  return ui.panel({
    title: 'Aktywne Zamówienia',
    blocks: [
      lista.length
        ? lista
            .slice(0, 30)
            .map((o) => ui.quote(ui.e(ranga(o.rankId)?.emoji || 'box'), `${ui.code(o.id)} <@${o.clientId}> — ${ui.code(ranga(o.rankId)?.name || '—')} • ${o.sellerId ? `<@${o.sellerId}>` : ui.code('wolne')} • <#${o.channelId}>`))
            .join('\n')
        : ui.quote(ui.e('info'), '**Brak** aktywnych zamówień – __czysto__! ✨'),
    ],
    footer: 'Zamówienia',
    ephemeral: true,
  });
}

module.exports = { hooks, create, assign, sendTo, complete, refresh, onTicketClosed, handle, buildLista, buildKartaObslugi, buildKartaKlienta };
