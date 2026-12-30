// 🐒 JungleExchange︲RAPORT DNIA: zaraz po północy właściciel dostaje podsumowanie wczoraj (na #logi·finansów i na PV) – obrót, prowizje, wymiany,
// legitki, nowe osoby i kto wymienił najwięcej. Dzień bez ruchu = bez raportu. Bot stał o północy? Raport leci zaraz po starcie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const state = require('../state.js');
const liczby = require('../services/liczby.js');
const { LegitCheck, Review, Ticket, InviteJoin } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const R = config.raport;
const TX = config.texts.raport;

// dzień „2026-12-28” → { wiersze, sekcje } albo null (nic się nie działo)
async function policz(guild, day) {
  const guildId = guild.id;
  const [od, doKiedy, dzienWczesniej] = [day, ui.plusDni(day, 1), ui.plusDni(day, -1)].map((d) => ui.poczatekDnia(ui.naDate(d)));
  const zakres = { $gte: od, $lt: doKiedy };
  const [s, przed, [naj], lc, opinie, tickety, wbilo, wyszlo] = await Promise.all([
    liczby.wymiany(guildId, od, doKiedy), liczby.wymiany(guildId, dzienWczesniej, od), liczby.ranking(guildId, od, doKiedy, 1),
    LegitCheck.countDocuments({ guildId, day }), Review.countDocuments({ guildId, createdAt: zakres }), Ticket.countDocuments({ guildId, createdAt: zakres }),
    InviteJoin.countDocuments({ guildId, joinedAt: zakres }), InviteJoin.countDocuments({ guildId, leftAt: zakres }),
  ]);
  if (!s.n && !lc && !opinie && !tickety && !wbilo && !wyszlo) return null;
  const jest = (n, wiersz) => (n ? wiersz : null);
  return [
    [ui.row('Dzień', ui.code(ui.dataTxt(ui.naDate(day))), e('kalendarz')), ui.row('Obrót', ui.code(ui.zl(s.gr)), e('pieniadze')), jest(s.fee, ui.row('Prowizje', ui.code(ui.zl(s.fee)), e('procent'))), jest(przed.gr, ui.row('Dzień Wcześniej', ui.code(ui.zl(przed.gr)), e('zegar'))), ui.row('Wymiany', ui.code(s.n), e('wymiana')), naj ? ui.row('Najlepszy Wynik', `<@${naj._id}> ${ui.code(ui.zl(naj.gr))}`, e('topka')) : null],
    [jest(tickety, ui.row('Nowe Tickety', ui.code(tickety), e('ticket'))), jest(lc, ui.row('Legit Checki', ui.code(lc), e('legit'))), jest(opinie, ui.row('Opinie', ui.code(opinie), e('gwiazda'))), jest(wbilo, ui.row('Nowe Osoby', ui.code(wbilo), e('osoby'))), jest(wyszlo, ui.row('Wyszło', ui.code(wyszlo), e('wyjscie')))],
  ].map((b) => b.filter(Boolean)).filter((b) => b.length);
}
async function wyslij(guild, day) {
  const bloki = await policz(guild, day);
  if (!bloki) return false;
  await log(guild, 'finanse', TX.title, bloki.flat());
  if (R.pv === false) return true;
  const wl = await guild.fetchOwner().catch(() => null);
  await wl?.send(ui.panel({ title: TX.title, blocks: bloki.flatMap((b, n) => [n ? 'sep' : null, b.join('\n')]), footer: TX.title })).catch(() => {});
  return true;
}
const robie = new Set();
async function tick(guild) {
  if (R.on === false || robie.has(guild.id)) return;
  const dzis = ui.dzien();
  const ostatni = state.get(guild.id).settings.raport;
  if (ostatni === dzis) return;
  robie.add(guild.id);
  try {
    await state.ustaw(guild.id, 'settings', 'raport', dzis); // najpierw zapis – restart w trakcie nie wyśle dwóch
    if (ostatni) await wyslij(guild, ui.plusDni(dzis, -1)); // pierwszy dzień bota – jeszcze nie ma czego podsumować
  } finally {
    robie.delete(guild.id);
  }
}

module.exports = { name: 'raport dnia', tick, wyslij };
