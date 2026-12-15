// 🎮 TanieGierki︲sprzedawcy z limitem: nick „Nick [30]” ustawia bot i pilnuje go – sprzedawca nie zmieni go sam.
// Limit = ile max może mieć nierozliczonej kasy (do oddania sklepowi). Pełny limit → nie przejmie nowego zakupu, dopóki się nie rozliczy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Seller, Sale } = require('../db/models');
const { log, kto } = require('../logs.js');

const S = config.sellers;
const wymuszone = new Map(); // `${guildId}:${userId}` → nick, który ma mieć sprzedawca

const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Sprzedawca';
const limitZl = (gr) => Math.floor(Number(gr || 0) / 100);

async function saldo(guildId, userId) {
  const [r] = await Sale.aggregate([{ $match: { guildId, sellerId: userId, settled: false } }, { $group: { _id: null, shop: { $sum: '$shopGr' }, obrot: { $sum: '$amountGr' }, n: { $sum: 1 } } }]);
  return { shopGr: r?.shop || 0, obrotGr: r?.obrot || 0, ile: r?.n || 0 };
}

// nick wg wzoru – max 32 znaki (Discord), w razie czego skracamy samą nazwę
function nickDla(s, zostaloGr = s.limitGr) {
  const zmienne = { limit: limitZl(s.limitGr), zostalo: limitZl(Math.max(0, zostaloGr)) };
  const bezNicku = ui.fill(S.nickFormat, { ...zmienne, nick: '' });
  const miejsce = Math.max(1, 32 - bezNicku.length);
  return ui.fill(S.nickFormat, { ...zmienne, nick: s.baseNick.slice(0, miejsce) }).trim();
}
async function oczekiwany(s) {
  if (!/\{zostalo\}/.test(S.nickFormat)) return nickDla(s);
  const { shopGr } = await saldo(s.guildId, s.userId);
  return nickDla(s, s.limitGr - shopGr);
}

// ustaw nick, jeśli się nie zgadza (bot nie zmieni nicku właściciela serwera ani osoby z wyższą rolą)
async function wymus(member, s) {
  if (!member || !s?.active) return false;
  const nick = await oczekiwany(s);
  wymuszone.set(`${member.guild.id}:${member.id}`, nick);
  if (member.nickname === nick) return false;
  if (!member.manageable) {
    console.error(`⚠️ Nie mogę zmienić nicku ${member.user.tag} – rola bota musi być wyżej niż rola sprzedawcy.`);
    return false;
  }
  await member.setNickname(nick, 'Limit sprzedawcy').catch((e) => console.error('⚠️ Nick sprzedawcy:', e.message));
  return true;
}

async function dodaj(guild, member, limitGr, byId) {
  const istnieje = await Seller.findOne({ guildId: guild.id, userId: member.id });
  const baseNick = istnieje?.active ? istnieje.baseNick : czysty(member.nickname || member.user.globalName || member.user.username);
  const s = await Seller.findOneAndUpdate(
    { guildId: guild.id, userId: member.id },
    { $set: { limitGr, active: true, addedBy: byId, baseNick }, $setOnInsert: { originalNick: member.nickname || null } },
    { upsert: true, new: true, runValidators: true },
  );
  if (istnieje && !istnieje.active) await Seller.updateOne({ _id: s._id }, { originalNick: member.nickname || null });
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && !member.roles.cache.has(rola)) await member.roles.add(rola, 'Dodany sprzedawca').catch(() => {});
  await wymus(member, s);
  return { seller: s, nowy: !istnieje?.active };
}

async function usun(guild, userId) {
  const s = await Seller.findOneAndUpdate({ guildId: guild.id, userId, active: true }, { active: false }, { new: true });
  if (!s) return null;
  wymuszone.delete(`${guild.id}:${userId}`);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member) {
    const rola = ids.roleId(guild.id, 'seller');
    if (rola) await member.roles.remove(rola, 'Usunięty sprzedawca').catch(() => {});
    if (member.manageable) await member.setNickname(s.originalNick || null, 'Usunięty sprzedawca').catch(() => {});
  }
  return s;
}

// blokada przejęcia zakupu przy pełnym limicie (administracja bez limitu)
async function blokadaLimitu(guild, member) {
  if (!S.blockOverLimit || ids.isAdmin(member)) return null;
  const s = await Seller.findOne({ guildId: guild.id, userId: member.id, active: true }).lean();
  if (!s) return null;
  const { shopGr } = await saldo(guild.id, member.id);
  if (shopGr < s.limitGr) return null;
  return `Masz **pełny limit**! Do oddania: ${ui.code(ui.zl(shopGr))} z ${ui.code(ui.zl(s.limitGr))}. **Rozlicz się** w __panelu sprzedawcy__, a potem lecimy dalej!`;
}

