// 📩 Śledzenie zaproszeń: kto kogo zaprosił, liczba zaproszeń, ranking
const { PermissionFlagsBits } = require('discord.js');
const { Invite } = require('../models');
const { embed, line, quote, theme, EPHEMERAL } = require('../utils/embeds');
const { btn, row, sendTo } = require('../utils/discord');

const cache = new Map(); // guildId → Map(code → { uses, inviterId })
const FAKE_AGE = 7 * 86400000;

async function cacheGuild(guild) {
  if (!guild.members.me?.permissions.has(PermissionFlagsBits.ManageGuild)) {
    console.warn(`⚠️ ${guild.name}: bot potrzebuje uprawnienia „Zarządzanie serwerem”, żeby śledzić zaproszenia`);
    return;
  }
  const invites = await guild.invites.fetch().catch(() => null);
  if (!invites) return;
  cache.set(guild.id, new Map(invites.map((i) => [i.code, { uses: i.uses ?? 0, inviterId: i.inviter?.id || null }])));
}

function onInviteCreate(invite) {
  if (!invite.guild) return;
  const m = cache.get(invite.guild.id) || new Map();
  m.set(invite.code, { uses: invite.uses ?? 0, inviterId: invite.inviter?.id || null });
  cache.set(invite.guild.id, m);
}

function onInviteDelete(invite) {
  cache.get(invite.guild?.id)?.delete(invite.code);
}

/** Ustala, którego zaproszenia użyto (porównanie liczników przed i po wejściu). */
async function findInviter(guild) {
  const before = cache.get(guild.id) || new Map();
  const now = await guild.invites.fetch().catch(() => null);
  if (!now) return { inviterId: null, code: null };
  let used = null;
  for (const inv of now.values()) {
    const prev = before.get(inv.code);
    if ((inv.uses ?? 0) > (prev?.uses ?? 0)) {
      used = inv;
      break;
    }
  }
  cache.set(guild.id, new Map(now.map((i) => [i.code, { uses: i.uses ?? 0, inviterId: i.inviter?.id || null }])));
  if (!used && guild.vanityURLCode) return { inviterId: null, code: guild.vanityURLCode };
  return { inviterId: used?.inviter?.id || null, code: used?.code || null };
}

const countFor = (guildId, inviterId) => Invite.countDocuments({ guildId, inviterId, left: false, fake: false });

async function onJoin(member, cfg) {
  const { inviterId, code } = await findInviter(member.guild);
  const fake = Date.now() - member.user.createdTimestamp < FAKE_AGE;
  const self = inviterId === member.id;
  await Invite.create({ guildId: member.guild.id, userId: member.id, inviterId: self ? null : inviterId, code, fake });
  const total = inviterId && !self ? await countFor(member.guild.id, inviterId) : null;
  await sendTo(member.guild, cfg, 'invites', {
    embeds: [
      embed(cfg, {
        emoji: '📩',
        section: 'NOWE ZAPROSZENIE',
        color: fake ? theme.colors.warning : theme.colors.ice,
        lines: [
          line('👋', 'Dołączył', `<@${member.id}>`, { code: false }),
          line('📩', 'Zaprosił', inviterId && !self ? `<@${inviterId}>` : code === member.guild.vanityURLCode && code ? 'Link serwera (vanity)' : 'Nieznany', { code: !(inviterId && !self) }),
          total !== null ? line('🔢', 'Zaproszeń', total) : null,
          fake ? quote('⚠️', 'Konto młodsze niż 7 dni – nie liczy się do rankingu') : null,
        ],
      }),
    ],
    allowedMentions: { parse: [] },
  });
  if (inviterId && !self && !fake) {
    require('./tasks')
      .addProgress(member.guild, 'invites', inviterId, 1)
      .catch((e) => console.error('Zadania (zaproszenia):', e.message));
  }
  return { inviterId: self ? null : inviterId, total };
}

async function onLeave(member) {
  await Invite.findOneAndUpdate({ guildId: member.guild.id, userId: member.id, left: false }, { $set: { left: true, leftAt: new Date() } }, { sort: { joinedAt: -1 } });
}

async function stats(guildId, userId) {
  const [active, left, fake] = await Promise.all([
    countFor(guildId, userId),
    Invite.countDocuments({ guildId, inviterId: userId, left: true }),
    Invite.countDocuments({ guildId, inviterId: userId, fake: true, left: false }),
  ]);
  const invitedBy = await Invite.findOne({ guildId, userId }).sort({ joinedAt: -1 }).lean();
  return { active, left, fake, invitedBy: invitedBy?.inviterId || null };
}

async function top(guildId, limit = 10) {
  return Invite.aggregate([
    { $match: { guildId, inviterId: { $ne: null }, left: false, fake: false } },
    { $group: { _id: '$inviterId', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
    { $limit: limit },
  ]);
}

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '📩',
        section: 'ZAPROSZENIA',
        banner: true,
        description: 'Zapraszaj znajomych i wspinaj się w rankingu! Liczymy osoby, które **zostały** na serwerze.',
        lines: [quote('⚠️', 'Konta młodsze niż 7 dni nie liczą się do rankingu'), quote('🎅', 'Zaproszenia liczą się też do **zadań**')],
      }),
    ],
    components: [row(btn('iv:me', 'Moje zaproszenia', '📩', 'primary'), btn('iv:top', 'Ranking', '🏆', 'secondary'))],
  };
}

async function statsView(guild, cfg, userId) {
  const s = await stats(guild.id, userId);
  return {
    embeds: [
      embed(cfg, {
        emoji: '📩',
        section: 'ZAPROSZENIA',
        lines: [
          line('👤', 'Użytkownik', `<@${userId}>`, { code: false }),
          line('✅', 'Aktywne zaproszenia', s.active),
          line('🚪', 'Wyszli z serwera', s.left),
          line('⚠️', 'Nowe konta (nieliczone)', s.fake),
          line('📩', 'Zaproszony przez', s.invitedBy ? `<@${s.invitedBy}>` : null, { code: !s.invitedBy }),
        ],
      }),
    ],
    flags: EPHEMERAL,
    allowedMentions: { parse: [] },
  };
}

async function rankingView(guild, cfg) {
  const list = await top(guild.id);
  return {
    embeds: [
      embed(cfg, {
        emoji: '🏆',
        section: 'RANKING ZAPRASZAJĄCYCH',
        color: theme.colors.gold,
        description: list.length ? null : 'Ranking jest jeszcze pusty.',
        lines: list.map((x, i) => `> ${['🥇', '🥈', '🥉'][i] || `\`${i + 1}.\``} <@${x._id}> ︲ \`${x.count} zaproszeń\``),
      }),
    ],
    flags: EPHEMERAL,
    allowedMentions: { parse: [] },
  };
}

module.exports = { cacheGuild, onInviteCreate, onInviteDelete, onJoin, onLeave, stats, top, buildPanel, statsView, rankingView };
