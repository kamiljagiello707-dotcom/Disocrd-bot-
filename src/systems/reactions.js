// 📌 Panel reakcji z licznikami aktualizowanymi przez bota
const { embed, theme } = require('../utils/embeds');
const { getConfig } = require('../database/guildConfig');

const pending = new Map(); // messageId → timeout (zbiorcze odświeżanie licznika)

const keyOf = (emoji) => emoji?.id || emoji?.name || String(emoji);
const optionKey = (raw) => {
  const m = /^<a?:\w+:(\d+)>$/.exec(raw);
  return m ? m[1] : raw;
};

function countsFrom(message) {
  const counts = {};
  for (const r of message?.reactions?.cache?.values?.() || []) counts[keyOf(r.emoji)] = Math.max(0, r.count - (r.me ? 1 : 0));
  return counts;
}

function buildPanel(guild, cfg, message = null) {
  const p = cfg.reactionPanel || {};
  const counts = countsFrom(message);
  const options = p.options || [];
  const total = options.reduce((s, o) => s + (counts[optionKey(o.emoji)] || 0), 0);
  return {
    embeds: [
      embed(cfg, {
        emoji: '📌',
        title: `📌 ${cfg.branding.name} × ${p.title || 'ZAZNACZ REAKCJE'}`.toUpperCase(),
        color: theme.colors.ice,
        banner: true,
        description: p.description || 'Zaznacz reakcję pod wiadomością!',
        lines: options.length
          ? options.map((o) => `> ${o.emoji} ︲ **${o.label}** ︲ \`${counts[optionKey(o.emoji)] || 0}\``)
          : ['> `Brak skonfigurowanych reakcji – /admin reakcje`'],
        blocks: [options.length ? `> 📊 ︲ **Łącznie:** \`${total}\`` : null],
      }),
    ],
  };
}

async function addReactions(message, cfg) {
  for (const o of cfg.reactionPanel?.options || []) await message.react(o.emoji).catch((e) => console.error('Reakcja panelu:', e.message));
}

/** Wywoływane przy dodaniu/usunięciu reakcji – odświeża licznik (z opóźnieniem 2 s). */
async function onReaction(reaction) {
  const message = reaction.message;
  if (!message.guildId) return;
  const cfg = await getConfig(message.guildId);
  if (cfg.panels?.reakcje?.messageId !== message.id) return;
  clearTimeout(pending.get(message.id));
  pending.set(
    message.id,
    setTimeout(async () => {
      pending.delete(message.id);
      const fresh = await message.fetch().catch(() => null);
      if (fresh) await fresh.edit(buildPanel(fresh.guild, await getConfig(message.guildId), fresh)).catch(() => {});
    }, 2000),
  );
}

module.exports = { buildPanel, addReactions, onReaction, countsFrom };
