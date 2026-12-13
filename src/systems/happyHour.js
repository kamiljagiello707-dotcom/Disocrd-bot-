// 🗓️ Happy Hour: specjalna prowizja w wybranych godzinach. Po końcu bot sam wraca do standardowych stawek.
const { GuildConfig } = require('../models');
const { getConfig, updateConfig, platformOf } = require('../database/guildConfig');
const { embed, line, quote, theme } = require('../utils/embeds');
const { sendTo } = require('../utils/discord');
const { percent, ts } = require('../utils/format');
const { minuteOfDay, parseHHMM, inWindow, parts, zoned } = require('../utils/time');
const { audit } = require('../utils/audit');

const names = (cfg, keys) => (keys?.length ? keys.map((k) => platformOf(cfg, k)?.name || k).join(', ') : 'Wszystkie platformy');

function buildPanel(guild, cfg) {
  const hh = cfg.happyHour || {};
  return {
    embeds: [
      embed(cfg, {
        emoji: '🗓️',
        section: 'HAPPY HOUR',
        color: hh.active ? theme.colors.gold : theme.colors.ice,
        banner: true,
        description: hh.active
          ? '**Happy Hour właśnie trwa!** ❄️ Niższa prowizja naliczana jest automatycznie w formularzu wymiany.'
          : 'W czasie Happy Hour prowizja jest **niższa**. Sprawdź harmonogram poniżej!',
        blocks: [
          hh.active
            ? [line('📉', 'Prowizja teraz', percent(hh.activePercent)), line('💠', 'Platformy', names(cfg, hh.activePlatforms)), hh.activeUntil ? line('⏳', 'Koniec', ts(hh.activeUntil, 'R'), { code: false }) : null]
            : null,
          hh.scheduleEnabled
            ? [line('🕒', 'Codziennie', `${hh.start} – ${hh.end}`), line('📉', 'Prowizja', percent(hh.percent)), line('💠', 'Platformy', names(cfg, hh.platforms))]
            : [quote('📅', 'Brak stałego harmonogramu – śledź ogłoszenia!')],
        ],
      }),
    ],
  };
}

/** Do kiedy trwa bieżące okno harmonogramu (dla wyświetlania). */
function scheduleEnd(hh, now) {
  const end = parseHHMM(hh.end);
  const p = parts(now);
  let d = zoned(p.year, p.month, p.day, Math.floor(end / 60), end % 60);
  if (d <= now) d = new Date(d.getTime() + 86400000);
  return d;
}

/** Wylicza, jaki stan powinien obowiązywać teraz. */
function desired(hh, now = new Date()) {
  if (hh.manualEndsAt && hh.manualEndsAt > now) return { active: true, percent: hh.manualPercent, platforms: hh.manualPlatforms || [], until: hh.manualEndsAt };
  const s = parseHHMM(hh.start);
  const e = parseHHMM(hh.end);
  const suppressed = hh.suppressedUntil && hh.suppressedUntil > now;
  if (hh.scheduleEnabled && !suppressed && s !== null && e !== null && inWindow(minuteOfDay(now), s, e)) {
    return { active: true, percent: hh.percent, platforms: hh.platforms || [], until: scheduleEnd(hh, now) };
  }
  return { active: false };
}

