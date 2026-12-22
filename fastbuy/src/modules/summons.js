// 💧 FastBuy™︲WEZWANIA: obsługa wzywa osobę na ticket (Ticket Settings → Summon A Person albo /summon) i daje jej termin.
// Ping w tickecie + PV z przyciskiem „Go To Ticket” + karta na #summons. Osoba napisze w tickecie → wezwanie samo znika,
// minie termin → obsługa dostaje znać. Wszystko liczone od dat w bazie, więc działa po restarcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const klodka = require('../services/klodka.js');
const { Summons, Ticket } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const S = config.summons;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul = 'Summons') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : tytul);
const link = (s) => `https://discord.com/channels/${s.guildId}/${s.channelId}`;
const doTicketu = (s) => ui.linkButton(link(s), 'Go To Ticket', e('ticket'));
// kto ma aktywne wezwanie: `${channelId}:${userId}` (żeby nie pytać bazy przy każdej wiadomości)
const czekaja = new Set();
const klucz = (s) => `${s.channelId}:${s.userId}`;

// ───────────── PANEL „SUMMONS” ─────────────
registry.register('summons', async () => {
  const tx = config.texts.summons;
  return ui.panel({ title: tx.title, blocks: [ui.zaczepka(tx, 'whistle')], rows: [ui.buttons(ui.button('sm:mine', tx.button, e('whistle')))], banner: 'summons', footer: 'Summons' });
});

// ───────────── WYGLĄD ─────────────
const STAN = {
  waiting: (s) => [ui.zaczepka({ body: `<@${s.userId}>, please **reply** in this __ticket__.` }, 'whistle', ui.row('Deadline', ui.ts(s.deadline)), s.reason ? ui.row('Reason', ui.code(s.reason)) : null)],
  answered: (s) => [ui.quote(`<@${s.userId}> has **responded** to the __summons__.`, e('ok'))],
  missed: (s) => [ui.quote(`<@${s.userId}> did **not respond** to the __summons__ in time.`, e('time'))],
  cancelled: (s) => [ui.quote(`The summons for <@${s.userId}> has been **cancelled**.`, e('no'))],
};
const wTickecie = (s, opcje = {}) =>
  ui.info(STAN[s.status](s), { title: 'Summons', footer: 'Summons', rows: s.status === 'waiting' ? [ui.buttons(ui.button(`sm:cancel:${s.code}`, 'Cancel Summons', e('no')))] : [], ...opcje });
const naTablicy = (s) =>
  ui.info([ui.zaczepka({ body: `<@${s.userId}>, our team is **waiting** for your __reply__.` }, 'whistle', ui.row('Summoned By', `<@${s.byId}>`), ui.row('Deadline', ui.ts(s.deadline)))], {
    title: 'Summons',
    footer: 'Summons',
    rows: [ui.buttons(doTicketu(s))],
    top: `<@${s.userId}>`,
    mentions: { users: [s.userId] },
  });
const kartaPv = (s, tresc) =>
  ui.panel({
    title: 'Summons',
    small: true,
    blocks: [ui.zaczepka({ body: tresc, cta: '**Click** the button __**below**__ and **reply** in your ticket.' }, 'whistle', ui.row('Deadline', ui.ts(s.deadline)), s.reason ? ui.row('Reason', ui.code(s.reason)) : null)],
    rows: [ui.buttons(doTicketu(s))],
    banner: 'summons',
    footer: 'Summons',
  });

