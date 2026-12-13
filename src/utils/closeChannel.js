const { buildTranscript } = require('./transcript');
const { embed, line, theme } = require('./embeds');
const { sendTo } = require('./discord');
const { audit } = require('./audit');

/**
 * Zapisuje transkrypt (logi + DM do wskazanych osób) i usuwa kanał po chwili.
 */
async function archiveAndDelete({ guild, cfg, channel, title, info = [], dmUserIds = [], actorId, reason = '' }) {
  const t = await buildTranscript({ channel, cfg, title, info, note: reason ? `Powód: ${reason}` : '' });
  await sendTo(guild, cfg, 'logs', {
    embeds: [
      embed(cfg, {
        emoji: '📄',
        section: 'TRANSKRYPT',
        color: theme.colors.neutral,
        lines: [
          line('🏷️', 'Dotyczy', title),
          line('📁', 'Kanał', `#${channel.name}`),
          line('🔒', 'Zamknął', actorId ? `<@${actorId}>` : 'System', { code: false }),
          reason ? line('📝', 'Powód', reason) : null,
        ],
      }),
    ],
    files: [t.attachment()],
    allowedMentions: { parse: [] },
  });
  for (const id of [...new Set(dmUserIds)].filter(Boolean)) {
    const user = await guild.client.users.fetch(id).catch(() => null);
    await user
      ?.send({
        embeds: [embed(cfg, { emoji: '📄', section: 'TRANSKRYPT', description: `Zapis rozmowy **${title}** – otwórz plik w przeglądarce.` })],
        files: [t.attachment()],
      })
      .catch(() => {});
  }
  await audit(guild, actorId, `Zamknięto kanał: ${title}`, reason, { target: `#${channel.name}` });
  const delay = (cfg.settings?.closeDelaySeconds ?? 5) * 1000;
  setTimeout(() => channel.delete(`Zamknięto: ${title}`).catch(() => {}), delay);
  return t;
}

module.exports = { archiveAndDelete };