async function apply(guild, cfg, want, actorId = 'system') {
  const was = cfg.happyHour?.active;
  const set = want.active
    ? { 'happyHour.active': true, 'happyHour.activePercent': want.percent, 'happyHour.activePlatforms': want.platforms, 'happyHour.activeUntil': want.until, ...(was ? {} : { 'happyHour.startedAt': new Date() }) }
    : { 'happyHour.active': false, 'happyHour.activePercent': 0, 'happyHour.activePlatforms': [], 'happyHour.activeUntil': null, 'happyHour.startedAt': null };
  // warunek na poprzedni stan – przy kilku równoległych tickach ogłoszenie wyjdzie raz
  const changed = await GuildConfig.findOneAndUpdate({ guildId: guild.id, 'happyHour.active': !!was }, { $set: set });
  if (!changed) return;
  const fresh = await getConfig(guild.id, { fresh: true });
  if (want.active && !was) {
    await sendTo(guild, fresh, 'happyHour', {
      embeds: [
        embed(fresh, {
          emoji: '🗓️',
          section: 'HAPPY HOUR START',
          color: theme.colors.gold,
          description: '**Rusza Happy Hour!** ❄️ Prowizja jest teraz niższa – to najlepszy moment na wymianę!',
          lines: [line('📉', 'Prowizja', percent(want.percent)), line('💠', 'Platformy', names(fresh, want.platforms)), line('⏳', 'Koniec', ts(want.until, 'R'), { code: false })],
        }),
      ],
    });
    await audit(guild, actorId, 'Start Happy Hour', `${want.percent}% – ${names(fresh, want.platforms)}`);
  } else if (!want.active && was) {
    await sendTo(guild, fresh, 'happyHour', {
      embeds: [embed(fresh, { emoji: '🗓️', section: 'HAPPY HOUR KONIEC', color: theme.colors.neutral, description: 'Happy Hour dobiegł końca. Prowizje wróciły do **standardowych stawek**. Do zobaczenia następnym razem! ❄️' })],
    });
    await audit(guild, actorId, 'Koniec Happy Hour – przywrócono standardowe prowizje');
  }
  await require('./panels').refresh(guild, 'happy-hour', 'lista-prowizji', 'kalendarz');
}

async function tick(guild, cfg, now = new Date()) {
  const hh = cfg.happyHour || {};
  if (hh.manualEndsAt && hh.manualEndsAt <= now) await updateConfig(guild.id, { $set: { 'happyHour.manualEndsAt': null } });
  const want = desired({ ...hh, manualEndsAt: hh.manualEndsAt && hh.manualEndsAt > now ? hh.manualEndsAt : null }, now);
  const same = want.active === !!hh.active && (!want.active || (want.percent === hh.activePercent && String(want.platforms) === String(hh.activePlatforms)));
  if (!same) await apply(guild, cfg, want);
}

async function setSchedule(guild, { start, end, percent: pct, platforms, enabled }, actorId) {
  await updateConfig(guild.id, {
    $set: { 'happyHour.scheduleEnabled': enabled, 'happyHour.start': start, 'happyHour.end': end, 'happyHour.percent': pct, 'happyHour.platforms': platforms },
  });
  await audit(guild, actorId, 'Harmonogram Happy Hour', enabled ? `${start}–${end}, ${pct}%` : 'wyłączony');
  const cfg = await getConfig(guild.id, { fresh: true });
  await tick(guild, cfg);
  await require('./panels').refresh(guild, 'happy-hour', 'kalendarz');
}

async function startManual(guild, { minutes, percent: pct, platforms }, actorId) {
  await updateConfig(guild.id, {
    $set: { 'happyHour.manualEndsAt': new Date(Date.now() + minutes * 60000), 'happyHour.manualPercent': pct, 'happyHour.manualPlatforms': platforms, 'happyHour.suppressedUntil': null },
  });
  await tick(guild, await getConfig(guild.id, { fresh: true }));
  await audit(guild, actorId, 'Ręczny Happy Hour', `${pct}% na ${minutes} min`);
}

async function stop(guild, actorId) {
  const cfg = await getConfig(guild.id, { fresh: true });
  const hh = cfg.happyHour || {};
  const now = new Date();
  const set = { 'happyHour.manualEndsAt': null };
  // trwające okno harmonogramu wyłączamy tylko do jego końca – jutro Happy Hour wróci normalnie
  if (hh.scheduleEnabled && desired({ ...hh, manualEndsAt: null }, now).active) set['happyHour.suppressedUntil'] = scheduleEnd(hh, now);
  await updateConfig(guild.id, { $set: set });
  await apply(guild, await getConfig(guild.id, { fresh: true }), { active: false }, actorId);
}

module.exports = { buildPanel, tick, desired, setSchedule, startManual, stop, names };
