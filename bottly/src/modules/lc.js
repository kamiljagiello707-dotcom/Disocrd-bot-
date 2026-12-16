// Legit Checki: +rep wg wzoru → karta LC z numerem, licznik w nazwie kanału, auto zamknięcie ticketu,
// Auto LC po X h od realizacji, panel „Dzienne LC”.
const config = require('../config');
const ui = require('../style/ui');
const symbols = require('../style/symbols');
const ids = require('../ids');
const registry = require('../panels/registry');
const sticky = require('../services/sticky');
const liczniki = require('../services/liczniki');
const { log } = require('../logs');
const { kwota: parsujKwote, cooldown, poczatekDnia, dzienTekst } = require('../util');
const { LegitCheck, Ticket, Order, next } = require('../db/models');

const C = config.lc;
const T = config.teksty;
const STREFA = config.marka.strefa;
const cooldowny = new Map();
const ostatniDzien = new Map();

const nrLc = (n) => `#${String(n).padStart(4, '0')}`;

function przykladowySprzedawca(guild) {
  const S = ids.rola(guild, 'obsluga');
  const m = S?.members.find((x) => !x.user.bot);
  return (m?.displayName || config.marka.nazwa.replace('™', '')).replace(/\s+/g, '');
}

// ─── Panele ─────────────────────────────────────────────────
registry.register('lc', {
  kanal: 'lc',
  build: async (guild) =>
    ui.panel({
      title: 'Legit Checki',
      blocks: [
        ui.quote(T.lc.zaczepka, 'rep'),
        ui.row('Wzór', ui.code('+rep @Sprzedawca Co kupiłeś Kwota'), 'regulamin'),
        ui.row('Przykład', ui.code(`+rep @${przykladowySprzedawca(guild)} Bot Ticketów 49.99 PLN`)),
        ui.cta(T.lc.cta),
      ],
      banner: 'legit-checki',
      footer: 'Legit Checki',
    }),
});

async function statyDnia(guild) {
  const od = poczatekDnia(STREFA);
  const dzis = await LegitCheck.countDocuments({ guildId: guild.id, createdAt: { $gte: od } });
  const [top] = await LegitCheck.aggregate([
    { $match: { guildId: guild.id, createdAt: { $gte: od }, sprzedawcaId: { $ne: null } } },
    { $group: { _id: '$sprzedawcaId', ile: { $sum: 1 } } },
    { $sort: { ile: -1 } },
    { $limit: 1 },
  ]);
  const [rekord] = await LegitCheck.aggregate([
    { $match: { guildId: guild.id } },
    { $group: { _id: { $dateToString: { format: '%d.%m.%Y', date: '$createdAt', timezone: STREFA } }, ile: { $sum: 1 } } },
    { $sort: { ile: -1, _id: -1 } },
    { $limit: 1 },
  ]);
  return { dzis, top, rekord };
}

registry.register('statystyki', {
  kanal: 'statystyki',
  build: async (guild) => {
    const { dzis, top, rekord } = await statyDnia(guild);
    const lc = ids.kanalId(guild, 'lc');
    return ui.panel({
      title: 'Dzienne LC',
      blocks: [
        ui.quote(T.statystyki.zaczepka, 'ogien'),
        ui.row('Dzisiaj', ui.code(`${dzis} LC`), 'kalendarz'),
        ui.row('Top Sprzedawca', top ? `<@${top._id}> ${ui.code(`${top.ile} LC`)}` : ui.code('Jeszcze nikt'), 'korona'),
        ui.row('Rekord', rekord ? ui.code(`${rekord.ile} LC • ${rekord._id}`) : ui.code('0 LC'), 'topka'),
        ui.cta(lc ? `**Wystaw** swojego **+rep** na <#${lc}>!` : T.statystyki.cta),
      ],
      banner: 'statystyki',
      footer: 'Dzienne LC',
    });
  },
});

