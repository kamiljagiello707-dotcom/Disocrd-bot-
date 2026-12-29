// 🌴 BeachShop︲STATYSTYKI: #statystyki (żywe liczby całego sklepu), #czy·legit (potwierdzone zakupy, oceny i głosy w jednym miejscu) i #dzienne·statystyki (kto wszedł, tickety, legitki i sprzedaż z dzisiaj + rekordy).
// Panele i liczniki na górze serwera odświeżają się same co config.stats.everyMin min – o „okrągłych” godzinach (12:05, 12:10…),
// więc po restarcie nic się nie przesuwa. O północy dzień liczy się od nowa. Wiersz pojawia się dopiero, gdy jest co pokazać.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { rekord, statyDnia } = require('./lc.js');
const liczniki = require('../services/liczniki.js');
const { Sale, Review, Ticket, InviteJoin, LegitCheck, LegitVote, Giveaway } = require('../db/models');

const { e } = ui;
// panele z żywymi liczbami (reszta zmienia się od razu, gdy coś się na niej dzieje)
const ZYWE = ['dailyStats', 'stats', 'trust', 'verify', 'faq', 'pings', 'kadra', 'recruit', 'tickets', 'products', 'search', 'reviews', 'drop', 'proposals', 'inviteTop', 'blacklist', 'scam', 'media', 'donate', 'seller', 'owner'];
const CO_MS = Math.max(1, config.stats.everyMin) * 60 * 1000;
const nastepne = (ms) => Math.floor(ms / CO_MS) * CO_MS + CO_MS;

const srednia = async (guildId, ile = true) => {
  const [o] = await Review.aggregate([{ $match: { guildId } }, { $group: { _id: null, n: { $sum: 1 }, sr: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } } } }]);
  return o ? ui.row('Średnia Ocena', ui.code(`${o.sr.toFixed(1)}/5${ile ? ` (${ui.odm(o.n, 'opinia', 'opinie', 'opinii')})` : ''}`), e('gwiazda')) : null;
};

// ───────────── #czy·legit ─────────────
registry.register('trust', async (guild) => {
  const tx = config.texts.trust;
  const guildId = guild.id;
  const [ok, klienci, ocena, tak, nie] = await Promise.all([LegitCheck.countDocuments({ guildId, confirmed: true }), liczniki.wartosc(guild, 'clients'), srednia(guildId), LegitVote.countDocuments({ guildId, vote: 'tak' }), LegitVote.countDocuments({ guildId, vote: 'nie' })]);
  const link = (kanal, napis, ikona) => {
    const url = ids.channelUrl(guildId, kanal);
    return url ? ui.linkButton(url, napis, e(ikona)) : null;
  };
  const wiersze = [
    ok ? ui.row('Potwierdzone Zakupy', ui.code(ok), e('legit')) : null,
    klienci ? ui.row('Klienci', ui.code(ui.odm(klienci, 'osoba', 'osoby', 'osób')), e('serce')) : null,
    ocena,
    tak + nie ? ui.row('Głosy Na Legit', ui.code(`${tak} z ${tak + nie}`), e('kciuk')) : null,
    ui.row('Działamy Od', ui.ts(guild.createdTimestamp / 1000, 'D'), e('kalendarz')),
  ];
  return ui.panel({
    title: tx.title,
    blocks: ui.uklad(tx, 'tarcza', { tytul: tx.info, wiersze }),
    rows: [ui.buttons(link('lc', tx.lc, 'legit'), link('reviews', tx.reviews, 'gwiazda'), link('legit', tx.votes, 'pinezka'))],
    banner: 'trust',
    footer: tx.title,
  });
});

// ───────────── #statystyki ─────────────
registry.register('stats', async (guild) => {
  const tx = config.texts.stats;
  const guildId = guild.id;
  const [lc, klienci, [s], ocena, zaproszenia, konkursy] = await Promise.all([
    liczniki.wartosc(guild, 'lc'),
    liczniki.wartosc(guild, 'clients'),
    Sale.aggregate([{ $match: { guildId } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, max: { $max: '$amountGr' } } }]),
    srednia(guildId),
    InviteJoin.countDocuments({ guildId, inviterId: { $ne: null }, fake: false, left: false }),
    Giveaway.countDocuments({ guildId, status: 'ended' }),
  ]);
  const dzialy = [
    [tx.people, 'osoby', [
      ui.row('Osoby', ui.code(guild.memberCount), e('osoba')),
      klienci ? ui.row('Klienci', ui.code(klienci), e('serce')) : null,
      zaproszenia ? ui.row('Zaproszenia', ui.code(zaproszenia), e('zaproszenie')) : null,
      konkursy ? ui.row('Konkursy', ui.code(konkursy), e('prezent')) : null,
    ]],
    s ? [tx.shop, 'koszyk', [
      ui.row('Zamówienia', ui.code(s.n), e('pudelko')),
      ui.row('Sprzedaż', ui.code(ui.zl(s.gr)), e('pieniadze')),
      ui.row('Średnie Zamówienie', ui.code(ui.zl(Math.round(s.gr / s.n))), e('metka')),
      ui.row('Największe Zamówienie', ui.code(ui.zl(s.max)), e('topka')),
    ]] : null,
    lc || ocena ? [tx.trust, 'tarcza', [lc ? ui.row('Legit Checki', ui.code(lc), e('legit')) : null, ocena]] : null,
  ].filter(Boolean).map(([tytul, ikona, w]) => [ui.sekcja(e(ikona), `${tytul}:`), ...w.filter(Boolean)].join('\n'));
  return ui.panel({
    title: tx.title,
    blocks: [{ text: dzialy[0], ...(guild.iconURL() ? { thumbnail: guild.iconURL({ size: 256 }) } : { ikona: 'statystyki' }) }, ...dzialy.slice(1).flatMap((d) => ['sep', d]), 'sep', ui.cta(tx.thanks, e('serce'))],
    banner: 'stats',
    footer: tx.title,
  });
});

