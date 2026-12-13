// 🦌 Polowanie: zwierzęta pojawiają się na kanale, pierwsza osoba, która kliknie, zdobywa punkty.
// Punkty dają też zadania. Ranking punktów = ranking polowania.
const crypto = require('crypto');
const { GuildConfig, User } = require('../models');
const { getConfig, updateConfig } = require('../database/guildConfig');
const { embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row, getChannel } = require('../utils/discord');
const { ts } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');

const ANIMALS = [
  { emoji: '🐇', name: 'Śnieżny zając', mult: 1, weight: 40 },
  { emoji: '🦊', name: 'Polarny lis', mult: 1.5, weight: 30 },
  { emoji: '🦌', name: 'Renifer', mult: 2, weight: 20 },
  { emoji: '🐺', name: 'Biały wilk', mult: 3, weight: 8 },
  { emoji: '🐻‍❄️', name: 'Niedźwiedź polarny', mult: 5, weight: 2 },
];
const ESCAPE_MS = 3 * 60 * 1000;

function randomAnimal() {
  let r = crypto.randomInt(ANIMALS.reduce((s, a) => s + a.weight, 0));
  for (const a of ANIMALS) {
    if (r < a.weight) return a;
    r -= a.weight;
  }
  return ANIMALS[0];
}

function buildPanel(guild, cfg) {
  const h = cfg.hunt || {};
  return {
    embeds: [
      embed(cfg, {
        emoji: '🦌',
        section: 'POLOWANIE',
        color: theme.colors.ice,
        banner: true,
        description: 'Na tym kanale co jakiś czas pojawiają się **zimowe zwierzęta**. Kliknij **Upoluj** jako pierwszy, aby zdobyć punkty!',
        blocks: [
          ANIMALS.map((a) => `> ${a.emoji} ︲ **${a.name}** ︲ \`×${a.mult}\` pkt`),
          [
            line('📊', 'Status', h.active ? '🟢 Polowanie trwa' : '⚪ Brak polowania'),
            h.active ? line('⏱️', 'Zwierzęta co', `${h.intervalMinutes} min`) : null,
            h.active ? line('🎯', 'Bazowe punkty', h.points) : null,
            h.active && h.endsAt ? line('⏳', 'Koniec', ts(h.endsAt, 'R'), { code: false }) : null,
            quote('🎅', 'Punkty zdobywasz też za **zadania**'),
          ],
        ],
      }),
    ],
    components: [row(btn('hn:me', 'Moje punkty', '🎯', 'primary'), btn('hn:top', 'Ranking', '🏆', 'secondary'))],
  };
}

async function startHunt(guild, { minutes, interval, points }, actorId) {
  const now = Date.now();
  await updateConfig(guild.id, {
    $set: {
      'hunt.active': true,
      'hunt.intervalMinutes': interval,
      'hunt.points': points,
      'hunt.endsAt': minutes ? new Date(now + minutes * 60000) : null,
      'hunt.nextSpawnAt': new Date(now + 5000),
    },
  });
  await audit(guild, actorId, 'Start polowania', `co ${interval} min, ${points} pkt${minutes ? `, przez ${minutes} min` : ''}`);
  await require('./panels').refresh(guild, 'polowanie');
}

async function stopHunt(guild, actorId) {
  await updateConfig(guild.id, { $set: { 'hunt.active': false, 'hunt.nextSpawnAt': null } });
  await audit(guild, actorId, 'Koniec polowania');
  await require('./panels').refresh(guild, 'polowanie');
}

/** Wypuszcza zwierzę na kanał polowania. */
async function spawn(guild, cfg, basePoints = null) {
  const ch = getChannel(guild, cfg, 'hunt');
  if (!ch) throw new UserError('Nie ustawiono kanału polowania (/admin kanal).');
  await expire(guild, cfg); // poprzednie zwierzę ucieka
  const a = randomAnimal();
  const points = Math.max(1, Math.round((basePoints || cfg.hunt?.points || 10) * a.mult));
  const id = crypto.randomBytes(6).toString('hex');
  const expiresAt = new Date(Date.now() + ESCAPE_MS);
  const msg = await ch.send({
    embeds: [
      embed(cfg, {
        emoji: a.emoji,
        section: 'POLOWANIE',
        color: theme.colors.gold,
        description: `**${a.emoji} ${a.name}** pojawił się na śniegu!\nKliknij **Upoluj** jako pierwszy, aby zdobyć **${points} pkt**.`,
        lines: [line('⏳', 'Ucieknie', ts(expiresAt, 'R'), { code: false })],
      }),
    ],
    components: [row(btn(`hn:catch:${id}`, 'Upoluj', '🎯', 'success'))],
  });
  await updateConfig(guild.id, { $set: { 'hunt.spawn': { id, animal: `${a.emoji} ${a.name}`, points, expiresAt, caughtBy: null, channelId: ch.id, messageId: msg.id } } });
  return { animal: a, points };
}

