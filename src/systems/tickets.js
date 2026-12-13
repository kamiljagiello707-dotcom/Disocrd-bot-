// 🎟️ Zwykłe tickety: wymiana / pomoc / inne
const { Ticket } = require('../models');
const { nextNumber } = require('../database/counter');
const { embed, line, quote, theme } = require('../utils/embeds');
const { btn, row, select, modal, createPrivateChannel, MEMBER_PERMS } = require('../utils/discord');
const { num, ts, slug, clean } = require('../utils/format');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { staffRoleIds } = require('../utils/permissions');
const { archiveAndDelete } = require('../utils/closeChannel');
const { assertNotBlacklisted } = require('./blacklist');

const CATEGORIES = {
  exchange: { label: 'Wymiana', emoji: '💱', description: 'Pytanie lub problem z wymianą' },
  help: { label: 'Pomoc', emoji: '❓', description: 'Potrzebujesz pomocy obsługi' },
  other: { label: 'Inne', emoji: '📝', description: 'Wszystkie inne sprawy' },
};

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '🎄',
        section: 'STWÓRZ TICKET',
        banner: true,
        description: 'Potrzebujesz pomocy? **Wybierz kategorię** zgłoszenia z listy poniżej.',
        lines: [quote('🔐', 'Ticket to prywatny kanał – widzisz go tylko Ty i obsługa'), quote('⏰', 'Odpowiadamy najszybciej, jak to możliwe')],
      }),
    ],
    components: [
      row(select('tk:open', '🎫 Wybierz kategorię zgłoszenia', Object.entries(CATEGORIES).map(([value, c]) => ({ value, label: c.label, emoji: c.emoji, description: c.description })))),
    ],
  };
}

async function assertCanOpen(guild, cfg, userId) {
  await assertNotBlacklisted(guild.id, userId);
  const open = await Ticket.find({ guildId: guild.id, type: 'ticket', ownerId: userId, status: 'open' }).lean();
  const alive = open.filter((t) => t.channelId && guild.channels.cache.has(t.channelId));
  // zamknij w bazie tickety, których kanały ktoś usunął ręcznie
  const dead = open.filter((t) => !alive.includes(t)).map((t) => t._id);
  if (dead.length) await Ticket.updateMany({ _id: { $in: dead } }, { $set: { status: 'closed', closedAt: new Date(), reason: 'Kanał usunięty' } });
  const max = cfg.settings?.maxOpenTickets ?? 1;
  if (alive.length >= max) throw new UserError(`Masz już otwarty ticket: ${alive.map((t) => `<#${t.channelId}>`).join(', ')}`);
}

function ticketModal(category) {
  const c = CATEGORIES[category];
  return modal(`tk:form:${category}`, `${c.emoji} Ticket – ${c.label}`, [
    { id: 'topic', label: 'Temat', max: 80, placeholder: 'Krótko: czego dotyczy zgłoszenie?' },
    { id: 'description', label: 'Opis', style: 'paragraph', max: 1000, placeholder: 'Opisz dokładnie swoją sprawę…' },
  ]);
}

function render(cfg, t) {
  const c = CATEGORIES[t.category] || CATEGORIES.other;
  const answers = t.answers instanceof Map ? Object.fromEntries(t.answers) : t.answers || {};
  const closed = t.status !== 'open';
  return {
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        section: `NOWE ZGŁOSZENIE ${num(t.number)}`,
        color: closed ? theme.colors.neutral : cfg.branding.color,
        blocks: [
          [
            line('👤', 'Klient', `<@${t.ownerId}>`, { code: false }),
            line('🏷️', 'Kategoria', `${c.emoji} ${c.label}`),
            line('🆔', 'ID', t.ownerId),
            line('📅', 'Data utworzenia', ts(t.createdAt), { code: false }),
            line('🙋', 'Obsługuje', t.claimedBy ? `<@${t.claimedBy}>` : null, { code: !t.claimedBy }),
          ],
          [line('📌', 'Temat', answers.topic), answers.description ? `>>> ${clean(answers.description)}` : null],
        ],
      }),
    ],
    components: [
      row(
        btn(`tk:close:${t._id}`, 'Zamknij ticket', '🔒', 'danger', closed),
        btn(`tk:add:${t._id}`, 'Dodaj użytkownika', '👥', 'secondary', closed),
        btn(`tk:claim:${t._id}`, t.claimedBy ? 'Przejęty' : 'Przejmij ticket', '📋', 'primary', closed || !!t.claimedBy),
        btn(`tk:transcript:${t._id}`, 'Zapisz transkrypt', '📄', 'secondary'),
      ),
    ],
  };
}

