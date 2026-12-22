// 💧 FastBuy™︲sprzedawcy z limitem: nick „Colaq [LIMIT 20]” ustawia bot i pilnuje go – sprzedawca nie zmieni go sam.
// Limit = największa wartość jednego zakupu u tej osoby (chroni kupującego) i zarazem największa nierozliczona opłata (chroni serwer):
// pełny limit → sprzedawca nie przejmie nowego zakupu, dopóki się nie rozliczy.
// Opłata dla serwera = X% zarobku ze sprzedaży (Owner Panel → Settlement Settings), minimum Y na jedno rozliczenie.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Seller, Sale, Settlement, Guild } = require('../db/models');
const { log, kto } = require('../logs.js');

const S = config.sellers;
const { e } = ui;
const wymuszone = new Map(); // `${guildId}:${userId}` → nick, który ma mieć sprzedawca

const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Seller';
const calosc = (gr) => Math.floor(Number(gr || 0) / 100);
const zakupy = (n) => ui.odm(n, 'purchase');

// ustawienia opłat: baza (Owner Panel), a jak puste – config
async function oplaty(guildId) {
  const g = await Guild.findOne({ guildId }, { feePct: 1, feeMinGr: 1 }).lean();
  return { pct: g?.feePct ?? S.feePct ?? 0, minGr: g?.feeMinGr ?? Math.round((S.minFee ?? 0) * 100) };
}
// ile realnie do zapłaty: suma opłat, ale nie mniej niż minimum (0 = nic do zapłaty)
const zMinimum = (sumaGr, minGr) => (sumaGr > 0 ? Math.max(sumaGr, minGr) : 0);

// shopGr = suma opłat (do limitu) • doZaplatyGr = to samo z minimum • zarobekGr / obrotGr = z nierozliczonych sprzedaży
async function saldo(guildId, userId) {
  const [r] = await Sale.aggregate([{ $match: { guildId, sellerId: userId, settled: false } }, { $group: { _id: null, shop: { $sum: '$shopGr' }, obrot: { $sum: '$amountGr' }, zarobek: { $sum: '$profitGr' }, n: { $sum: 1 } } }]);
  const { minGr } = await oplaty(guildId);
  const shopGr = r?.shop || 0;
  return { shopGr, doZaplatyGr: zMinimum(shopGr, minGr), obrotGr: r?.obrot || 0, zarobekGr: r?.zarobek || 0, ile: r?.n || 0 };
}

// nick wg wzoru – max 32 znaki (Discord), w razie czego skracamy samą nazwę
function nickDla(s) {
  const limit = calosc(s.limitGr);
  const miejsce = Math.max(1, 32 - ui.fill(S.nickFormat, { limit, nick: '' }).length);
  return ui.fill(S.nickFormat, { limit, nick: s.baseNick.slice(0, miejsce).trim() }).trim();
}

// ustaw nick, jeśli się nie zgadza (bot nie zmieni nicku właściciela serwera ani osoby z wyższą rolą) → true = nick się zgadza
async function wymus(member, s) {
  if (!member || !s?.active) return false;
  const nick = nickDla(s);
  wymuszone.set(`${member.guild.id}:${member.id}`, nick);
  if (member.nickname === nick) return true;
  if (!member.manageable) {
    console.error(`⚠️ Nie mogę zmienić nicku ${member.user.tag} – rola bota musi być wyżej niż rola tej osoby (właściciela serwera bot nigdy nie zmieni).`);
    return false;
  }
  return member
    .setNickname(nick, 'Seller limit')
    .then(() => true)
    .catch((err) => {
      console.error('⚠️ Nick sprzedawcy:', err.message);
      return false;
    });
}
const odswiezPanele = (guild) => {
  const registry = require('../panels/registry.js');
  for (const k of ['settlements', 'sellers', 'admin']) registry.refreshSoon(guild, k);
};

