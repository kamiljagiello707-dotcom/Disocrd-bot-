// 💙 kxnto™︲sprzedawcy z limitem: nick „nick [Limit 40PLN]” ustawia bot i pilnuje go – sprzedawca nie zmieni go sam.
// Opłata dla studia = X% zarobku ze zleceń (Panel Ownera → Ustawienia Rozliczeń), minimum Y zł na jedno rozliczenie.
// Limit = ile max może mieć nierozliczonej opłaty. Pełny limit → nie przejmie nowego zlecenia, dopóki się nie rozliczy.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Seller, Sale, Settlement, Guild } = require('../db/models');
const { log, kto } = require('../logs.js');

const S = config.sellers;
const { e } = ui;
const wymuszone = new Map(); // `${guildId}:${userId}` → nick, który ma mieć sprzedawca

const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Sprzedawca';
const limitZl = (gr) => Math.floor(Number(gr || 0) / 100);

// ustawienia opłat: baza (Panel Ownera), a jak puste – config
async function oplaty(guildId) {
  const g = await Guild.findOne({ guildId }, { feePct: 1, feeMinGr: 1 }).lean();
  return { pct: g?.feePct ?? S.feePct ?? 0, minGr: g?.feeMinGr ?? Math.round((S.minFee ?? 0) * 100) };
}
// ile realnie do zapłaty: suma opłat, ale nie mniej niż minimum (0 = nic do zapłaty)
const zMinimum = (sumaGr, minGr) => (sumaGr > 0 ? Math.max(sumaGr, minGr) : 0);

// shopGr = suma opłat (do limitu) • doZaplatyGr = to samo z minimum • zarobekGr / obrotGr = z nierozliczonych zleceń
async function saldo(guildId, userId) {
  const [r] = await Sale.aggregate([{ $match: { guildId, sellerId: userId, settled: false } }, { $group: { _id: null, shop: { $sum: '$shopGr' }, obrot: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' }, n: { $sum: 1 } } }]);
  const { minGr } = await oplaty(guildId);
  const shopGr = r?.shop || 0;
  return { shopGr, doZaplatyGr: zMinimum(shopGr, minGr), obrotGr: r?.obrot || 0, zarobekGr: r?.zarobek || 0, ile: r?.n || 0 };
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
  // ma już inną rangę od zleceń (Developer, Grafik, Starszy Sprzedawca)? Zostaje przy niej – inaczej dostaje „Sprzedawca”
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && !ids.maRole(member, config.team.sellerRanks)) await member.roles.add(rola, 'Dodany sprzedawca').catch(() => {});
  await wymus(member, s);
  require('../panels/registry.js').refreshSoon(guild, 'settlements');
  return { seller: s, nowy: !istnieje?.active };
}

async function usun(guild, userId) {
  const s = await Seller.findOneAndUpdate({ guildId: guild.id, userId, active: true }, { active: false }, { new: true });
  if (!s) return null;
  wymuszone.delete(`${guild.id}:${userId}`);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member) {
    const role = config.team.sellerRanks.map((k) => ids.roleId(guild.id, k)).filter((r) => r && member.roles.cache.has(r));
    if (role.length) await member.roles.remove(role, 'Usunięty sprzedawca').catch(() => {});
    if (member.manageable) await member.setNickname(s.originalNick || null, 'Usunięty sprzedawca').catch(() => {});
  }
  require('../panels/registry.js').refreshSoon(guild, 'settlements');
  return s;
}

// blokada przejęcia zlecenia przy pełnym limicie (administracja bez limitu)
async function blokadaLimitu(guild, member) {
  if (!S.blockOverLimit || ids.isAdmin(member)) return null;
  const s = await Seller.findOne({ guildId: guild.id, userId: member.id, active: true }).lean();
  if (!s) return null;
  const { shopGr, doZaplatyGr } = await saldo(guild.id, member.id);
  if (shopGr < s.limitGr) return null;
  return `Masz **pełny limit**! Do zapłaty: ${ui.code(ui.zl(doZaplatyGr))}. **Rozlicz się** na ${ids.channelMention(guild.id, 'settlements', '#rozliczenia')}, a potem __lecimy dalej__!`;
}

// procent konkretnej osoby: właściciel 0% → własny (Panel Admina) → ogólny (Panel Ownera)
async function procentDla(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member && ids.isOwner(member)) return 0;
  const s = await Seller.findOne({ guildId: guild.id, userId }).lean();
  if (s?.commission !== null && s?.commission !== undefined) return s.commission;
  return (await oplaty(guild.id)).pct;
}
// opłata = X% tego, ile zarobił sprzedawca (wpisuje to w okienku „Zrealizowano”)
const prowizja = (profitGr, pct) => Math.round((Number(profitGr || 0) * Number(pct || 0)) / 100);

// zrealizowane zlecenie → sprzedaż do rozliczenia + log „ROZLICZENIE ZLECENIA” (realizuje sprzedawca albo administracja)
async function zapiszSprzedaz(guild, userId, t, { proofs = [] } = {}) {
  const s = await Seller.findOne({ guildId: guild.id, userId, active: true }).lean();
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!s && !ids.isStaff(member)) return null;
  const profitGr = Math.min(Number(t.profitGr || 0), Number(t.priceGr || 0));
  const pct = await procentDla(guild, userId);
  const shopGr = prowizja(profitGr, pct);
  const sale = await Sale.create({
    guildId: guild.id, sellerId: userId, ticketCode: t.code, product: t.product, clientId: t.userId, amountGr: t.priceGr, profitGr, shopGr, pct,
    qty: 1, method: t.method || '', kind: t.type, proofs, settled: shopGr === 0, // bez opłaty nie ma czego rozliczać
  }).catch((err) => {
    if (err.code === 11000) return null; // ten ticket już jest w sprzedażach
    throw err;
  });
  if (!sale) return null;
  const { shopGr: suma, doZaplatyGr } = await saldo(guild.id, userId);
  if (s) await wymus(member, s);
  const metoda = config.payments.find((p) => p.id === t.method)?.name || t.method || '—';
  await log(
    guild,
    'finanse',
    'Rozliczenie Zlecenia',
    [
      ui.row('Sprzedawca', `<@${userId}>`, e('person')),
      ui.row('Zlecenie', ui.code(t.product || '—'), e('puzzle')),
      ui.row('Wartość', `${ui.code(ui.zl(t.priceGr))} ${ui.code(metoda)}`, e('cart')),
      ui.row('Zarobek', ui.code(ui.zl(profitGr)), e('money')),
      ui.row(`Opłata (${pct}%)`, ui.code(ui.zl(shopGr)), e('chart')),
      s ? ui.row('Saldo Do Zapłaty', ui.code(`${ui.zl(doZaplatyGr)} (limit ${ui.zl(s.limitGr)})`), e('card')) : null,
      proofs.length ? ui.row('Proof', proofs.map((p, n) => `[${ui.code(`Screen ${n + 1}`)}](${p.url})`).join(' '), e('proof')) : null,
      ui.row('Ticket', ui.code(t.code), e('ticket')),
    ],
    { user: member?.user },
  );
  const registry = require('../panels/registry.js');
  registry.refreshSoon(guild, 'settlements', 3000);
  registry.refreshSoon(guild, 'admin');
  registry.refreshSoon(guild, 'owner');
  if (s && suma >= s.limitGr && member)
    await member
      .send(ui.panel({ title: 'Limit Osiągnięty', small: true, blocks: [ui.quote(`**Twój limit** na ${ui.marka()} jest __pełny__: ${ui.code(`${ui.zl(suma)} / ${ui.zl(s.limitGr)}`)}.`, e('warn')), ui.cta(`**Rozlicz się** na ${ids.channelMention(guild.id, 'settlements', '#rozliczenia')} - do tego czasu nie przejmiesz nowego zlecenia.`)], footer: 'Rozliczenia' }))
      .catch(() => {});
  return sale;
}

