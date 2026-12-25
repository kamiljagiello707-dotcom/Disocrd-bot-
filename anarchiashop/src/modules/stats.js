// ⚔️ AnarchiaShop︲STATYSTYKI: #statystyki (żywe liczby całego sklepu) i #dzienne-statystyki (kto wszedł i wyszedł, zamówienia z dnia, rekordy).
// Oba panele odświeżają się same co config.stats.everyMin min – o „okrągłych” godzinach (12:05, 12:10…), więc po restarcie nic się nie przesuwa.
// Wejścia i wyjścia lecą na żywo do bazy (DailyStat); reszta liczy się z legit checków, ticketów i sprzedaży.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const { ZAKUPY } = require('./tickets.js');
const { rekord } = require('./lc.js');
const { DailyStat, Ticket, LegitCheck, Sale } = require('../db/models');

const { e } = ui;
const CO_MS = Math.max(1, config.stats.everyMin) * 60 * 1000;
const nastepne = (ms) => Math.floor(ms / CO_MS) * CO_MS + CO_MS;
const osob = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');
const zamowien = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');

// ───────────── #statystyki ─────────────
// wiersz pojawia się dopiero, gdy jest co pokazać (na nowym serwerze nie wiszą zera)
registry.register('stats', async (guild) => {
  const tx = config.texts.stats;
  const [s] = await LegitCheck.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, max: { $max: '$amountGr' }, osoby: { $addToSet: '$userId' } } }]);
  const wiersz = (ikona, tresc) => `- ${ui.S(e(ikona))}${tresc}`;
  const wiersze = [
    s ? wiersz('tak', `**__Zgromadzone__ lεgιtkι:** ${ui.code(s.n)}`) : null,
    s?.gr ? wiersz('pieniadze', `**Łączna wartość** __wszystkich potwierdzonych zɑmowιεń__: ${ui.code(ui.zl(s.gr))}`) : null,
    s ? wiersz('prezent', `**Liczba osób, które __nam zaufały__:** ${ui.code(osob(s.osoby.length))}`) : null,
    wiersz('osoba', `**Osoby** na __serwerze__: ${ui.code(guild.memberCount)}`),
    s?.max ? wiersz('pinezka', `**Największa trɑnsɑkcja:** ${ui.code(ui.zl(s.max))}`) : null,
  ];
  return ui.panel({
    title: tx.title,
    blocks: [
      { text: wiersze.filter(Boolean).join('\n'), thumbnail: guild.iconURL({ size: 256 }) || undefined },
      'sep',
      [ui.cta(`**Statystyki** __aktualizują się__ **${ui.code(`co ${config.stats.everyMin} min`)}**!`, e('zegar')), ui.cta(`**Ostatnia aktualizacja:** ${ui.ts(ui.now())}`, e('kalendarz'))].join('\n'),
    ],
    banner: 'stats',
    footer: tx.title,
  });
});

