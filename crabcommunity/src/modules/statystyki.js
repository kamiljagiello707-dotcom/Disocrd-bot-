// 🦀 CrabCommunity︲STATYSTYKI: wiadomości, minuty na głosowych i aktywne osoby dzień po dniu (MongoDB), liczniki u góry serwera i podsumowanie dnia w logach.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const liczniki = require('../services/liczniki.js');
const { DayStat, InviteJoin } = require('../db/models');
const { log } = require('../logs.js');
const { rozmowy } = require('./poziomy.js');

const { e } = ui;
const TX = config.texts.stats;
const wTickecie = (ch) => config.ticketCategories.some((k) => ids.categoryId(ch.guild.id, k.key) === ch.parentId);
const zapisz = (guildId, zmiana) => {
  const zapis = () => DayStat.updateOne({ guildId, day: ui.dzien() }, zmiana, { upsert: true });
  return zapis().catch((err) => (err.code === 11000 ? zapis() : Promise.reject(err)));
};
async function messageCreate(msg) {
  if (!msg.guild || msg.author?.bot || msg.system || wTickecie(msg.channel)) return;
  await zapisz(msg.guild.id, { $inc: { messages: 1 }, $addToSet: { users: msg.author.id } });
}

const godziny = (min) => ui.code(min ? ui.trwanie(min * 60000) : '0 min');
async function wDniu(guildId, day) {
  const od = ui.poczatekDnia(ui.naDate(day));
  const do_ = ui.poczatekDnia(ui.naDate(ui.plusDni(day, 1)));
  const [s, nowe, wyszly] = await Promise.all([DayStat.findOne({ guildId, day }).lean(), InviteJoin.countDocuments({ guildId, joinedAt: { $gte: od, $lt: do_ } }), InviteJoin.countDocuments({ guildId, leftAt: { $gte: od, $lt: do_ } })]);
  return { messages: s?.messages || 0, voiceMin: s?.voiceMin || 0, users: s?.users?.length || 0, nowe, wyszly };
}
const wiersze = (s) => [
  ui.row('Wiadomości', ui.code(s.messages), e('czat')),
  ui.row('Na Głosowych', godziny(s.voiceMin), e('mikrofon')),
  ui.row('Aktywne Osoby', ui.code(s.users), e('osoby')),
  ui.row('Nowe Osoby', ui.code(s.nowe), e('nowa_osoba')),
  ui.row('Wyjścia', ui.code(s.wyszly), e('wyjscie')),
];
async function widok(guild) {
  const dzis = ui.dzien();
  const od = ui.plusDni(dzis, -6);
  const [d, tydzien, nowe] = await Promise.all([wDniu(guild.id, dzis), DayStat.find({ guildId: guild.id, day: { $gte: od } }).lean(), InviteJoin.countDocuments({ guildId: guild.id, joinedAt: { $gte: ui.poczatekDnia(ui.naDate(od)) } })]);
  const suma = (k) => tydzien.reduce((n, x) => n + (x[k] || 0), 0);
  return ui.panel({
    title: TX.title,
    blocks: [
      [ui.sekcja(e('statystyki'), 'Dziś:'), ...wiersze(d)].join('\n'),
      'sep',
      [ui.sekcja(e('kalendarz'), 'Ostatnie 7 Dni:'), ui.row('Wiadomości', ui.code(suma('messages')), e('czat')), ui.row('Na Głosowych', godziny(suma('voiceMin')), e('mikrofon')), ui.row('Aktywne Osoby', ui.code(new Set(tydzien.flatMap((x) => x.users)).size), e('osoby')), ui.row('Nowe Osoby', ui.code(nowe), e('nowa_osoba'))].join('\n'),
    ],
    ephemeral: true,
  });
}
// po północy: podsumowanie wczorajszego dnia dla administracji (raz, także po restarcie)
async function podsumowanie(guild) {
  const dzis = ui.dzien();
  const ost = state.get(guild.id).settings.dayReport;
  if (ost === dzis) return;
  await state.ustaw(guild.id, 'settings', 'dayReport', dzis);
  if (!ost) return;
  const wczoraj = ui.plusDni(dzis, -1);
  const naj = await DayStat.findOne({ guildId: guild.id, day: { $lt: wczoraj } }).sort({ messages: -1 }).lean();
  const s = await wDniu(guild.id, wczoraj);
  await log(guild, 'serwer', 'Podsumowanie Dnia', [ui.row('Dzień', ui.code(ui.dataTxt(ui.naDate(wczoraj))), e('kalendarz')), ...wiersze(s), naj && s.messages > naj.messages ? ui.quote('**Nowy rekord** wiadomości w __jeden dzień__!', e('ogien')) : null]);
}

let nr = 0;
async function tick(guild) {
  const osoby = rozmowy(guild);
  if (osoby.length) await zapisz(guild.id, { $inc: { voiceMin: osoby.length }, $addToSet: { users: { $each: osoby.map((m) => m.id) } } });
  await podsumowanie(guild);
  nr += 1;
  if (nr % config.stats.everyMin === 0) await liczniki.odswiez(guild);
}

module.exports = { name: 'statystyki', events: { messageCreate }, tick, widok };
