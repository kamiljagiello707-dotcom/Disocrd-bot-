// 🔮 MisticCommunity ˈ RANGI – bot sam nadaje rangę po realizacji, przedłuża, przypomina przed końcem i zdejmuje po czasie
const config = require('../config.js');
const db = require('../db.js');
const ids = require('../ids.js');
const ui = require('../style/ui.js');
const { log } = require('../logs.js');

const O = () => config.texts.orders;
const R = () => db.load('ranks');
const zapisz = () => db.save('ranks');
const ranga = (id) => config.ranks.find((r) => r.id === id);
const klucz = (guildId, userId, rankId) => `${guildId}:${userId}:${rankId}`;
const aktywne = (guildId) => Object.values(R().active).filter((x) => !guildId || x.guildId === guildId);
const doKonca = (x) => (x.expiresAt ? `do ${ui.ts(x.expiresAt, 'f')} (${ui.ts(x.expiresAt, 'R')})` : 'na zawsze');

async function pv(client, userId, tytul, linie) {
  const u = await client.users.fetch(userId).catch(() => null);
  if (!u) return null;
  const tickety = ids.channelMention('tickets');
  return u.send(ui.panel({ title: tytul, blocks: [[].concat(linie).map((l) => ui.fill(l, { tickety })).join('\n')], footer: 'Rangi' })).catch(() => null);
}

// nadaj rangę (albo przedłuż, jak już ją ma)
async function grant(guild, userId, rankId, { dni, by } = {}) {
  const r = ranga(rankId);
  if (!r) return null;
  const k = klucz(guild.id, userId, rankId);
  const ile = dni !== undefined ? dni : r.days;
  const ist = R().active[k];
  const start = ist?.expiresAt && ist.expiresAt > ui.now() ? ist.expiresAt : ui.now();
  const wpis = { guildId: guild.id, userId, rankId, roleId: ids.roleId(`rank_${rankId}`) || null, from: ist?.from || ui.now(), expiresAt: ile ? start + ile * 86400 : null, reminded: false, by: by || null };
  R().active[k] = wpis;
  zapisz();
  if (config.rankRoles && wpis.roleId) await guild.members.fetch(userId).then((m) => m.roles.add(wpis.roleId)).catch((e) => console.error('⚠️ Ranga:', e.message));
  await pv(guild.client, userId, `Ranga ${r.name}`, [ui.quote(ui.e(r.emoji), ui.fill(O().rankGiven, { ranga: r.name, koniec: wpis.expiresAt ? `Ważna ${doKonca(wpis)}.` : 'Masz ją **na zawsze**! 👑' }))]);
  await log(guild, 'Ranga Nadana', [ui.row(ui.e('user'), 'Osoba', `<@${userId}>`), ui.row(ui.e(r.emoji), 'Ranga', ui.code(r.name)), ui.row(ui.e('time'), 'Ważna', wpis.expiresAt ? doKonca(wpis) : ui.code('na zawsze')), by ? ui.row(ui.e('claim'), 'Nadał', `<@${by}>`) : null].filter(Boolean));
  return wpis;
}

async function revoke(guild, userId, rankId, powod = 'zabrana ręcznie') {
  const k = klucz(guild.id, userId, rankId);
  const wpis = R().active[k];
  if (!wpis) return false;
  delete R().active[k];
  R().history = [...(R().history || []), { ...wpis, endedAt: ui.now(), powod }].slice(-2000);
  zapisz();
  if (config.rankRoles && wpis.roleId) await guild.members.fetch(userId).then((m) => m.roles.remove(wpis.roleId)).catch(() => {});
  await log(guild, 'Ranga Zdjęta', [ui.row(ui.e('user'), 'Osoba', `<@${userId}>`), ui.row(ui.e(ranga(rankId)?.emoji || 'crown'), 'Ranga', ui.code(ranga(rankId)?.name || rankId)), ui.row(ui.e('info'), 'Powód', ui.code(powod))]);
  return true;
}

// co minutę: przypomnienie X dni przed końcem i samo zdjęcie rangi po czasie
async function tick(client) {
  const teraz = ui.now();
  for (const x of aktywne()) {
    if (!x.expiresAt) continue;
    const guild = client.guilds.cache.get(x.guildId);
    if (!guild) continue;
    const r = ranga(x.rankId);
    if (x.expiresAt <= teraz) {
      await revoke(guild, x.userId, x.rankId, 'czas minął');
      await pv(client, x.userId, `Ranga ${r?.name || ''}`, [ui.quote(ui.e('time'), ui.fill(O().rankExpired, { ranga: r?.name || x.rankId }))]);
    } else if (!x.reminded && x.expiresAt - teraz <= (config.rankRemindDays || 3) * 86400) {
      x.reminded = true;
      zapisz();
      await pv(client, x.userId, `Ranga ${r?.name || ''}`, [ui.quote(ui.e('bell'), ui.fill(O().rankReminder, { ranga: r?.name || x.rankId, czas: ui.ts(x.expiresAt, 'R') }))]);
    }
  }
}

function buildLista(guildId, userId) {
  const lista = aktywne(guildId).filter((x) => !userId || x.userId === userId);
  return ui.panel({
    title: userId ? 'Rangi Osoby' : 'Aktywne Rangi',
    blocks: [
      lista.length
        ? lista
            .slice(0, 40)
            .map((x) => ui.quote(ui.e(ranga(x.rankId)?.emoji || 'crown'), `<@${x.userId}> — ${ui.code(ranga(x.rankId)?.name || x.rankId)} ${x.expiresAt ? doKonca(x) : ui.code('na zawsze')}`))
            .join('\n')
        : ui.quote(ui.e('info'), '**Brak** aktywnych rang.'),
    ],
    footer: 'Rangi',
    ephemeral: true,
  });
}

module.exports = { grant, revoke, tick, aktywne, buildLista, ranga };
