// 🍦 VanilaStore︲STATYSTYKI: #statystyki (żywe liczby całego sklepu) i #dzienne-lc (legitki i sprzedaż z dzisiaj + rekordy).
// Panele i liczniki na górze serwera odświeżają się same co config.stats.everyMin min – o „okrągłych” godzinach (12:05, 12:10…),
// więc po restarcie nic się nie przesuwa. O północy dzień liczy się od nowa. Wiersz pojawia się dopiero, gdy jest co pokazać.
const config = require('../config.js');
const ui = require('../style/ui.js');
const registry = require('../panels/registry.js');
const { rekord, statyDnia, lcTxt } = require('./lc.js');
const liczniki = require('../services/liczniki.js');
const { Sale, Review } = require('../db/models');

const { e } = ui;
const CO_MS = Math.max(1, config.stats.everyMin) * 60 * 1000;
const nastepne = (ms) => Math.floor(ms / CO_MS) * CO_MS + CO_MS;
const zamowien = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');

// ───────────── #statystyki ─────────────
registry.register('stats', async (guild) => {
  const tx = config.texts.stats;
  const guildId = guild.id;
  const [lc, klienci, [s], [o]] = await Promise.all([
    liczniki.wartosc(guild, 'lc'),
    liczniki.wartosc(guild, 'clients'),
    Sale.aggregate([{ $match: { guildId } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, max: { $max: '$amountGr' } } }]),
    Review.aggregate([{ $match: { guildId } }, { $group: { _id: null, n: { $sum: 1 }, sr: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } } } }]),
  ]);
  const wiersze = [
    ui.row('Osoby Na Serwerze', ui.code(guild.memberCount), e('osoby')),
    klienci ? ui.row('__Zadowoleni__ Klienci', ui.code(klienci), e('serce')) : null,
    s ? ui.row('Wydane Zamówienia', ui.code(s.n), e('koszyk')) : null,
    s ? ui.row('Łączna Wartość __Zakupów__', ui.code(ui.zl(s.gr)), e('pieniadze')) : null,
    s ? ui.row('Największe Zamówienie', ui.code(ui.zl(s.max)), e('topka')) : null,
    lc ? ui.row('Zebrane __Legitki__', ui.code(lcTxt(lc)), e('legit')) : null,
    o ? ui.row('Średnia Ocena', ui.code(`${o.sr.toFixed(1)}/5 (${ui.odm(o.n, 'opinia', 'opinie', 'opinii')})`), e('gwiazda')) : null,
  ];
  return ui.panel({
    title: tx.title,
    blocks: [{ text: wiersze.filter(Boolean).join('\n'), thumbnail: guild.iconURL({ size: 256 }) || undefined }, ui.cta(tx.thanks, e('serce'))],
    banner: 'stats',
    footer: tx.title,
  });
});

// ───────────── #dzienne-lc ─────────────
// sprzedaż z danego dnia i z najlepszego dnia → { dzis: { gr, n }, naj: { gr, day } | null }
async function sprzedaz(guildId, dzis) {
  const dni = [{ $match: { guildId } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: config.timezone } }, gr: { $sum: '$amountGr' }, n: { $sum: 1 } } }];
  const [[d], [naj]] = await Promise.all([Sale.aggregate([...dni, { $match: { _id: dzis } }]), Sale.aggregate([...dni, { $sort: { gr: -1, _id: 1 } }, { $limit: 1 }])]);
  return { dzis: { gr: d?.gr || 0, n: d?.n || 0 }, naj: naj ? { gr: naj.gr, day: naj._id } : null };
}
registry.register('dailyStats', async (guild) => {
  const tx = config.texts.dailyStats;
  const dzis = ui.dzien();
  const [s, naj, kwota] = await Promise.all([statyDnia(guild.id, dzis), rekord(guild.id), sprzedaz(guild.id, dzis)]);
  const zDnia = (day) => `*(z ${ui.dataTxt(ui.naDate(day))})*`;
  return ui.panel({
    title: tx.title,
    blocks: [
      [
        ui.row('Data', ui.code(ui.dataTxt(ui.naDate(dzis))), e('kalendarz')),
        ui.row('Łącznie __wystawiono__', ui.code(lcTxt(s.n)), e('legit')),
        ui.row('Dzisiaj __wydane__', ui.code(zamowien(kwota.dzis.n)), e('koszyk')),
        ui.row('Łączna wartość __zakupów__', ui.code(ui.zl(kwota.dzis.gr)), e('pieniadze')),
      ].join('\n'),
      naj || kwota.naj
        ? [
            naj ? ui.row('Rekord __dzienny__ LC', `${ui.code(lcTxt(naj.n))} ${zDnia(naj.day)}`, e('medal')) : null,
            kwota.naj ? ui.row('Rekord __sprzedaży__', `${ui.code(ui.zl(kwota.naj.gr))} ${zDnia(kwota.naj.day)}`, e('topka')) : null,
          ].filter(Boolean).join('\n')
        : null,
      ui.cta(tx.thanks, e('serce')),
    ],
    banner: 'dzienne',
    footer: tx.title,
  });
});

// ───────────── odświeżanie ─────────────
const ostatnio = new Map(); // guildId → kiedy ostatnio odświeżone (po restarcie od razu)
async function tick(guild) {
  const teraz = Date.now();
  const ost = ostatnio.get(guild.id);
  if (ost && nastepne(ost) > teraz) return;
  ostatnio.set(guild.id, teraz);
  for (const k of ['dailyStats', 'stats']) await registry.refresh(guild, k);
  await liczniki.odswiez(guild);
}

module.exports = { name: 'statystyki', tick };