// ─── Karta LC ───────────────────────────────────────────────
function kartaLc({ num, klient, sprzedawcaId, produkt, kwota, auto, avatar }) {
  const linie = [
    auto
      ? ui.quote(`**Zrealizowane** zamówienie dla <@${klient}>!`, 'gotowe')
      : ui.quote(`**+rep** dla <@${sprzedawcaId}> od <@${klient}>`, 'rep'),
    ...(auto && sprzedawcaId ? [ui.row('Sprzedawca', `<@${sprzedawcaId}>`)] : []),
    ui.row('Zakup', ui.code(produkt)),
    ...(kwota ? [ui.row('Kwota', ui.code(ui.zl(kwota)))] : []),
    ...(auto ? [ui.row('Typ', ui.code('Auto LC'))] : []),
    ui.row('Kiedy', ui.ts(Date.now(), 'R')),
  ].join('\n');
  return ui.panel({
    title: `Legit Check ${nrLc(num)}`,
    small: true,
    emoji: '✅',
    blocks: [avatar ? { text: linie, thumbnail: avatar } : linie],
    footer: 'Legit Checki',
  });
}

async function zapiszLc(guild, kanal, dane) {
  const num = await next(guild.id, 'lc');
  const user = await guild.client.users.fetch(dane.klient).catch(() => null);
  const msg = await kanal.send(kartaLc({ ...dane, num, avatar: user?.displayAvatarURL({ size: 256 }) }));
  await LegitCheck.create({
    guildId: guild.id,
    num,
    userId: dane.klient,
    sprzedawcaId: dane.sprzedawcaId || null,
    tresc: dane.produkt,
    kwota: dane.kwota || null,
    auto: !!dane.auto,
    ticketNum: dane.ticketNum || null,
    channelId: kanal.id,
    messageId: msg.id,
  });
  const ile = await LegitCheck.countDocuments({ guildId: guild.id });
  const def = config.kanaly.lc;
  if (def.licznik) liczniki.ustaw(kanal, symbols.kanal(def.nazwa, def.emoji, ile));
  sticky.bump(guild, 'lc');
  registry.refreshSoon(guild, 'statystyki');
  await log(guild, 'lc', dane.auto ? 'Auto LC' : 'Nowy Legit Check', [
    ['Numer', ui.code(nrLc(num))],
    ['Klient', `<@${dane.klient}>`],
    ['Sprzedawca', dane.sprzedawcaId ? `<@${dane.sprzedawcaId}>` : ui.code('-')],
    ['Zakup', ui.code(dane.produkt)],
    ['Kwota', ui.code(dane.kwota ? ui.zl(dane.kwota) : '-')],
  ]);
  return num;
}

// ─── +rep na kanale ─────────────────────────────────────────
async function podpowiedz(msg, tresc) {
  await msg.delete().catch(() => {});
  const p = await msg.channel
    .send(ui.info([ui.quote(tresc, 'err')], { top: `${msg.author}`, mentions: { users: [msg.author.id] }, color: config.marka.kolorErr }))
    .catch(() => null);
  if (p) setTimeout(() => p.delete().catch(() => {}), 12000);
}

