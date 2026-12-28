// 🦀 CrabCommunity︲WYDARZENIA (#wydarzenia): karta z zapisami, przypomnienie na PV przed startem, ping na start i samo zamknięcie po czasie.
// Terminy liczy od daty w MongoDB, więc restart niczego nie gubi. Nowe wydarzenie: /wydarzenie albo Panel Administracji.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const data = require('../services/data.js');
const { naGore } = require('./pings.js');
const { Event } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const W = config.events;
const TX = config.texts.events;
const MIN = 60 * 1000;
const ODP = (tresc, rodzaj = 'ok') => ui.notice(tresc, rodzaj);
const osob = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');
const STAN = { live: 'Trwa Teraz', ended: 'Zakończone', canceled: 'Odwołane' };

function karta(w) {
  const otwarte = w.status === 'open' || w.status === 'live';
  const pelne = w.limit > 0 && w.going.length >= w.limit;
  return ui.panel({
    title: TX.title,
    blocks: [
      [
        ui.sekcja(e('wydarzenie'), ui.doslownie(w.title)),
        w.text ? `> ${ui.doslownie(w.text).replace(/\n+/g, '\n> ')}` : null,
        w.text ? '' : null,
        ui.row('Kiedy', `${ui.ts(w.startAt, 'f')}${w.status === 'open' ? ` (${ui.ts(w.startAt)})` : ''}`, e('kalendarz')),
        w.place ? ui.row('Gdzie', w.place, e('pinezka')) : null,
        w.limit ? ui.row('Miejsca', ui.code(w.limit), e('osoby')) : null,
        STAN[w.status] ? ui.row('Status', ui.code(STAN[w.status]), e(w.status === 'live' ? 'ogien' : 'info')) : null,
      ].filter((x) => x !== null).join('\n'),
    ],
    rows: ui.stack(ui.button(`wy:join:${w._id}`, TX.join, e('tak'), 'gray', !otwarte), ui.button(`wy:ile:${w._id}`, `${w.going.length ? `Na liście: ${osob(w.going.length)}` : 'Nikogo jeszcze na liście'}${pelne ? ' (komplet)' : ''}`, e('osoby'), 'gray', true)),
    banner: 'events',
    ...naGore(w.guildId, 'pingEvents'),
  });
}
const wiadomosc = async (guild, w) => {
  const ch = await guild.channels.fetch(w.channelId).catch(() => null);
  return { ch, msg: ch && w.messageId && (await ch.messages.fetch(w.messageId).catch(() => null)) };
};
async function odswiez(guild, w) {
  const { ch, msg } = await wiadomosc(guild, w);
  if (msg) await ui.edytuj(msg, karta(w)).catch((err) => console.error('⚠️ Wydarzenie:', err.message));
  return ch;
}
const czeka = new Set();
function odswiezZaChwile(guild, id) {
  if (czeka.has(id)) return;
  czeka.add(id);
  setTimeout(async () => {
    czeka.delete(id);
    const w = await Event.findById(id).lean().catch(() => null);
    if (w) await odswiez(guild, w);
  }, 2500).unref?.();
}
// komunikat pod kartą z pingiem wszystkich zapisanych
async function ogloszenie(guild, w, tresc, ikona) {
  const { ch } = await wiadomosc(guild, w);
  if (!ch) return;
  const users = w.going.slice(0, 90);
  await ch.send({ ...ui.panel({ title: TX.title, blocks: [ui.quote(tresc, e(ikona))], top: users.map((x) => `<@${x}>`).join(' ') || undefined, mentions: { users } }), reply: { messageReference: w.messageId, failIfNotExists: false } }).catch((err) => console.error('⚠️ Wydarzenie:', err.message));
}
async function naPV(guild, w, tresc) {
  const url = ids.channelUrl(guild.id, 'events');
  const pv = ui.panel({ title: TX.title, blocks: [ui.quote(tresc, e('dzwonek'))], rows: url ? [ui.buttons(ui.linkButton(url, 'Zobacz Wydarzenie', e('wydarzenie')))] : [] });
  for (const id of w.going) await (await guild.client.users.fetch(id).catch(() => null))?.send(pv).catch(() => {});
}

