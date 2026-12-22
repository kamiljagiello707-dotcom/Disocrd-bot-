// 💧 FastBuy™︲SETTLEMENTS (#settlements): lista, kto ma saldo do zapłaty, a kto jest rozliczony + trzy przyciski:
// Pay With LTC → kwota w LTC zamrożona po kursie z teraz (ważna X min) + adres serwera,
// Submit TXID → bot sprawdza transakcję w blockchainie (adres, kwota, czas, potwierdzenia); niepotwierdzoną sprawdza dalej sam co X min,
// Submit Payment → inna metoda ze screenem → karta na #settlement-requests z Accept / Reject dla administracji.
// Zapłacone → sprzedaże rozliczone, limit znowu pusty, log + PV. Raz w tygodniu bot przypomina na PV każdemu, kto ma saldo.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ltc = require('../services/ltc.js');
const proofy = require('../services/proofy.js');
const { Seller, Sale, LtcPayment, Guild, SettleRequest } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const C = config.ltc;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul = 'Settlements') => ui.notice(tresc, rodzaj, rodzaj === 'err' ? undefined : tytul);
const adres = async (guildId) => (await Guild.findOne({ guildId }, { ltcAddress: 1 }).lean())?.ltcAddress || C.address || '';
const linkTx = (txid) => `[${ui.code(`${txid.slice(0, 10)}…${txid.slice(-6)}`)}](${C.explorer}${txid})`;
const kod8 = () => ui.losowyKod(8).toUpperCase();

// ───────────── SALDA ─────────────
// wszystkie osoby z nierozliczonymi sprzedażami → Map(id → kwota do zapłaty)
async function salda(guildId) {
  const { minGr } = await sellers.oplaty(guildId);
  const lista = await Sale.aggregate([{ $match: { guildId, settled: false } }, { $group: { _id: '$sellerId', gr: { $sum: '$shopGr' } } }, { $sort: { gr: -1 } }]);
  return new Map(lista.map((d) => [d._id, sellers.zMinimum(d.gr, minGr)]).filter(([, gr]) => gr > 0));
}

// ───────────── PANEL ─────────────
registry.register('settlements', async (guild) => {
  const tx = config.texts.settlements;
  const dlugi = await salda(guild.id);
  const rozliczeni = (await Seller.find({ guildId: guild.id, active: true }, { userId: 1 }).lean()).map((s) => s.userId).filter((id) => !dlugi.has(id));
  const linie = [...[...dlugi].map(([id, gr]) => `> ${ui.S(e('no'))}<@${id}> ${ui.code(ui.zl(gr))}`), ...rozliczeni.map((id) => `> ${ui.S(e('ok'))}<@${id}> ${ui.code('Settled')}`)].slice(0, 30);
  const zLtc = ltc.czyAdres(await adres(guild.id)); // bez adresu serwera płatność LTC nie ma sensu – przycisków po prostu nie ma
  return ui.panel({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'money', ...(linie.length ? linie : [ui.quote(tx.empty, e('ok'))]), dlugi.size > 1 ? ui.row('Total', ui.code(ui.zl([...dlugi.values()].reduce((a, b) => a + b, 0))), e('chart')) : null)],
    rows: [ui.buttons(zLtc ? ui.button('st:ltc', 'Pay With LTC', e('ltc')) : null, zLtc ? ui.button('st:txid', 'Submit TXID', e('search')) : null, ui.button('st:pay', 'Submit Payment', e('card')))],
    banner: 'settlements',
    footer: 'Settlements',
  });
});

async function dm(guild, userId, tytul, tresc, ikona, { rows = [], wiersze = [] } = {}) {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  if (u) await u.send(ui.panel({ title: tytul, small: true, blocks: [ui.zaczepka({ body: tresc }, ikona, ...wiersze)], rows, footer: 'Settlements' })).catch(() => {});
}

