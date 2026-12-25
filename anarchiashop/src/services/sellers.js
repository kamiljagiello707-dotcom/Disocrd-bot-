// ⚔️ AnarchiaShop︲SPRZEDAWCY: kto sprzedaje, dodawanie i usuwanie (rola „Sprzedawca” + wpis w bazie) i zapis każdej sprzedaży.
// Skład zmienia Panel Ownera albo /sprzedawca. Rola nadana lub zabrana ręcznie na Discordzie liczy się tak samo (modules/seller.js → sync).
// Od tej listy liczą się: rozliczenia (modules/settlements.js), Nasza Kadra i Panel Sprzedawcy.
const config = require('../config.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Seller, Sale } = require('../db/models');

const aktywni = (guildId, filtr = {}) => Seller.find({ guildId, active: true, ...filtr }).sort({ since: 1 }).lean();
const aktywny = (guildId, userId) => Seller.findOne({ guildId, userId, active: true }).lean();
// nick bez dopisku w nawiasie („Steve [50 PLN]” → „Steve”)
const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Sprzedawca';

// ───────────── wpis w bazie (atomowo – kliknięcie i zdarzenie z Discorda nie zrobią tego dwa razy) ─────────────
// → true = osoba dopiero teraz zaczyna albo przestaje sprzedawać
async function wlacz(member, byId = null) {
  const kto = { guildId: member.guild.id, userId: member.id };
  const stary = await Seller.findOneAndUpdate({ ...kto, active: false }, { active: true, since: new Date(), addedBy: byId });
  if (stary) return true;
  // właściciel nie płaci rozliczeń sam sobie (Panel Rozliczeń → Kto Płaci)
  const r = await Seller.updateOne(kto, { $setOnInsert: { active: true, free: ids.isOwner(member), since: new Date(), addedBy: byId } }, { upsert: true });
  return r.upsertedCount > 0;
}
const wylacz = async (guildId, userId) => (await Seller.updateOne({ guildId, userId, active: true }, { active: false })).modifiedCount > 0;
// nowy skład → panele i termin pierwszego rozliczenia
async function poZmianie(guild) {
  await require('../modules/settlements.js').zaplanuj(guild);
  for (const k of ['settlements', 'settlePanel']) registry.refreshSoon(guild, k);
}

async function dodaj(guild, member, byId) {
  const nowa = await wlacz(member, byId);
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && !member.roles.cache.has(rola)) await member.roles.add(rola, `${config.name} – sprzedawca`);
  if (nowa) await poZmianie(guild);
  return nowa;
}
// (osoby mogło już nie być na serwerze – wtedy zostaje sam wpis w bazie)
async function usun(guild, userId) {
  const byla = await wylacz(guild.id, userId);
  const member = await guild.members.fetch(userId).catch(() => null);
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && member?.roles.cache.has(rola)) await member.roles.remove(rola, `${config.name} – koniec sprzedaży`);
  if (byla) await poZmianie(guild);
  return byla;
}

// ───────────── sprzedaż = zrealizowany ticket ─────────────
async function zapiszSprzedaz(guildId, sellerId, t) {
  await Sale.create({ guildId, sellerId, ticketCode: t.code, product: t.product, clientId: t.userId, amountGr: t.priceGr, method: t.method }).catch((err) => {
    if (err.code !== 11000) throw err; // ten ticket jest już zapisany
  });
}

module.exports = { aktywni, aktywny, czysty, wlacz, wylacz, poZmianie, dodaj, usun, zapiszSprzedaz };
