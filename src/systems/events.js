// 🎉 Eventy: tworzenie, edycja, termin, nagroda, start (zapisy), zakończenie (losowanie zwycięzców)
const crypto = require('crypto');
const { Event } = require('../models');
const { nextNumber } = require('../database/counter');
const { embed, line, theme } = require('../utils/embeds');
const { btn, row, select, modal, sendTo } = require('../utils/discord');
const { money, num, ts, clean } = require('../utils/format');
const { parseDateTime, fmtDate } = require('../utils/time');
const { UserError } = require('../utils/reply');
const { audit } = require('../utils/audit');
const { baseCurrency } = require('../config/bot');

const STATUS = { planned: '🗓️ Zaplanowany', active: '🟢 Trwa', ended: '🏁 Zakończony', cancelled: '❌ Anulowany' };
const refreshPanels = (guild) =>
  require('./panels')
    .refresh(guild, 'event', 'kalendarz')
    .catch(() => {});

async function buildPanel(guild, cfg) {
  const list = await Event.find({ guildId: guild.id, status: { $in: ['planned', 'active'] } }).sort({ startsAt: 1 }).limit(10).lean();
  return {
    embeds: [
      embed(cfg, {
        emoji: '🎉',
        section: 'EVENTY',
        color: theme.colors.info,
        banner: true,
        description: list.length ? 'Aktualne i nadchodzące wydarzenia. Kliknij **Dołącz** pod ogłoszeniem eventu!' : 'Obecnie nie ma zaplanowanych eventów. Zaglądaj tu częściej! ❄️',
        fields: list.map((e) => ({
          name: `${STATUS[e.status]} ︲ ${num(e.number)} ${e.name}`,
          value: [
            `> 📅 ${ts(e.startsAt)} → ${ts(e.endsAt)}`,
            e.prize ? `> 🎁 **Nagroda:** \`${e.prize}\`${e.winnersCount > 1 ? ` ︲ 🏆 zwycięzców: \`${e.winnersCount}\`` : ''}` : null,
            e.status === 'active' ? `> 👥 Uczestników: \`${e.participants.length}\`${e.messageId ? ` ︲ [dołącz](https://discord.com/channels/${guild.id}/${e.channelId}/${e.messageId})` : ''}` : null,
          ]
            .filter(Boolean)
            .join('\n'),
        })),
      }),
    ],
    components: [row(btn('evt:create', 'Utwórz event', '➕', 'success'), btn('evt:manage', 'Zarządzaj', '⚙️', 'secondary'))],
  };
}

function eventModal(e = null, extra = {}) {
  const id = e ? `evt:editform:${e._id}` : `evt:createform:${extra.winners ?? 1}:${extra.prizeAmount ?? 0}`;
  return modal(id, e ? `Edytuj event ${num(e.number)}` : 'Utwórz event', [
    { id: 'name', label: 'Nazwa', max: 80, value: e?.name },
    { id: 'description', label: 'Opis', style: 'paragraph', max: 1000, required: false, value: e?.description },
    { id: 'prize', label: 'Nagroda', max: 100, required: false, value: e?.prize, placeholder: 'np. 50 PLN / ranga VIP' },
    { id: 'start', label: 'Start (DD.MM.RRRR GG:MM)', max: 16, value: e ? fmtDate(e.startsAt).replace(',', '') : '', placeholder: 'np. 24.12.2026 18:00' },
    { id: 'end', label: 'Koniec (DD.MM.RRRR GG:MM)', max: 16, value: e ? fmtDate(e.endsAt).replace(',', '') : '', placeholder: 'np. 26.12.2026 20:00' },
  ]);
}

function parseTimes(startRaw, endRaw) {
  const startsAt = parseDateTime(startRaw);
  const endsAt = parseDateTime(endRaw);
  if (!startsAt) throw new UserError('Niepoprawna data startu. Użyj formatu `24.12.2026 18:00`.');
  if (!endsAt) throw new UserError('Niepoprawna data końca. Użyj formatu `26.12.2026 20:00`.');
  if (endsAt <= startsAt) throw new UserError('Koniec eventu musi być po starcie.');
  return { startsAt, endsAt };
}

async function create(guild, cfg, input, actorId) {
  const { startsAt, endsAt } = parseTimes(input.start, input.end);
  const number = await nextNumber(guild.id, 'event');
  const e = await Event.create({
    guildId: guild.id,
    number,
    name: clean(input.name).slice(0, 80),
    description: clean(input.description).slice(0, 1000),
    prize: clean(input.prize).slice(0, 100),
    prizeAmount: input.prizeAmount || 0,
    winnersCount: input.winners ?? 1,
    startsAt,
    endsAt,
    createdBy: actorId,
  });
  await audit(guild, actorId, `Utworzono event ${num(number)}`, `${e.name} (${fmtDate(startsAt)} – ${fmtDate(endsAt)})`);
  await refreshPanels(guild);
  if (startsAt <= new Date()) await start(guild, cfg, e._id, actorId);
  return e;
}

