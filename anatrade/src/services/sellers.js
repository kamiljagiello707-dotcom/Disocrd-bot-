// 💧 Anatrade™︲sprzedawcy z limitem: nick „Colaq [LIMIT 200]” ustawia bot i pilnuje go – sprzedawca nie zmieni go sam.
// Limit = największe zamówienie u tej osoby (chroni klienta) i zarazem najwięcej, ile może mieć do oddania (chroni właściciela):
// pełny limit → sprzedawca nie przejmie nowego zamówienia, dopóki się nie rozliczy.
// Z każdej sprzedaży u sprzedawcy zostaje X% (Panel Ownera → Ustawienia, osobno dla każdej osoby na jej karcie), reszta jest do oddania
// (nie mniej niż „Najmniejsza Opłata” z Panelu Ownera). Dyżur: rola „Na Dyżurze” – te osoby bot pinguje przy nowych zamówieniach najpierw.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const { Seller, Sale, Settlement, Guild } = require('../db/models');
const { log, kto } = require('../logs.js');
const ustawienia = require('./ustawienia.js');

const S = config.sellers;
const { e } = ui;
const wymuszone = new Map(); // `${guildId}:${userId}` → nick, który ma mieć sprzedawca

const czysty = (nick) => String(nick || '').replace(/\s*\[[^\]]*\]\s*$/, '').trim() || 'Sprzedawca';
const registry = () => require('../panels/registry.js');

// ile % zostaje u sprzedawcy: baza (Panel Ownera), a jak puste – config
async function udzial(guildId) {
  const g = await Guild.findOne({ guildId }, { sharePct: 1 }).lean();
  return g?.sharePct ?? S.sharePct ?? 0;
}
// udział konkretnej osoby: właściciel zostawia sobie wszystko → własny procent (karta sprzedawcy) → ogólny
async function udzialDla(guild, userId) {
  const member = await guild.members.fetch(userId).catch(() => null);
  if (member && ids.isOwner(member)) return 100;
  const s = await Seller.findOne({ guildId: guild.id, userId }).lean();
  return s?.share ?? (await udzial(guild.id));
}
// ile z ceny jest do oddania właścicielowi
const doOddania = (cenaGr, share) => Math.round((Number(cenaGr || 0) * (100 - Number(share || 0))) / 100);

// najmniejsza opłata za rozliczenie (Panel Ownera → Ustawienia): mały dług rośnie do niej, brak długu to dalej 0
const zMinimum = (guildId, gr) => (gr > 0 ? Math.max(gr, ustawienia.wez(guildId, 'minFeeGr') || 0) : 0);
// shopGr = do oddania • obrotGr = z ilu zł • ile = z ilu sprzedaży (tylko nierozliczone)
async function saldo(guildId, userId) {
  const [r] = await Sale.aggregate([{ $match: { guildId, sellerId: userId, settled: false } }, { $group: { _id: null, shop: { $sum: '$shopGr' }, obrot: { $sum: '$amountGr' }, n: { $sum: 1 } } }]);
  return { shopGr: zMinimum(guildId, r?.shop || 0), obrotGr: r?.obrot || 0, ile: r?.n || 0 };
}

// nick wg wzoru – max 32 znaki (Discord), w razie czego skracamy samą nazwę
function nickDla(s) {
  const limit = ui.calkowita(s.limitGr);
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
    // nicku właściciela serwera Discord nie pozwala zmienić nikomu – mówi o tym odpowiedź przy dodawaniu, więc konsola milczy
    if (member.id !== member.guild.ownerId) console.error(`⚠️ Nie mogę zmienić nicku ${member.user.tag} – przesuń rolę bota wyżej niż rola tej osoby.`);
    return false;
  }
  return member
    .setNickname(nick, 'Limit sprzedawcy')
    .then(() => true)
    .catch((err) => {
      console.error('⚠️ Nick sprzedawcy:', err.message);
      return false;
    });
}
// ───────────── DYŻUR ─────────────
// do = kiedy dyżur się kończy (null = koniec teraz) → rola i data w bazie idą razem, więc po restarcie dalej się zgadza
async function dyzur(guild, member, doKiedy) {
  await Seller.updateOne({ guildId: guild.id, userId: member.id }, { dutyUntil: doKiedy });
  const rola = ids.roleId(guild.id, 'duty');
  if (!rola) return false;
  const ma = member.roles.cache.has(rola);
  if (doKiedy && !ma) await member.roles.add(rola, 'Dyżur').catch(() => {});
  if (!doKiedy && ma) await member.roles.remove(rola, 'Koniec dyżuru').catch(() => {});
  if (doKiedy || ma) registry().refreshSoon(guild, 'seller', 1000);
  return true;
}
const naDyzurze = async (guildId) => (await Seller.find({ guildId, active: true, dutyUntil: { $gt: new Date() } }, { userId: 1 }).sort({ dutyUntil: 1 }).lean()).map((s) => s.userId);
// co minutę: skończone dyżury zdejmują rolę
async function tick(guild) {
  for (const s of await Seller.find({ guildId: guild.id, dutyUntil: { $ne: null, $lte: new Date() } }, { userId: 1 }).lean()) {
    const member = await guild.members.fetch(s.userId).catch(() => null);
    if (member) await dyzur(guild, member, null);
    else await Seller.updateOne({ guildId: guild.id, userId: s.userId }, { dutyUntil: null });
  }
}