async function dodaj(guild, member, limitGr, byId) {
  const istnieje = await Seller.findOne({ guildId: guild.id, userId: member.id });
  const baseNick = istnieje?.active ? istnieje.baseNick : czysty(member.nickname || member.user.globalName || member.user.username);
  const s = await Seller.findOneAndUpdate(
    { guildId: guild.id, userId: member.id },
    { $set: { limitGr, active: true, addedBy: byId, baseNick }, $setOnInsert: { originalNick: member.nickname || null } },
    { upsert: true, new: true, runValidators: true },
  );
  if (istnieje && !istnieje.active) await Seller.updateOne({ _id: s._id }, { originalNick: member.nickname || null });
  // Trusted Seller zostaje przy swojej randze, reszta dostaje „Verified Seller”
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && !ids.maRole(member, config.team.sellerRanks)) await member.roles.add(rola, 'New verified seller').catch(() => {});
  const nickOk = await wymus(member, s);
  odswiezPanele(guild);
  return { seller: s, nowy: !istnieje?.active, nickOk };
}

async function usun(guild, userId) {
  const s = await Seller.findOneAndUpdate({ guildId: guild.id, userId, active: true }, { active: false }, { new: true });
  if (!s) return null;
  wymuszone.delete(`${guild.id}:${userId}`);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member) {
    const role = config.team.sellerRanks.map((k) => ids.roleId(guild.id, k)).filter((r) => r && member.roles.cache.has(r));
    if (role.length) await member.roles.remove(role, 'Seller removed').catch(() => {});
    if (member.manageable) await member.setNickname(s.originalNick || null, 'Seller removed').catch(() => {});
  }
  odswiezPanele(guild);
  return s;
}

const aktywny = (guildId, userId) => Seller.findOne({ guildId, userId, active: true }).lean();

// blokada przejęcia zakupu przy pełnym limicie (administracja bez limitu)
async function blokadaLimitu(guild, member) {
  if (!S.blockOverLimit || ids.isAdmin(member)) return null;
  const s = await aktywny(guild.id, member.id);
  if (!s) return null;
  const { shopGr, doZaplatyGr } = await saldo(guild.id, member.id);
  if (shopGr < s.limitGr) return null;
  return `You have **reached your limit**. Please settle ${ui.code(ui.zl(doZaplatyGr))} on ${ids.channelMention(guild.id, 'settlements', '#settlements')} to continue.`;
}
// cena wyższa niż limit sprzedawcy → tekst odmowy (null = w porządku)
async function ponadLimit(guild, userId, gr) {
  const s = await aktywny(guild.id, userId);
  if (!s || gr <= s.limitGr) return null;
  return `This price **exceeds** the limit of <@${userId}>: ${ui.code(ui.zl(s.limitGr))}.`;
}

// procent konkretnej osoby: właściciel 0% → własny (Admin Panel) → ogólny (Owner Panel)
async function procentDla(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member && ids.isOwner(member)) return 0;
  const s = await Seller.findOne({ guildId: guild.id, userId }).lean();
  if (s?.commission !== null && s?.commission !== undefined) return s.commission;
  return (await oplaty(guild.id)).pct;
}
// opłata = X% tego, ile zarobił sprzedawca
const prowizja = (profitGr, pct) => Math.round((Number(profitGr || 0) * Number(pct || 0)) / 100);

// zakończony zakup → sprzedaż do rozliczenia + log
async function zapiszSprzedaz(guild, userId, t, { proofs = [] } = {}) {
  const s = await aktywny(guild.id, userId);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!s && !ids.isTeam(member)) return null;
  const profitGr = Math.min(Number(t.profitGr || 0), Number(t.priceGr || 0));
  const pct = await procentDla(guild, userId);
  const shopGr = prowizja(profitGr, pct);
  const sale = await Sale.create({
    guildId: guild.id, sellerId: userId, ticketCode: t.code, product: t.product, clientId: t.userId, amountGr: t.priceGr, profitGr, shopGr, pct,
    method: t.method || '', proofs, settled: shopGr === 0, // bez opłaty nie ma czego rozliczać
  }).catch((err) => {
    if (err.code === 11000) return null; // ten ticket już jest w sprzedażach
    throw err;
  });
  if (!sale) return null;
  const { shopGr: suma, doZaplatyGr } = await saldo(guild.id, userId);
  const metoda = config.payments.find((p) => p.id === t.method)?.name || t.method || '—';
  await log(
    guild,
    'finanse',
    'New Sale',
    [
      ui.row('Seller', `<@${userId}>`, e('person')),
      ui.row('Client', `<@${t.userId}>`, e('user')),
      ui.row('Product', ui.code(t.product || '—'), e('bag')),
      ui.row('Value', `${ui.code(ui.zl(t.priceGr))} ${ui.code(metoda)}`, e('money')),
      ui.row('Profit', ui.code(ui.zl(profitGr)), e('chart')),
      ui.row(`Fee (${pct}%)`, ui.code(ui.zl(shopGr)), e('dolar')),
      s ? ui.row('Outstanding Balance', ui.code(`${ui.zl(doZaplatyGr)} (limit ${ui.zl(s.limitGr)})`), e('card')) : null,
      s && t.priceGr > s.limitGr ? ui.row('Attention', ui.code('Purchase above the limit'), e('warn')) : null,
      proofs.length ? ui.row('Evidence', require('./proofy.js').linki(proofs), e('proof')) : null,
      ui.row('Ticket ID', ui.code(t.code), e('ticket')),
    ],
    { user: member?.user },
  );
  const registry = require('../panels/registry.js');
  registry.refreshSoon(guild, 'settlements', 3000);
  for (const k of ['admin', 'owner', 'sellers']) registry.refreshSoon(guild, k);
  if (s && suma >= s.limitGr && member)
    await member
      .send(ui.panel({ title: 'Limit Reached', small: true, blocks: [ui.quote(`**Your limit** at ${ui.marka()} has been __reached__. Please settle ${ui.code(ui.zl(doZaplatyGr))} on ${ids.channelMention(guild.id, 'settlements', '#settlements')}.`, e('warn'))], footer: 'Settlements' }))
      .catch(() => {});
  return sale;
}

