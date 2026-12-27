// 🍊 OrangeStore︲ZAROBKI SPRZEDAWCÓW. Po „Zrealizowano” na ticket leci karta „Ticket Rozliczony”, a sprzedawca sam zamyka ten ticket –
// przy zamykaniu MUSI wpisać, ile na nim zarabia (config.tickets.askProfit). Klient tego nie widzi.
// Wpis trafia do bazy (Ticket.profitGr i Sale.profitGr), na #logi·finansów i do Panelu Ownera → „Zarobki Sprzedawców”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Ticket, Sale } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const T = config.tickets;
const TX = config.texts.settled;
const H = 60 * 60 * 1000;

// ───────────── TICKET ─────────────
const rozliczany = (t) => Boolean(T.askProfit !== false && t.realizedAt && !t.refundedAt); // przy zwrocie nie ma czego wpisywać
const czeka = (t) => rozliczany(t) && !Number.isInteger(t.profitGr);
// sprzedawca zamyka tylko swój ticket i dopiero po „Zrealizowano”
const moj = (t, userId) => Boolean(t.realizedAt) && userId !== t.userId && [t.realizedBy, t.claimedBy].includes(userId);
const doTicketa = (t) => [ui.buttons(ui.linkButton(`https://discord.com/channels/${t.guildId}/${t.channelId}`, 'Przejdź Do Ticketa', e('ticket')))];
const przyciskZamknij = () => [ui.buttons(ui.button('tk:close', 'Zamknij Ticketa', e('klodka')))];

const karta = (t) =>
  ui.panel({
    title: TX.title,
    blocks: [
      ui.linia(e('tak'), ui.fill(TX.body, { user: `<@${t.userId}>` })),
      'sep',
      TX.points.map((p) => ui.linia(e(p.icon), ui.fill(p.text, { channel: ids.channelMention(t.guildId, 'tickets', '#stwórz-ticketa') }))).join('\n'),
    ],
    rows: przyciskZamknij(),
    footer: ui.MARKA,
    mentions: { parse: [] }, // ping do klienta jest już pod „Potwierdź Odbiór”
  });
// okienko przy zamykaniu; musi = pole obowiązkowe (administracja, która zamyka za kogoś, może je zostawić puste)
const okienko = (t, musi) =>
  ui.modal('tk:closeM', 'Zamknij Ticketa', [
    {
      id: 'profit',
      label: `${musi ? 'Ile Zarabiasz' : 'Zarobek Sprzedawcy'} Na Czysto (${config.currency})`,
      description: `Klient płaci ${ui.zl(t.priceGr)}. Wpisz, co zostaje po odjęciu kosztów.`,
      placeholder: 'np. 12.50',
      value: Number.isInteger(t.profitGr) ? (t.profitGr / 100).toFixed(2) : '',
      required: musi,
      max: 12,
    },
  ]);
// zły wpis → tekst, dobry → null
const blad = (t, gr) => (gr === null ? TX.bad : gr > t.priceGr ? ui.fill(TX.tooMuch, { amount: ui.code(ui.zl(t.priceGr)) }) : null);
// gr = null: ticket zamyka administracja i nie zna kwoty – owner i tak widzi to w logach
async function zapisz(guild, t, gr, by) {
  const bylo = Number.isInteger(t.profitGr) ? t.profitGr : null;
  if (gr === null && bylo !== null) return;
  if (gr !== null && gr === bylo) return;
  if (gr !== null) {
    await Promise.all([Ticket.updateOne({ _id: t._id }, { profitGr: gr }), Sale.updateOne({ guildId: guild.id, ticketCode: t.code }, { profitGr: gr })]);
    t.profitGr = gr;
  }
  await log(
    guild,
    'finanse',
    TX.title,
    [
      ui.row('Sprzedawca', `<@${t.realizedBy}>`, e('kadra')),
      ui.row('Zarobek', ui.code(gr === null ? 'Nie wpisany' : ui.zl(gr)), e('pieniadze')),
      bylo !== null ? ui.row('Wcześniej', ui.code(ui.zl(bylo)), e('zmiana')) : null,
      ui.row('Kwota Od Klienta', ui.code(ui.zl(t.priceGr)), e('portfel')),
      ui.row('Kupione', ui.code(t.product), e('koszyk')),
      ui.row('Klient', `<@${t.userId}>`, e('osoba')),
      by.id === t.realizedBy ? null : ui.row('Zamyka', `<@${by.id}>`, e('tarcza')),
      ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
    ],
    { user: by },
  );
}

