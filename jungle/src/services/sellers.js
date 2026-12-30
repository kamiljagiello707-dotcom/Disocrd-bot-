// 🐒 JungleExchange︲EXCHANGERZY: kto robi wymiany, dodawanie i usuwanie (rola „Exchanger” + wpis w bazie), limit w nicku i zapis każdej wymiany.
// Skład zmienia Panel Ownera albo /exchanger. Rola nadana lub zabrana ręcznie na Discordzie liczy się tak samo (modules/seller.js → sync).
// Od tej listy liczą się: rozliczenia (modules/settlements.js), Nasza Kadra i Panel Exchangera.
const config = require('../config.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Seller, Sale } = require('../db/models');

const aktywni = (guildId, filtr = {}) => Seller.find({ guildId, active: true, ...filtr }).sort({ since: 1 }).lean();
const aktywny = (guildId, userId) => Seller.findOne({ guildId, userId, active: true }).lean();
// nick bez dopisku w nawiasie („Malina [ MAX 50 PLN ]” → „Malina”)
const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Exchanger';

// ───────────── limit w nicku: „Malina [LIMIT 100]” (bez limitu: „[LIMIT ∞]”) ─────────────
const limitTxt = (gr) => (gr ? String(gr % 100 ? (gr / 100).toFixed(2) : gr / 100) : config.sellers.noLimit);
// spacje w środku mogą być inne niż w configu („[ LIMIT 100 PLN ]” z poprzedniej wersji) – bot i tak pozna swój dopisek
const wzor = (s) => (s.match(/[\p{L}\d]+|\S/gu) || []).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*');
const [PRZED, PO = ''] = config.sellers.nick.split('{limit}').map(wzor);
const DOPISEK = new RegExp(`\\s*${PRZED}[^\\[\\]]*${PO}\\s*$`);
const bezLimitu = (nick) => String(nick || '').replace(DOPISEK, '').trim();
// s = wpis z bazy; ktoś już nie robi wymian → dopisek znika (nicku właściciela serwera i osób nad botem Discord nie da ruszyć)
async function ustawNick(member, s) {
  if (!config.sellers.nick || !member?.manageable) return;
  const goly = bezLimitu(member.displayName);
  const dopisek = s?.active ? config.sellers.nick.replace('{limit}', limitTxt(s.limitGr)) : '';
  let nick = goly;
  while (nick.length > 32 - dopisek.length) nick = [...nick].slice(0, -1).join('').trim(); // po znaku, żeby nie przeciąć emotki na pół
  nick += dopisek;
  if (nick === member.displayName) return;
  await member.setNickname(nick === member.user.displayName ? null : nick, `${config.name} – limit exchangera`).catch((err) => console.error('⚠️ Nick exchangera:', err.message));
}
// wszyscy aktywni (po starcie bota i po aktualizacji)
async function ustawNicki(guild) {
  for (const s of await aktywni(guild.id)) await ustawNick(await guild.members.fetch(s.userId).catch(() => null), s);
}
async function zmienLimit(guild, member, limitGr) {
  const stary = await Seller.findOneAndUpdate({ guildId: guild.id, userId: member.id, active: true }, { limitGr }).lean();
  if (!stary) return null;
  await ustawNick(member, { ...stary, limitGr });
  return stary;
}

// ───────────── wpis w bazie (atomowo – kliknięcie i zdarzenie z Discorda nie zrobią tego dwa razy) ─────────────
// → true = osoba dopiero teraz zaczyna albo przestaje robić wymiany
async function wlacz(member, byId = null, limitGr = 0) {
  const kto = { guildId: member.guild.id, userId: member.id };
  // ktoś wraca do wymian → czysta karta, bez starego zawieszenia
  const stary = await Seller.findOneAndUpdate({ ...kto, active: false }, { active: true, since: new Date(), addedBy: byId, limitGr, suspendedAt: null, suspendedBy: null, suspendReason: '' });
  // właściciel nie płaci rozliczeń sam sobie (Panel Rozliczeń → Kto Płaci)
  const nowy = stary || (await Seller.updateOne(kto, { $setOnInsert: { active: true, free: ids.isOwner(member), since: new Date(), addedBy: byId, limitGr } }, { upsert: true })).upsertedCount > 0;
  if (nowy) await ustawNick(member, { active: true, limitGr });
  return Boolean(nowy);
}
async function wylacz(guild, userId) {
  const byl = await Seller.findOneAndUpdate({ guildId: guild.id, userId, active: true }, { active: false }).lean();
  if (!byl) return false;
  await ustawNick(await guild.members.fetch(userId).catch(() => null), null);
  await require('./klodka.js').pusta(guild, byl.categoryId); // z ticketami w środku zniknie dopiero po ostatnim z nich
  return true;
}
// nowy skład → panele i termin pierwszego rozliczenia
async function poZmianie(guild) {
  await require('../modules/settlements.js').zaplanuj(guild);
  for (const k of ['settlements', 'settlePanel']) registry.refreshSoon(guild, k);
}

async function dodaj(guild, member, byId, limitGr) {
  const nowa = await wlacz(member, byId, limitGr);
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && !member.roles.cache.has(rola)) await member.roles.add(rola, `${config.name} – exchanger`);
  if (nowa) await poZmianie(guild);
  return nowa;
}
// (osoby mogło już nie być na serwerze – wtedy zostaje sam wpis w bazie)
async function usun(guild, userId) {
  const byla = await wylacz(guild, userId);
  const member = await guild.members.fetch(userId).catch(() => null);
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && member?.roles.cache.has(rola)) await member.roles.remove(rola, `${config.name} – koniec współpracy`);
  if (byla) await poZmianie(guild);
  return byla;
}

// co wymienia (karta na #nasza·kadra) → false = ta osoba już u nas nie wymienia
const zmienSkille = async (guildId, userId, skills) => (await Seller.updateOne({ guildId, userId, active: true }, { skills })).matchedCount > 0;

// ───────────── jedna zrobiona wymiana = jeden wpis ─────────────
async function zapiszWymiane(guildId, sellerId, t) {
  const { from, to, feeGr } = t.order;
  await Sale.create({ guildId, sellerId, ticketCode: t.code, product: t.product, clientId: t.userId, amountGr: t.priceGr, from, to, feeGr }).catch((err) => {
    if (err.code !== 11000) throw err; // ten ticket jest już zapisany
  });
}

module.exports = { aktywni, aktywny, czysty, limitTxt, bezLimitu, ustawNick, ustawNicki, zmienLimit, zmienSkille, wlacz, wylacz, poZmianie, dodaj, usun, zapiszWymiane };