async function messageCreate(msg) {
  if (!msg.guild || msg.author.bot || msg.channelId !== ids.kanalId(msg.guild, 'lc')) return;
  const guild = msg.guild;
  const tekst = msg.content.trim();
  const staff = ids.czyObsluga(msg.member);
  const wzor = `+rep @${przykladowySprzedawca(guild)} Bot Ticketów 49.99 PLN`;

  if (!/^\+rep\b/i.test(tekst)) {
    if (staff) return sticky.bump(guild, 'lc'); // obsługa może pisać normalnie
    return podpowiedz(msg, `**Zły wzór!** Napisz np. ${ui.code(wzor)}`);
  }
  const sprzedawca = msg.mentions.members?.find((m) => m.id !== msg.author.id && ids.czyObsluga(m));
  if (!sprzedawca) return podpowiedz(msg, `**Oznacz sprzedawcę!** Np. ${ui.code(wzor)}`);

  const reszta = tekst.replace(/^\+rep\s*/i, '').replace(/<@!?\d+>/g, '').trim();
  const kw = reszta.match(/(\d+(?:[.,]\d{1,2})?)\s*(zł|zl|pln)\b/i);
  const kwota = kw ? parsujKwote(kw[1]) : null;
  const produkt = (kw ? reszta.replace(kw[0], '') : reszta).replace(/\s{2,}/g, ' ').trim().slice(0, 120);
  if (produkt.length < 2) return podpowiedz(msg, `**Napisz, co kupiłeś!** Np. ${ui.code(wzor)}`);

  if (C.wymagajRoliKlient && !staff) {
    const klient = ids.rolaId(guild, 'klient');
    const ma = (klient && msg.member.roles.cache.has(klient)) || (await Order.exists({ guildId: guild.id, userId: msg.author.id }));
    if (!ma) return podpowiedz(msg, '**Najpierw kup** coś __u nas__!');
  }
  const kiedy = cooldown(cooldowny, `${guild.id}:${msg.author.id}`, C.cooldownS * 1000);
  if (kiedy) return podpowiedz(msg, T.odp.wolniej(ui.ts(kiedy)));

  await msg.delete().catch(() => {});
  const num = await zapiszLc(guild, msg.channel, { klient: msg.author.id, sprzedawcaId: sprzedawca.id, produkt, kwota });

  // Klient ma zrealizowany ticket → zamykamy go sam
  const t = await Ticket.findOneAndUpdate(
    { guildId: guild.id, ownerId: msg.author.id, status: 'otwarty', etap: 'zrealizowane', lcNum: null },
    { $set: { lcNum: num, zamknijPo: new Date(Date.now() + C.zamknijTicketPoS * 1000), zamknijPowod: `Wystawiono +rep ${nrLc(num)}` } },
    { new: true },
  );
  if (t) {
    const tickety = require('./tickety');
    await tickety.infoWTickecie(guild, t, [ui.quote(`**Dzięki** za **+rep**! Ticket __zamknie się__ ${ui.ts(t.zamknijPo)}.`, 'serce')]);
    setTimeout(() => {
      Ticket.findById(t._id)
        .then((x) => x?.status === 'otwarty' && tickety.zamknij(guild, x, { powod: x.zamknijPowod }))
        .catch(() => {});
    }, C.zamknijTicketPoS * 1000);
  }
}

// ─── Co minutę ──────────────────────────────────────────────
async function tick(guild) {
  // nowy dzień → odśwież „Dzienne LC”
  const dzien = dzienTekst(STREFA);
  if (ostatniDzien.get(guild.id) !== dzien) {
    if (ostatniDzien.has(guild.id)) registry.refreshSoon(guild, 'statystyki');
    ostatniDzien.set(guild.id, dzien);
  }

  if (!C.autoLc) return;
  const kanal = ids.kanal(guild, 'lc');
  if (!kanal) return;
  const tickety = require('./tickety');
  const lista = await Ticket.find({
    guildId: guild.id,
    status: 'otwarty',
    etap: 'zrealizowane',
    lcNum: null,
    zrealizowano: { $lte: new Date(Date.now() - C.autoLcPoH * 3600e3) },
  });
  for (const t of lista) {
    const num = await zapiszLc(guild, kanal, { klient: t.ownerId, sprzedawcaId: t.zrealizowal, produkt: t.produkt || 'Zamówienie', kwota: t.cena, auto: true, ticketNum: t.num });
    t.lcNum = num;
    await t.save();
    await tickety.zamknij(guild, t, { powod: `Auto LC ${nrLc(num)}` });
  }
}

async function onReady(client) {
  for (const guild of client.guilds.cache.values()) {
    const kanal = ids.kanal(guild, 'lc');
    if (!kanal || !config.kanaly.lc.licznik) continue;
    const ile = await LegitCheck.countDocuments({ guildId: guild.id });
    liczniki.ustaw(kanal, symbols.kanal(config.kanaly.lc.nazwa, config.kanaly.lc.emoji, ile));
  }
}

module.exports = { name: "lc", events: { messageCreate }, tick, onReady, zapiszLc, statyDnia };