// ───────────── #dzienne·statystyki ─────────────
// sprzedaż z danego dnia i z najlepszego dnia → { dzis: grosze, naj: { gr, day } | null }
async function sprzedaz(guildId, dzis) {
  const dni = [{ $match: { guildId } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: config.timezone } }, gr: { $sum: '$amountGr' } } }];
  const [[d], [naj]] = await Promise.all([Sale.aggregate([...dni, { $match: { _id: dzis } }]), Sale.aggregate([...dni, { $sort: { gr: -1, _id: 1 } }, { $limit: 1 }])]);
  return { dzis: d?.gr || 0, naj: naj ? { gr: naj.gr, day: naj._id } : null };
}
registry.register('dailyStats', async (guild) => {
  const tx = config.texts.dailyStats;
  const guildId = guild.id;
  const dzis = ui.dzien();
  const od = { $gte: ui.poczatekDnia() };
  const [s, naj, kwota, wbilo, wyszlo, otwarte, zrobione] = await Promise.all([
    statyDnia(guildId, dzis), rekord(guildId), sprzedaz(guildId, dzis),
    InviteJoin.countDocuments({ guildId, joinedAt: od }), InviteJoin.countDocuments({ guildId, leftAt: od }),
    Ticket.countDocuments({ guildId, createdAt: od }), Ticket.countDocuments({ guildId, createdAt: od, realizedAt: { $ne: null }, refundedAt: null }),
  ]);
  const saldo = wbilo - wyszlo;
  const zDnia = (day) => `*(${ui.dataTxt(ui.naDate(day))})*`;
  const bloki = [
    [
      ui.row('Dzień', ui.code(ui.dataTxt(ui.naDate(dzis))), e('kalendarz')),
      ui.row('Nowe Osoby', ui.code(wbilo), e('osoby')),
      ui.row('Wyszło', ui.code(wyszlo), e('wyjscie')),
      ui.row('Saldo', ui.code(`${saldo > 0 ? '+' : ''}${saldo}`), e(saldo < 0 ? 'minus' : 'plus')),
    ],
    [
      ui.row('Tickety', ui.code(otwarte), e('ticket')),
      ui.row('Legit Checki', ui.code(s.n), e('legit')),
      otwarte ? ui.row('Zrealizowane', ui.code(`${Math.round((zrobione / otwarte) * 100)}%`), e('procent')) : null,
      ui.row('Sprzedaż', ui.code(ui.zl(kwota.dzis)), e('pieniadze')),
    ],
    [
      naj ? ui.row('Rekord Legit Checków', `${ui.code(naj.n)} ${zDnia(naj.day)}`, e('medal')) : null,
      kwota.naj ? ui.row('Rekord Sprzedaży', `${ui.code(ui.zl(kwota.naj.gr))} ${zDnia(kwota.naj.day)}`, e('topka')) : null,
    ],
  ].map((b, n) => [[tx.people, 'osoby'], [tx.shop, 'koszyk'], [tx.best, 'topka']].slice(n, n + 1).map(([tytul, ikona]) => (b.some(Boolean) ? [ui.sekcja(e(ikona), `${tytul}:`), ...b.filter(Boolean)].join('\n') : ''))[0]).filter(Boolean);
  return ui.panel({
    title: tx.title,
    blocks: [{ text: bloki[0], ikona: 'statystyki' }, ...bloki.slice(1).flatMap((b) => ['sep', b]), 'sep', ui.cta(`${tx.thanks} Następna aktualizacja: ${ui.ts(nastepne(Date.now()) / 1000)}`, e('zegar'))],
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
  for (const k of ZYWE) await registry.refresh(guild, k).catch((err) => console.error(`⚠️ Panel ${k}:`, err.message)); // bez zmian = bez edycji
  await liczniki.odswiez(guild);
}

module.exports = { name: 'statystyki', tick };
