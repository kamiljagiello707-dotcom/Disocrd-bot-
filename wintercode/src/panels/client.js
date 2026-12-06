// ❄️ WinterCode︲PANEL KLIENTA – Moje Statystyki, Historia Zamówień, Topka Klientów, Rangi Klientów, Przenieś Dane.
// Rangi za wydane (Stały Klient → VIP → Legenda) nadają się same po każdym zamówieniu.
// Zasada wyglądu: KAŻDA wartość w osobnym wierszu z własną emotką – nic nie sklejamy w jednej linii.
const crypto = require('crypto');
const { ModalBuilder, LabelBuilder, TextInputBuilder, TextInputStyle } = require('../lib.js');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const registry = require('./registry.js');
const pricing = require('./pricing.js');
const { log } = require('../logs.js');

const T = () => config.texts.client;
const C = () => config.client || {};
const K = () => db.load('clients');

// tylko własna emotka (<:wc_x:id>) – zwykłego emoji nie wstawiamy wcale
const ce = (k) => {
  const v = ui.e(k);
  return /^<a?:\w+:\d+>$/.test(v) ? v : null;
};
const linia = (k, tekst) => (ce(k) ? ui.quote(ce(k), tekst) : `> ${tekst}`);
const szara = (k, tekst) => (ce(k) ? `> -# ${ce(k)}${ui.sep()}${tekst}` : `> -# ${tekst}`);
// wiersz danych: własna emotka + JEDNA wartość
const wiersz = (etykieta, wartosc, k = ui.ikonaWiersza(etykieta)) => `> ${ce(k) ? `${ce(k)}${ui.sep()}` : ''}**${etykieta}:** ${wartosc}`;
const ph = (tekst) => `»${ui.sep()}${tekst}`;
const awatar = (u) => u?.displayAvatarURL?.({ extension: 'png', size: 256 }) || u?.user?.displayAvatarURL?.({ extension: 'png', size: 256 }) || null;

// ───────────── dane klientów ─────────────
const zamowienia = (userId) => (db.load('orders').list || []).filter((o) => o.userId === userId);
const suma = (lista) => lista.reduce((s, o) => s + (o.kwota || 0), 0);
function klienci() {
  const m = new Map();
  for (const o of db.load('orders').list || []) {
    const x = m.get(o.userId) || { id: o.userId, suma: 0, ile: 0 };
    x.suma += o.kwota || 0;
    x.ile += 1;
    m.set(o.userId, x);
  }
  return [...m.values()].sort((a, b) => b.suma - a.suma || b.ile - a.ile);
}
const progi = () => [...(C().ranks || [])].sort((a, b) => a.from - b.from);
const nazwaRangi = (key) => config.setup.roles.find((r) => r.key === key)?.name || key;
const rangaZa = (kwota) => progi().filter((r) => kwota >= r.from).at(-1) || null;
const nastepna = (kwota) => progi().find((r) => kwota < r.from) || null;
const opinie = (userId) => (db.load('reviews').list || []).filter((o) => o.userId === userId).length;
const tickety = (userId) => {
  const t = db.load('tickets');
  return (t.history || []).filter((x) => x.ownerId === userId).length + Object.values(t.open || {}).filter((x) => x.ownerId === userId).length;
};

// ───────────── rangi za wydane (same) ─────────────
// zwraca rangę, którą klient właśnie wbił (albo null) – tickety piszą wtedy „Level up!”
async function odswiezRangi(guild, userId) {
  const m = guild && (await guild.members.fetch(userId).catch(() => null));
  if (!m?.roles) return null;
  const lista = zamowienia(userId);
  const wydane = suma(lista);
  const cel = rangaZa(wydane);
  const klient = ids.roleId('client');
  if (klient && lista.length && !m.roles.cache.has(klient)) await m.roles.add(klient).catch(() => {});
  let nowa = null;
  for (const r of progi()) {
    const rid = ids.roleId(r.role);
    if (!rid) continue;
    const ma = m.roles.cache.has(rid);
    const powinien = C().keepLower ? wydane >= r.from : cel?.role === r.role;
    if (powinien && !ma) {
      await m.roles.add(rid).catch(() => {});
      nowa = r;
    } else if (!powinien && ma) await m.roles.remove(rid).catch(() => {});
  }
  return nowa;
}
// stare konto po przeniesieniu danych: zabieramy Klienta i rangi za wydane
async function wyczyscRangi(guild, userId) {
  const m = guild && (await guild.members.fetch(userId).catch(() => null));
  if (!m?.roles) return;
  for (const rid of [ids.roleId('client'), ...progi().map((r) => ids.roleId(r.role))].filter(Boolean)) if (m.roles.cache.has(rid)) await m.roles.remove(rid).catch(() => {});
}
// po zamówieniu (z ticketów): rangi + odświeżenie panelu
async function poZamowieniu(guild, userId) {
  const nowa = await odswiezRangi(guild, userId);
  await registry.refresh(guild.client, 'clientPanel').catch(() => {});
  return nowa;
}
// stary klient wraca na serwer → dostaje swoje rangi z powrotem
async function onJoin(member) {
  if (member.user?.bot || !zamowienia(member.id).length) return;
  await odswiezRangi(member.guild, member.id);
}

