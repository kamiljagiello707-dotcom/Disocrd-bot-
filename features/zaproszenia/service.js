// Śledzenie zaproszeń: kto kogo zaprosił, wyjścia, konta „fałszywe” (za młode).
const db = require('../../database');
const config = require('../../config');

const cache = new Map(); // guildId → Map(code → { uses, inviterId })

function remember(guildId, invites) {
  cache.set(guildId, new Map([...invites.values()].map((i) => [i.code, { uses: i.uses ?? 0, inviterId: i.inviter?.id ?? i.inviterId ?? null }])));
}

// Porównuje użycia zaproszeń przed i po wejściu – zwraca zaproszenie, którego licznik wzrósł.
function findUsed(guildId, invites) {
  const before = cache.get(guildId) ?? new Map();
  let used = null;
  for (const i of invites.values()) {
    const prev = before.get(i.code)?.uses ?? 0;
    if ((i.uses ?? 0) > prev) used = { code: i.code, inviterId: i.inviter?.id ?? i.inviterId ?? null };
  }
  remember(guildId, invites);
  return used;
}

const stats = (userId) => db.get(`inv:stats:${userId}`, { joins: 0, left: 0, fake: 0 });
const effective = (s) => Math.max(0, s.joins - s.left - s.fake);

function recordJoin(member, used) {
  const ageDays = (Date.now() - new Date(member.user.createdAt).getTime()) / 86400000;
  const fake = ageDays < config.invites.fakeAccountDays;
  const prev = db.get(`inv:member:${member.id}`);
  if (prev?.inviterId && prev.left) db.update(`inv:stats:${prev.inviterId}`, (s) => ({ ...s, left: Math.max(0, s.left - 1) })); // powrót
  const record = { inviterId: used?.inviterId ?? null, code: used?.code ?? null, fake, joinedAt: Date.now(), left: false };
  db.set(`inv:member:${member.id}`, record);
  if (record.inviterId && record.inviterId !== member.id && !(prev?.inviterId === record.inviterId)) {
    db.update(`inv:stats:${record.inviterId}`, (s) => {
      const cur = s ?? { joins: 0, left: 0, fake: 0 };
      return { ...cur, joins: cur.joins + 1, fake: cur.fake + (fake ? 1 : 0) };
    });
  }
  return record;
}

function recordLeave(memberId) {
  const rec = db.get(`inv:member:${memberId}`);
  if (!rec?.inviterId || rec.left) return null;
  db.set(`inv:member:${memberId}`, { ...rec, left: true });
  db.update(`inv:stats:${rec.inviterId}`, (s) => ({ ...s, left: s.left + 1 }));
  return rec;
}

function top(limit = 10) {
  return db.all('inv:stats:').map(([k, s]) => ({ userId: k.split(':')[2], count: effective(s) }))
    .filter((t) => t.count > 0).sort((a, b) => b.count - a.count).slice(0, limit);
}

module.exports = { remember, findUsed, stats, effective, recordJoin, recordLeave, top, cache };
