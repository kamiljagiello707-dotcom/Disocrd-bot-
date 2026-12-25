// 🔮 WizardShop︲STATYSTYKI: #statystyki (żywe liczby całego sklepu) i #dzienne-lc (legitki z dnia, wydane zamówienia, kto wszedł i wyszedł, rekordy).
// Oba panele odświeżają się same co config.stats.everyMin min – o „okrągłych” godzinach (12:05, 12:10…), więc po restarcie nic się nie przesuwa.
// Wejścia i wyjścia lecą na żywo do bazy (DailyStat); reszta liczy się z legit checków, ticketów i sprzedaży.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const { ZAKUPY } = require('./tickets.js');
const { rekord, statyDnia, lcTxt } = require('./lc.js');
const { DailyStat, Ticket, LegitCheck, Sale } = require('../db/models');

const { e } = ui;
const CO_MS = Math.max(1, config.stats.everyMin) * 60 * 1000;
const nastepne = (ms) => Math.floor(ms / CO_MS) * CO_MS + CO_MS;
const osob = (n) => ui.odm(n, 'osoba', 'osoby', 'osób');

// ───────────── #statystyki ─────────────
// wiersz pojawia się dopiero, gdy jest co pokazać (na nowym serwerze nie wiszą zera)
registry.register('stats', async (guild) => {
  const tx = config.texts.stats;
  const [s] = await LegitCheck.aggregate([{ $match: { guildId: guild.id } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, max: { $max: '$amountGr' }, osoby: { $addToSet: '$userId' } } }]);
  const wiersz = (ikona, tresc) => `- ${ui.S(e(ikona))}${tresc}`;
  const wiersze = [
    s ? wiersz('tak', `**__Zgromadzone__ legitki:** ${ui.code(s.n)}`) : null,
    s?.gr ? wiersz('pieniadze', `**Łączna wartość** __wszystkich potwierdzonych zamówień__: ${ui.code(ui.zl(s.gr))}`) : null,
    s ? wiersz('prezent', `**Liczba osób, które __nam zaufały__:** ${ui.code(osob(s.osoby.length))}`) : null,
    wiersz('osoba', `**Osoby** na __serwerze__: ${ui.code(guild.memberCount)}`),
    s?.max ? wiersz('pinezka', `**Największa transakcja:** ${ui.code(ui.zl(s.max))}`) : null,
  ];
  return ui.panel({
    title: tx.title,
    blocks: [
      { text: [ui.quote(s ? tx.body : tx.bodyStart, e('iskry')), '', ...wiersze.filter(Boolean)].join('\n'), thumbnail: guild.iconURL({ size: 256 }) || undefined },
      'sep',
      [ui.cta(`**Statystyki** __aktualizują się__ **${ui.code(`co ${config.stats.everyMin} min`)}**!`, e('zegar')), ui.cta(`**Ostatnia aktualizacja:** ${ui.ts(ui.now())}`, e('kalendarz'))].join('\n'),
    ],
    banner: 'stats',
    footer: tx.title,
  });
});

// ───────────── #dzienne-lc ─────────────
async function statyDzisiaj(guildId) {
  const [d, lc, zrealizowane] = await Promise.all([
    DailyStat.findOne({ guildId, day: ui.dzien() }).lean(),
    statyDnia(guildId, ui.dzien()),
    Ticket.countDocuments({ guildId, type: { $in: ZAKUPY }, realizedAt: { $gte: ui.poczatekDnia() }, refundedAt: null }),
  ]);
  return { lc, weszlo: d?.joins || 0, wyszlo: d?.leaves || 0, zrealizowane };
}
// dzień, w którym klienci wydali najwięcej → { gr, day }
async function rekordKwoty(guildId) {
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
  const [s, naj, kwota] = await Promise.all([statyDzisiaj(guild.id), rekord(guild.id), rekordKwoty(guild.id)]);
  const zDnia = (day) => `*(z ${ui.ts(ui.naDate(day), 'D')})*`;
  const rekordy = [
    naj ? ui.li(`**Rekord** __legitek__: ${ui.code(lcTxt(naj.n))} ${zDnia(naj.day)}`, e('medal')) : null,
    kwota ? ui.li(`**Rekord** __sprzedaży__: ${ui.code(ui.zl(kwota.gr))} ${zDnia(kwota.day)}`, e('topka')) : null,
  ].filter(Boolean);
  return ui.panel({
    title: tx.title,
    blocks: [
      [
        ui.quote(tx.body, e('statystyki')),
        '',
        ui.li(`**Dzisiaj** wpadło: ${ui.code(lcTxt(s.lc.n))}`, e('legit')),
        ui.li(`**Na kwotę**: ${ui.code(ui.zl(s.lc.gr))}`, e('pieniadze')),
        ui.li(`**Wydane** __zamówienia__: ${ui.code(s.zrealizowane)}`, e('koszyk')),
        ui.li(`**Weszło** ${ui.code(osob(s.weszlo))}, **wyszło** ${ui.code(osob(s.wyszlo))}`, e('osoby')),
      ].join('\n'),
      'sep',
      ...(rekordy.length ? [rekordy.join('\n'), 'sep'] : []),
      ui.cta(`**Następna** aktualizacja: ${ui.ts(nastepne(Date.now()) / 1000)}`, e('zegar')),
    ],
    banner: 'dzienne',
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