async function edit(guild, cfg, id, input, actorId) {
  const { startsAt, endsAt } = parseTimes(input.start, input.end);
  const e = await Event.findOneAndUpdate(
    { _id: id, guildId: guild.id, status: { $in: ['planned', 'active'] } },
    { $set: { name: clean(input.name).slice(0, 80), description: clean(input.description).slice(0, 1000), prize: clean(input.prize).slice(0, 100), startsAt, endsAt } },
    { returnDocument: 'after' },
  );
  if (!e) throw new UserError('Można edytować tylko zaplanowane lub trwające eventy.');
  await updateAnnouncement(guild, cfg, e);
  await audit(guild, actorId, `Edytowano event ${num(e.number)}`, e.name);
  await refreshPanels(guild);
  return e;
}

function announcement(cfg, e) {
  const ended = e.status === 'ended';
  return {
    embeds: [
      embed(cfg, {
        emoji: '🎉',
        section: `${ended ? 'KONIEC EVENTU' : 'EVENT'} ︲ ${e.name}`,
        color: ended ? theme.colors.neutral : theme.colors.info,
        description: e.description || null,
        lines: [
          e.prize ? line('🎁', 'Nagroda', e.prize) : null,
          e.prizeAmount ? line('💰', 'Wartość nagrody', money(e.prizeAmount, baseCurrency)) : null,
          line('🏆', 'Zwycięzców', e.winnersCount),
          line('⏳', ended ? 'Zakończył się' : 'Koniec', ts(e.endsAt, ended ? 'f' : 'R'), { code: false }),
          line('👥', 'Uczestników', e.participants.length),
          ended ? line('🥇', 'Zwycięzcy', e.winners.length ? e.winners.map((w) => `<@${w}>`).join(', ') : 'Brak uczestników', { code: !e.winners.length }) : null,
        ],
      }),
    ],
    components: ended ? [] : [row(btn(`evt:join:${e._id}`, 'Dołącz', '🎉', 'success'), btn(`evt:leave:${e._id}`, 'Wypisz się', '🚪', 'secondary'))],
  };
}

async function updateAnnouncement(guild, cfg, e) {
  const ch = e.channelId && guild.channels.cache.get(e.channelId);
  const msg = ch && e.messageId && (await ch.messages.fetch(e.messageId).catch(() => null));
  await msg?.edit(announcement(cfg, e)).catch(() => {});
}

async function start(guild, cfg, id, actorId = 'system') {
  const e = await Event.findOneAndUpdate({ _id: id, guildId: guild.id, status: 'planned' }, { $set: { status: 'active' } }, { returnDocument: 'after' });
  if (!e) throw new UserError('Ten event już trwa albo się zakończył.');
  const msg = await sendTo(guild, cfg, 'eventMain', announcement(cfg, e));
  if (msg) await Event.updateOne({ _id: e._id }, { $set: { channelId: msg.channelId, messageId: msg.id } });
  await audit(guild, actorId, `Start eventu ${num(e.number)}`, e.name);
  await refreshPanels(guild);
  return e;
}

async function join(guild, cfg, id, userId, joinIt = true) {
  const e = await Event.findOneAndUpdate(
    { _id: id, guildId: guild.id, status: 'active', participants: joinIt ? { $ne: userId } : userId },
    joinIt ? { $addToSet: { participants: userId } } : { $pull: { participants: userId } },
    { returnDocument: 'after' },
  );
  if (!e) {
    const cur = await load(id, guild.id);
    if (cur.status !== 'active') throw new UserError(cur.status === 'planned' ? 'Ten event jeszcze się nie rozpoczął.' : 'Ten event już się zakończył.');
    throw new UserError(joinIt ? 'Już bierzesz udział w tym evencie! 🎉' : 'Nie bierzesz udziału w tym evencie.');
  }
  await updateAnnouncement(guild, cfg, e);
  return e;
}