const odswiezPanele = (guild) => {
  for (const k of ['settlements', 'percents', 'admin']) registry().refreshSoon(guild, k);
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
  const rola = ids.roleId(guild.id, 'seller');
  if (rola && !member.roles.cache.has(rola)) await member.roles.add(rola, 'Nowy sprzedawca').catch(() => {});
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
    const rola = ids.roleId(guild.id, 'seller');
    if (rola && member.roles.cache.has(rola)) await member.roles.remove(rola, 'Sprzedawca usunięty').catch(() => {});
    await dyzur(guild, member, null);
    if (member.manageable) await member.setNickname(s.originalNick || null, 'Sprzedawca usunięty').catch(() => {});
  }
  odswiezPanele(guild);
  return s;
}

const aktywny = (guildId, userId) => Seller.findOne({ guildId, userId, active: true }).lean();

// blokada przejęcia zamówienia przy pełnym limicie (administracja bez limitu)
async function blokadaLimitu(guild, member) {
  if (ids.isAdmin(member)) return null;
  const s = await aktywny(guild.id, member.id);
  if (!s) return null;
  const { shopGr } = await saldo(guild.id, member.id);
  if (shopGr < s.limitGr) return null;
  return `**Limit wykorzystany.** Oddaj ${ui.code(ui.zl(shopGr))} na ${ids.channelMention(guild.id, 'settlements', '#rozliczenia')}, żeby brać __kolejne__.`;
}
// zamówienie większe niż limit sprzedawcy → tekst odmowy (null = w porządku; administracja bez limitu)
async function ponadLimit(guild, member, gr) {
  if (ids.isAdmin(member)) return null;
  const s = await aktywny(guild.id, member.id);
  if (!s || gr <= s.limitGr) return null;
  return `To zamówienie jest **ponad limit** <@${member.id}>: ${ui.code(ui.zl(s.limitGr))}.`;
}

// wydane zamówienie → sprzedaż do rozliczenia + log
async function zapiszSprzedaz(guild, userId, t, { proofs = [] } = {}) {
  const s = await aktywny(guild.id, userId);
  const member = await guild.members.fetch(userId).catch(() => null);
  if (!s && !ids.isTeam(member)) return null;
  const share = await udzialDla(guild, userId);
  const shopGr = doOddania(t.priceGr, share);
  const sale = await Sale.create({
    guildId: guild.id, sellerId: userId, ticketCode: t.code, product: t.product, clientId: t.userId, amountGr: t.priceGr, shopGr, share,
    method: t.method || '', proofs, settled: shopGr === 0, // nic do oddania = nie ma czego rozliczać
  }).catch((err) => {
    if (err.code === 11000) return null; // ten ticket już jest w sprzedażach
    throw err;
  });
  if (!sale) return null;
  const { shopGr: suma } = await saldo(guild.id, userId);
  const metoda = t.method && ustawienia.nazwaMetody(t.method);
  await log(
    guild,
    'finanse',
    'Nowa Sprzedaż',
    [
      ui.row('Sprzedawca', `<@${userId}>`, e('osoba')),
      ui.row('Klient', `<@${t.userId}>`, e('konto')),
      ui.row('Kupione', ui.code(t.product), e('koszyk')),
      ui.row('Kwota', `${ui.code(ui.zl(t.priceGr))}${metoda ? ` ${ui.code(metoda)}` : ''}`, e('pieniadze')),
      shopGr ? ui.row('Do Oddania', `${ui.code(ui.zl(shopGr))} (${100 - share}%)`, e('procent')) : null,
      s ? ui.row('Razem Do Oddania', `${ui.code(ui.zl(suma))} z limitu ${ui.code(ui.zl(s.limitGr))}`, e('portfel')) : null,
      proofs.length ? ui.row('Screeny', require('./proofy.js').linki(proofs), e('obraz')) : null,
      ui.row('ID Ticketa', ui.code(t.code), e('ticket')),
    ],
    { user: member?.user },
  );
  for (const k of ['settlements', 'percents', 'admin', 'stats']) registry().refreshSoon(guild, k, 3000);
  if (s && suma >= s.limitGr && member)
    await member
      .send(ui.panel({ title: 'Limit Wykorzystany', small: true, blocks: [[ui.row('Do Oddania', ui.code(ui.zl(suma)), e('portfel')), ui.row('Rozlicz Się', ids.channelMention(guild.id, 'settlements', '#rozliczenia'), e('paragon'))].join('\n')], footer: 'Rozliczenia' }))
      .catch(() => {});
  return sale;
}

