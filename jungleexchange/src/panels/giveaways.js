// 🌿 JungleExchange ˈ KONKURSY – /konkurs start, przycisk Dołącz (drugi klik = wypisanie), wymagania (zaproszenia, rola),
// licznik uczestników na żywo, koniec o czasie (też po restarcie – liczy od zapisanej daty), losowanie, PV do zwycięzców, reroll
const crypto = require('crypto');
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const invites = require('./invites.js');
const { log } = require('../logs.js');

const T = () => config.texts.giveaways;
const G = () => db.load('giveaways');
const zapisz = () => db.save('giveaways');
const aktywne = () => Object.values(G().list).filter((g) => !g.ended);
const poNumerze = (n) => Object.values(G().list).find((g) => g.num === Number(n)) || null;

// „30m”, „2h”, „1d 12h”, „7 dni” → sekundy
function parseCzas(tekst) {
  const mn = { s: 1, sek: 1, m: 60, min: 60, h: 3600, godz: 3600, g: 3600, d: 86400, dni: 86400, dzien: 86400, dzień: 86400, t: 604800, tydz: 604800 };
  let suma = 0;
  const re = /(\d+)\s*(dni|dzień|dzien|tydz|godz|min|sek|[smhdgt])/gi;
  let m;
  while ((m = re.exec(String(tekst || '')))) suma += Number(m[1]) * (mn[m[2].toLowerCase()] || 0);
  return suma;
}
const wymaganiaTxt = (g) =>
  [g.req?.invites ? ui.code(ui.odm(g.req.invites, 'zaproszenie', 'zaproszenia', 'zaproszeń')) : null, g.req?.roleId ? `<@&${g.req.roleId}>` : null].filter(Boolean).join(' . ');

// ───────────── panel konkursu ─────────────
function buildGiveaway(g, { ping = null } = {}) {
  const wiersze = [ui.row(ui.e('gift'), 'Nagroda', ui.code(g.prize))];
  if (g.ended) {
    wiersze.push(ui.row(ui.e('crown'), 'Zwycięzcy', g.winnerIds.length ? g.winnerIds.map((id) => `<@${id}>`).join(', ') : ui.code('brak')));
    wiersze.push(ui.row(ui.e('users'), 'Uczestników', ui.code(g.entries.length)));
    wiersze.push(ui.row(ui.e('time'), 'Zakończony', ui.ts(g.endedAt || g.endsAt, 'f')));
  } else {
    wiersze.push(ui.row(ui.e('medal'), 'Zwycięzców', ui.code(g.winners)));
    wiersze.push(ui.row(ui.e('time'), 'Koniec', `${ui.ts(g.endsAt, 'R')} . ${ui.ts(g.endsAt, 'f')}`));
    wiersze.push(ui.row(ui.e('users'), 'Uczestników', ui.code(g.entries.length)));
    if (wymaganiaTxt(g)) wiersze.push(ui.row(ui.e('lock'), 'Wymagania', wymaganiaTxt(g)));
  }
  wiersze.push(ui.row(ui.e('claim'), 'Organizator', `<@${g.by}>`));
  const tickety = ids.channelMention('tickets');
  const akapit = g.ended ? (g.winnerIds.length ? ui.fill(T().winners, { zwyciezcy: g.winnerIds.map((id) => `<@${id}>`).join(', '), tickety }) : T().noOne) : T().p1;
  const p = ui.panel({
    title: g.ended ? T().endedTitle : T().title,
    blocks: [ui.quote(ui.e('party'), akapit), wiersze.join('\n'), g.ended ? null : ui.cta(T().cta), ping ? `-# ${ping}` : null].filter(Boolean),
    rows: g.ended ? [] : [ui.buttons(ui.button(`gw:join:${g.id}`, 'Dołącz', ui.e('party')))],
    banner: 'konkurs',
    footer: `${T().footer} #${g.num}`,
    mentions: ping ? { parse: ping === '@everyone' ? ['everyone'] : [], roles: /^<@&(\d+)>$/.test(ping) ? [ping.slice(3, -1)] : [] } : undefined,
  });
  return p;
}

