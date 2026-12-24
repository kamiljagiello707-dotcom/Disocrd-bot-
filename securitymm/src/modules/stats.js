// 🛡️ SecurityMm™︲STATYSTYKI DLA ADMINISTRACJI (#statystyki i /statystyki): zrealizowane tickety, wydana kaska i prowizje – dzisiaj, z 7 dni i łącznie –
// oraz to, co dzieje się teraz. Menu: Ranking Middlemanów, Wykres 7 Dni, Metody Płatności, Ostatnie 30 Dni.
// Liczby są zawsze z bazy, a panel odświeża się po każdej transakcji i co 10 min.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const T = require('../services/transakcje.js');
const ustawienia = require('../services/ustawienia.js');
const { Deal, Ticket, LegitCheck, Daily } = require('../db/models');

const { e } = ui;
const TX = config.texts.stats;
const ODP = (tresc, rodzaj, tytul) => ui.notice(tresc, rodzaj, tytul);
const zl = (gr) => ui.code(ui.zl(gr));
const NR = ['nr1', 'nr2', 'nr3', 'nr4', 'nr5'];
const ileTr = (n) => ui.code(ui.odm(n, 'transakcja', 'transakcje', 'transakcji'));
// północ dnia sprzed n dni (0 = dzisiaj)
const odDnia = (n) => ui.poczatekDnia(ui.naDate(ui.plusDni(ui.dzien(), -n)));

// ───────────── PANEL ─────────────
const okres = (tytul, ikona, z) => [
  ui.sekcja(e(ikona), tytul),
  ui.row('Zrealizowane Tickety', ui.code(z.ile), e('tak')),
  ui.row('Wydana Kaska', zl(z.kwotaGr), e('wyplata')),
  ui.row('Prowizje', zl(z.feeGr), e('procent')),
].join('\n');
async function bloki(guild) {
  const guildId = guild.id;
  const [dzis, tydzien, razem, tickety, depozyt, spory] = await Promise.all([
    T.zrealizowane(guildId, odDnia(0)),
    T.zrealizowane(guildId, odDnia(6)),
    T.zrealizowane(guildId),
    Ticket.countDocuments({ guildId, status: 'open' }),
    T.wDepozycie(guildId),
    Deal.countDocuments({ guildId, stage: { $in: Deal.AKTYWNE }, 'dispute.at': { $ne: null } }),
  ]);
  const teraz = [
    tickety ? ui.row('Otwarte Tickety', ui.code(tickety), e('ticket')) : null,
    depozyt.length ? ui.row('W Depozycie', zl(T.suma(depozyt, 'amountGr')), e('depozyt')) : null,
    spory ? ui.row('Spory', ui.code(spory), e('waga')) : null,
  ].filter(Boolean);
  return [okres('Dzisiaj', 'zegar', dzis), 'sep', okres('Ostatnie 7 Dni', 'kalendarz', tydzien), 'sep', okres('Łącznie', 'wykres', razem), ...(teraz.length ? ['sep', [ui.sekcja(e('piorun'), 'Teraz'), ...teraz].join('\n')] : [])];
}
const menu = () =>
  ui.select('sa:opt', TX.placeholder, [
    { label: 'Ranking Middlemanów', value: 'ranking', emoji: e('topka') },
    { label: 'Wykres 7 Dni', value: 'chart', emoji: e('wykres') },
    { label: 'Metody Płatności', value: 'methods', emoji: e('karta') },
    { label: 'Ostatnie 30 Dni', value: 'month', emoji: e('kalendarz') },
  ]);
registry.register('stats', async (guild) => ui.panel({ title: TX.title, blocks: [ui.quote(TX.body, e('statystyki')), 'sep', ...(await bloki(guild)), 'sep', ui.cta(TX.cta)], rows: [menu()], banner: 'stats' }));