// ───────────── #dzienne-statystyki ─────────────
async function statyDzisiaj(guildId) {
  const od = ui.poczatekDnia();
  const [d, otwarte, zrealizowane, [s]] = await Promise.all([
    DailyStat.findOne({ guildId, day: ui.dzien() }).lean(),
    Ticket.countDocuments({ guildId, type: { $in: ZAKUPY }, createdAt: { $gte: od } }),
    Ticket.countDocuments({ guildId, type: { $in: ZAKUPY }, realizedAt: { $gte: od }, refundedAt: null }),
    Sale.aggregate([{ $match: { guildId, createdAt: { $gte: od } } }, { $group: { _id: null, gr: { $sum: '$amountGr' } } }]),
  ]);
  return { weszlo: d?.joins || 0, wyszlo: d?.leaves || 0, otwarte, zrealizowane, gr: s?.gr || 0 };
}
// dzień, w którym klienci wydali najwięcej → { gr, day }
async function rekordKaski(guildId) {
  const [r] = await Sale.aggregate([
    { $match: { guildId } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: config.timezone } }, gr: { $sum: '$amountGr' } } },
    { $sort: { gr: -1, _id: 1 } },
    { $limit: 1 },
  ]);
  return r ? { gr: r.gr, day: r._id } : null;
}
registry.register('dailyStats', async (guild) => {
  const tx = config.texts.dailyStats;
  const [s, lc, kaska] = await Promise.all([statyDzisiaj(guild.id), rekord(guild.id), rekordKaski(guild.id)]);
  const saldo = s.weszlo - s.wyszlo;
  const procent = s.otwarte ? Math.min(100, (s.zrealizowane / s.otwarte) * 100) : 0;
  const zDnia = (day) => `*(z ${ui.ts(ui.naDate(day), 'D')})*`;
  const rekordy = [
    lc ? ui.li(`**__Aktualny__ rekord** LC to: ${ui.code(`${lc.n} ${ui.forma(lc.n, 'Legit Check', 'Legit Checki', 'Legit Checków')}`)} ${zDnia(lc.day)}`) : null,
    kaska ? ui.li(`Oraz **rekord** wydanej **kaski** to: ${ui.code(ui.zl(kaska.gr))} ${zDnia(kaska.day)}`) : null,
  ].filter(Boolean);
  const teraz = Date.now();
  return ui.panel({
    title: tx.title,
    blocks: [
      ui.li(`Statystyki __są__ z **dnia:** ${ui.code(ui.dataTxt())}`),
      'sep',
      [
        ui.li(`Dzisiaj __weszło__: ${ui.code(osob(s.weszlo))}`, e('osoba')),
        ui.li(`**Na dodatek wyszło:** ${ui.code(osob(s.wyszlo))}`, e('osoba')),
        ui.li(`__Więc__ saldo **użytkowników** z dzisiaj to ${ui.code(`${saldo < 0 ? '' : '+'}${osob(saldo)}`)}`, e('osoba')),
      ].join('\n'),
      'sep',
      [
        ui.li(`Otworzono __dzisiaj__: ${ui.code(zamowien(s.otwarte))}`, e('koszyk')),
        ui.li(`Zrealizowano **dzisiaj:** ${ui.code(zamowien(s.zrealizowane))}`, e('tak')),
        ui.li(`**__Procent__** realizacji **__wyniósł__**: ${ui.code(`${procent.toFixed(2)}%`)}`, e('pinezka')),
        ui.li(`__Wydano__ dzisiaj **również:** ${ui.code(ui.zl(s.gr))}`, e('pieniadze')),
      ].join('\n'),
      'sep',
      ...(rekordy.length ? [rekordy.join('\n'), 'sep'] : []),
      [ui.cta(`Ostatnia aktualizacja: ${ui.ts(teraz / 1000)}`, e('kalendarz')), ui.cta(`Następna aktualizacja: ${ui.ts(nastepne(teraz) / 1000)}`, e('kalendarz'))].join('\n'),
    ],
    banner: 'dzienne',
    strip: false,
    footer: tx.title,
  });
});

// ───────────── odświeżanie i liczniki dnia ─────────────
const ostatnio = new Map(); // guildId → kiedy ostatnio odświeżone (po restarcie od razu)
async function tick(guild) {
  const teraz = Date.now();
  const ost = ostatnio.get(guild.id);
  if (ost && nastepne(ost) > teraz) return;
  ostatnio.set(guild.id, teraz);
  for (const k of ['stats', 'dailyStats']) await registry.refresh(guild, k);
}
const licz = (pole) => async (member) => {
  if (member.user?.bot) return;
  await DailyStat.updateOne({ guildId: member.guild.id, day: ui.dzien() }, { $inc: { [pole]: 1 } }, { upsert: true });
};

module.exports = { name: 'statystyki', tick, events: { guildMemberAdd: licz('joins'), guildMemberRemove: licz('leaves') } };