async function create(guild, cfg, user, category, answers) {
  if (!CATEGORIES[category]) throw new UserError('Nieznana kategoria.');
  await assertCanOpen(guild, cfg, user.id);
  const number = await nextNumber(guild.id, 'ticket');
  const ticket = await Ticket.create({ guildId: guild.id, number, type: 'ticket', category, ownerId: user.id, answers });
  const kind = category === 'exchange' ? 'exchange' : 'ticket';
  let channel;
  try {
    channel = await createPrivateChannel(guild, {
      name: `${CATEGORIES[category].emoji}・${String(number).padStart(4, '0')}-${slug(user.username, 16)}`,
      parentKey: 'catTickets',
      cfg,
      topic: `🎫 Ticket ${num(number)} ︲ ${CATEGORIES[category].label} ︲ ${user.tag} (${user.id})`,
      userIds: [user.id],
      roleIds: staffRoleIds(cfg, kind),
    });
  } catch (e) {
    await Ticket.updateOne({ _id: ticket._id }, { $set: { status: 'closed', reason: 'Nie udało się utworzyć kanału' } });
    throw e;
  }
  ticket.channelId = channel.id;
  const msg = await channel.send(render(cfg, ticket));
  await Ticket.updateOne({ _id: ticket._id }, { $set: { channelId: channel.id, messageId: msg.id } });
  channel.send({ content: [`<@${user.id}>`, ...staffRoleIds(cfg, kind).map((r) => `<@&${r}>`)].join(' ') }).then((m) => setTimeout(() => m.delete().catch(() => {}), 4000)).catch(() => {});
  await audit(guild, user.id, `Nowy ticket ${num(number)}`, `${CATEGORIES[category].label}: ${answers.topic}`, { target: `<#${channel.id}>` });
  return { ticket, channel };
}

async function load(id, guildId) {
  if (!/^[a-f0-9]{24}$/.test(id || '')) throw new UserError('Nieprawidłowy ticket.');
  const t = await Ticket.findOne({ _id: id, guildId });
  if (!t) throw new UserError('Nie znaleziono ticketu.');
  return t;
}

async function refresh(channel, cfg, t) {
  const msg = t.messageId && (await channel.messages.fetch(t.messageId).catch(() => null));
  await msg?.edit(render(cfg, t)).catch(() => {});
}

async function claim(guild, cfg, t, staffId, channel) {
  const upd = await Ticket.findOneAndUpdate({ _id: t._id, status: 'open', claimedBy: null }, { $set: { claimedBy: staffId } }, { returnDocument: 'after' });
  if (!upd) throw new UserError('Ten ticket jest już przejęty.');
  await refresh(channel, cfg, upd);
  await channel.send({ embeds: [embed(cfg, { emoji: '📋', section: 'TICKET PRZEJĘTY', title: null, description: `> 📋 ︲ <@${staffId}> zajmie się Twoim zgłoszeniem.` })] });
  await audit(guild, staffId, `Przejęto ticket ${num(upd.number)}`, '', { target: `<#${channel.id}>` });
  return upd;
}

async function addMember(guild, cfg, t, userId, actorId, channel) {
  if (userId === guild.client.user.id) throw new UserError('Nie możesz dodać bota.');
  await channel.permissionOverwrites.edit(userId, MEMBER_PERMS);
  await Ticket.updateOne({ _id: t._id }, { $addToSet: { members: userId } });
  await channel.send({ content: `> 👥 ︲ <@${userId}> został dodany do ticketu przez <@${actorId}>` });
  await audit(guild, actorId, `Dodano osobę do ticketu ${num(t.number)}`, '', { target: `<@${userId}>` });
}

async function removeMember(guild, t, userId, actorId, channel) {
  if (userId === t.ownerId) throw new UserError('Nie możesz usunąć właściciela ticketu.');
  await channel.permissionOverwrites.delete(userId).catch(() => {});
  await Ticket.updateOne({ _id: t._id }, { $pull: { members: userId } });
  await channel.send({ content: `> ➖ ︲ <@${userId}> został usunięty z ticketu przez <@${actorId}>`, allowedMentions: { parse: [] } });
  await audit(guild, actorId, `Usunięto osobę z ticketu ${num(t.number)}`, '', { target: `<@${userId}>` });
}

async function close(guild, cfg, t, actorId, channel, reason = '') {
  const upd = await Ticket.findOneAndUpdate(
    { _id: t._id, status: 'open' },
    { $set: { status: 'closed', closedBy: actorId, closedAt: new Date(), reason } },
    { returnDocument: 'after' },
  );
  if (!upd) throw new UserError('Ten ticket jest już zamykany.');
  await refresh(channel, cfg, upd);
  const c = CATEGORIES[t.category] || CATEGORIES.other;
  await archiveAndDelete({
    guild,
    cfg,
    channel,
    title: `Ticket ${num(t.number)} – ${c.label}`,
    info: [
      ['Kategoria', c.label],
      ['Klient', guild.members.cache.get(t.ownerId)?.displayName || t.ownerId],
      ['Obsługa', t.claimedBy ? guild.members.cache.get(t.claimedBy)?.displayName || t.claimedBy : '—'],
    ],
    dmUserIds: [t.ownerId],
    actorId,
    reason,
  });
}

module.exports = { CATEGORIES, buildPanel, assertCanOpen, ticketModal, render, create, load, claim, addMember, removeMember, close };
