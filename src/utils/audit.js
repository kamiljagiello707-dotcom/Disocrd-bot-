const { AuditLog } = require('../models');
const { getConfig } = require('../database/guildConfig');
const { embed, line, quote, theme } = require('./embeds');
const { sendTo } = require('./discord');

/**
 * Zapisuje ważną czynność w AuditLogs i wysyła ją na kanał logów.
 * @param {import('discord.js').Guild} guild
 */
async function audit(guild, actorId, action, details = '', { target = null, color, files } = {}) {
  if (!guild) return;
  await AuditLog.create({ guildId: guild.id, actorId: actorId || 'system', action, target, details: String(details).slice(0, 2000) }).catch((e) =>
    console.error('AuditLog:', e.message),
  );
  const cfg = await getConfig(guild.id).catch(() => null);
  if (!cfg) return;
  await sendTo(guild, cfg, 'logs', {
    embeds: [
      embed(cfg, {
        emoji: '📁',
        section: 'LOG',
        color: color ?? theme.colors.neutral,
        lines: [
          line('👤', 'Wykonał', actorId && actorId !== 'system' ? `<@${actorId}>` : '`System`', { code: false }),
          line('⚙️', 'Akcja', action),
          target ? line('🎯', 'Cel', target, { code: false }) : null,
          details ? quote('📝', String(details).slice(0, 1500)) : null,
        ],
      }),
    ],
    files,
    allowedMentions: { parse: [] },
  });
}

module.exports = { audit };