// ───────────── PŁATNOŚĆ LTC ─────────────
const widokPlatnosci = (p) =>
  ui.panel({
    title: 'Pay With LTC',
    blocks: [
      ui.zaczepka({ body: '**Send** the exact amount and then __submit your TXID__.' }, 'ltc', ui.row('Amount', `${ui.code(ltc.ltcTxt(p.litoshi))} ${ui.code(ui.zl(p.amountGr))}`), ui.row('Expires', ui.ts(p.expiresAt))),
      'sep',
      `${ui.sekcja(e('card'), 'LTC Address:')}\n\`\`\`${p.address}\`\`\``,
    ],
    rows: [ui.buttons(ui.button('st:txid', 'Submit TXID', e('search')))],
    ephemeral: true,
  });

// → 'ok' | 'czeka' | 'adres' | 'malo' | 'stara' | 'pozno'
function ocen(p, tx) {
  const wplynelo = ltc.naAdres(tx, p.address);
  const wynik = () => {
    if (!wplynelo) return 'adres';
    if (wplynelo < Math.floor(p.litoshi * (1 - C.tolerancePct / 100))) return 'malo';
    if (tx.time && tx.time.getTime() < p.createdAt.getTime() - H) return 'stara';
    if (tx.time && tx.time.getTime() > p.expiresAt.getTime() + 15 * MIN) return 'pozno';
    return tx.confirmations < C.minConfirmations ? 'czeka' : 'ok';
  };
  return { wynik: wynik(), wplynelo };
}
const POWOD = {
  adres: 'This transaction **was not sent** to our __LTC address__. Please check your TXID.',
  malo: 'The amount received is **too low**. Please contact an __administrator__.',
  stara: 'This transaction is **older** than your payment. Please submit the __correct TXID__.',
  pozno: 'This payment was sent **after** it had __expired__. Please contact an administrator.',
  uzyty: 'This TXID has **already** been __used__.',
};

// zapłacone → rozliczenie (atomowo – dwa kliknięcia albo tick nie rozliczą dwa razy); PV „Balance Settled” wysyła sellers.rozlicz
async function zaplac(guild, p, tx, wplynelo) {
  const r = await LtcPayment.findOneAndUpdate(
    { _id: p._id, status: { $in: ['waiting', 'checking'] } },
    { status: 'paid', txid: tx.txid.toLowerCase(), receivedLitoshi: wplynelo, confirmations: tx.confirmations, paidAt: new Date(), checkedAt: new Date() },
    { new: true },
  ).catch((err) => {
    if (err.code === 11000) return null;
    throw err;
  });
  if (!r) return null;
  const st = await sellers.rozlicz(guild, p.sellerId, { byId: p.sellerId, method: 'LTC', txid: r.txid, saleIds: p.saleIds, extra: [ui.row('Received', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('Confirmations', ui.code(tx.confirmations), e('ok'))] });
  if (!st) await LtcPayment.updateOne({ _id: r._id }, { note: 'Sprzedaże były już rozliczone ręcznie' });
  return r;
}

async function platnoscLtc(i) {
  const { doZaplatyGr } = await sellers.saldo(i.guildId, i.user.id);
  if (!doZaplatyGr) return i.reply(ODP('You have **no** outstanding __balance__.', 'info'));
  if (await wTrakcie(i)) return null;
  const adr = await adres(i.guildId);
  if (!ltc.czyAdres(adr)) return i.reply(ODP('LTC payments are **currently** __unavailable__.', 'err'));
  const stara = await LtcPayment.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'waiting', expiresAt: { $gt: new Date() } });
  if (stara?.amountGr === doZaplatyGr && stara.address === adr) return i.reply(widokPlatnosci(stara));
  await i.deferReply({ flags: ui.EPH });
  const k = await ltc.kurs().catch((err) => console.error('⚠️ Kurs LTC:', err.message));
  if (!k) return i.editReply(ui.forEdit(ODP('The LTC rate is **temporarily unavailable**. Please try again __in a minute__.', 'err')));
  if (stara) await LtcPayment.updateOne({ _id: stara._id, status: 'waiting' }, { status: 'cancelled', note: 'Nowa płatność' });
  const sprzedaze = await Sale.find({ guildId: i.guildId, sellerId: i.user.id, settled: false }, { _id: 1 }).lean();
  const p = await LtcPayment.create({
    guildId: i.guildId, code: kod8(), sellerId: i.user.id, amountGr: doZaplatyGr, saleIds: sprzedaze.map((s) => s._id),
    litoshi: ltc.naLitoshi(doZaplatyGr, k.cena), rate: k.cena, address: adr, expiresAt: new Date(Date.now() + C.paymentValidMin * MIN),
  });
  await log(i.guild, 'finanse', 'LTC Payment Created', [ui.row('Seller', `<@${i.user.id}>`, e('person')), ui.row('Amount', `${ui.code(ui.zl(doZaplatyGr))} ${ui.code(ltc.ltcTxt(p.litoshi))}`, e('ltc')), ui.row('Rate', ui.code(`${ui.kwota(k.cena)} (${k.zrodlo})`), e('chart'))], { user: i.user });
  return i.editReply(ui.forEdit(widokPlatnosci(p)));
}
// przelew sprawdzany w blockchainie albo wpłata czekająca na akceptację → nie płacimy drugi raz (true = osoba już wie)
async function wTrakcie(i) {
  const filtr = { guildId: i.guildId, sellerId: i.user.id };
  if (!(await LtcPayment.exists({ ...filtr, status: 'checking' })) && !(await SettleRequest.exists({ ...filtr, status: 'pending' }))) return false;
  await i.reply(ODP('Your payment is **already** being __verified__. You will receive a DM once it is **confirmed**.', 'info'));
  return true;
}
const oczekujaca = (i) => LtcPayment.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'waiting', createdAt: { $gte: new Date(Date.now() - C.maxWaitH * H) } }).sort({ createdAt: -1 });