// rozliczenie: nierozliczone sprzedaże sprzedawcy → jedno rozliczenie (ręcznie przez administrację albo LTC z TXID)
async function rozlicz(guild, sellerId, { byId, method = 'Ręcznie', txid = null, saleIds = null, extra = [] } = {}) {
  const filtr = { guildId: guild.id, sellerId, settled: false, ...(saleIds ? { _id: { $in: saleIds } } : {}) };
  const sprzedaze = await Sale.find(filtr).lean();
  if (!sprzedaze.length) return null;
  const amountGr = sprzedaze.reduce((a, x) => a + x.amountGr, 0);
  const shopGr = zMinimum(sprzedaze.reduce((a, x) => a + x.shopGr, 0), (await oplaty(guild.id)).minGr);
  const st = await Settlement.create({ guildId: guild.id, sellerId, amountGr, shopGr, count: sprzedaze.length, byId: byId || sellerId, method, txid });
  await Sale.updateMany({ _id: { $in: sprzedaze.map((x) => x._id) }, settled: false }, { settled: true, settlementId: String(st._id) });
  const member = await guild.members.fetch(sellerId).catch(() => null);
  const s = await Seller.findOne({ guildId: guild.id, userId: sellerId }).lean();
  if (member && s?.active) await wymus(member, s);
  const blok = [
    ui.row('Sprzedawca', `<@${sellerId}>`, e('person')),
    ui.row('Zapłacono', ui.code(ui.zl(shopGr)), e('money')),
    ui.row('Zlecenia', `${ui.code(sprzedaze.length)} ${ui.code(ui.zl(amountGr))}`, e('cart')),
    ui.row('Metoda', ui.code(method), method === 'LTC' ? e('ltc') : e('dolar')),
    txid ? ui.row('TXID', `[${ui.code(`${txid.slice(0, 10)}…${txid.slice(-6)}`)}](${config.ltc.explorer}${txid})`, e('search')) : null,
    ...extra,
    byId && byId !== sellerId ? ui.row('Rozliczył', `<@${byId}>`, e('shield')) : null,
  ];
  await log(guild, 'finanse', 'Opłata Zapłacona', blok, { user: member?.user });
  if (member) await member.send(ui.panel({ title: 'Rozliczono', small: true, blocks: [ui.quote(`**Dzięki!** Opłata zapłacona - Twój limit na ${ui.marka()} jest znowu __pusty__. **Lecimy dalej**!`, e('ok')), blok.filter(Boolean).join('\n')], footer: 'Rozliczenia' })).catch(() => {});
  const registry = require('../panels/registry.js');
  registry.refreshSoon(guild, 'settlements', 1000);
  registry.refreshSoon(guild, 'admin');
  registry.refreshSoon(guild, 'owner');
  return st;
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

module.exports = { saldo, nickDla, oczekiwany, wymus, dodaj, usun, blokadaLimitu, zapiszSprzedaz, rozlicz, prowizja, procentDla, oplaty, zMinimum, guildMemberUpdate, onReady, czysty };
