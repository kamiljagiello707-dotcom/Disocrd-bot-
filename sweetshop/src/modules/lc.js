// 🍬 SweetShop︲LEGIT CHECKI. Po „Zrealizowano” na tickecie ląduje „Potwierdź Odbiór” z zielonym przyciskiem.
//   klient klika na czas   → na #legit·checki leci karta „Zakup został potwierdzony”, a ticket po chwili zamyka się sam
//   nie klika przez X h    → karta i tak leci, ale z dopiskiem „Zakup nie został potwierdzony”; ticket też się zamyka,
//                            chyba że klient coś jeszcze napisał – wtedy zostaje otwarty, a późne kliknięcie poprawia kartę na potwierdzoną
//   ekipa zamyka wcześniej → karta leci jako niepotwierdzona • zwrot → karta znika
// Termin siedzi w bazie (Ticket.confirmUntil), więc restart bota niczego nie gubi. Nowy rekord dnia → wiadomość na kanale LC.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const liczniki = require('../services/liczniki.js');
const ustawienia = require('../services/ustawienia.js');
const { LegitCheck, Counter, Ticket } = require('../db/models');
const zarobki = require('./zarobki.js');
const { log } = require('../logs.js');

const { e } = ui;
const L = config.lc;
const TX = config.texts.lc;
const MIN = 60 * 1000;
const H = 60 * MIN;
const lcTxt = (n) => ui.odm(n, 'legit check', 'legit checki', 'legit checków');
const kanalLc = async (guild) => {
  const id = ids.channelId(guild.id, 'lc');
  return (id && (await guild.channels.fetch(id).catch(() => null))) || null;
};

// jeden ticket = jedna rzecz naraz (kliknięcie klienta i koniec czasu w tej samej chwili nie wystawią dwóch legitek)
const wKolejce = new Map();
function poKolei(klucz, fn) {
  const ostatnia = (wKolejce.get(klucz) || Promise.resolve()).catch(() => {}).then(fn);
  wKolejce.set(klucz, ostatnia);
  const sprzatnij = () => wKolejce.get(klucz) === ostatnia && wKolejce.delete(klucz);
  ostatnia.then(sprzatnij, sprzatnij);
  return ostatnia;
}