// → { w } albo { stop: dlaczego nie }
async function start(guild, { title, kiedy, text, place, limit }, byId) {
  const startAt = data.termin(kiedy);
  if (!startAt || startAt <= new Date()) return { stop: TX.badDate };
  if (startAt - Date.now() > W.maxDays * 24 * 60 * MIN) return { stop: `**Wydarzenie** może być najdalej za ${ui.code(ui.odm(W.maxDays, 'dzień', 'dni', 'dni'))}.` };
  const miejsca = limit ? Number(limit) : 0;
  if (!Number.isInteger(miejsca) || miejsca < 0 || miejsca > 1000) return { stop: '**Limit miejsc** wpisz jako __liczbę__.' };
  const id = ids.channelId(guild.id, 'events');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return { stop: config.texts.errors.notSetup };
  const w = await Event.create({ guildId: guild.id, channelId: ch.id, userId: byId, title: ui.tnij(ui.clean(title), 80), text: ui.tnij(text, 600), place: ui.tnij(ui.clean(place), 100), startAt, limit: miejsca });
  try {
    w.messageId = (await ch.send(karta(w.toObject()))).id;
    await w.save();
  } catch (err) {
    await Event.deleteOne({ _id: w._id });
    throw err;
  }
  await log(guild, 'serwer', 'Nowe Wydarzenie', [ui.row('Nazwa', ui.code(w.title), e('wydarzenie')), ui.row('Kiedy', ui.ts(startAt, 'f'), e('kalendarz')), ui.row('Dodaje', `<@${byId}>`, e('osoba'))]);
  return { w };
}

// ───────────── AUTOMAT ─────────────
async function tick(guild) {
  const teraz = Date.now();
  const kto = { guildId: guild.id };
  const doPrzypomnienia = { ...kto, status: 'open', remindedAt: null, startAt: { $lte: new Date(teraz + W.remindMin * MIN), $gt: new Date(teraz) } };
  for (const x of await Event.find(doPrzypomnienia, { _id: 1 }).limit(5).lean()) {
    const w = await Event.findOneAndUpdate({ ...doPrzypomnienia, _id: x._id }, { remindedAt: new Date() }, { returnDocument: 'after' }).lean();
    if (w) await naPV(guild, w, ui.fill(TX.soon, { title: ui.doslownie(w.title), when: ui.ts(w.startAt) }));
  }
  for (const x of await Event.find({ ...kto, status: 'open', startAt: { $lte: new Date(teraz) } }).limit(5).lean()) {
    // bot był wyłączony dłużej niż trwa wydarzenie → tylko je zamyka, bez spóźnionego pingu
    const spoznione = teraz - x.startAt.getTime() > W.liveH * 60 * MIN;
    const w = await Event.findOneAndUpdate({ _id: x._id, status: 'open' }, { status: spoznione ? 'ended' : 'live' }, { returnDocument: 'after' }).lean();
    if (!w) continue;
    await odswiez(guild, w);
    if (!spoznione) await ogloszenie(guild, w, ui.fill(TX.start, { title: ui.doslownie(w.title) }), 'rakieta');
  }
  for (const x of await Event.find({ ...kto, status: 'live', startAt: { $lte: new Date(teraz - W.liveH * 60 * MIN) } }).limit(5).lean()) {
    const w = await Event.findOneAndUpdate({ _id: x._id, status: 'live' }, { status: 'ended' }, { returnDocument: 'after' }).lean();
    if (w) await odswiez(guild, w);
  }
}

