// 💧 Anatrade™︲SPRZEDAWCY: dodanie, zmiana limitu i koniec współpracy – jedna droga dla Panelu Admina, rekrutacji i /sprzedawca.
// Limit widać w nicku („Colaq [LIMIT 200]”) – ustawia go i pilnuje services/sellers.js.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const uslugi = require('../services/sellers.js');
const team = require('./team.js');
const { Seller } = require('../db/models');

const { e } = ui;
// kogo nie da się dodać → powód albo null
const nieWolno = (ktoRobi, member) => {
  if (!member) return 'Tej osoby **nie ma** na __serwerze__.';
  if (member.user.bot) return 'To jest **bot**.';
  return ids.swojeKonto(ktoRobi, member.id) ? config.texts.errors.self : null;
};
// bot nie zmieni nicku właściciela serwera ani osoby, która ma rolę wyżej od niego
const uwagaNick = (member, ok) => (ok ? '' : member.id === member.guild.ownerId ? ' **Nick** ustaw ręcznie - Discord nie pozwala zmieniać nicku __właściciela serwera__.' : ' **Przesuń** rolę bota wyżej, żeby mógł ustawić __nick__.');
// „200” albo „200.50” (do okienek)
const kwotaPole = (gr) => (gr % 100 ? (gr / 100).toFixed(2) : String(gr / 100));

async function zmienLimit(guild, member, limitGr, byId) {
  const stary = await Seller.findOneAndUpdate({ guildId: guild.id, userId: member.id, active: true }, { limitGr }, { runValidators: true }).lean();
  if (!stary) return null;
  const s = { ...stary, limitGr };
  const nickOk = await uslugi.wymus(member, s);
  if (stary.limitGr !== limitGr) await team.zmiana(guild, { tytul: 'Zmiana Limitu', byId, osoba: member, kogo: 'Sprzedawca', wiersze: [['Limit', `${ui.code(ui.zl(stary.limitGr))} ➜ ${ui.code(ui.zl(limitGr))}`, 'portfel']] });
  for (const k of ['admin', 'percents']) require('../panels/registry.js').refreshSoon(guild, k);
  return `<@${member.id}> ma teraz limit ${ui.code(ui.zl(limitGr))}.${uwagaNick(member, nickOk)}`;
}

async function dodaj(guild, member, limitGr, byId) {
  if (await uslugi.aktywny(guild.id, member.id)) return zmienLimit(guild, member, limitGr, byId);
  const { nickOk } = await uslugi.dodaj(guild, member, limitGr, byId);
  const limit = ['Limit', ui.code(ui.zl(limitGr)), 'portfel'];
  await team.zmiana(guild, { tytul: 'Nowy Sprzedawca', byId, osoba: member, kogo: 'Sprzedawca', wiersze: [limit], pv: [limit, ['Dodaj Swoje Dane', ids.channelMention(guild.id, 'payData', '#dane-płatnicze'), 'karta']] });
  return `<@${member.id}> sprzedaje z limitem ${ui.code(ui.zl(limitGr))}.${uwagaNick(member, nickOk)}`;
}

async function usun(guild, userId, { byId, powod, tytul = 'Wyrzucenie Sprzedawcy' } = {}) {
  const { shopGr } = await uslugi.saldo(guild.id, userId);
  if (!(await uslugi.usun(guild, userId))) return null;
  const user = (await guild.client.users.fetch(userId).catch(() => null)) || { id: userId, send: async () => null };
  await team.zmiana(guild, { tytul, byId, osoba: user, kogo: 'Sprzedawca', wiersze: [powod ? ['Powód', ui.code(powod), 'olowek'] : null, shopGr ? ['Do Oddania', ui.code(ui.zl(shopGr)), 'portfel'] : null] });
  return `<@${userId}> **nie jest** już __sprzedawcą__.${shopGr ? ` Zostało do oddania ${ui.code(ui.zl(shopGr))}.` : ''}`;
}

// okienko „Dodaj Sprzedawcę” / „Zmień Limit” (Panel Admina)
const okienko = (customId, { userId, limitGr } = {}) =>
  ui.modal(customId, userId ? 'Zmień Limit' : 'Dodaj Sprzedawcę', [
    userId ? null : { id: 'user', label: 'Osoba', type: 'user', maxValues: 1 },
    { id: 'limit', label: `Limit (${config.currency})`, placeholder: `np. ${config.sellers.defaultLimit}`, value: kwotaPole(limitGr ?? config.sellers.defaultLimit * 100), max: 10 },
  ]);

// sprzedawca wyszedł z serwera → traci limit (karta pokaże, ile zostało do oddania)
async function guildMemberRemove(member) {
  if (await uslugi.aktywny(member.guild.id, member.id)) await usun(member.guild, member.id, { powod: 'Wyjście z serwera', tytul: 'Koniec Współpracy' });
}

module.exports = { name: 'sprzedawcy', onReady: uslugi.onReady, tick: uslugi.tick, events: { guildMemberUpdate: uslugi.guildMemberUpdate, guildMemberRemove }, nieWolno, dodaj, zmienLimit, usun, okienko, kwotaPole, uwagaNick };
