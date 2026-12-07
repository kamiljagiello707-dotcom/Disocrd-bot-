// ⚡ VoltCode ▸ POWITALNIA + PODZIĘKOWANIE ZA BOOSTA
// Wejście → karta z awatarem i numerem osoby na #powitalnia. Boost → podziękowanie na #boosty + kod rabatowy na PV.
// Boosterzy zapisani w data/boosts.json – restart nie dziękuje drugi raz.
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const codes = require('../codes.js');
const { log } = require('../logs.js');

const TW = () => config.texts.welcome;
const TB = () => config.texts.boosts;
const B = () => db.load('boosts');
const zapisz = () => db.save('boosts');
const awatar = (m) => m.user.displayAvatarURL({ extension: 'png', size: 256 });

// ───────────── powitalnia ─────────────
function buildPowitanie(member) {
  const g = member.guild;
  const przyciski = [ids.channelUrl(g.id, 'verify') && ui.linkButton(ids.channelUrl(g.id, 'verify'), 'Weryfikacja', ui.e('shield')), ids.channelUrl(g.id, 'products') && ui.linkButton(ids.channelUrl(g.id, 'products'), 'Produkty', ui.e('box'))].filter(Boolean);
  return ui.panel({
    title: TW().title,
    section: 'Powitalnia',
    lead: ui.fill(TW().lead, { user: `<@${member.id}>`, numer: ui.code(`#${g.memberCount || 1}`), marka: ui.marka() }),
    thumb: awatar(member),
    blocks: [[ui.row(ui.e('calendar'), 'Konto od', ui.ts(member.user.createdTimestamp / 1000, 'R')), ui.row(ui.e('users'), 'Jest nas', ui.code(g.memberCount || 1))].join('\n'), ui.cta(TW().cta)],
    rows: przyciski.length ? [ui.buttons(...przyciski)] : [],
    banner: 'powitalnia',
    footer: 'Powitalnia',
    mentions: config.welcome.ping ? { users: [member.id] } : { parse: [] },
  });
}
async function onJoin(member) {
  if (!config.welcome.enabled || member.user?.bot) return null;
  const id = ids.channelId('welcome');
  const ch = id && (await member.guild.channels.fetch(id).catch(() => null));
  return ch ? ch.send(buildPowitanie(member)).catch((e) => console.error('⚠️ Powitanie:', e.message)) : null;
}

// ───────────── boosty ─────────────
const boostuje = (m) => Boolean(m?.premiumSinceTimestamp || m?.premiumSince);
const odKiedy = (m) => Math.floor((m?.premiumSinceTimestamp || new Date(m?.premiumSince || Date.now()).getTime()) / 1000);

// po starcie: obecni boosterzy trafiają do bazy po cichu
async function przygotuj(client) {
  const d = B();
  let zmiana = false;
  for (const g of client.guilds.cache.values()) {
    const lista = await g.members.fetch().catch(() => g.members.cache);
    for (const m of lista.values()) {
      if (!boostuje(m) || m.user?.bot || d.users[m.id]?.active) continue;
      d.users[m.id] = { ...(d.users[m.id] || {}), active: true, since: odKiedy(m) };
      zmiana = true;
    }
  }
  if (zmiana) zapisz();
}

function buildBoost(member, kod) {
  const g = member.guild;
  return ui.panel({
    title: TB().title,
    section: 'Boosty',
    lead: ui.fill(TB().lead, { user: `<@${member.id}>` }),
    thumb: awatar(member),
    blocks: [[ui.row(ui.e('rocket'), 'Boosty serwera', ui.code(g.premiumSubscriptionCount ?? '—')), ui.row(ui.e('chart'), 'Poziom', ui.code(g.premiumTier ?? 0)), kod ? ui.row(ui.e('gift'), 'Nagroda', ui.code(`kod ${codes.rabatTxt(kod)} na PV`)) : null].filter(Boolean).join('\n')],
    banner: 'boost',
    footer: 'Boosty',
    mentions: { users: [member.id] },
  });
}

async function onMemberUpdate(stary, nowy) {
  if (!nowy || nowy.user?.bot || !config.boosts.enabled) return null;
  const d = B();
  const u = d.users[nowy.id];
  if (boostuje(nowy) && !u?.active) {
    d.users[nowy.id] = { ...(u || {}), active: true, since: odKiedy(nowy), times: (u?.times || 0) + 1 };
    d.total = (d.total || 0) + 1;
    zapisz();
    if (ui.now() - odKiedy(nowy) > 15 * 60) return null; // stary boost (np. bot był wyłączony) – bez podziękowań
    let kod = null;
    if (config.boosts.code > 0) {
      kod = codes.generuj({ prefix: 'BOOST', proc: config.boosts.code, dni: config.boosts.codeDays || 14, owner: nowy.id, opis: 'boost' });
      const pv = ui.panel({ title: TB().title, section: 'Boosty', lead: TB().dm, blocks: [[ui.row(ui.e('gift'), 'Kod', ui.code(kod.kod)), ui.row(ui.e('money'), 'Rabat', ui.code(codes.rabatTxt(kod))), ui.row(ui.e('clock'), 'Ważny do', ui.ts(kod.until, 'f'))].join('\n'), ui.cta('Wpisz go w formularzu zakupu w tickecie.')], footer: 'Boosty' });
      await nowy.send(pv).catch(() => null);
    }
    const id = ids.channelId('boosts') || ids.channelId('welcome');
    const ch = id && (await nowy.guild.channels.fetch(id).catch(() => null));
    if (ch) await ch.send(buildBoost(nowy, kod)).catch((e) => console.error('⚠️ Boost:', e.message));
    return log(nowy.guild, 'Nowy Boost', [ui.row(ui.e('user'), 'Kto', `<@${nowy.id}>`), ui.row(ui.e('rocket'), 'Boosty serwera', ui.code(nowy.guild.premiumSubscriptionCount ?? '—')), kod ? ui.row(ui.e('gift'), 'Kod', ui.code(kod.kod)) : null]);
  }
  if (!boostuje(nowy) && u?.active) {
    d.users[nowy.id] = { ...u, active: false, endedAt: ui.now() };
    zapisz();
    return log(nowy.guild, 'Koniec Boosta', [ui.row(ui.e('user'), 'Kto', `<@${nowy.id}>`)]);
  }
  return null;
}

module.exports = { buildPowitanie, onJoin, przygotuj, buildBoost, onMemberUpdate };
