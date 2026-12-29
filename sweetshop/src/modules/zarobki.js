// 🍬 SweetShop︲ZAROBKI SPRZEDAWCÓW. Po „Zrealizowano” na ticket leci karta „Ticket Rozliczony”, a sprzedawca sam zamyka ten ticket –
// przy zamykaniu MUSI wpisać, ile na nim zarabia (config.tickets.askProfit). Klient tego nie widzi.
// Na tej samej karcie klient ma przyciski: Wystaw Opinię, Kup Ponownie i Coś Nie Działa.
// Wpis trafia do bazy (Ticket.profitGr i Sale.profitGr), na #logi·finansów i do Panelu Ownera → „Zarobki Sprzedawców”.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const katalog = require('../services/katalog.js');
const ustawienia = require('../services/ustawienia.js');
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

const doKanalu = (t) => ids.channelMention(t.guildId, 'tickets', '#stwórz-ticketa');

// „Ticket Rozliczony”: co było kupione, ile wyszło razem i jaka to ranga, zasady, a pod spodem przyciski klienta i zamykanie dla ekipy
async function karta(t) {
  const klient = require('./client.js'); // dopiero tutaj, bo Panel Klienta sam korzysta z ticketów
  const [{ gr, n }, produkt] = await Promise.all([klient.wydane(t.guildId, t.userId), t.order?.itemKey ? katalog.produkt(t.guildId, t.order.itemKey) : null]);
  const { obecna, nastepna } = klient.rangaDla(gr);
  const { pct } = ustawienia.wez(t.guildId, 'nagroda');
  const zakupy = [
    ui.sekcja(e('koszyk'), `${TX.info}:`),
    ui.row('Kupione', ui.code(t.product), e('pudelko')),
    ui.row('Kwota', `${ui.code(ui.zl(t.priceGr))} ${ui.code(ustawienia.nazwaMetody(t.method))}`, e('pieniadze')),
    n > 1 ? ui.row('Razem U Nas', `${ui.code(ui.zl(gr))} ${ui.code(ui.odm(n, 'zakup', 'zakupy', 'zakupów'))}`, e('portfel')) : null,
    obecna ? ui.row('Twoja Ranga', klient.wzmianka(t.guildId, obecna.key), e('medal')) : null,
    obecna && nastepna ? ui.row('Do Następnej Rangi', ui.code(ui.zl(nastepna.min * 100 - gr)), e('topka')) : null,
  ];
  const zasady = [ui.sekcja(e('info'), `${TX.know}:`), ...TX.points.map((p) => ui.linia(e(p.icon), ui.fill(p.text, { channel: doKanalu(t) })))];
  return ui.panel({
    title: TX.title,
    blocks: [
      ui.linia(e('tak'), ui.fill(TX.body, { user: `<@${t.userId}>` })),
      'sep',
      zakupy.filter(Boolean).join('\n'),
      'sep',
      zasady.join('\n'),
      'sep',
      [pct ? ui.linia(e('procent'), ui.fill(TX.reward, { pct: ui.code(`-${pct}%`) })) : null, ui.cta(TX.cta)].filter(Boolean).join('\n'),
    ],
    rows: [
      ui.buttons(ui.button('rv:new', TX.review, e('gwiazda')), produkt ? ui.button(`np:kup:${produkt.key}`, TX.again, e('koszyk')) : null, ui.button('zr:problem', TX.problem, e('uwaga'))),
      ...przyciskZamknij(),
    ],
    footer: ui.MARKA,
    mentions: { parse: [] }, // ping do klienta jest już pod „Potwierdź Odbiór”
  });
}