/** Kończy event i losuje zwycięzców (kryptograficznie). Nagroda pieniężna → wypłaty do zatwierdzenia. */
async function end(guild, cfg, id, actorId = 'system') {
  const current = await Event.findOne({ _id: id, guildId: guild.id, status: 'active' }).lean();
  if (!current) throw new UserError('Ten event nie trwa.');
  const pool = [...current.participants];
  const winners = [];
  while (pool.length && winners.length < current.winnersCount) winners.push(pool.splice(crypto.randomInt(pool.length), 1)[0]);
  const e = await Event.findOneAndUpdate({ _id: id, status: 'active' }, { $set: { status: 'ended', winners, endsAt: new Date() } }, { returnDocument: 'after' });
  if (!e) throw new UserError('Ten event został już zakończony.');
  await updateAnnouncement(guild, cfg, e);
  await sendTo(guild, cfg, 'eventMain', {
    embeds: [
      embed(cfg, {
        emoji: '🏁',
        section: `WYNIKI ︲ ${e.name}`,
        color: theme.colors.gold,
        description: winners.length ? `Gratulacje dla zwycięzców! 🎉\n${winners.map((w, i) => `> ${['🥇', '🥈', '🥉'][i] || '🏅'} <@${w}>`).join('\n')}` : 'Nikt nie dołączył do eventu. ❄️',
        lines: [e.prize ? line('🎁', 'Nagroda', e.prize) : null],
      }),
    ],
    allowedMentions: { users: winners },
  });
  if (e.prizeAmount > 0) {
    const payouts = require('./payouts');
    for (const w of winners) {
      await payouts.create(guild, cfg, { userId: w, amount: e.prizeAmount, reason: `Nagroda: ${e.name}`, source: 'event', sourceRef: `event:${e._id}`, createdBy: 'system' });
    }
  }
  await audit(guild, actorId, `Koniec eventu ${num(e.number)}`, `Zwycięzcy: ${winners.map((w) => `<@${w}>`).join(', ') || 'brak'}`);
  await refreshPanels(guild);
  return e;
}

async function cancel(guild, cfg, id, actorId) {
  const e = await Event.findOneAndUpdate({ _id: id, guildId: guild.id, status: { $in: ['planned', 'active'] } }, { $set: { status: 'cancelled' } }, { returnDocument: 'after' });
  if (!e) throw new UserError('Nie można anulować tego eventu.');
  const ch = e.channelId && guild.channels.cache.get(e.channelId);
  const msg = ch && e.messageId && (await ch.messages.fetch(e.messageId).catch(() => null));
  await msg?.edit({ components: [], embeds: [embed(cfg, { emoji: '❌', section: `EVENT ANULOWANY ︲ ${e.name}`, color: theme.colors.danger })] }).catch(() => {});
  await audit(guild, actorId, `Anulowano event ${num(e.number)}`, e.name, { color: theme.colors.danger });
  await refreshPanels(guild);
  return e;
}

function manageView(cfg, e) {
  const id = e._id.toString();
  return {
    embeds: [
      embed(cfg, {
        emoji: '⚙️',
        section: `ZARZĄDZANIE ${num(e.number)}`,
        lines: [
          line('🏷️', 'Nazwa', e.name),
          line('📊', 'Status', STATUS[e.status]),
          line('📅', 'Termin', `${ts(e.startsAt)} → ${ts(e.endsAt)}`, { code: false }),
          line('🎁', 'Nagroda', e.prize || null),
          line('👥', 'Uczestników', e.participants.length),
        ],
      }),
    ],
    components: [
      row(
        btn(`evt:edit:${id}`, 'Edytuj / termin / nagroda', '✏️', 'primary', !['planned', 'active'].includes(e.status)),
        btn(`evt:start:${id}`, 'Uruchom teraz', '▶️', 'success', e.status !== 'planned'),
        btn(`evt:end:${id}`, 'Zakończ i losuj', '🏁', 'secondary', e.status !== 'active'),
        btn(`evt:cancel:${id}`, 'Anuluj', '❌', 'danger', !['planned', 'active'].includes(e.status)),
      ),
    ],
  };
}

async function pickerView(guild, cfg) {
  const list = await Event.find({ guildId: guild.id, status: { $in: ['planned', 'active'] } }).sort({ startsAt: 1 }).limit(25).lean();
  if (!list.length) return { embeds: [embed(cfg, { emoji: '⚙️', section: 'ZARZĄDZANIE EVENTAMI', description: 'Brak zaplanowanych i trwających eventów. Utwórz nowy przyciskiem **Utwórz event**.' })] };
  return {
    embeds: [embed(cfg, { emoji: '⚙️', section: 'ZARZĄDZANIE EVENTAMI', description: 'Wybierz event z listy:' })],
    components: [row(select('evt:pick', '🎉 Wybierz event', list.map((e) => ({ label: `${num(e.number)} ${e.name}`, value: e._id.toString(), description: STATUS[e.status] }))))],
  };
}

/** Automatyczny start i koniec eventów (wywoływane co 30 s). */
async function tick(guild, cfg, now = new Date()) {
  const toStart = await Event.find({ guildId: guild.id, status: 'planned', startsAt: { $lte: now } }).select('_id').lean();
  for (const e of toStart) await start(guild, cfg, e._id).catch(() => {});
  const toEnd = await Event.find({ guildId: guild.id, status: 'active', endsAt: { $lte: now } }).select('_id').lean();
  for (const e of toEnd) await end(guild, cfg, e._id).catch(() => {});
}

async function load(id, guildId) {
  if (!/^[a-f0-9]{24}$/.test(id || '')) throw new UserError('Nieprawidłowy event.');
  const e = await Event.findOne({ _id: id, guildId }).lean();
  if (!e) throw new UserError('Nie znaleziono eventu.');
  return e;
}

module.exports = { STATUS, buildPanel, eventModal, create, edit, start, join, end, cancel, manageView, pickerView, tick, load };
