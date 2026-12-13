const { Blacklist } = require('../models');
const { embed, line, theme } = require('../utils/embeds');
const { btn, row, sendTo, fetchMember, getChannel } = require('../utils/discord');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { ts } = require('../utils/format');

async function isBlacklisted(guildId, userId) {
  return !!(await Blacklist.exists({ guildId, userId, active: true }));
}

/** Rzuca błąd dla osób z blacklisty (wywoływane przed wymianą, ticketem itd.). */
async function assertNotBlacklisted(guildId, userId) {
  const entry = await Blacklist.findOne({ guildId, userId, active: true }).lean();
  if (entry) throw new UserError(`Jesteś na blackliście serwera${entry.reason ? ` (powód: ${entry.reason})` : ''}. Ta funkcja jest dla Ciebie niedostępna.`);
}

function entryEmbed(cfg, entry, removed = false) {
  return embed(cfg, {
    emoji: '🚨',
    section: removed ? 'USUNIĘTO Z BLACKLISTY' : 'BLACKLISTA',
    color: removed ? theme.colors.success : theme.colors.danger,
    lines: [
      line('👤', 'Użytkownik', `<@${entry.userId}>`, { code: false }),
      line('🆔', 'ID', entry.userId),
      line('📝', 'Powód', entry.reason || 'Brak'),
      line('🛡️', 'Dodał', entry.addedBy ? `<@${entry.addedBy}>` : 'System', { code: false }),
      line('📅', 'Data', ts(entry.updatedAt || new Date()), { code: false }),
    ],
  });
}

async function add(guild, cfg, userId, reason, actorId) {
  const entry = await Blacklist.findOneAndUpdate(
    { guildId: guild.id, userId },
    { $set: { active: true, reason, addedBy: actorId }, $push: { history: { action: 'add', by: actorId, reason } } },
    { upsert: true, returnDocument: 'after' },
  );
  const msg = await sendTo(guild, cfg, 'blacklist', { embeds: [entryEmbed(cfg, entry)], allowedMentions: { parse: [] } });
  if (msg) await Blacklist.updateOne({ _id: entry._id }, { $set: { messageId: msg.id } });
  const role = cfg.roles?.blacklisted;
  if (role && guild.roles.cache.has(role)) {
    const member = await fetchMember(guild, userId);
    await member?.roles.add(role, 'Blacklista').catch(() => {});
  }
  await audit(guild, actorId, 'Blacklista: dodano', reason, { target: `<@${userId}>`, color: theme.colors.danger });
  return entry;
}

async function remove(guild, cfg, userId, reason, actorId) {
  const entry = await Blacklist.findOneAndUpdate(
    { guildId: guild.id, userId, active: true },
    { $set: { active: false }, $push: { history: { action: 'remove', by: actorId, reason } } },
    { returnDocument: 'after' },
  );
  if (!entry) throw new UserError('Tej osoby nie ma na blackliście.');
  const ch = getChannel(guild, cfg, 'blacklist');
  if (entry.messageId && ch) {
    const msg = await ch.messages.fetch(entry.messageId).catch(() => null);
    await msg?.edit({ embeds: [entryEmbed(cfg, entry, true)] }).catch(() => {});
  }
  const role = cfg.roles?.blacklisted;
  if (role) {
    const member = await fetchMember(guild, userId);
    await member?.roles.remove(role, 'Usunięto z blacklisty').catch(() => {});
  }
  await audit(guild, actorId, 'Blacklista: usunięto', reason, { target: `<@${userId}>`, color: theme.colors.success });
  return entry;
}

function buildPanel(guild, cfg) {
  return {
    embeds: [
      embed(cfg, {
        emoji: '🚨',
        section: 'BLACKLISTA',
        color: theme.colors.danger,
        banner: true,
        description:
          'Na tym kanale publikujemy osoby, które **nie mogą** korzystać z naszych usług.\nChcesz sprawdzić, czy ktoś jest na blackliście? Kliknij przycisk poniżej.',
        lines: [line('🛡️', 'Wpisy dodaje', 'Administracja', { code: true }), line('🔍', 'Sprawdzenie', 'Dostępne dla każdego')],
      }),
    ],
    components: [row(btn('bl:check', 'Sprawdź użytkownika', '🔍', 'secondary'))],
  };
}

module.exports = { isBlacklisted, assertNotBlacklisted, add, remove, buildPanel, entryEmbed };