const kanal = (guild, id) => (id ? guild.channels.fetch(id).catch(() => null) : null);
async function zdejmijZTablicy(guild, s) {
  if (!s.boardId) return;
  const ch = await kanal(guild, ids.channelId(guild.id, 'summons'));
  const msg = ch && (await ch.messages.fetch(s.boardId).catch(() => null));
  if (msg) await msg.delete().catch(() => {});
}
// koniec wezwania (odpisał / minął termin / anulowane) → true, gdy to my je zakończyliśmy
async function zakoncz(guild, s, status, byId = null) {
  const r = await Summons.updateOne({ _id: s._id, status: 'waiting' }, { status });
  if (!r.modifiedCount) return false;
  czekaja.delete(klucz(s));
  s.status = status;
  await zdejmijZTablicy(guild, s);
  const ch = await kanal(guild, s.channelId);
  const msg = ch && s.messageId && (await ch.messages.fetch(s.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(wTickecie(s))).catch(() => {});
  await log(guild, 'tickety', `Summons ${{ answered: 'Answered', missed: 'Missed', cancelled: 'Cancelled' }[status]}`, [ui.row('Person', `<@${s.userId}>`), ui.row('Summoned By', `<@${s.byId}>`), byId ? ui.row('Cancelled By', `<@${byId}>`) : null, ui.row('Ticket ID', ui.code(s.ticketCode))]);
  return true;
}

// ───────────── WEZWIJ ─────────────
// okienko z Ticket Settings (t = ticket z tego kanału)
const pokazOkienko = (i, t) =>
  i.showModal(
    ui.modal('sm:form', 'Summon A Person', [
      { id: 'user', label: 'Person', type: 'user', maxValues: 1, value: t.userId },
      { id: 'hours', label: 'Deadline', type: 'select', options: S.hours.map((h) => ({ label: ui.odm(h, 'hour'), value: h, default: h === S.defaultH })) },
      { id: 'reason', label: 'Reason (Optional)', placeholder: 'e.g. Please provide proof of payment', required: false, max: 300 },
    ]),
  );

async function wezwij(i, { userId, hours = S.defaultH, reason = '' }) {
  const tickets = require('./tickets.js');
  const t = await Ticket.findOne({ channelId: i.channelId, status: 'open' });
  if (!t) return i.reply(ODP('A summons can only be issued in an **open ticket**.', 'err'));
  if (!tickets.obsluga(i.member, t)) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (tickets.cudzy(i.member, t)) return i.reply(ODP(`This ticket is **handled** by <@${t.claimedBy}>.`, 'err'));
  const member = userId && (await i.guild.members.fetch(userId).catch(() => null));
  if (!member) return i.reply(ODP('This person **is not** on the __server__.', 'err'));
  if (member.user.bot || userId === i.user.id) return i.reply(ODP('You **cannot** summon this __person__.', 'err'));
  const trwa = await Summons.findOne({ guildId: i.guildId, channelId: t.channelId, userId, status: 'waiting' }).lean();
  if (trwa) return i.reply(ODP(`<@${userId}> is **already summoned**. The deadline is ${ui.ts(trwa.deadline)}.`, 'err'));
  await i.deferReply({ flags: ui.EPH });
  // ktoś spoza ticketu → dostaje do niego dostęp, inaczej nie miałby jak odpisać
  if (userId !== t.userId && !t.members.includes(userId) && !tickets.obsluga(member, t)) {
    t.members.push(userId);
    await t.save();
    await klodka.zastosuj(i.guild, i.channel, t, tickets.typ(t.type).chEmoji);
  }
  const s = await Summons.create({ guildId: i.guildId, code: ui.losowyKod(6).toUpperCase(), ticketCode: t.code, channelId: t.channelId, userId, byId: i.user.id, reason: ui.clean(reason).slice(0, 300), deadline: new Date(Date.now() + hours * H) });
  czekaja.add(klucz(s));
  const msg = await i.channel.send(wTickecie(s, { top: `<@${userId}>`, mentions: { users: [userId] } }));
  s.messageId = msg.id;
  const tablica = S.board && (await kanal(i.guild, ids.channelId(i.guildId, 'summons')));
  const karta = tablica && (await tablica.send(naTablicy(s)).catch(() => null));
  if (karta) {
    s.boardId = karta.id;
    await sticky.przyklej(tablica, 'summons').catch(() => {}); // panel wraca na sam dół
  }
  await s.save();
  const pv = await member.send(kartaPv(s, `**You have been summoned** by the team of ${ui.marka()}.`)).catch(() => null);
  await log(i.guild, 'tickety', 'Person Summoned', [ui.row('Person', `<@${userId}>`), ui.row('Summoned By', `<@${i.user.id}>`), ui.row('Deadline', ui.ts(s.deadline, 'f')), s.reason ? ui.row('Reason', ui.code(s.reason)) : null, ui.row('Direct Message', ui.code(pv ? 'Delivered' : 'Blocked')), ui.row('Ticket ID', ui.code(t.code))], { user: member.user });
  return i.editReply(ui.forEdit(ODP(`**Summons sent** to <@${userId}>.${pv ? '' : ' Their __direct messages__ are blocked.'}`)));
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, a1] = i.customId.split(':');
  if (akcja === 'mine') {
    const moje = await Summons.find({ guildId: i.guildId, userId: i.user.id, status: 'waiting' }).sort({ deadline: 1 }).limit(5).lean();
    if (!moje.length) return i.reply(ODP('You have **no active** summons.', 'info', 'My Summons'));
    return i.reply(
      ui.panel({
        title: 'My Summons',
        blocks: [ui.zaczepka({ body: `**Our team** is waiting for your __reply__.`, cta: '**Click** the button __**below**__ to open your **ticket**.' }, 'whistle', ...moje.map((s) => ui.li(`<#${s.channelId}> ${ui.ts(s.deadline)}`)))],
        rows: [ui.buttons(...moje.map((s, n) => ui.linkButton(link(s), moje.length > 1 ? `Go To Ticket ${n + 1}` : 'Go To Ticket', e('ticket'))))],
        ephemeral: true,
        footer: 'Summons',
      }),
    );
  }
  if (akcja === 'form') return wezwij(i, { userId: ui.osoby(i, 'user')[0], hours: Number(ui.wartosc(i, 'hours')) || S.defaultH, reason: ui.wartosc(i, 'reason') });
  if (akcja === 'cancel') {
    const s = await Summons.findOne({ guildId: i.guildId, code: a1 });
    const t = s && (await Ticket.findOne({ channelId: s.channelId, status: 'open' }));
    const tickets = require('./tickets.js');
    if (!t || !tickets.obsluga(i.member, t) || i.user.id === s.userId) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
    await i.deferUpdate();
    return zakoncz(i.guild, s, 'cancelled', i.user.id);
  }
  return null;
}