// rozliczenie: nierozliczone sprzedaże sprzedawcy → jedno rozliczenie (ręcznie przez administrację albo LTC z TXID)
async function rozlicz(guild, sellerId, { byId, method = 'Manual', txid = null, saleIds = null, extra = [] } = {}) {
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
    ui.row('Seller', `<@${sellerId}>`, e('person')),
    ui.row('Paid', ui.code(ui.zl(shopGr)), e('money')),
    ui.row('Sales', `${ui.code(sprzedaze.length)} ${ui.code(ui.zl(amountGr))}`, e('bag')),
    ui.row('Method', ui.code(method), e(method === 'LTC' ? 'ltc' : 'dolar')),
    txid ? ui.row('TXID', `[${ui.code(`${txid.slice(0, 10)}…${txid.slice(-6)}`)}](${config.ltc.explorer}${txid})`, e('search')) : null,
    ...extra,
    byId && byId !== sellerId ? ui.row('Approved By', `<@${byId}>`, e('shield')) : null,
  ];
  await log(guild, 'finanse', 'Balance Settled', blok, { user: member?.user });
  if (member) await member.send(ui.panel({ title: 'Balance Settled', small: true, blocks: [ui.quote(`**Payment received:** ${ui.code(ui.zl(shopGr))}. Your balance is __settled__.`, e('ok'))], footer: 'Settlements' })).catch(() => {});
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
  const s = await aktywny(nowy.guild.id, nowy.id);
  if (!s) return wymuszone.delete(klucz);
  const nick = nickDla(s);
  const zmieniony = nowy.nickname; // zapamiętany teraz – po przywróceniu nowy.nickname jest już dobry
  if (zmieniony === nick) return null;
  await wymus(nowy, s);
  await nowy
    .send(ui.panel({ title: 'Seller Nickname', small: true, blocks: [ui.quote('Your nickname shows your **limit**, so only an __administrator__ can change it.', e('warn'))], footer: 'Seller Panel' }))
    .catch(() => {});
  return log(nowy.guild, 'team', 'Nickname Restored', [ui.row('Seller', kto(nowy.user)), ui.row('Changed To', ui.code(zmieniony || '(none)')), ui.row('Restored', ui.code(nick))], { user: nowy.user });
}

// start: wszyscy sprzedawcy dostają swój nick (i trafiają do pilnowania)
async function onReady(client) {
  for (const s of await Seller.find({ active: true }).lean()) {
    const guild = client.guilds.cache.get(s.guildId);
    const member = guild && (await guild.members.fetch(s.userId).catch(() => null));
    if (member) await wymus(member, s);
  }
}

module.exports = { saldo, nickDla, wymus, dodaj, usun, aktywny, blokadaLimitu, ponadLimit, zapiszSprzedaz, rozlicz, prowizja, procentDla, oplaty, zMinimum, guildMemberUpdate, onReady, czysty, zakupy };