// ───────────── STATYSTYKI DNIA I REKORD ─────────────
async function statyDnia(guildId, day) {
  const [r] = await LegitCheck.aggregate([{ $match: { guildId, day } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' } } }]);
  return { n: r?.n || 0, gr: r?.gr || 0 };
}
// najlepszy dzień → { n, day } (liczony z samych legit checków, więc usunięty LC niczego nie psuje); przed = tylko dni przed tym dniem
async function rekord(guildId, przed) {
  const [r] = await LegitCheck.aggregate([{ $match: { guildId, ...(przed ? { day: { $lt: przed } } : {}) } }, { $group: { _id: '$day', n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 1 }]);
  return r ? { n: r.n, day: r._id } : null;
}
// po każdym LC: licznik w nazwie kanału i wiadomość, gdy dzisiejszy dzień właśnie przebił najlepszy
async function poLc(guild, ch) {
  registry.refreshSoon(guild, 'dailyLc');
  await liczniki.odswiez(guild, 'lc');
  const dzis = ui.dzien();
  const [{ n }, stary] = await Promise.all([statyDnia(guild.id, dzis), rekord(guild.id, dzis)]);
  if (!stary || stary.n < 3 || n !== stary.n + 1) return;
  await ch?.send(ui.info([ui.quote(`**Mamy nowy rekord!** Dzisiaj wpadło już ${ui.code(lcTxt(n))}!`, e('medal'))], { title: 'Nowy Rekord', footer: TX.title })).catch(() => {});
}

// ───────────── KARTA NA #legit·checki ─────────────
const kartaLc = (lc) =>
  ui.panel({
    title: TX.title,
    blocks: [
      [ui.row('Produkt', ui.code(lc.product), e('koszyk')), ui.row('Ilość', ui.code(lc.qty), e('pudelko')), ui.row('Cena', ui.code(ui.zl(lc.amountGr)), e('pieniadze')), ui.row('Metoda Płatności', ui.code(lc.method), e('karta'))].join('\n'),
      'sep',
      [ui.row('Kupujący', `<@${lc.userId}>`, e('osoba')), ui.row('Sprzedający', `<@${lc.sellerId}>`, e('kadra'))].join('\n'),
    ],
    rows: [ui.buttons(ui.wynik('lc:stan', lc.confirmed ? TX.yes : TX.no, e(lc.confirmed ? 'tak' : 'nie')))],
    banner: 'lc',
    footer: ui.MARKA,
  });
// wystawia legitkę z ticketa (tylko raz) → { lc, nowa }; karta, której nie udało się wysłać przed restartem, leci teraz
async function wystaw(guild, t, confirmed) {
  const gid = guild.id;
  let lc = await LegitCheck.findOne({ guildId: gid, ticketCode: t.code });
  const ch = await kanalLc(guild);
  const nowa = !lc;
  if (nowa) {
    const [qty, product, method] = [t.order?.qty || 1, t.order?.name || t.product || 'Zamówienie', ustawienia.nazwaMetody(t.method)];
    lc = await LegitCheck.create({
      guildId: gid, number: await Counter.nastepny(`${gid}:lc`), day: ui.dzien(), userId: t.userId, sellerId: t.realizedBy, ticketCode: t.code,
      product: product.slice(0, 200), qty, amountGr: t.priceGr, method, text: `x${qty} ${product} [${method}] [${ui.zl(t.priceGr)}]`.slice(0, 400), confirmed, confirmedAt: confirmed ? new Date() : null,
    });
  } else if (confirmed && !lc.confirmed) {
    lc.set({ confirmed: true, confirmedAt: new Date() });
    await lc.save();
    const msg = lc.messageId && (await ch?.messages.fetch(lc.messageId).catch(() => null));
    if (msg) await ui.edytuj(msg, kartaLc(lc)).catch((err) => console.error('⚠️ Legit check:', err.message));
  }
  if (!lc.messageId && ch) {
    const msg = await ch.send(kartaLc(lc)).catch((err) => console.error('⚠️ Legit check:', err.message));
    if (msg) {
      await LegitCheck.updateOne({ _id: lc._id }, { messageId: msg.id });
      if (L.reaction) await msg.react(ui.reakcja('serce', L.reaction)).catch(() => {});
    }
  }
  await Ticket.updateOne({ _id: t._id }, { lcDone: true });
  if (nowa) {
    await poLc(guild, ch);
    await powiadomSprzedawce(guild, lc, t);
  }
  await log(guild, 'lc', nowa ? `Legit Check #${lc.number}` : `Potwierdzony Legit Check #${lc.number}`, [
    ui.row('Klient', `<@${lc.userId}>`, e('osoba')), ui.row('Sprzedawca', `<@${lc.sellerId}>`, e('kadra')), ui.row('Produkt', ui.code(lc.text), e('koszyk')),
    ui.row('Potwierdzony', ui.code(lc.confirmed ? 'Tak' : 'Nie'), e(lc.confirmed ? 'tak' : 'nie')), ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
  ]);
  return { lc, nowa };
}

// ───────────── „POTWIERDŹ ODBIÓR” NA TICKECIE ─────────────
const kartaOdbioru = (t, { klikniete = false } = {}) =>
  ui.panel({
    title: TX.confirmTitle,
    blocks: [
      [ui.linia(e('tak'), ui.fill(TX.done, { user: `<@${t.userId}>` })), ui.row('Sprzedający', `<@${t.realizedBy}>`, e('kadra')), ui.row('Produkt', ui.code(t.product), e('pudelko'))].join('\n'),
      'sep',
      [
        ui.linia(e('zegar'), ui.fill(TX.time, { h: ui.trwanie(L.confirmH * H), time: ui.ts(t.confirmUntil, 't') })),
        ui.linia(e('uwaga'), TX.after),
        ui.linia(e('czat'), TX.wrong),
      ].join('\n'),
    ],
    rows: [ui.buttons(ui.button('lc:ok', klikniete ? TX.clicked : TX.button, e('tak'), 'green', klikniete))],
    footer: ui.MARKA,
    mentions: { users: [t.userId] },
  });
async function popros(guild, ch, t) {
  t.set({ confirmUntil: new Date(Date.now() + L.confirmH * H) });
  await t.save();
  const msg = await ch.send(kartaOdbioru(t));
  await Ticket.updateOne({ _id: t._id }, { confirmMsgId: msg.id });
  const user = await guild.client.users.fetch(t.userId).catch(() => null);
  await user?.send(ui.panel({ title: TX.confirmTitle, blocks: [ui.quote(ui.fill(TX.dm, { time: ui.ts(t.confirmUntil, 't') }), e('pudelko'))], rows: zarobki.doTicketa(t), footer: TX.title })).catch(() => {});
}
const kartaOdbioruMsg = async (ch, t) => (t.confirmMsgId && (await ch.messages.fetch(t.confirmMsgId).catch(() => null))) || null;
// ostatnia wiadomość na tickecie: co się stało + kiedy się zamknie; sprzedawca nie wpisał jeszcze zarobku → ticket czeka, aż sam go zamknie
async function koniec(guild, ch, t, linie, { title, reason }) {
  const { profitGr } = (await Ticket.findById(t._id, { profitGr: 1 }).lean()) || {};
  t.profitGr = profitGr ?? null;
  if (zarobki.czeka(t)) {
    await Ticket.updateOne({ _id: t._id }, { settleAskedAt: new Date() });
    await ch.send(ui.info([...linie, ui.linia(e('klodka'), ui.fill(config.texts.settled.close, { user: `<@${t.realizedBy}>` }))], { title, footer: ui.MARKA, rows: zarobki.przyciskZamknij(), mentions: { users: [t.userId, t.realizedBy] } })).catch(() => {});
    return;
  }
  const kiedy = new Date(Date.now() + L.closeAfterSec * 1000);
  await ch.send(ui.info([...linie, ui.linia(e('zegar'), ui.fill(TX.closing, { when: ui.ts(kiedy) }))], { title, footer: ui.MARKA, mentions: { users: [t.userId] } })).catch(() => {});
  await require('./tickets.js').zaplanujZamkniecie(guild, t, { reason, delaySec: L.closeAfterSec, cicho: true });
}
// klient zgłasza problem → czas na „Potwierdź Odbiór” liczy się od nowa (→ nowy termin albo null, gdy nie ma już czego przedłużać)
const przedluz = (ch, stary) =>
  poKolei(stary.code, async () => {
    const t = await Ticket.findOneAndUpdate({ _id: stary._id, status: 'open', confirmUntil: { $ne: null }, confirmedAt: null, lcDone: { $ne: true }, refundedAt: null }, { confirmUntil: new Date(Date.now() + L.confirmH * H), lcRemindedAt: null }, { returnDocument: 'after' });
    if (!t) return null;
    const msg = await kartaOdbioruMsg(ch, t);
    if (msg) await ui.edytuj(msg, kartaOdbioru(t)).catch(() => {});
    return t.confirmUntil;
  });
const linkLc = (guild) => ui.linia(e('legit'), ui.fill(TX.link, { channel: ids.channelMention(guild.id, 'lc', '#legit-checki') }));
const dokonczPotwierdzone = async (guild, ch, t) => {
  await wystaw(guild, t, true);
  await koniec(guild, ch, t, [ui.linia(e('tak'), ui.fill(TX.thanks, { user: `<@${t.userId}>` })), linkLc(guild), ui.linia(e('gwiazda'), ui.fill(TX.review, { channel: ids.channelMention(guild.id, 'reviews', '#opinie-klientów') }))], { title: TX.thanksTitle, reason: 'Odbiór potwierdzony' });
};

async function potwierdz(i) {
  const t = await Ticket.findOne({ guildId: i.guildId, channelId: i.channelId, status: 'open' });
  if (!t || !t.realizedAt || t.refundedAt || t.confirmedAt) return i.reply(ui.notice(config.texts.errors.old, 'info'));
  if (i.user.id !== t.userId) return i.reply(ui.notice(TX.onlyClient, 'err'));
  await i.update(ui.forEdit(kartaOdbioru(t, { klikniete: true })));
  return poKolei(t.code, async () => {
    const r = await Ticket.updateOne({ _id: t._id, status: 'open', confirmedAt: null, refundedAt: null }, { confirmedAt: new Date(), waitingSince: null });
    if (r.modifiedCount) await dokonczPotwierdzone(i.guild, i.channel, t);
  });
}

// co minutę, dla każdego zrealizowanego ticketa (woła to tick ticketów)
const pilnuj = (guild, ch, stary) =>
  poKolei(stary.code, async () => {
    const t = await Ticket.findOne({ _id: stary._id, status: 'open', closeAt: null, refundedAt: null, realizedAt: { $ne: null } });
    if (!t) return;
    const teraz = Date.now();
    if (t.confirmedAt && !t.settleAskedAt) return dokonczPotwierdzone(guild, ch, t); // przerwane w połowie (restart bota) → dokańczamy
    if (t.lcDone) return zarobki.przypomnij(guild, ch, t);
    if (!t.confirmUntil) return teraz - t.realizedAt.getTime() > 2 * MIN ? popros(guild, ch, t) : null;
    if (t.confirmUntil.getTime() <= teraz) {
      await wystaw(guild, t, false);
      if (t.waitingSince) return; // klient coś jeszcze pisze – ticket zostaje, a przycisk dalej działa
      const msg = await kartaOdbioruMsg(ch, t);
      if (msg) await msg.delete().catch(() => {});
      return koniec(guild, ch, t, [ui.linia(e('uwaga'), TX.expired)], { title: 'Czas Minął', reason: 'Brak potwierdzenia odbioru' });
    }
    if (!L.remindMin || t.lcRemindedAt || t.waitingSince || teraz - (t.confirmUntil.getTime() - L.confirmH * H) < L.remindMin * MIN) return;
    const r = await Ticket.updateOne({ _id: t._id, lcRemindedAt: null }, { lcRemindedAt: new Date() });
    if (r.modifiedCount) await ch.send(ui.info([ui.linia(e('zegar'), ui.fill(TX.remind, { user: `<@${t.userId}>`, when: ui.ts(t.confirmUntil) }))], { title: 'Przypomnienie', footer: ui.MARKA, mentions: { users: [t.userId] } }));
  });
// ticket znika przed potwierdzeniem (zamknięty przez ekipę albo skasowany kanał) → legitka i tak zostaje
const przyZamknieciu = (guild, t) => (t.realizedAt && !t.refundedAt && !t.lcDone ? poKolei(t.code, () => wystaw(guild, t, Boolean(t.confirmedAt))) : null);

// PV dla sprzedawcy: „Nowy Legit Check”
async function powiadomSprzedawce(guild, lc, t) {
  if (L.notifySeller === false) return;
  const zamknij = t.status === 'open' && zarobki.czeka(t); // ticket czeka już tylko na sprzedawcę
  const [ile, user] = await Promise.all([LegitCheck.countDocuments({ guildId: guild.id, sellerId: lc.sellerId }), guild.client.users.fetch(lc.sellerId).catch(() => null)]);
  await user
    ?.send(ui.panel({ title: 'Nowy Legit Check', blocks: [[ui.row('Klient', `<@${lc.userId}>`, e('osoba')), ui.row('Produkt', ui.code(lc.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze')), ui.row('Masz Już', ui.code(lcTxt(ile)), e('legit')), ...(zamknij ? ['', ui.cta(config.texts.settled.dmCta)] : [])].join('\n')], rows: zamknij ? zarobki.doTicketa(t) : [], footer: TX.title }))
    .catch(() => {});
}

// ktoś usunął kartę z kanału → LC znika z bazy (liczniki wracają)
async function messageDelete(msg) {
  if (!msg.guild || msg.channelId !== ids.channelId(msg.guild.id, 'lc')) return;
  const lc = await LegitCheck.findOneAndDelete({ guildId: msg.guild.id, messageId: msg.id });
  if (!lc) return;
  await liczniki.odswiez(msg.guild, 'lc');
  registry.refreshSoon(msg.guild, 'dailyLc');
  await log(msg.guild, 'lc', `Usunięty Legit Check #${lc.number}`, [ui.row('Klient', `<@${lc.userId}>`, e('osoba')), ui.row('Produkt', ui.code(lc.product), e('koszyk')), ui.row('Kwota', ui.code(ui.zl(lc.amountGr)), e('pieniadze'))]);
}
// zwrot zamówienia → legitka znika razem z kartą, a „Potwierdź Odbiór” z ticketa
const usunPoZwrocie = (guild, t) =>
  poKolei(t.code, async () => {
    const naTickecie = t.status === 'open' && t.confirmMsgId && (await guild.channels.fetch(t.channelId).catch(() => null));
    const karta = naTickecie && (await kartaOdbioruMsg(naTickecie, t));
    if (karta) await karta.delete().catch(() => {});
    const lc = await LegitCheck.findOneAndDelete({ guildId: guild.id, ticketCode: t.code });
    if (!lc) return;
    const msg = lc.messageId && (await (await kanalLc(guild))?.messages.fetch(lc.messageId).catch(() => null));
    if (msg) await msg.delete().catch(() => {});
    await liczniki.odswiez(guild, 'lc');
    registry.refreshSoon(guild, 'dailyLc');
  });

const handle = (i) => (i.customId === 'lc:ok' ? potwierdz(i) : null);

module.exports = { name: 'legit checki', prefix: 'lc', handle, events: { messageDelete }, popros, pilnuj, przedluz, przyZamknieciu, usunPoZwrocie, statyDnia, rekord, lcTxt };