async function podanyTxid(i) {
  const txid = ui.wartosc(i, 'txid').replace(/\s+/g, '').toLowerCase();
  if (!ltc.czyTxid(txid)) return i.reply(ODP('Please enter a valid **TXID** (__64 characters__ from your wallet).', 'err'));
  const p = await oczekujaca(i);
  if (!p) return i.reply(ODP('Please click **Pay With LTC** first to receive the __amount__ and address.', 'err'));
  if (await LtcPayment.exists({ txid })) return i.reply(ODP(POWOD.uzyty, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const koniec = (tresc, rodzaj) => i.editReply(ui.forEdit(ODP(tresc, rodzaj)));
  // zapamiętaj TXID i sprawdzaj dalej w tle (false = ktoś już go użył)
  const sprawdzaj = async (dane = {}) => {
    p.set({ txid, status: 'checking', checkedAt: new Date(), ...dane });
    return p.save().then(() => true, (err) => (err.code === 11000 ? false : Promise.reject(err)));
  };
  const W_TOKU = 'Your payment is being **verified**. You will receive a DM once it is __confirmed__.';
  let tx;
  try {
    tx = await ltc.transakcja(txid);
  } catch (err) {
    if (err.brak) return koniec('This transaction **does not exist** yet. Please check the TXID and try again __in a minute__.', 'err');
    console.error('⚠️ TXID:', err.message); // blockchain chwilowo nie odpowiada → bot sprawdzi sam za chwilę
    return (await sprawdzaj()) ? koniec(W_TOKU, 'info') : koniec(POWOD.uzyty, 'err');
  }
  const { wynik, wplynelo } = ocen(p, tx);
  if (wynik === 'ok') return (await zaplac(i.guild, p, tx, wplynelo)) ? koniec(`**Payment confirmed:** ${ui.code(ui.zl(p.amountGr))}. Your balance is __settled__.`, 'ok') : koniec(POWOD.uzyty, 'err');
  if (wynik === 'czeka') {
    if (!(await sprawdzaj({ receivedLitoshi: wplynelo, confirmations: tx.confirmations }))) return koniec(POWOD.uzyty, 'err');
    await log(i.guild, 'finanse', 'LTC Payment Awaiting Confirmation', [ui.row('Seller', `<@${i.user.id}>`, e('person')), ui.row('Received', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('TXID', linkTx(txid), e('search'))], { user: i.user });
    return koniec(W_TOKU, 'info');
  }
  await log(i.guild, 'finanse', 'TXID Rejected', [ui.row('Seller', `<@${i.user.id}>`, e('person')), ui.row('Reason', ui.code(POWOD[wynik].replace(/[*_]+/g, '')), e('no')), ui.row('Received', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('Expected', ui.code(ltc.ltcTxt(p.litoshi)), e('ltc')), ui.row('TXID', linkTx(txid), e('search'))], { user: i.user });
  return koniec(POWOD[wynik], 'err');
}

// ───────────── RĘCZNA WPŁATA (karta na #settlement-requests) ─────────────
const STATUS = { accepted: 'Accepted', rejected: 'Rejected' };
async function karta(guild, w) {
  const user = await guild.client.users.fetch(w.sellerId).catch(() => null);
  const czeka = w.status === 'pending';
  const tekst = [
    ui.row('Seller', `<@${w.sellerId}>`, e('person')),
    ui.row('Paid', `${ui.code(ui.zl(w.amountGr))} ${ui.code(w.method)}`, e('money')),
    w.amountGr === w.debtGr ? null : ui.row('Balance Due', ui.code(ui.zl(w.debtGr)), e('dolar')), // tylko gdy wpłacił inną kwotę
    w.note ? ui.row('Note', ui.code(w.note), e('pencil')) : null,
    czeka ? null : ui.row('Status', ui.code(STATUS[w.status]), e('info')),
    w.reason ? ui.row('Reason', ui.code(w.reason), e('pencil')) : null,
    w.decidedBy ? ui.row('Decision By', `<@${w.decidedBy}>`, e('shield')) : null,
  ].filter(Boolean).join('\n');
  return ui.panel({
    title: 'Settlement Request',
    blocks: [{ text: tekst, thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: [ui.buttons(czeka ? ui.button(`st:ok:${w.code}`, 'Accept Payment', e('ok')) : null, czeka ? ui.button(`st:no:${w.code}`, 'Reject Payment', e('no')) : null, ui.button(`st:ev:${w.code}`, 'View Evidence', e('proof')))],
    color: { accepted: ui.KOLORY.ok, rejected: ui.KOLORY.err }[w.status],
    footer: 'Settlements',
  });
}

async function okienkoWplaty(i) {
  const { doZaplatyGr } = await sellers.saldo(i.guildId, i.user.id);
  if (!doZaplatyGr) return i.reply(ODP('You have **no** outstanding __balance__.', 'info'));
  if (await wTrakcie(i)) return null;
  return i.showModal(
    ui.modal('st:payM', 'Submit Payment', [
      { id: 'method', label: 'Payment Method', type: 'select', placeholder: 'Select a payment method...', options: config.sellers.payMethods.map((m) => ({ label: m, value: m })) },
      { id: 'amount', label: `Amount Paid (${config.currency})`, value: (doZaplatyGr / 100).toFixed(2), max: 12 },
      { id: 'proof', label: 'Payment Confirmation', type: 'file', maxValues: 5 },
      { id: 'note', label: 'Note (Optional)', required: false, max: 200 },
    ]),
  );
}
async function wyslanaWplata(i) {
  const amountGr = ui.grosze(ui.wartosc(i, 'amount'));
  const pliki = ui.pliki(i, 'proof');
  const method = ui.wartosc(i, 'method');
  if (!amountGr) return i.reply(ODP('Please enter the **amount** as a number, e.g. __25.50__.', 'err'));
  if (!config.sellers.payMethods.includes(method)) return i.reply(ODP('Please select a **payment method** from the __list__.', 'err'));
  if (!pliki.length) return i.reply(ODP('Please attach the **payment confirmation**.', 'err'));
  const id = ids.channelId(i.guildId, 'settleAcc');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  if (await wTrakcie(i)) return null;
  await i.deferReply({ flags: ui.EPH });
  const sprzedaze = await Sale.find({ guildId: i.guildId, sellerId: i.user.id, settled: false }, { _id: 1 }).lean();
  const { doZaplatyGr } = await sellers.saldo(i.guildId, i.user.id);
  if (!sprzedaze.length || !doZaplatyGr) return i.editReply(ui.forEdit(ODP('You have **no** outstanding __balance__.', 'info')));
  const proofs = await proofy.zapisz(i.guild, 'Settlement Evidence', [ui.row('Seller', `<@${i.user.id}>`), ui.row('Paid', `${ui.code(ui.zl(amountGr))} ${ui.code(method)}`)], pliki, { user: i.user });
  const w = await SettleRequest.create({ guildId: i.guildId, code: kod8(), sellerId: i.user.id, method, amountGr, debtGr: doZaplatyGr, saleIds: sprzedaze.map((x) => x._id), proofs, note: ui.clean(ui.wartosc(i, 'note')) });
  const msg = await ch.send(await karta(i.guild, w)).catch(async (err) => {
    await SettleRequest.deleteOne({ _id: w._id });
    throw err;
  });
  await SettleRequest.updateOne({ _id: w._id }, { channelId: ch.id, messageId: msg.id });
  registry.refreshSoon(i.guild, 'admin');
  return i.editReply(ui.forEdit(ODP('**Your payment** has been __submitted__. You will receive a DM once it is **confirmed**.')));
}

// decyzja administracji (atomowo – dwa kliknięcia nie rozliczą dwa razy)
async function decyzja(i, code, ok, reason = '') {
  await i.deferReply({ flags: ui.EPH });
  const w = await SettleRequest.findOneAndUpdate({ guildId: i.guildId, code, status: 'pending' }, { status: ok ? 'accepted' : 'rejected', decidedBy: i.user.id, reason }, { new: true });
  if (!w) return i.editReply(ui.forEdit(ODP('This payment has **already been reviewed**.', 'err')));
  if (ok) {
    const st = await sellers.rozlicz(i.guild, w.sellerId, { byId: i.user.id, method: w.method, saleIds: w.saleIds, extra: [ui.row('Amount Received', ui.code(ui.zl(w.amountGr)), e('dolar')), w.proofs.length ? ui.row('Evidence', proofy.linki(w.proofs), e('proof')) : null] });
    if (!st) await SettleRequest.updateOne({ _id: w._id }, { reason: 'The balance was already settled' });
  } else {
    await dm(i.guild, w.sellerId, 'Payment Rejected', '**Your payment** has been __rejected__.', 'no', { wiersze: [ui.row('Amount', ui.code(ui.zl(w.amountGr))), ui.row('Reason', ui.code(reason))] });
    await log(i.guild, 'finanse', 'Settlement Payment Rejected', [ui.row('Seller', `<@${w.sellerId}>`, e('person')), ui.row('Amount', ui.code(ui.zl(w.amountGr)), e('money')), ui.row('Reason', ui.code(reason), e('no')), ui.row('Decision By', `<@${i.user.id}>`, e('shield'))]);
  }
  const ch = w.channelId && (await i.guild.channels.fetch(w.channelId).catch(() => null));
  const msg = ch && w.messageId && (await ch.messages.fetch(w.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await karta(i.guild, await SettleRequest.findById(w._id).lean()))).catch(() => {});
  registry.refreshSoon(i.guild, 'admin');
  return i.editReply(ui.forEdit(ODP(`The payment from <@${w.sellerId}> has been **${ok ? 'accepted' : 'rejected'}**.`)));
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, kod] = i.customId.split(':');
  // karty na #settlement-requests – tylko administracja
  if (['ok', 'no', 'noM', 'ev'].includes(akcja)) {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    if (akcja === 'ok') return decyzja(i, kod, true);
    if (akcja === 'noM') return decyzja(i, kod, false, ui.clean(ui.wartosc(i, 'reason')));
    if (akcja === 'no') return i.showModal(ui.modal(`st:noM:${kod}`, 'Reject Payment', [{ id: 'reason', label: 'Reason', placeholder: 'e.g. The payment has not arrived', max: 200 }]));
    await i.deferReply({ flags: ui.EPH });
    const w = await SettleRequest.findOne({ guildId: i.guildId, code: kod }).lean();
    return i.editReply(ui.forEdit((w && (await proofy.widok(i.guild, w.proofs, 'Payment Evidence'))) || ODP('This evidence is **no longer available**.', 'err')));
  }
  // byli sprzedawcy też muszą móc oddać zaległą opłatę
  if (!ids.isSeller(i.member) && !(await sellers.saldo(i.guildId, i.user.id)).ile) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
  if (akcja === 'pay') return okienkoWplaty(i);
  if (akcja === 'payM') return wyslanaWplata(i);
  if (akcja === 'ltc') return platnoscLtc(i);
  if (akcja === 'txid') {
    if (await wTrakcie(i)) return null;
    if (!(await oczekujaca(i))) return i.reply(ODP('Please click **Pay With LTC** first to receive the __amount__ and address.', 'err'));
    return i.showModal(ui.modal('st:txidM', 'Submit TXID', [{ id: 'txid', label: 'Transaction ID (Hash)', placeholder: '64 characters from your wallet', max: 100 }]));
  }
  return akcja === 'txidM' ? podanyTxid(i) : null;
}

// ───────────── AUTOMAT: niepotwierdzone przelewy, sprzątanie i przypomnienia ─────────────
async function sprawdz(guild, p) {
  const zakoncz = async (status, note, tresc) => {
    await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { $set: { status, note }, $unset: { txid: 1 } });
    await dm(guild, p.sellerId, 'LTC Payment', tresc, 'no');
    await log(guild, 'finanse', 'LTC Payment Rejected', [ui.row('Seller', `<@${p.sellerId}>`, e('person')), ui.row('Reason', ui.code(tresc.replace(/[*_]+/g, '')), e('no')), ui.row('TXID', linkTx(p.txid), e('search'))]);
  };
  if (p.createdAt.getTime() + C.maxWaitH * H < Date.now()) return zakoncz('expired', 'Brak potwierdzenia w czasie', 'Your payment **was not confirmed** in time. Please contact an __administrator__.');
  let tx;
  try {
    tx = await ltc.transakcja(p.txid);
  } catch (err) {
    await LtcPayment.updateOne({ _id: p._id }, { checkedAt: new Date() });
    if (!err.brak || p.createdAt.getTime() + H > Date.now()) return null; // sieć milczy albo świeży przelew jeszcze nie jest widoczny
    return zakoncz('cancelled', 'TXID nie istnieje', 'We **could not find** your transaction. Please submit the __payment__ again.');
  }
  const { wynik, wplynelo } = ocen(p, tx);
  if (wynik === 'ok') return zaplac(guild, p, tx, wplynelo);
  if (wynik === 'czeka') return LtcPayment.updateOne({ _id: p._id }, { confirmations: tx.confirmations, receivedLitoshi: wplynelo, checkedAt: new Date() });
  return zakoncz('cancelled', wynik, POWOD[wynik]);
}
async function tick(guild) {
  const teraz = Date.now();
  for (const p of await LtcPayment.find({ guildId: guild.id, status: 'checking', $or: [{ checkedAt: null }, { checkedAt: { $lte: new Date(teraz - C.recheckMin * MIN) } }] }).limit(10)) await sprawdz(guild, p).catch((err) => console.error(`⚠️ LTC ${p.code}:`, err.message));
  // stare, nieopłacone płatności → wygasłe (porządek w bazie)
  await LtcPayment.updateMany({ guildId: guild.id, status: 'waiting', expiresAt: { $lt: new Date(teraz - C.maxWaitH * H) } }, { status: 'expired' });
  await przypomnij(guild);
}
// raz w tygodniu: PV do każdego, kto ma saldo (dzień zapisany w bazie – restart nie wyśle dwa razy)
async function przypomnij(guild, teraz = new Date()) {
  const [dzien, godzina] = new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, weekday: 'short', hour: '2-digit', hour12: false }).formatToParts(teraz).filter((x) => x.type !== 'literal').map((x) => x.value);
  if (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(dzien) !== config.sellers.remindDay || Number(godzina) < config.sellers.remindHour) return 0;
  const dzis = ui.dzien(teraz);
  const moja = await Guild.updateOne({ guildId: guild.id, remindedWeek: { $ne: dzis } }, { remindedWeek: dzis });
  if (!moja.modifiedCount) return 0;
  const dlugi = await salda(guild.id);
  const kanal = ids.channelId(guild.id, 'settlements');
  const rows = kanal ? [ui.buttons(ui.linkButton(`https://discord.com/channels/${guild.id}/${kanal}`, 'Go To Settlements', e('money')))] : [];
  for (const [id, gr] of dlugi) await dm(guild, id, 'Settlement Reminder', `**Your outstanding balance** is ${ui.code(ui.zl(gr))}. Please settle it to continue __selling__.`, 'money', { rows });
  await registry.refresh(guild, 'settlements');
  return dlugi.size;
}

module.exports = { name: 'rozliczenia', prefix: 'st', handle, tick, ocen, adres, salda, przypomnij };