// ───────────── panel publiczny ─────────────
const OPCJE = () => [
  { value: 'stats', label: T().opt.stats, emoji: 'chart' },
  { value: 'history', label: T().opt.history, emoji: 'list' },
  { value: 'top', label: T().opt.top, emoji: 'medal' },
  { value: 'ranks', label: T().opt.ranks, emoji: 'crown' },
  { value: 'transfer', label: T().opt.transfer, emoji: 'refresh' },
];
function buildClientPanel() {
  const k = klienci();
  return ui.panel({
    title: T().title,
    blocks: [
      [
        linia('user', T().p1),
        '',
        wiersz('Klienci', ui.code(k.length), 'users'),
        wiersz('Zrealizowane Zamówienia', ui.code((db.load('orders').list || []).length), 'package'),
        k[0] ? wiersz('Najlepszy Klient', `<@${k[0].id}>`, 'crown') : null,
        '',
        szara('arrow', T().cta),
      ]
        .filter((x) => x !== null)
        .join('\n'),
    ],
    rows: [ui.select('kl:menu', ph(T().placeholder), OPCJE().map((o) => ({ label: o.label, value: o.value, emoji: ce(o.emoji) })))],
    banner: 'klient',
    footer: T().title,
  });
}
registry.register('clientPanel', () => buildClientPanel());

// ───────────── Moje Statystyki ─────────────
function buildStats(user) {
  const lista = zamowienia(user.id);
  if (!lista.length) return ui.panel({ title: T().statsTitle, blocks: [linia('cart', ui.fill(T().noOrders, { kanal: ids.channelMention('pricing') }))], footer: T().title, ephemeral: true });
  const wydane = suma(lista);
  const miejsce = klienci().findIndex((x) => x.id === user.id) + 1;
  const ranga = rangaZa(wydane);
  const dalej = nastepna(wydane);
  const zakupy = [
    linia('chart', ui.fill(T().statsP1, { marka: ui.marka() })),
    '',
    wiersz('Wydane U Nas', ui.code(ui.kwota(wydane)), 'money'),
    wiersz('Zamówienia', ui.code(lista.length), 'package'),
    wiersz('Pierwsze Zamówienie', ui.ts(lista[0].at, 'D'), 'calendar'),
    wiersz('Ostatnie Zamówienie', ui.ts(lista.at(-1).at, 'R'), 'time'),
  ].join('\n');
  const reszta = [
    wiersz('Miejsce W Topce', ui.code(`#${miejsce}`), 'medal'),
    wiersz('Ranga', ui.code(ranga ? nazwaRangi(ranga.role) : T().noRank), 'crown'),
    dalej ? wiersz(`Do Rangi ${nazwaRangi(dalej.role)}`, ui.code(ui.kwota(dalej.from - wydane)), 'rocket') : null,
    wiersz('Opinie', ui.code(opinie(user.id)), 'review'),
    wiersz('Tickety', ui.code(tickety(user.id)), 'ticket'),
  ]
    .filter(Boolean)
    .join('\n');
  const av = awatar(user);
  return ui.panel({ title: T().statsTitle, blocks: [av ? { text: zakupy, thumbnail: av } : zakupy, reszta], footer: T().title, ephemeral: true });
}