// edycja panelu (licznik uczestników) – max raz na 2 s na konkurs, żeby nie spamować Discorda
const odswiezTimer = {};
function odswiezPanel(client, g, odRazu = false) {
  const zrob = async () => {
    delete odswiezTimer[g.id];
    const ch = await client.channels.fetch(g.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(g.messageId).catch(() => null));
    if (msg) await msg.edit(ui.forEdit(buildGiveaway(g))).catch((e) => console.error('⚠️ Konkurs:', e.message));
  };
  if (odRazu) return zrob();
  if (!odswiezTimer[g.id]) odswiezTimer[g.id] = setTimeout(zrob, 2000);
  return null;
}

// ───────────── start ─────────────
async function start(guild, { channel, prize, sekundy, winners = 1, minInvites = 0, roleId = null, by }) {
  const d = G();
  d.counter += 1;
  const g = { id: `${Date.now().toString(36)}${d.counter}`, num: d.counter, guildId: guild.id, channelId: channel.id, messageId: null, prize: String(prize).slice(0, 100), winners, endsAt: ui.now() + sekundy, startedAt: ui.now(), by, req: { invites: minInvites || 0, roleId: roleId || null }, entries: [], ended: false, winnerIds: [] };
  const kogo = config.giveaways.pingRole;
  const ping = kogo === 'everyone' ? '@everyone' : kogo && ids.roleId(kogo) ? `<@&${ids.roleId(kogo)}>` : null;
  const msg = await channel.send(buildGiveaway(g, { ping }));
  g.messageId = msg.id;
  d.list[g.id] = g;
  zapisz();
  zaplanuj(guild.client, g);
  await log(guild, 'Nowy Konkurs', [ui.row(ui.e('gift'), 'Nagroda', ui.code(g.prize)), ui.row(ui.e('time'), 'Koniec', ui.ts(g.endsAt, 'f')), ui.row(ui.e('medal'), 'Zwycięzców', ui.code(winners)), ui.row(ui.e('claim'), 'Organizator', `<@${by}>`), ui.row(ui.e('ticket'), 'Kanał', `<#${channel.id}>`)]);
  return g;
}

// dokładny koniec (setTimeout) – a gdyby coś uciekło, i tak złapie to tick co minutę
const zaplanowane = new Map();
function zaplanuj(client, g) {
  const ms = (g.endsAt - ui.now()) * 1000;
  if (g.ended || zaplanowane.has(g.id) || ms > 2 ** 31 - 1) return;
  zaplanowane.set(
    g.id,
    setTimeout(() => {
      zaplanowane.delete(g.id);
      zakoncz(client, g).catch((e) => console.error('⚠️ Koniec konkursu:', e.message));
    }, Math.max(0, ms)),
  );
}

// ───────────── losowanie ─────────────
async function losuj(client, g, wykluczeni = []) {
  const guild = client.guilds.cache.get(g.guildId) || (await client.guilds.fetch(g.guildId).catch(() => null));
  const pula = [];
  for (const uid of g.entries) {
    if (wykluczeni.includes(uid)) continue;
    const m = guild && (await guild.members.fetch(uid).catch(() => null));
    if (m) pula.push(uid); // kto wyszedł z serwera – odpada
  }
  const wynik = [];
  while (pula.length && wynik.length < g.winners) wynik.push(pula.splice(crypto.randomInt(pula.length), 1)[0]);
  return { guild, wynik };
}
async function ogloszenie(client, g, guild, tekst) {
  const ch = await client.channels.fetch(g.channelId).catch(() => null);
  if (!ch) return;
  const msg = await ch.messages.fetch(g.messageId).catch(() => null);
  const p = ui.info(ui.quote(ui.e('party'), tekst), { mentions: { users: g.winnerIds } });
  await (msg ? msg.reply(p) : ch.send(p)).catch(() => {});
  if (!config.giveaways.dmWinners) return;
  for (const uid of g.winnerIds) {
    const u = await client.users.fetch(uid).catch(() => null);
    if (u) await u.send(ui.panel({ title: 'Wygrana', blocks: [ui.quote(ui.e('gift'), ui.fill(T().winnerDm, { serwer: config.name, nagroda: ui.code(g.prize), tickety: ids.channelMention('tickets') }))], footer: T().footer })).catch(() => {});
  }
  if (guild) await log(guild, 'Wyniki Konkursu', [ui.row(ui.e('gift'), 'Nagroda', ui.code(g.prize)), ui.row(ui.e('crown'), 'Zwycięzcy', g.winnerIds.map((id) => `<@${id}>`).join(', ') || ui.code('brak')), ui.row(ui.e('users'), 'Uczestników', ui.code(g.entries.length))]);
}
async function zakoncz(client, g) {
  if (!g || g.ended) return null;
  g.ended = true; // od razu – drugi wywołany koniec nic nie zrobi
  g.endedAt = ui.now();
  zapisz();
  const { guild, wynik } = await losuj(client, g);
  g.winnerIds = wynik;
  zapisz();
  await odswiezPanel(client, g, true);
  const tekst = wynik.length ? ui.fill(T().winners, { zwyciezcy: wynik.map((id) => `<@${id}>`).join(', '), tickety: ids.channelMention('tickets') }) : T().noOne;
  await ogloszenie(client, g, guild, tekst);
  return g;
}
async function reroll(client, g) {
  const { guild, wynik } = await losuj(client, g, g.winnerIds);
  if (!wynik.length) return null;
  g.winnerIds = wynik;
  zapisz();
  await odswiezPanel(client, g, true);
  await ogloszenie(client, g, guild, ui.fill(T().reroll, { zwyciezcy: wynik.map((id) => `<@${id}>`).join(', '), tickety: ids.channelMention('tickets') }));
  return wynik;
}

