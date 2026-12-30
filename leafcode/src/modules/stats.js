// 🍂 LeafCode︲STATYSTYKI: #statystyki (żywe liczby całego sklepu), #czy·legit (potwierdzone zakupy, oceny i głosy w jednym miejscu) i #dzienne·statystyki (kto wszedł, tickety, legit checki i sprzedaż z dzisiaj + rekordy).
// Panele i liczniki na górze serwera odświeżają się same co config.stats.everyMin min – o „okrągłych” godzinach (12:05, 12:10…),
// więc po restarcie nic się nie przesuwa. O północy dzień liczy się od nowa. Wiersz pojawia się dopiero, gdy jest co pokazać.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { rekord, statyDnia } = require('./lc.js');
const liczniki = require('../services/liczniki.js');
const { Sale, Review, Ticket, InviteJoin, LegitCheck, LegitVote } = require('../db/models');

const { e } = ui;
const CO_MS = Math.max(1, config.stats.everyMin) * 60 * 1000;
const nastepne = (ms) => Math.floor(ms / CO_MS) * CO_MS + CO_MS;

const srednia = async (guildId, ile = true) => {
  const [o] = await Review.aggregate([{ $match: { guildId } }, { $group: { _id: null, n: { $sum: 1 }, sr: { $avg: { $avg: ['$ratings.quality', '$ratings.time', '$ratings.process'] } } } }]);
  return o ? ui.row('Średnia ocena', ui.code(`${o.sr.toFixed(1)}/5${ile ? ` (${ui.odm(o.n, 'opinia', 'opinie', 'opinii')})` : ''}`), e('gwiazda')) : null;
};

// ───────────── #czy·legit ─────────────
registry.register('trust', async (guild) => {
  const tx = config.texts.trust;
  const guildId = guild.id;
  const [ok, ocena, tak, nie] = await Promise.all([LegitCheck.countDocuments({ guildId, confirmed: true }), srednia(guildId), LegitVote.countDocuments({ guildId, vote: 'tak' }), LegitVote.countDocuments({ guildId, vote: 'nie' })]);
  const link = (kanal, napis, ikona) => {
    const url = ids.channelUrl(guildId, kanal);
    return url ? ui.linkButton(url, napis, e(ikona)) : null;
  };
  const wiersze = [ok ? ui.row('Potwierdzone projekty', ui.code(ok), e('legit')) : null, ocena, tak + nie ? ui.row('Pozytywne reakcje', ui.code(`${tak} z ${tak + nie}`), e('kciuk')) : null].filter(Boolean);
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'tarcza', wiersze.join('\n'))],
    rows: [ui.buttons(link('lc', tx.lc, 'legit'), link('reviews', tx.reviews, 'gwiazda'), link('legit', tx.votes, 'pinezka'))],
    banner: 'trust',
    footer: tx.title,
  });
});

// ───────────── #statystyki ─────────────
registry.register('stats', async (guild) => {
  const tx = config.texts.stats;
  const guildId = guild.id;
  const [lc, klienci, [s], ocena] = await Promise.all([
    liczniki.wartosc(guild, 'lc'),
    liczniki.wartosc(guild, 'clients'),
    Sale.aggregate([{ $match: { guildId } }, { $group: { _id: null, n: { $sum: 1 }, gr: { $sum: '$amountGr' }, max: { $max: '$amountGr' } } }]),
    srednia(guildId, false), // obok ikony serwera jest mało miejsca
  ]);
  const wiersze = [
    ui.row('Osoby na serwerze', ui.code(guild.memberCount), e('osoby')),
    klienci ? ui.row('Klienci', ui.code(klienci), e('serce')) : null,
    s ? ui.row('Zamówienia', ui.code(s.n), e('koszyk')) : null,
    s ? ui.row('Obrót', ui.code(ui.zl(s.gr)), e('pieniadze')) : null,
    s ? ui.row('Największe zamówienie', ui.code(ui.zl(s.max)), e('topka')) : null,
    lc ? ui.row('Legit checki', ui.code(lc), e('legit')) : null,
    ocena,
  ];
  return ui.panel({
    title: tx.title,
    blocks: [{ text: wiersze.filter(Boolean).join('\n'), thumbnail: guild.iconURL({ size: 256 }) || undefined }, 'sep', ui.cta(tx.thanks, e('serce'))],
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
      ui.row('Nowe osoby', ui.code(wbilo), e('osoby')),
      ui.row('Wyjścia', ui.code(wyszlo), e('wyjscie')),
      ui.row('Saldo', ui.code(`${saldo > 0 ? '+' : ''}${saldo}`), e(saldo < 0 ? 'minus' : 'plus')),
    ],
    [
      ui.row('Tickety', ui.code(otwarte), e('ticket')),
      ui.row('Legit checki', ui.code(s.n), e('legit')),
      otwarte ? ui.row('Realizacja', ui.code(`${Math.round((zrobione / otwarte) * 100)}%`), e('procent')) : null,
      ui.row('Obrót', ui.code(ui.zl(kwota.dzis)), e('pieniadze')),
    ],
    [
      naj ? ui.row('Rekord legit checków', `${ui.code(naj.n)} ${zDnia(naj.day)}`, e('medal')) : null,
      kwota.naj ? ui.row('Rekord obrotu', `${ui.code(ui.zl(kwota.naj.gr))} ${zDnia(kwota.naj.day)}`, e('topka')) : null,
    ],
  ].map((b) => b.filter(Boolean).join('\n')).filter(Boolean);
  return ui.panel({
    title: tx.title,
    blocks: [bloki.join('\n\n'), 'sep', ui.cta(`${tx.thanks} Następna aktualizacja: ${ui.ts(nastepne(Date.now()) / 1000)}`, e('zegar'))],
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
  for (const k of ['dailyStats', 'stats', 'trust']) await registry.refresh(guild, k);
  await liczniki.odswiez(guild);
}

module.exports = { name: 'statystyki', tick };