// ───────────── ZESTAWIENIA ─────────────
async function ranking(guild) {
  const lista = await Deal.aggregate([
    { $match: { guildId: guild.id, stage: 'done', mmId: { $ne: null } } },
    { $group: { _id: '$mmId', ile: { $sum: 1 }, gr: { $sum: { $cond: [{ $eq: ['$kind', 'mm'] }, '$amountGr', 0] } } } },
    { $sort: { gr: -1, ile: -1, _id: 1 } },
    { $limit: 10 },
  ]);
  if (!lista.length) return ODP('**Ranking** pojawi się po pierwszej __transakcji__.', 'info', 'Ranking Middlemanów');
  return ui.panel({ title: 'Ranking Middlemanów', blocks: [lista.map((x, n) => `> ${NR[n] ? ui.S(e(NR[n])) : `${ui.code(n + 1)} `}<@${x._id}>\n> -# ${zl(x.gr)} - ${ileTr(x.ile)}`).join('\n')], ephemeral: true });
}
// wydana kaska dzień po dniu: pasek z 10 kratek, najlepszy dzień = cały
async function wykres(guild) {
  const dni = Array.from({ length: 7 }, (_, n) => ui.plusDni(ui.dzien(), n - 6));
  const zapis = Object.fromEntries((await Daily.find({ guildId: guild.id, day: { $in: dni } }).lean()).map((d) => [d.day, d]));
  const kwoty = dni.map((d) => zapis[d]?.amountGr || 0);
  const max = Math.max(...kwoty);
  if (!max) return ODP('**W ostatnich 7 dniach** nie było jeszcze żadnej __wypłaty__.', 'info', 'Wykres 7 Dni');
  const pasek = (gr) => {
    const pelne = gr ? Math.max(1, Math.round((gr / max) * 10)) : 0;
    return `${'▰'.repeat(pelne)}${'▱'.repeat(10 - pelne)}`;
  };
  const nazwa = (d) => new Intl.DateTimeFormat('pl-PL', { timeZone: 'UTC', day: '2-digit', month: '2-digit' }).format(ui.naDate(d));
  return ui.panel({ title: 'Wykres 7 Dni', blocks: [dni.map((d, n) => `> ${ui.code(nazwa(d))} ${ui.code(pasek(kwoty[n]))} ${ui.code(ui.zl(kwoty[n]))}`).join('\n')], ephemeral: true });
}
async function metody(guild) {
  const lista = await Deal.aggregate([{ $match: { guildId: guild.id, stage: 'done', method: { $ne: '' } } }, { $group: { _id: '$method', ile: { $sum: 1 }, gr: { $sum: { $add: ['$payInGr', '$surchargeGr'] } } } }, { $sort: { gr: -1, _id: 1 } }]);
  if (!lista.length) return ODP('**Metody** pojawią się po pierwszej __transakcji__.', 'info', 'Metody Płatności');
  return ui.panel({ title: 'Metody Płatności', blocks: [lista.map((x) => ui.row(ustawienia.nazwaMetody(x._id), `${zl(x.gr)} - ${ileTr(x.ile)}`, e(config.payments.find((p) => p.id === x._id)?.emoji || 'karta'))).join('\n')], ephemeral: true });
}
async function miesiac(guild) {
  const guildId = guild.id;
  const od = odDnia(29);
  const koniec = (stage) => Deal.countDocuments({ guildId, stage, doneAt: { $gte: od } });
  const [z, lc, anulowane, zwroty, [czas], [klienci]] = await Promise.all([
    T.zrealizowane(guildId, od),
    LegitCheck.countDocuments({ guildId, createdAt: { $gte: od } }),
    koniec('cancelled'),
    koniec('refunded'),
    Deal.aggregate([{ $match: { guildId, stage: 'done', doneAt: { $gte: od } } }, { $group: { _id: null, ms: { $avg: { $subtract: ['$doneAt', '$createdAt'] } } } }]),
    Deal.aggregate([{ $match: { guildId, stage: 'done', doneAt: { $gte: od } } }, { $project: { o: ['$buyerId', '$sellerId'] } }, { $unwind: '$o' }, { $group: { _id: '$o' } }, { $count: 'n' }]),
  ]);
  return ui.panel({
    title: 'Ostatnie 30 Dni',
    blocks: [
      [
        ui.row('Zrealizowane Tickety', ui.code(z.ile), e('tak')),
        ui.row('Wydana Kaska', zl(z.kwotaGr), e('wyplata')),
        ui.row('Prowizje', zl(z.feeGr), e('procent')),
        z.ile ? ui.row('Średnia Kwota', zl(Math.round(z.kwotaGr / Math.max(1, z.ile - z.wymiany))), e('pieniadze')) : null,
        czas?.ms ? ui.row('Średni Czas', ui.code(ui.trwanie(czas.ms)), e('zegar')) : null,
        klienci?.n ? ui.row('Klienci', ui.code(klienci.n), e('osoby')) : null,
        lc ? ui.row('Legit Checki', ui.code(lc), e('legit')) : null,
        anulowane ? ui.row('Anulowane', ui.code(anulowane), e('nie')) : null,
        zwroty ? ui.row('Zwroty', ui.code(zwroty), e('zwrot')) : null,
      ].filter(Boolean).join('\n'),
    ],
    ephemeral: true,
  });
}

const WIDOKI = { ranking, chart: wykres, methods: metody, month: miesiac };
async function handle(i) {
  if (i.customId !== 'sa:opt') return null;
  if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
  const w = WIDOKI[i.values[0]];
  if (!w) return null;
  await i.deferReply({ flags: ui.EPH });
  await i.editReply(ui.forEdit(await w(i.guild)));
  return registry.reset(i, 'stats');
}
// to samo prywatnie (/statystyki)
const widok = async (guild) => ui.panel({ title: TX.title, blocks: await bloki(guild), rows: [menu()], ephemeral: true });

const ostatnio = new Map();
async function tick(guild) {
  if (Date.now() - (ostatnio.get(guild.id) || 0) < 10 * 60 * 1000) return;
  ostatnio.set(guild.id, Date.now());
  await registry.refresh(guild, 'stats');
}

module.exports = { name: 'statystyki', prefix: 'sa', handle, tick, widok };