// legitka już wisi, a sprzedawca nie zamyka → przypomnienie na PV co T.profitRemindH h (zamknięte PV → na tickecie)
async function przypomnij(guild, ch, t) {
  if (!T.profitRemindH || !czeka(t) || t.waitingSince) return;
  const ost = t.settleRemindedAt || t.settleAskedAt || t.confirmUntil || t.realizedAt;
  if (Date.now() - ost.getTime() < T.profitRemindH * H) return;
  const r = await Ticket.updateOne({ _id: t._id, settleRemindedAt: t.settleRemindedAt }, { settleRemindedAt: new Date() });
  if (!r.modifiedCount) return;
  const user = await guild.client.users.fetch(t.realizedBy).catch(() => null);
  const poszlo = user && (await user.send(ui.panel({ title: 'Zamknij Ticketa', blocks: [ui.quote(TX.dm, e('klodka'))], rows: doTicketa(t), footer: TX.title })).then(() => true, () => false));
  if (!poszlo) await ch.send(ui.info([ui.linia(e('klodka'), ui.fill(TX.close, { user: `<@${t.realizedBy}>` }))], { title: 'Przypomnienie', footer: ui.MARKA, rows: przyciskZamknij(), mentions: { users: [t.realizedBy] } }));
}

// ───────────── PANEL OWNERA → „ZAROBKI SPRZEDAWCÓW” ─────────────
const OKRESY = [
  { id: 'dzis', label: 'Dzisiaj', od: () => ui.poczatekDnia() },
  { id: 'tydzien', label: 'Ten Tydzień', od: () => ui.poczatekDnia(ui.naDate(ui.plusDni(ui.dzien(), -((ui.naDate(ui.dzien()).getUTCDay() + 6) % 7)))) },
  { id: 'miesiac', label: 'Ten Miesiąc', od: () => ui.poczatekDnia(ui.naDate(`${ui.dzien().slice(0, 7)}-01`)) },
  { id: 'razem', label: 'Łącznie', od: () => null },
];
const zam = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');
async function widok(guildId, okres = 'miesiac') {
  const o = OKRESY.find((x) => x.id === okres) || OKRESY[2];
  const od = o.od();
  const lista = await Sale.aggregate([
    { $match: { guildId, ...(od ? { createdAt: { $gte: od } } : {}) } },
    { $group: { _id: '$sellerId', n: { $sum: 1 }, gr: { $sum: '$amountGr' }, profit: { $sum: '$profitGr' }, brak: { $sum: { $cond: [{ $eq: [{ $ifNull: ['$profitGr', null] }, null] }, 1, 0] } } } },
    { $sort: { profit: -1, gr: -1 } },
  ]);
  const suma = (k) => lista.reduce((s, x) => s + x[k], 0);
  const razem = [
    ui.row('Zarobek', ui.code(ui.zl(suma('profit'))), e('pieniadze')),
    ui.row('Obrót', ui.code(ui.zl(suma('gr'))), e('portfel')),
    ui.row('Zamówienia', ui.code(suma('n')), e('koszyk')),
    suma('brak') ? ui.row('Bez Wpisanego Zarobku', ui.code(suma('brak')), e('uwaga')) : null,
  ];
  return ui.panel({
    title: 'Zarobki Sprzedawców',
    blocks: lista.length
      ? [razem.filter(Boolean).join('\n'), 'sep', ui.numery(o.label, lista.slice(0, 20).map((x) => `<@${x._id}> . ${ui.code(ui.zl(x.profit))} . ${ui.code(zam(x.n))}`))]
      : [ui.quote(`**Nie ma** jeszcze żadnej __sprzedaży__ (${o.label.toLowerCase()}).`, e('info'))],
    rows: [ui.buttons(...OKRESY.map((x) => ui.button(`zr:${x.id}`, x.label, e('kalendarz'), x === o ? 'green' : 'gray', x === o)))],
    ephemeral: true,
    footer: config.texts.owner.title,
  });
}
async function handle(i) {
  if (!ids.isBoss(i.member)) return i.reply(ui.notice(config.texts.errors.noOwner, 'err'));
  await i.deferUpdate();
  return i.editReply(ui.forEdit(await widok(i.guildId, i.customId.split(':')[1])));
}

module.exports = { name: 'zarobki', prefix: 'zr', handle, rozliczany, czeka, moj, karta, okienko, blad, zapisz, przypomnij, przyciskZamknij, doTicketa, widok };