// rozliczenie: nierozliczone sprzedaże sprzedawcy → jedno rozliczenie (ręcznie przez administrację albo LTC z TXID)
// kwotaGr = ile ta osoba miała oddać w chwili wpłaty (puste = liczymy teraz)
async function rozlicz(guild, sellerId, { byId, method = 'Ręcznie', txid = null, saleIds = null, extra = [], kwotaGr } = {}) {
  const filtr = { guildId: guild.id, sellerId, settled: false, ...(saleIds ? { _id: { $in: saleIds } } : {}) };
  const sprzedaze = await Sale.find(filtr).lean();
  if (!sprzedaze.length) return null;
  const amountGr = sprzedaze.reduce((a, x) => a + x.amountGr, 0);
  const shopGr = kwotaGr ?? zMinimum(guild.id, sprzedaze.reduce((a, x) => a + x.shopGr, 0));
  const st = await Settlement.create({ guildId: guild.id, sellerId, amountGr, shopGr, count: sprzedaze.length, byId: byId || sellerId, method, txid });
  await Sale.updateMany({ _id: { $in: sprzedaze.map((x) => x._id) }, settled: false }, { settled: true, settlementId: String(st._id) });
  const member = await guild.members.fetch(sellerId).catch(() => null);
  await log(
    guild,
    'finanse',
    'Rozliczenie',
    [
      ui.row('Sprzedawca', `<@${sellerId}>`, e('osoba')),
      ui.row('Oddane', ui.code(ui.zl(shopGr)), e('pieniadze')),
      ui.row('Sprzedaże', `${ui.code(sprzedaze.length)} na ${ui.code(ui.zl(amountGr))}`, e('koszyk')),
      ui.row('Metoda', ui.code(method), e(method === 'LTC' ? 'ltc' : 'karta')),
      txid ? ui.row('TXID', `[${ui.code(`${txid.slice(0, 10)}…${txid.slice(-6)}`)}](${config.ltc.explorer}${txid})`, e('lupa')) : null,
      ...extra,
      byId && byId !== sellerId ? ui.row('Zatwierdza', `<@${byId}>`, e('tarcza')) : null,
    ],
    { user: member?.user },
  );
  if (member) await member.send(ui.panel({ title: 'Rozliczenie', small: true, blocks: [ui.row('Przyjęta Wpłata', ui.code(ui.zl(shopGr)), e('tak'))], footer: 'Rozliczenia' })).catch(() => {});
  for (const k of ['settlements', 'percents', 'admin']) registry().refreshSoon(guild, k, 1000);
  return st;
}

// ktoś zmienił nick sprzedawcy (albo sprzedawca sam) → wraca jak było
async function guildMemberUpdate(stary, nowy) {
  const klucz = `${nowy.guild.id}:${nowy.id}`;
  if (!wymuszone.has(klucz)) return null; // zmiany zrobione przez bota mają już dobry nick – niżej wychodzą same
  if (stary.nickname === nowy.nickname && !stary.partial) return null;
  const s = await aktywny(nowy.guild.id, nowy.id);
  if (!s) return wymuszone.delete(klucz);
  const nick = nickDla(s);
  const zmieniony = nowy.nickname; // zapamiętany teraz – po przywróceniu nowy.nickname jest już dobry
  if (zmieniony === nick || !(await wymus(nowy, s))) return null;
  await nowy
    .send(ui.panel({ title: 'Limit W Nicku', small: true, blocks: [ui.quote('Limit w nicku zmienia **tylko __administracja__**.', e('uwaga'))], footer: 'Panel Sprzedawcy' }))
    .catch(() => {});
  return log(nowy.guild, 'team', 'Przywrócony Nick', [ui.row('Sprzedawca', kto(nowy.user)), zmieniony ? ui.row('Zmieniony Na', ui.code(zmieniony)) : null, ui.row('Przywrócony', ui.code(nick))], { user: nowy.user });
}

// start: wszyscy sprzedawcy dostają swój nick (i trafiają do pilnowania)
async function onReady(client) {
  for (const s of await Seller.find({ active: true }).lean()) {
    const guild = client.guilds.cache.get(s.guildId);
    const member = guild && (await guild.members.fetch(s.userId).catch(() => null));
    if (member) await wymus(member, s);
  }
}

module.exports = { saldo, zMinimum, dyzur, naDyzurze, tick, nickDla, wymus, dodaj, usun, aktywny, blokadaLimitu, ponadLimit, zapiszSprzedaz, rozlicz, doOddania, udzial, guildMemberUpdate, onReady, czysty };