/** Atomowe złapanie – tylko pierwsza osoba dostaje punkty. */
async function catchAnimal(guild, userId, spawnId) {
  const doc = await GuildConfig.findOneAndUpdate(
    { guildId: guild.id, 'hunt.spawn.id': spawnId, 'hunt.spawn.caughtBy': null, 'hunt.spawn.expiresAt': { $gt: new Date() } },
    { $set: { 'hunt.spawn.caughtBy': userId } },
    { returnDocument: 'after' },
  ).lean();
  if (!doc) throw new UserError('Za późno! Ktoś był szybszy albo zwierzę uciekło. ❄️');
  const s = doc.hunt.spawn;
  const user = await User.findOneAndUpdate({ guildId: guild.id, userId }, { $inc: { huntPoints: s.points } }, { upsert: true, returnDocument: 'after' });
  const cfg = await getConfig(guild.id, { fresh: true });
  const ch = guild.channels.cache.get(s.channelId);
  const msg = await ch?.messages.fetch(s.messageId).catch(() => null);
  await msg
    ?.edit({
      embeds: [embed(cfg, { emoji: '🎯', section: 'UPOLOWANO', color: theme.colors.success, description: `<@${userId}> upolował **${s.animal}** i zdobył **${s.points} pkt**! 🎉` })],
      components: [],
    })
    .catch(() => {});
  return { points: s.points, total: user.huntPoints, animal: s.animal };
}

async function expire(guild, cfg) {
  const s = cfg.hunt?.spawn;
  if (!s?.id || s.caughtBy || !s.messageId) return;
  const doc = await GuildConfig.findOneAndUpdate({ guildId: guild.id, 'hunt.spawn.id': s.id, 'hunt.spawn.caughtBy': null }, { $set: { 'hunt.spawn.caughtBy': 'escaped' } });
  if (!doc) return;
  const ch = guild.channels.cache.get(s.channelId);
  const msg = await ch?.messages.fetch(s.messageId).catch(() => null);
  await msg?.edit({ embeds: [embed(cfg, { emoji: '💨', section: 'UCIEKŁ', color: theme.colors.neutral, description: `**${s.animal}** uciekł w zamieć… Następnym razem bądź szybszy!` })], components: [] }).catch(() => {});
  await getConfig(guild.id, { fresh: true });
}

/** Co 30 s: ucieczki zwierząt, nowe zwierzęta, koniec polowania. */
async function tick(guild, cfg, now = new Date()) {
  const h = cfg.hunt;
  if (h?.spawn?.id && !h.spawn.caughtBy && h.spawn.expiresAt && h.spawn.expiresAt <= now) await expire(guild, cfg);
  if (!h?.active) return;
  if (h.endsAt && h.endsAt <= now) return stopHunt(guild, 'system');
  if (!h.nextSpawnAt || h.nextSpawnAt <= now) {
    const locked = await GuildConfig.findOneAndUpdate(
      { guildId: guild.id, 'hunt.active': true, $or: [{ 'hunt.nextSpawnAt': null }, { 'hunt.nextSpawnAt': { $lte: now } }] },
      { $set: { 'hunt.nextSpawnAt': new Date(now.getTime() + h.intervalMinutes * 60000) } },
    );
    if (locked) await spawn(guild, await getConfig(guild.id, { fresh: true })).catch((e) => console.error('Polowanie:', e.message));
  }
}

async function ranking(guild, cfg, userId) {
  const top = await User.find({ guildId: guild.id, huntPoints: { $gt: 0 } }).sort({ huntPoints: -1 }).limit(10).lean();
  const me = await User.findOne({ guildId: guild.id, userId }).lean();
  return {
    embeds: [
      embed(cfg, {
        emoji: '🏆',
        section: 'RANKING POLOWANIA',
        color: theme.colors.gold,
        description: top.length ? null : 'Nikt jeszcze niczego nie upolował.',
        lines: top.map((u, i) => `> ${['🥇', '🥈', '🥉'][i] || `\`${i + 1}.\``} <@${u.userId}> ︲ \`${u.huntPoints} pkt\``),
        blocks: [quote('🎯', `Twoje punkty: **${me?.huntPoints || 0}**`)],
      }),
    ],
    flags: EPHEMERAL,
    allowedMentions: { parse: [] },
  };
}

async function addPoints(guild, userId, amount, actorId, reason = '') {
  const u = await User.findOneAndUpdate({ guildId: guild.id, userId }, { $inc: { huntPoints: amount } }, { upsert: true, returnDocument: 'after' });
  await audit(guild, actorId, `Punkty polowania ${amount > 0 ? '+' : ''}${amount}`, reason, { target: `<@${userId}>` });
  return u.huntPoints;
}

module.exports = { ANIMALS, buildPanel, startHunt, stopHunt, spawn, catchAnimal, tick, ranking, addPoints };