async function widok(guild) {
  const lista = await Event.find({ guildId: guild.id, status: { $in: ['open', 'live'] } }).sort({ startAt: 1 }).limit(25).lean();
  return ui.panel({
    title: 'Wydarzenia',
    blocks: [lista.length ? lista.slice(0, 10).map((w) => ui.li(`**${ui.doslownie(w.title)}** - ${ui.ts(w.startAt, 'f')} ${ui.code(osob(w.going.length))}`)).join('\n') : ui.quote('**Nie ma** teraz żadnego __wydarzenia__.', e('info'))],
    rows: [lista.length ? ui.select('wy:cancel', 'Odwołaj Wydarzenie!', lista.map((w) => ({ label: w.title, value: String(w._id) }))) : null, ui.buttons(ui.button('wy:new', 'Nowe Wydarzenie', e('plus')))],
    ephemeral: true,
  });
}
const okienko = () =>
  ui.modal('wy:newM', 'Nowe Wydarzenie', [
    { id: 'title', label: 'Nazwa', placeholder: 'np. Wieczór z Among Us', max: 80 },
    { id: 'kiedy', label: 'Kiedy?', placeholder: 'np. 24.12 20:00', max: 20 },
    { id: 'text', label: 'Opis (Opcjonalnie)', style: 'paragraph', placeholder: 'np. Gramy w 10 osób, potrzebny mikrofon!', required: false, max: 600 },
    { id: 'place', label: 'Gdzie? (Opcjonalnie)', placeholder: 'np. Pogaduchy 1', required: false, max: 100 },
    { id: 'limit', label: 'Ile Miejsc? (Opcjonalnie)', placeholder: 'np. 10 (puste = bez limitu)', required: false, max: 4 },
  ]);

async function zapisz(i, id) {
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  const trwa = { _id: id, guildId: i.guildId, status: { $in: ['open', 'live'] } };
  const wypis = await Event.updateOne({ ...trwa, going: i.user.id }, { $pull: { going: i.user.id } });
  if (wypis.modifiedCount) {
    odswiezZaChwile(i.guild, id);
    return i.reply(ODP(TX.left, 'info'));
  }
  // miejsca pilnuje ten sam zapis, więc na ostatnie nie wejdą dwie osoby
  const zapis = await Event.updateOne({ ...trwa, going: { $ne: i.user.id }, $expr: { $or: [{ $eq: ['$limit', 0] }, { $lt: [{ $size: '$going' }, '$limit'] }] } }, { $push: { going: i.user.id } });
  if (!zapis.modifiedCount) return i.reply(ODP((await Event.exists(trwa)) ? TX.full : TX.ended, 'info'));
  odswiezZaChwile(i.guild, id);
  return i.reply(ODP(TX.joined));
}
async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'join') return zapisz(i, id);
  if (!ids.isMod(i.member)) return i.reply(ODP(config.texts.errors.noMod, 'err'));
  if (akcja === 'new') return i.showModal(okienko());
  if (akcja === 'newM') {
    await i.deferReply({ flags: ui.EPH });
    const w = await start(i.guild, Object.fromEntries(['title', 'kiedy', 'text', 'place', 'limit'].map((k) => [k, ui.wartosc(i, k)])), i.user.id);
    return i.editReply(ui.forReply(w.stop ? ODP(w.stop, 'err') : ODP(ui.fill(TX.sent, { channel: `<#${w.w.channelId}>` }))));
  }
  if (akcja === 'cancel') {
    await i.deferUpdate();
    const w = await Event.findOneAndUpdate({ _id: i.values[0], guildId: i.guildId, status: { $in: ['open', 'live'] } }, { status: 'canceled' }, { returnDocument: 'after' }).lean();
    if (w) {
      await odswiez(i.guild, w);
      if (w.going.length) await ogloszenie(i.guild, w, ui.fill(TX.canceled, { title: ui.doslownie(w.title) }), 'info');
    }
    return i.editReply(ui.forEdit(await widok(i.guild)));
  }
  return null;
}

module.exports = { name: 'wydarzenia', prefix: 'wy', handle, tick, widok, okienko };