// ───────────── Historia Zamówień (strony) ─────────────
function buildHistory(user, strona = 0) {
  const lista = [...zamowienia(user.id)].reverse();
  if (!lista.length) return ui.panel({ title: T().historyTitle, blocks: [linia('cart', ui.fill(T().noOrders, { kanal: ids.channelMention('pricing') }))], footer: T().title, ephemeral: true });
  const naStrone = C().historyPerPage || 3;
  const stron = Math.max(1, Math.ceil(lista.length / naStrone));
  const s = Math.max(0, Math.min(stron - 1, Number(strona) || 0));
  const karty = lista.slice(s * naStrone, s * naStrone + naStrone).map((o) => {
    const p = pricing.produkt(o.produkt);
    return [
      `### ${ce(p?.emoji || 'package') ? `${ce(p?.emoji || 'package')}${ui.sep()}` : ''}${p?.name || T().otherOrder}`,
      wiersz('Zamówienie', ui.code(`#${o.id}`), 'list'),
      wiersz('Kwota', ui.code(ui.kwota(o.kwota)), 'money'),
      wiersz('Data', ui.ts(o.at, 'D'), 'calendar'),
      o.by ? wiersz('Realizował', `<@${o.by}>`, 'support') : null,
    ]
      .filter(Boolean)
      .join('\n');
  });
  return ui.panel({
    title: T().historyTitle,
    blocks: [[linia('list', T().historyP1), '', wiersz('Strona', ui.code(`${s + 1}/${stron}`), 'search')].join('\n'), ...karty],
    rows: stron > 1 ? [ui.buttons(ui.button(`kl:hist:${s - 1}`, 'Poprzednia', null, 'gray', s === 0), ui.button(`kl:hist:${s + 1}`, 'Następna', ce('arrow'), 'gray', s >= stron - 1))] : [],
    footer: T().title,
    ephemeral: true,
  });
}

// ───────────── Topka Klientów ─────────────
const MEDALE = ['crown', 'medal', 'star'];
function buildTop(user) {
  const k = klienci();
  if (!k.length) return ui.panel({ title: T().topTitle, blocks: [linia('medal', T().topEmpty)], footer: T().title, ephemeral: true });
  const ile = C().top || 10;
  const lista = k.slice(0, ile).map((x, i) => `> ${ce(MEDALE[i] || 'arrow') ? `${ce(MEDALE[i] || 'arrow')}${ui.sep()}` : ''}**#${i + 1}** <@${x.id}> - ${ui.code(ui.kwota(x.suma))}`);
  const ja = k.findIndex((x) => x.id === user.id);
  const moje = ja >= 0 ? ['', wiersz('Twoje Miejsce', ui.code(`#${ja + 1}`), 'user'), wiersz('Wydane U Nas', ui.code(ui.kwota(k[ja].suma)), 'money')] : ['', szara('cart', T().topJoin)];
  return ui.panel({ title: T().topTitle, blocks: [[linia('medal', ui.fill(T().topP1, { marka: ui.marka() })), '', ...lista, ...moje].join('\n')], footer: T().title, ephemeral: true });
}

// ───────────── Rangi Klientów ─────────────
function buildRanks(user) {
  const wydane = suma(zamowienia(user.id));
  const ranga = rangaZa(wydane);
  const dalej = nastepna(wydane);
  const lista = progi().map((r) => wiersz(nazwaRangi(r.role), ui.code(`od ${ui.kwota(r.from)}`), r.emoji));
  const moje = [
    wiersz('Twoja Ranga', ui.code(ranga ? nazwaRangi(ranga.role) : T().noRank), 'user'),
    wiersz('Wydane U Nas', ui.code(ui.kwota(wydane)), 'money'),
    dalej ? wiersz(`Do Rangi ${nazwaRangi(dalej.role)}`, ui.code(ui.kwota(dalej.from - wydane)), 'rocket') : null,
  ].filter(Boolean);
  return ui.panel({
    title: T().ranksTitle,
    blocks: [[linia('crown', T().ranksP1), '', ...lista, '', ...moje, ...(dalej ? [] : ['', szara('party', T().ranksMax)])].join('\n')],
    footer: T().title,
    ephemeral: true,
  });
}

// ───────────── Przenieś Dane (klucz na nowe konto) ─────────────
const ZNAKI = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // bez O/0 i I/1 – nikt się nie pomyli
const nowyKlucz = () => `WC-${Array.from({ length: 8 }, (_, i) => `${i === 4 ? '-' : ''}${ZNAKI[crypto.randomInt(ZNAKI.length)]}`).join('')}`;
const kluczOd = (userId) => {
  const wpis = Object.entries(K().transfers).find(([, v]) => v.userId === userId);
  if (!wpis) return null;
  if (wpis[1].exp < ui.now()) {
    delete K().transfers[wpis[0]];
    db.save('clients');
    return null;
  }
  return { klucz: wpis[0], ...wpis[1] };
};
function buildTransfer(user, { pokaz = null } = {}) {
  const k = kluczOd(user.id);
  const ile = zamowienia(user.id).length;
  const dane = [wiersz('Zamówienia Do Przeniesienia', ui.code(ile), 'package'), pokaz ? wiersz('Twój Klucz', ui.code(pokaz), 'lock') : null, k ? wiersz('Klucz Ważny Do', ui.ts(k.exp, 'R'), 'time') : wiersz('Klucz', ui.code(T().noKey), 'lock')].filter(Boolean);
  return ui.panel({
    title: T().transferTitle,
    blocks: [[linia('refresh', T().transferP1), '', ...dane, '', szara(pokaz ? 'warn' : 'arrow', pokaz ? T().keyWarn : T().transferCta)].join('\n')],
    rows: [
      ui.buttons(
        ui.button('kl:tgen', k ? T().keyNew : T().keyGen, ce('plus')),
        ui.button('kl:tuse', T().keyUse, ce('ok')),
        ui.button('kl:tdel', T().keyDel, ce('minus'), 'gray', !k),
      ),
    ],
    footer: T().title,
    ephemeral: true,
  });
}
const okienkoKlucza = () =>
  new ModalBuilder()
    .setCustomId('kl:tmodal')
    .setTitle(T().modalTitle)
    .addLabelComponents(
      new LabelBuilder()
        .setLabel(T().modalLabel)
        .setTextInputComponent(new TextInputBuilder().setCustomId('klucz').setStyle(TextInputStyle.Short).setRequired(true).setMinLength(8).setMaxLength(20).setPlaceholder('np. WC-ABCD-EFGH')),
    );