// zrealizowany zakup → sprzedaż do rozliczenia (tylko jeśli realizuje sprzedawca)
async function zapiszSprzedaz(guild, userId, t) {
  const s = await Seller.findOne({ guildId: guild.id, userId, active: true }).lean();
  if (!s) return null;
  const shopGr = Math.round((t.priceGr * (100 - S.sellerCut)) / 100);
  const sale = await Sale.create({ guildId: guild.id, sellerId: userId, ticketCode: t.code, product: `${t.qty}x ${t.product}`, clientId: t.userId, amountGr: t.priceGr, shopGr }).catch((e) => {
    if (e.code === 11000) return null; // ten ticket już jest w sprzedażach
    throw e;
  });
  if (!sale) return null;
  const { shopGr: suma } = await saldo(guild.id, userId);
  const member = await guild.members.fetch(userId).catch(() => null);
  await wymus(member, s);
  await log(guild, 'finanse', 'Nowa Sprzedaż', [ui.row('Sprzedawca', `<@${userId}>`), ui.row('Zamówienie', ui.code(sale.product)), ui.row('Kwota', ui.code(ui.zl(sale.amountGr))), ui.row('Do Oddania', ui.code(ui.zl(shopGr))), ui.row('Saldo', ui.code(`${ui.zl(suma)} / ${ui.zl(s.limitGr)}`))]);
  if (suma >= s.limitGr && member)
    await member
      .send(ui.panel({ title: 'Limit Osiągnięty', small: true, blocks: [ui.quote(`**Twój limit** na ${ui.marka()} jest __pełny__: ${ui.code(`${ui.zl(suma)} / ${ui.zl(s.limitGr)}`)}.`, ui.e('warn')), ui.cta('**Rozlicz się** w __panelu sprzedawcy__ - do tego czasu nie przejmiesz nowego zakupu.')], footer: 'Panel Sprzedawcy' }))
      .catch(() => {});
  return sale;
}

// ktoś zmienił nick sprzedawcy (albo sprzedawca sam) → wraca jak było
async function guildMemberUpdate(stary, nowy) {
  const klucz = `${nowy.guild.id}:${nowy.id}`;
  if (!wymuszone.has(klucz)) return; // zmiany zrobione przez bota mają już dobry nick – niżej wychodzą same
  if (stary.nickname === nowy.nickname && !stary.partial) return;
  const s = await Seller.findOne({ guildId: nowy.guild.id, userId: nowy.id, active: true }).lean();
  if (!s) return wymuszone.delete(klucz);
  const nick = await oczekiwany(s);
  if (nowy.nickname === nick) return null;
  await wymus(nowy, s);
  await nowy
    .send(ui.panel({ title: 'Nick Sprzedawcy', small: true, blocks: [ui.quote(`Hola hola! Nicku z **limitem** nie zmienisz __sam__ - wrócił do ${ui.code(nick)}.`, e('warn')), ui.cta('Chcesz inny nick albo wyższy limit? **Napisz** do __administracji__!')], footer: 'Panel Sprzedawcy' }))
    .catch(() => {});
  return log(nowy.guild, 'ogolne', 'Próba Zmiany Nicku', [ui.row('Sprzedawca', kto(nowy.user)), ui.row('Próbował', ui.code(nowy.nickname || '(brak)')), ui.row('Przywrócono', ui.code(nick))], { user: nowy.user });
}
const { e } = ui;

// start: wszyscy sprzedawcy dostają swój nick (i trafiają do pilnowania)
async function onReady(client) {
  const lista = await Seller.find({ active: true }).lean();
  let n = 0;
  for (const s of lista) {
    const guild = client.guilds.cache.get(s.guildId);
    const member = guild && (await guild.members.fetch(s.userId).catch(() => null));
    if (!member) continue;
    if (await wymus(member, s)) n += 1;
  }
  if (n) console.log(`✅ Poprawiono nicki sprzedawców: ${n}`);
}

module.exports = { saldo, nickDla, oczekiwany, wymus, dodaj, usun, blokadaLimitu, zapiszSprzedaz, guildMemberUpdate, onReady, czysty };