// co minutę i po restarcie: kończy przeterminowane, planuje dokładne końce
async function tick(client) {
  for (const g of aktywne()) {
    if (g.endsAt <= ui.now()) await zakoncz(client, g);
    else zaplanuj(client, g);
  }
}

// po restarcie: konkursy, których wiadomości ktoś usunął, znikają z bazy
async function cleanup(client) {
  const d = G();
  for (const g of aktywne()) {
    const ch = await client.channels.fetch(g.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(g.messageId).catch(() => null));
    if (!msg) delete d.list[g.id];
  }
  zapisz();
}

// ───────────── przycisk Dołącz ─────────────
async function handle(interaction) {
  const [, akcja, id] = interaction.customId.split(':');
  if (akcja !== 'join') return null;
  const g = G().list[id];
  if (!g || g.ended) return interaction.reply(ui.notice('Ten konkurs **już się skończył** - wypatruj __kolejnego__! 🎉', 'info'));
  const uid = interaction.user.id;
  if (g.entries.includes(uid)) {
    g.entries = g.entries.filter((x) => x !== uid);
    zapisz();
    odswiezPanel(interaction.client, g);
    return interaction.reply(ui.notice(T().left, 'info'));
  }
  const brak = [];
  if (g.req?.roleId && !interaction.member?.roles?.cache?.has(g.req.roleId)) brak.push(`<@&${g.req.roleId}>`);
  if (g.req?.invites) {
    const ma = invites.razem(invites.stat(uid));
    if (ma < g.req.invites) brak.push(`${ui.code(ui.odm(g.req.invites, 'zaproszenie', 'zaproszenia', 'zaproszeń'))} (masz ${ui.code(ma)})`);
  }
  if (brak.length) return interaction.reply(ui.notice(ui.fill(T().notMet, { wymagania: brak.join(' . ') }), 'err'));
  g.entries.push(uid);
  zapisz();
  odswiezPanel(interaction.client, g);
  return interaction.reply(ui.notice(T().joined, 'ok'));
}

function buildLista() {
  const l = aktywne().sort((a, b) => a.endsAt - b.endsAt);
  return ui.panel({
    title: 'Aktywne Konkursy',
    blocks: [l.length ? l.map((g) => ui.quote(ui.e('gift'), `${ui.code(`#${g.num}`)} ${ui.code(g.prize)} . koniec ${ui.ts(g.endsAt, 'R')} . ${ui.code(`${g.entries.length} osób`)}`)).join('\n') : ui.quote(ui.e('info'), '**Brak** aktywnych konkursów - odpal nowy przez __/konkurs start__!')],
    footer: T().footer,
    ephemeral: true,
  });
}

module.exports = { parseCzas, aktywne, poNumerze, buildGiveaway, start, zakoncz, reroll, tick, cleanup, handle, buildLista };