// ───────────── AUTOMATY ─────────────
// osoba napisała w tickecie → wezwanie znika, a wzywający dostaje ping
async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot || !czekaja.has(`${msg.channelId}:${msg.author.id}`)) return;
  const s = await Summons.findOne({ channelId: msg.channelId, userId: msg.author.id, status: 'waiting' });
  if (!s) return czekaja.delete(`${msg.channelId}:${msg.author.id}`);
  if (await zakoncz(msg.guild, s, 'answered')) {
    const ping = await msg.channel.send({ content: `<@${s.byId}>`, allowedMentions: { users: [s.byId] } }).catch(() => null);
    if (ping) setTimeout(() => ping.delete().catch(() => {}), 5000).unref?.();
  }
}
// zamknięty ticket → jego wezwania znikają
async function anulujTicketu(guild, t) {
  for (const s of await Summons.find({ guildId: guild.id, channelId: t.channelId, status: 'waiting' })) await zakoncz(guild, s, 'cancelled');
}
async function tick(guild) {
  const teraz = Date.now();
  for (const s of await Summons.find({ guildId: guild.id, status: 'waiting', deadline: { $lte: new Date(teraz + S.remindBeforeMin * MIN) } })) {
    try {
      if (s.deadline.getTime() > teraz) {
        if (s.reminded || s.deadline - s.createdAt < 6 * H) continue;
        await Summons.updateOne({ _id: s._id }, { reminded: true });
        const user = await guild.client.users.fetch(s.userId).catch(() => null);
        if (user) await user.send(kartaPv(s, `**Reminder:** the team of ${ui.marka()} is still waiting for your __reply__.`)).catch(() => {});
        continue;
      }
      if (!(await zakoncz(guild, s, 'missed'))) continue;
      const ch = await kanal(guild, s.channelId);
      if (ch) await ch.send(ui.info(STAN.missed(s), { title: 'Summons', footer: 'Summons', top: `<@${s.byId}>`, mentions: { users: [s.byId] } })).catch(() => {});
    } catch (err) {
      console.error(`⚠️ Wezwanie ${s.code}:`, err.message);
    }
  }
}
async function onReady() {
  for (const s of await Summons.find({ status: 'waiting' }, { channelId: 1, userId: 1 }).lean()) czekaja.add(klucz(s));
}

module.exports = { name: 'wezwania', prefix: 'sm', handle, tick, onReady, events: { messageCreate }, pokazOkienko, wezwij, anulujTicketu };
