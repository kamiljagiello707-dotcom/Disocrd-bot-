// 🦀 CrabCommunity︲SZUKAM DO GRY (#szukam·do·gry): wybierasz grę, wpisujesz ile osób brakuje, a bot wrzuca ogłoszenie z pingiem tej gry.
// Komplet → bot woła całą ekipę. Po config.lfg.closeH godzinach ogłoszenie zamyka się samo (liczone od daty w bazie).
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sticky = require('../services/sticky.js');
const filtr = require('../services/filtr.js');
const ustawienia = require('../services/ustawienia.js');
const { Lfg } = require('../db/models');

const { e } = ui;
const L = config.lfg;
const TX = config.texts.lfg;
const MIN = 60 * 1000;
const ODP = (tresc, rodzaj = 'ok', rows = []) => ui.notice(tresc, rodzaj, null, rows);
const gra = (klucz) => config.games.find((g) => g.key === klucz);

registry.register('lfg', async () =>
  ui.panel({
    title: TX.title,
    blocks: [ui.zaczepka(TX, 'pad')],
    rows: [ui.select('lf:gra', TX.placeholder, config.games.map((g) => ({ label: g.name, value: g.key, emoji: e(g.icon) })))],
    banner: 'lfg',
  }),
);

function karta(guildId, o) {
  const g = gra(o.game);
  const rola = ids.roleId(guildId, o.game);
  const wolne = o.slots - o.joined.length;
  return ui.panel({
    title: TX.title,
    blocks: [
      [
        ui.quote(ui.fill(TX.card, { user: `<@${o.userId}>`, game: g.name }), e(g.icon)),
        o.text ? `> ${ui.doslownie(o.text)}` : null,
        '',
        ui.row('Brakuje', ui.code(ui.odm(wolne, 'osoba', 'osoby', 'osób')), e('osoby')),
        o.when ? ui.row('Kiedy', ui.code(o.when), e('zegar')) : null,
        o.joined.length ? ui.row('W Ekipie', o.joined.map((x) => `<@${x}>`).join(' '), e('tak')) : null,
      ].filter((x) => x !== null).join('\n'),
    ],
    rows: [ui.buttons(ui.button(`lf:join:${o._id}`, TX.join, e('plus'), 'gray', o.status === 'ended'))],
    ...(rola ? { top: `<@&${rola}>`, mentions: { roles: [rola] } } : {}),
  });
}
async function odswiez(guild, o) {
  const ch = await guild.channels.fetch(o.channelId).catch(() => null);
  const msg = ch && o.messageId && (await ch.messages.fetch(o.messageId).catch(() => null));
  if (msg) await ui.edytuj(msg, karta(guild.id, o)).catch((err) => console.error('⚠️ Szukam do gry:', err.message));
  return { ch, msg };
}

const okienko = (g) =>
  ui.modal(`lf:nowe:${g.key}`, `Szukam Do Gry: ${g.name}`, [
    { id: 'slots', label: 'Ile Osób Brakuje?', placeholder: `od 1 do ${L.maxSlots}`, max: 2 },
    { id: 'when', label: 'Kiedy? (Opcjonalnie)', placeholder: 'np. dziś 20:00', required: false, max: 60 },
    { id: 'text', label: 'Coś Jeszcze? (Opcjonalnie)', placeholder: 'np. ranked, mile widziany mikrofon', required: false, max: 200 },
  ]);
// tekst z okienka idzie na publiczny kanał, więc przechodzi przez tę samą ochronę co czat
const brzydkie = (guildId, tekst) => {
  const O = ustawienia.ochrona(guildId);
  return filtr.everyone(tekst) || filtr.zaproszenia(tekst).length || (O.words && filtr.zakazane(tekst, O.banned)) || (O.links && filtr.linki(tekst).length);
};
async function dodaj(i, g) {
  const slots = Number(ui.wartosc(i, 'slots'));
  const [when, text] = ['when', 'text'].map((k) => ui.clean(ui.wartosc(i, k)));
  if (!Number.isInteger(slots) || slots < 1 || slots > L.maxSlots) return ODP(ui.fill(TX.bad, { max: ui.code(L.maxSlots) }), 'err');
  if (brzydkie(i.guildId, `${when} ${text}`)) return ODP('**Bez** linków, reklam i __brzydkich słów__.', 'err');
  const id = ids.channelId(i.guildId, 'lfg');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return ODP(config.texts.errors.notSetup, 'err');
  const ost = await Lfg.findOne({ guildId: i.guildId, userId: i.user.id }).sort({ createdAt: -1 }).lean();
  const znowu = ost && new Date(ost.createdAt.getTime() + L.cooldownMin * MIN);
  if (znowu > new Date() && !ids.isTeam(i.member)) return ODP(ui.fill(config.texts.errors.cooldown, { when: ui.ts(znowu) }), 'info');
  const o = await Lfg.create({ guildId: i.guildId, channelId: ch.id, userId: i.user.id, game: g.key, text, slots, when, endAt: new Date(Date.now() + L.closeH * 60 * MIN) });
  try {
    o.messageId = (await ch.send(karta(i.guildId, o.toObject()))).id;
    await o.save();
  } catch (err) {
    await Lfg.deleteOne({ _id: o._id });
    throw err;
  }
  sticky.poWiadomosci(ch, 'lfg', 1500);
  return ODP(ui.fill(TX.sent, { channel: `<#${ch.id}>` }));
}

