const config = require('../config.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const { Seller, Sale } = require('../db/models');

const aktywni = (guildId, filtr = {}) => Seller.find({ guildId, active: true, ...filtr }).sort({ since: 1 }).lean();
const aktywny = (guildId, userId) => Seller.findOne({ guildId, userId, active: true }).lean();
const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Developer';

const limitTxt = (gr) => (gr ? String(gr % 100 ? (gr / 100).toFixed(2) : gr / 100) : config.sellers.noLimit);
const wzor = (s) => (s.match(/[\p{L}\d]+|\S/gu) || []).map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*');
const [PRZED, PO = ''] = config.sellers.nick.split('{limit}').map(wzor);
const DOPISEK = new RegExp(`\\s*${PRZED}[^\\[\\]]*${PO}\\s*$`);
const bezLimitu = (nick) => String(nick || '').replace(DOPISEK, '').trim();
async function ustawNick(member, s) {
  if (!config.sellers.nick || !member?.manageable) return;
  const goly = bezLimitu(member.displayName);
  const dopisek = s?.active && limitTxt(s.limitGr) ? config.sellers.nick.replace('{limit}', limitTxt(s.limitGr)) : '';
  let nick = goly;
  while (nick.length > 32 - dopisek.length) nick = [...nick].slice(0, -1).join('').trim();
  nick += dopisek;
  if (nick === member.displayName) return;
  await member.setNickname(nick === member.user.displayName ? null : nick, `${config.name} – limit developera`).catch((err) => console.error('⚠️ Nick developera:', err.message));
}
async function ustawNicki(guild) {
  for (const s of await aktywni(guild.id)) await ustawNick(await guild.members.fetch(s.userId).catch(() => null), s);
}
async function zmienLimit(guild, member, limitGr) {
  const stary = await Seller.findOneAndUpdate({ guildId: guild.id, userId: member.id, active: true }, { limitGr }).lean();
  if (!stary) return null;
  await ustawNick(member, { ...stary, limitGr });
  return stary;
}

async function wlacz(member, byId = null, limitGr = 0) {
  const kto = { guildId: member.guild.id, userId: member.id };
  const stary = await Seller.findOneAndUpdate({ ...kto, active: false }, { active: true, since: new Date(), addedBy: byId, limitGr, suspendedAt: null, suspendedBy: null, suspendReason: '' });
  const nowy = stary || (await Seller.updateOne(kto, { $setOnInsert: { active: true, free: ids.isOwner(member), since: new Date(), addedBy: byId, limitGr } }, { upsert: true })).upsertedCount > 0;
  if (nowy) await ustawNick(member, { active: true, limitGr });
  return Boolean(nowy);
}
async function wylacz(guild, userId) {
  const byl = await Seller.findOneAndUpdate({ guildId: guild.id, userId, active: true }, { active: false }).lean();
  if (!byl) return false;
  await ustawNick(await guild.members.fetch(userId).catch(() => null), null);
  await require('./klodka.js').pusta(guild, byl.categoryId);
  return true;
}
async function poZmianie(guild) {
  await require('../modules/settlements.js').zaplanuj(guild);
  for (const k of ['settlements', 'settlePanel']) registry.refreshSoon(guild, k);
}

async function dodaj(guild, member, byId, limitGr) {
  const nowa = await wlacz(member, byId, limitGr);
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && !member.roles.cache.has(rola)) await member.roles.add(rola, `${config.name} – developer`);
  if (nowa) await poZmianie(guild);
  return nowa;
}
async function dodatkoweRangi(guild, member, klucze = []) {
  let doszly = false;
  for (const k of klucze || []) {
    const id = ids.roleId(guild.id, k);
    if (!id || member.roles.cache.has(id)) continue;
    await member.roles.add(id, `${config.name} – stanowisko w zespole`);
    doszly = true;
  }
  return doszly;
}
async function zabierzDodatkowe(guild, member) {
  for (const k of new Set(config.recruit.positions.flatMap((p) => p.extra || []))) {
    const id = ids.roleId(guild.id, k);
    if (id && member?.roles.cache.has(id)) await member.roles.remove(id, `${config.name} – koniec współpracy`).catch((err) => console.error(`⚠️ Ranga ${k}:`, err.message));
  }
}
async function usun(guild, userId) {
  const byla = await wylacz(guild, userId);
  const member = await guild.members.fetch(userId).catch(() => null);
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && member?.roles.cache.has(rola)) await member.roles.remove(rola, `${config.name} – koniec współpracy`);
  await zabierzDodatkowe(guild, member);
  if (byla) await poZmianie(guild);
  return byla;
}

const zmienSkille = async (guildId, userId, skills) => (await Seller.updateOne({ guildId, userId, active: true }, { skills })).matchedCount > 0;

async function zapiszSprzedaz(guildId, sellerId, t) {
  await Sale.create({ guildId, sellerId, ticketCode: t.code, product: t.product, clientId: t.userId, amountGr: t.priceGr, method: t.method }).catch((err) => {
    if (err.code !== 11000) throw err;
  });
}

module.exports = { aktywni, aktywny, czysty, limitTxt, bezLimitu, ustawNick, ustawNicki, zmienLimit, zmienSkille, wlacz, wylacz, poZmianie, dodaj, dodatkoweRangi, usun, zapiszSprzedaz };