async function przenies(interaction) {
  const klucz = String(interaction.fields.getTextInputValue('klucz') || '').trim().toUpperCase();
  const wpis = K().transfers[klucz];
  if (!wpis || wpis.exp < ui.now()) return interaction.reply(ui.notice(T().keyBad, 'err'));
  if (wpis.userId === interaction.user.id) return interaction.reply(ui.notice(T().keySame, 'err'));
  const stare = wpis.userId;
  const o = db.load('orders');
  let ile = 0;
  for (const x of o.list || []) {
    if (x.userId !== stare) continue;
    x.userId = interaction.user.id;
    x.movedFrom = stare;
    ile += 1;
  }
  delete K().transfers[klucz];
  K().moved = (K().moved || 0) + 1;
  db.save('orders');
  db.save('clients');
  await wyczyscRangi(interaction.guild, stare);
  await odswiezRangi(interaction.guild, interaction.user.id);
  await registry.refresh(interaction.client, 'clientPanel').catch(() => {});
  await interaction.reply(ui.notice(ui.fill(T().moved, { ile: ui.code(ui.odm(ile, 'zamówienie', 'zamówienia', 'zamówień')) }), 'ok'));
  return log(interaction.guild, 'Przeniesienie Danych Klienta', [
    ui.row(ui.e('user'), 'Stare Konto', `<@${stare}> ${ui.code(stare)}`),
    ui.row(ui.e('users'), 'Nowe Konto', `<@${interaction.user.id}> ${ui.code(interaction.user.username)}`),
    ui.row(ui.e('package'), 'Zamówienia', ui.code(ile)),
  ]);
}

// ───────────── obsługa kl:* ─────────────
const WIDOKI = { stats: buildStats, history: (u) => buildHistory(u, 0), top: buildTop, ranks: buildRanks, transfer: (u) => buildTransfer(u) };
async function handle(interaction) {
  const [, akcja, arg] = interaction.customId.split(':');
  const user = interaction.user;
  if (akcja === 'menu') {
    const widok = WIDOKI[interaction.values[0]];
    await registry.reset(interaction, 'clientPanel'); // placeholder wraca – tę samą opcję można kliknąć znowu
    return interaction.reply(widok ? widok(user) : ui.notice(config.texts.errors.generic, 'err'));
  }
  if (akcja === 'hist') return interaction.update(ui.forEdit(buildHistory(user, Number(arg) || 0)));
  if (akcja === 'tgen') {
    if (!zamowienia(user.id).length) return interaction.reply(ui.notice(T().nothingToMove, 'info'));
    for (const [k, v] of Object.entries(K().transfers)) if (v.userId === user.id) delete K().transfers[k];
    let klucz = nowyKlucz();
    while (K().transfers[klucz]) klucz = nowyKlucz();
    K().transfers[klucz] = { userId: user.id, at: ui.now(), exp: ui.now() + (C().transferHours || 24) * 3600 };
    db.save('clients');
    return interaction.update(ui.forEdit(buildTransfer(user, { pokaz: klucz })));
  }
  if (akcja === 'tdel') {
    for (const [k, v] of Object.entries(K().transfers)) if (v.userId === user.id) delete K().transfers[k];
    db.save('clients');
    return interaction.update(ui.forEdit(buildTransfer(user)));
  }
  if (akcja === 'tuse') return interaction.showModal(okienkoKlucza());
  if (akcja === 'tmodal') return przenies(interaction);
  return null;
}

module.exports = { klienci, zamowienia, rangaZa, nastepna, odswiezRangi, poZamowieniu, onJoin, buildClientPanel, buildStats, buildHistory, buildTop, buildRanks, buildTransfer, handle };