async function dolacz(i, id) {
  if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
  const o = await Lfg.findOne({ _id: id, guildId: i.guildId }).lean();
  if (!o || o.status === 'ended') return i.reply(ODP(TX.closed, 'info'));
  if (o.userId === i.user.id) return i.reply(ODP(TX.own, 'info', [ui.buttons(ui.button(`lf:stop:${id}`, 'Zamknij Ogłoszenie', e('klodka')))]));
  const wypis = await Lfg.findOneAndUpdate({ _id: id, joined: i.user.id, status: { $ne: 'ended' } }, { $pull: { joined: i.user.id }, status: 'open' }, { returnDocument: 'after' }).lean();
  if (wypis) {
    await i.reply(ODP(TX.left, 'info'));
    return odswiez(i.guild, wypis);
  }
  const po = await Lfg.findOneAndUpdate({ _id: id, status: 'open', joined: { $ne: i.user.id }, $expr: { $lt: [{ $size: '$joined' }, '$slots'] } }, { $push: { joined: i.user.id } }, { returnDocument: 'after' }).lean();
  if (!po) return i.reply(ODP(TX.full, 'info'));
  await i.reply(ODP(ui.fill(TX.joined, { user: `<@${po.userId}>` })));
  const komplet = po.joined.length >= po.slots && (await Lfg.findOneAndUpdate({ _id: id, status: 'open' }, { status: 'full' }, { returnDocument: 'after' }).lean());
  const { ch, msg } = await odswiez(i.guild, komplet || po);
  if (!komplet || !ch) return null;
  const users = [po.userId, ...po.joined];
  await ch.send({ ...ui.panel({ title: 'Ekipa Gotowa', blocks: [ui.quote(ui.fill(TX.ready, { users: users.map((x) => `<@${x}>`).join(' '), game: gra(po.game).name }), e('konfetti'))], color: ui.KOLORY.ok, mentions: { users } }), ...(msg ? { reply: { messageReference: msg.id, failIfNotExists: false } } : {}) });
  return sticky.poWiadomosci(ch, 'lfg', 1500);
}
async function zamknij(guild, warunek) {
  const o = await Lfg.findOneAndUpdate({ guildId: guild.id, status: { $ne: 'ended' }, ...warunek }, { status: 'ended' }, { returnDocument: 'after' }).lean();
  if (o) await odswiez(guild, o);
  return o;
}

async function handle(i) {
  const [, akcja, id] = i.customId.split(':');
  if (akcja === 'join') return dolacz(i, id);
  if (akcja === 'gra') {
    if (ids.maRole(i.member, ['blacklisted', 'scammer'])) return i.reply(ODP(config.texts.errors.blacklisted, 'err'));
    const g = gra(i.values[0]);
    if (!g) return null;
    await i.showModal(okienko(g));
    return registry.reset(i, 'lfg');
  }
  if (akcja === 'nowe' && gra(id)) {
    await i.deferReply({ flags: ui.EPH });
    return i.editReply(ui.forReply(await dodaj(i, gra(id))));
  }
  if (akcja === 'stop') {
    await i.deferUpdate();
    await zamknij(i.guild, { _id: id, userId: i.user.id });
    return i.editReply(ui.forEdit(ODP(TX.closed, 'info')));
  }
  return null;
}
async function tick(guild) {
  for (const o of await Lfg.find({ guildId: guild.id, status: { $ne: 'ended' }, endAt: { $lte: new Date() } }, { _id: 1 }).limit(10).lean()) await zamknij(guild, { _id: o._id });
}

module.exports = { name: 'szukam do gry', prefix: 'lf', handle, tick };