// ───────────── „COŚ NIE DZIAŁA” ─────────────
// klient opisuje problem → karta z pingiem do sprzedawcy (i PV), ticket się nie zamyka, a czas na „Potwierdź Odbiór” liczy się od nowa (raz)
const PRZERWA = T.problemEveryMin * 60 * 1000;
const okienkoProblemu = () => ui.modal('zr:problemM', TX.problemTitle, [{ id: 'text', label: 'Co Się Dzieje?', style: 'paragraph', placeholder: 'np. kod nie wchodzi, wyskakuje błąd', min: 5, max: 500 }]);
async function problem(i, wyslane) {
  const t = await Ticket.findOne({ guildId: i.guildId, channelId: i.channelId, status: 'open' });
  const nie = (tresc, rodzaj = 'info') => i.reply(ui.notice(tresc, rodzaj));
  if (!t || !t.realizedAt || t.refundedAt) return nie(config.texts.errors.old);
  if (i.user.id !== t.userId) return nie(TX.problemOnly, 'err');
  if (t.closeAt && t.closedBy) return nie(ui.fill(TX.problemClosing, { channel: doKanalu(t) })); // ekipa właśnie zamyka ten ticket
  const czekaj = () => nie(ui.fill(TX.problemWait, { when: ui.ts((t.problemAt.getTime() + PRZERWA) / 1000) }));
  if (t.problemAt && Date.now() - t.problemAt.getTime() < PRZERWA) return czekaj();
  if (!wyslane) return i.showModal(okienkoProblemu());
  const teraz = new Date();
  // zaplanowane zamknięcie po legitce odpada; settleAskedAt = „Odbiór Potwierdzony” już był, bot nie wyśle go drugi raz
  const r = await Ticket.updateOne(
    { _id: t._id, status: 'open', problemAt: t.problemAt, closeAt: t.closeAt },
    { problemAt: teraz, waitingSince: teraz, lastUserAt: teraz, remindersSent: 0, ...(t.closeAt ? { closeAt: null, closeReason: '', settleAskedAt: t.settleAskedAt || teraz } : {}) },
  );
  if (!r.modifiedCount) return nie(config.texts.errors.old);
  await i.deferReply({ flags: ui.EPH });
  const doKiedy = t.problemAt ? null : await require('./lc.js').przedluz(i.channel, t);
  const opis = ui.row('Co Się Dzieje', ui.gruby(ui.wartosc(i, 'text')), e('olowek'));
  const sprzedawca = `<@${t.realizedBy}>`;
  await i.channel.send(ui.panel({ title: TX.problemTitle, blocks: [ui.linia(e('uwaga'), ui.fill(TX.problemCard, { seller: sprzedawca, user: `<@${t.userId}>` })), 'sep', opis], footer: ui.MARKA, mentions: { users: [t.realizedBy] } }));
  const user = await i.client.users.fetch(t.realizedBy).catch(() => null);
  await user?.send(ui.panel({ title: TX.problemTitle, blocks: [ui.quote(TX.problemDm, e('uwaga')), 'sep', opis], rows: doTicketa(t), footer: TX.title })).catch(() => {});
  await log(i.guild, 'tickety', TX.problemTitle, [ui.row('Klient', `<@${t.userId}>`, e('osoba')), ui.row('Sprzedawca', sprzedawca, e('kadra')), ui.row('Kupione', ui.code(t.product), e('koszyk')), opis, ui.row('ID Ticketa', ui.code(t.code), e('ticket'))], { user: i.user });
  return i.editReply(ui.forReply(ui.notice([ui.fill(TX.problemSent, { seller: sprzedawca }), doKiedy ? ui.fill(TX.problemTime, { time: ui.ts(doKiedy, 't') }) : ''].filter(Boolean).join(' '))));
}

// ───────────── ZAROBEK PRZY ZAMYKANIU ─────────────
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
  const akcja = i.customId.split(':')[1];
  if (akcja === 'problem' || akcja === 'problemM') return problem(i, akcja === 'problemM');
  if (!ids.isBoss(i.member)) return i.reply(ui.notice(config.texts.errors.noOwner, 'err'));
  await i.deferUpdate();
  return i.editReply(ui.forEdit(await widok(i.guildId, akcja)));
}

module.exports = { name: 'zarobki', prefix: 'zr', handle, rozliczany, czeka, moj, karta, okienko, blad, zapisz, przypomnij, przyciskZamknij, doTicketa, widok };
