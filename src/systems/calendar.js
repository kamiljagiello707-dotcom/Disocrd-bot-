// ❄️ Kalendarz: nadchodzące eventy, terminy zadań i Happy Hour
const { Event, Task } = require('../models');
const { embed, theme } = require('../utils/embeds');
const { num, ts, percent } = require('../utils/format');

async function buildPanel(guild, cfg) {
  const now = new Date();
  const [events, tasks] = await Promise.all([
    Event.find({ guildId: guild.id, status: { $in: ['planned', 'active'] } }).sort({ startsAt: 1 }).limit(10).lean(),
    Task.find({ guildId: guild.id, status: 'active', endsAt: { $ne: null, $gt: now } }).sort({ endsAt: 1 }).limit(8).lean(),
  ]);
  const hh = cfg.happyHour || {};
  const fields = [];
  fields.push({
    name: '🎉 Eventy',
    value: events.length
      ? events.map((e) => `> ${e.status === 'active' ? '🟢' : '🗓️'} **${num(e.number)} ${e.name}**\n> ↳ ${ts(e.startsAt, 'f')} → ${ts(e.endsAt, 'f')} (${e.status === 'active' ? `koniec ${ts(e.endsAt, 'R')}` : `start ${ts(e.startsAt, 'R')}`})`).join('\n').slice(0, 1024)
      : '> `Brak zaplanowanych eventów`',
  });
  fields.push({
    name: '🎅 Terminy zadań',
    value: tasks.length ? tasks.map((t) => `> ⏳ **${t.title}** ︲ do ${ts(t.endsAt, 'f')}`).join('\n').slice(0, 1024) : '> `Brak zadań z terminem`',
  });
  fields.push({
    name: '🗓️ Happy Hour',
    value: [
      hh.active ? `> 🟢 **Trwa teraz** – prowizja \`${percent(hh.activePercent)}\`${hh.activeUntil ? `, do ${ts(hh.activeUntil, 't')}` : ''}` : null,
      hh.scheduleEnabled ? `> 🕒 Codziennie \`${hh.start}–${hh.end}\` ︲ prowizja \`${percent(hh.percent)}\`` : '> `Brak stałego harmonogramu`',
    ]
      .filter(Boolean)
      .join('\n'),
  });
  return {
    embeds: [
      embed(cfg, {
        emoji: '❄️',
        section: 'KALENDARZ',
        color: theme.colors.ice,
        banner: true,
        description: 'Nadchodzące wydarzenia i terminy. Kalendarz aktualizuje się automatycznie.',
        fields,
      }),
    ],
  };
}

module.exports = { buildPanel };
