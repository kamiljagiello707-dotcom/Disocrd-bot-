// 🐼 PandaShop︲ROZLICZENIA SPRZEDAWCÓW (#rozliczenia): lista, kto zapłacił prowizję, a kto jeszcze wisi + trzy przyciski:
// „Zapłać LTC” → kwota w LTC zamrożona po kursie z teraz (ważna X min) + adres sklepu,
// „Podaj TXID” → bot sprawdza transakcję w blockchainie (adres, kwota, czas, potwierdzenia). Niepotwierdzona = bot sprawdza sam
// co X min (po restarcie też – stan w MongoDB). Zapłacone → sprzedaże rozliczone, limit w nicku wyzerowany, log + PV.
// „Zgłoś Wpłatę” → inna metoda (BLIK, przelew…) ze screenem → karta na #rozliczenia-acc z Akceptuj / Odrzuć dla administracji.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ltc = require('../services/ltc.js');
const proofy = require('../services/proofy.js');
const { Seller, Sale, Settlement, LtcPayment, Guild, Wplata } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const C = config.ltc;
const MIN = 60 * 1000;
const H = 60 * MIN;

const adres = async (guildId) => (await Guild.findOne({ guildId }, { ltcAddress: 1 }).lean())?.ltcAddress || C.address || '';
const kodPlatnosci = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const ODP = (tresc, typ = 'ok', tytul = 'Rozliczenia') => ui.notice(tresc, typ, tytul);

// ───────────── PANEL (#rozliczenia) ─────────────
async function panelRozliczen(guild) {
  const dlugi = await Sale.aggregate([{ $match: { guildId: guild.id, settled: false } }, { $group: { _id: '$sellerId', shop: { $sum: '$shopGr' }, n: { $sum: 1 } } }]);
  const wg = new Map(dlugi.map((d) => [d._id, d]));
  const aktywni = await Seller.find({ guildId: guild.id, active: true }).lean();
  const osoby = [...new Set([...aktywni.map((s) => s.userId), ...dlugi.map((d) => d._id)])];
  const ostatnie = await Settlement.aggregate([{ $match: { guildId: guild.id, sellerId: { $in: osoby } } }, { $sort: { createdAt: -1 } }, { $group: { _id: '$sellerId', at: { $first: '$createdAt' }, method: { $first: '$method' } } }]);
  const ost = new Map(ostatnie.map((o) => [o._id, o]));
  const lista = osoby.map((id) => ({ id, d: wg.get(id), o: ost.get(id) })).sort((a, b) => (b.d?.shop || 0) - (a.d?.shop || 0));
  const linie = lista.slice(0, 20).map(({ id, d, o }) =>
    d?.shop
      ? ui.li(`<@${id}> ${ui.code(`Do Zapłaty: ${ui.zl(d.shop)}`)} ${ui.code(`${d.n} zam.`)}`)
      : ui.li(`<@${id}> ${o ? `${ui.code('Zapłacone')} ${ui.code(o.method)} ${ui.ts(o.at)}` : ui.code('Brak Prowizji')}`),
  );
  const suma = dlugi.reduce((a, d) => a + d.shop, 0);
  const [tydzien] = await Settlement.aggregate([{ $match: { guildId: guild.id, createdAt: { $gte: new Date(Date.now() - 7 * 24 * H) } } }, { $group: { _id: null, kasa: { $sum: '$shopGr' } } }]);
  const tx = config.texts.settlements;
  return ui.panel({
    title: tx.title,
    blocks: [
      ui.quote(tx.body, e('ltc')),
      'sep',
      [ui.sekcja(e('list'), 'Lista Rozliczeń:'), ...(linie.length ? linie : [ui.li(ui.code('Brak sprzedawców'))])].join('\n'),
      'sep',
      [ui.row('Do Zapłaty Łącznie', ui.code(ui.zl(suma))), ui.row('Zapłacone (7 Dni)', ui.code(ui.zl(tydzien?.kasa || 0))), '', ui.cta(tx.cta)].join('\n'),
    ],
    rows: ui.stack(ui.button('st:ltc', 'Zapłać LTC', e('ltc')), ui.button('st:txid', 'Podaj TXID', e('search')), ui.button('st:wplata', 'Zgłoś Wpłatę', e('money'))),
    banner: 'rozliczenia',
    footer: 'Rozliczenia',
  });
}
registry.register('settlements', panelRozliczen);

// ───────────── WIDOK PŁATNOŚCI (prywatnie) ─────────────
function widokPlatnosci(p) {
  return ui.panel({
    title: 'Zapłać LTC',
    blocks: [
      ui.quote('**Przelej** dokładnie tę kwotę na __adres poniżej__, a potem kliknij **Podaj TXID**!', e('ltc')),
      'sep',
      [
        ui.row('Do Zapłaty', ui.code(ui.zl(p.amountGr))),
        ui.row('Kwota LTC', ui.code(ltc.ltcTxt(p.litoshi))),
        ui.row('Kurs', ui.code(`1 LTC = ${p.ratePln.toFixed(2)} PLN`)),
        ui.row('Ważne Do', `${ui.ts(p.expiresAt, 't')} (${ui.ts(p.expiresAt)})`),
        ui.row('Kod Płatności', ui.code(p.code)),
      ].join('\n'),
      `${ui.sekcja(e('card'), 'Adres LTC:')}\n\`\`\`${p.address}\`\`\``,
      'sep',
      ui.cta(`Kwotę **zamroziliśmy** po kursie z __teraz__ - po ${C.paymentValidMin} min kliknij **Zapłać LTC** jeszcze raz.`),
    ],
    rows: ui.stack(ui.button('st:txid', 'Podaj TXID', e('search'))),
    ephemeral: true,
    footer: 'Rozliczenia',
  });
}

// ───────────── SPRAWDZANIE TRANSAKCJI ─────────────
// → 'ok' | 'czeka' | 'adres' | 'malo' | 'stara' | 'pozno'
function ocen(p, tx) {
  const wplynelo = ltc.naAdres(tx, p.address);
  if (!wplynelo) return { wynik: 'adres', wplynelo };
  if (wplynelo < Math.floor(p.litoshi * (1 - C.tolerancePct / 100))) return { wynik: 'malo', wplynelo };
  if (tx.time && tx.time.getTime() < p.createdAt.getTime() - H) return { wynik: 'stara', wplynelo };
  if (tx.time && tx.time.getTime() > p.expiresAt.getTime() + 15 * MIN) return { wynik: 'pozno', wplynelo };
  if (tx.confirmations < C.minConfirmations) return { wynik: 'czeka', wplynelo };
  return { wynik: 'ok', wplynelo };
}
const POWOD = {
  adres: 'Ta transakcja **nie trafiła** na __adres sklepu__! Sprawdź, czy wkleiłeś dobry TXID.',
  malo: 'Przyszło **za mało** LTC! Dopłać różnicę albo napisz do __administracji__.',
  stara: 'Ta transakcja jest **starsza** niż Twoja płatność - podaj __TXID nowego przelewu__.',
  pozno: 'Przelew przyszedł **po czasie** (kurs się zmienił)! Napisz do __administracji__ - rozliczy Cię ręcznie.',
  uzyty: 'Ten TXID był **już użyty** do rozliczenia!',
};

// zapłacone → rozliczenie (atomowo – dwa kliknięcia / tick nie rozliczą dwa razy)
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
  const st = await sellers.rozlicz(guild, p.sellerId, {
    byId: p.sellerId,
    method: 'LTC',
    txid: r.txid,
    saleIds: p.saleIds?.length ? p.saleIds : null,
    extra: [ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('Potwierdzenia', ui.code(tx.confirmations), e('ok'))],
  });
  if (!st) await LtcPayment.updateOne({ _id: r._id }, { note: 'Sprzedaże były już rozliczone ręcznie' });
  return r;
}

async function dm(guild, userId, tytul, tresc, typ = 'info') {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  if (u) await u.send(ui.panel({ title: tytul, small: true, blocks: [ui.quote(tresc, e(typ === 'err' ? 'no' : typ === 'ok' ? 'ok' : 'ltc'))], footer: 'Rozliczenia', color: typ === 'err' ? ui.KOLORY.err : undefined })).catch(() => {});
}

// ───────────── RĘCZNA WPŁATA (#rozliczenia → #rozliczenia-acc) ─────────────
const STATUS_WPL = { pending: 'Czeka Na Akceptację', accepted: 'Zaakceptowana', rejected: 'Odrzucona' };

async function kartaWplaty(guild, w) {
  const user = await guild.client.users.fetch(w.sellerId).catch(() => null);
  const tekst = [
    ui.row('Sprzedawca', `<@${w.sellerId}>`),
    ui.row('Metoda', ui.code(w.method)),
    ui.row('Wpłacono', ui.code(ui.zl(w.amountGr))),
    ui.row('Do Zapłaty', ui.code(ui.zl(w.debtGr))),
    ui.row('Zamówienia', ui.code(w.saleIds.length)),
    w.note ? ui.row('Notatka', ui.code(w.note)) : null,
    ui.row('Proof', w.proofs?.length ? proofy.linki(w.proofs) : ui.code('Brak')),
    ui.row('Status', ui.code(STATUS_WPL[w.status])),
    w.decidedBy ? ui.row('Decyzja', `<@${w.decidedBy}>`) : null,
    w.reason ? ui.row('Powód', ui.code(w.reason)) : null,
  ]
    .filter(Boolean)
    .join('\n');
  const czeka = w.status === 'pending';
  return ui.panel({
    title: 'Wpłata Sprzedawcy',
    blocks: [{ text: tekst, thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: ui.stack(
      czeka ? ui.button(`st:acc:${w.code}`, 'Akceptuj Wpłatę', e('ok')) : null,
      czeka ? ui.button(`st:odrz:${w.code}`, 'Odrzuć Wpłatę', e('no')) : null,
      w.proofs?.length ? ui.button(`st:dowody:${w.code}`, 'Sprawdź Screeny', e('search')) : null,
    ),
    color: w.status === 'rejected' ? ui.KOLORY.err : w.status === 'accepted' ? ui.KOLORY.ok : undefined,
    footer: `Rozliczenia | Wpłata ${w.code}`,
    mentions: { parse: [] },
  });
}

async function odswiezKarteWplaty(guild, w) {
  const ch = w.channelId && (await guild.channels.fetch(w.channelId).catch(() => null));
  const msg = ch && w.messageId && (await ch.messages.fetch(w.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await kartaWplaty(guild, w))).catch(() => {});
}

async function zglosWplate(i) {
  const { shopGr, ile } = await sellers.saldo(i.guildId, i.user.id);
  if (!ile || !shopGr) return i.reply(ODP('**Nie masz nic** do zapłaty - __czysto__! Lecimy dalej.', 'info', 'Zgłoś Wpłatę'));
  const czeka = await Wplata.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'pending' }).lean();
  if (czeka) return i.reply(ODP(`Twoja wpłata ${ui.code(czeka.code)} **czeka już** na akceptację __administracji__!`, 'info', 'Zgłoś Wpłatę'));
  return i.showModal(
    ui.modal('st:wplataM', 'Zgłoś Wpłatę', [
      { id: 'metoda', label: 'Jak Zapłaciłeś?', type: 'select', placeholder: 'Wybierz metodę', options: config.sellers.payMethods.map((m) => ({ label: m, value: m, emoji: e('money') })) },
      { id: 'kwota', label: `Ile Wpłaciłeś? (do zapłaty: ${(shopGr / 100).toFixed(2)} zł)`.slice(0, 45), value: (shopGr / 100).toFixed(2), max: 12 },
      { id: 'screen', label: 'Screen Wpłaty', type: 'file', maxValues: 5 },
      { id: 'notka', label: 'Notatka (opcjonalnie)', style: 'paragraph', required: false, max: 300 },
    ]),
  );
}

async function wyslanaWplata(i) {
  const amountGr = ui.grosze(ui.wartosc(i, 'kwota'));
  if (!amountGr) return i.reply(ODP('Ups, **zła kwota** - wpisz np. __25.50__.', 'err', 'Zgłoś Wpłatę'));
  const pliki = ui.pliki(i, 'screen');
  if (!pliki.length) return i.reply(ODP('Dorzuć **screen** wpłaty - bez niego __nie przejdzie__!', 'err', 'Zgłoś Wpłatę'));
  const accId = ids.channelId(i.guildId, 'settleAcc');
  const acc = accId && (await i.guild.channels.fetch(accId).catch(() => null));
  if (!acc) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const sprzedaze = await Sale.find({ guildId: i.guildId, sellerId: i.user.id, settled: false }, { _id: 1, shopGr: 1 }).lean();
  if (!sprzedaze.length) return i.editReply(ui.forEdit(ODP('**Nie masz nic** do zapłaty - __czysto__!', 'info', 'Zgłoś Wpłatę')));
  const debtGr = sprzedaze.reduce((a, x) => a + x.shopGr, 0);
  const metoda = ui.wartosc(i, 'metoda');
  const proofs = await proofy.zapisz(i.guild, 'Proof - Wpłata Sprzedawcy', [ui.row('Sprzedawca', `<@${i.user.id}>`), ui.row('Metoda', ui.code(metoda)), ui.row('Wpłacono', `${ui.code(ui.zl(amountGr))} z ${ui.code(ui.zl(debtGr))}`)], pliki, { user: i.user });
  let w;
  for (let n = 0; n < 5 && !w; n += 1) {
    const code = ui.losowyKod(8).toUpperCase().replace(/[^A-Z0-9]/g, '8');
    w = await Wplata.create({ guildId: i.guildId, code, sellerId: i.user.id, method: metoda, amountGr, debtGr, saleIds: sprzedaze.map((x) => x._id), proofs, note: ui.wartosc(i, 'notka') }).catch((err) => {
      if (err.code === 11000) return null;
      throw err;
    });
  }
  const msg = await acc.send(await kartaWplaty(i.guild, w));
  await Wplata.updateOne({ _id: w._id }, { channelId: acc.id, messageId: msg.id });
  await log(i.guild, 'zarobki', 'Zgłoszona Wpłata', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('person')), ui.row('Metoda', ui.code(metoda), e('money')), ui.row('Wpłacono', `${ui.code(ui.zl(amountGr))} z ${ui.code(ui.zl(debtGr))}`, e('card')), ui.row('Karta', msg.url, e('link'))], { user: i.user });
  return i.editReply(ui.forEdit(ODP(`**Wysłane!** Wpłata ${ui.code(ui.zl(amountGr))} czeka na __akceptację__ - dostaniesz info na **PV**.`, 'ok', 'Zgłoś Wpłatę')));
}

// decyzja administracji (atomowo – dwa kliknięcia nie rozliczą dwa razy)
async function decyzja(i, code, ok, powod = '') {
  const w = await Wplata.findOneAndUpdate({ guildId: i.guildId, code, status: 'pending' }, { $set: { status: ok ? 'accepted' : 'rejected', decidedBy: i.user.id, reason: powod } }, { new: true });
  if (!w) return i.reply(ODP('Ta wpłata jest **już rozpatrzona**!', 'err'));
  await i.deferReply({ flags: ui.EPH });
  if (ok) {
    const st = await sellers.rozlicz(i.guild, w.sellerId, { byId: i.user.id, method: w.method, saleIds: w.saleIds, extra: [ui.row('Wpłacono', ui.code(ui.zl(w.amountGr)), e('money')), w.proofs?.length ? ui.row('Proof', proofy.linki(w.proofs), e('proof')) : null] });
    if (!st) await Wplata.updateOne({ _id: w._id }, { reason: 'Sprzedaże były już rozliczone' });
  } else {
    await dm(i.guild, w.sellerId, 'Wpłata Odrzucona', `Twoja wpłata ${ui.code(ui.zl(w.amountGr))} (${ui.code(w.code)}) została __odrzucona__. **Powód:** ${ui.code(powod)}`, 'err');
    await log(i.guild, 'zarobki', 'Wpłata Odrzucona', [ui.row('Sprzedawca', `<@${w.sellerId}>`, e('person')), ui.row('Kwota', ui.code(ui.zl(w.amountGr)), e('money')), ui.row('Powód', ui.code(powod), e('no')), ui.row('Decyzja', `<@${i.user.id}>`, e('shield'))]);
  }
  await odswiezKarteWplaty(i.guild, await Wplata.findById(w._id).lean());
  return i.editReply(ui.forEdit(ODP(ok ? `**Zaakceptowano** - <@${w.sellerId}> rozliczony.` : '**Odrzucono** - sprzedawca dostał info na PV.', 'ok')));
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, kod] = i.customId.split(':');
  // karta wpłaty na #rozliczenia-acc – tylko administracja
  if (['acc', 'odrz', 'odrzM'].includes(akcja)) {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    if (akcja === 'acc') return decyzja(i, kod, true);
    if (akcja === 'odrz') return i.showModal(ui.modal(`st:odrzM:${kod}`, 'Odrzuć Wpłatę', [{ id: 'powod', label: 'Powód odrzucenia', style: 'paragraph', max: 300 }]));
    return decyzja(i, kod, false, ui.wartosc(i, 'powod'));
  }
  if (akcja === 'dowody') {
    const w = await Wplata.findOne({ guildId: i.guildId, code: kod }).lean();
    if (!w || (!ids.isAdmin(i.member) && w.sellerId !== i.user.id)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    await i.deferReply({ flags: ui.EPH });
    const pliki = await proofy.pokaz(i.guild, w.proofs);
    return i.editReply(ui.forEdit(ui.panel({ title: 'Screeny Wpłaty', blocks: [[ui.row('Sprzedawca', `<@${w.sellerId}>`), ui.row('Wpłacono', ui.code(ui.zl(w.amountGr)))].join('\n'), pliki.length ? { gallery: pliki.map((p) => p.url) } : ui.quote('Screeny **zniknęły** z #proofy.', e('no'))], ephemeral: true, footer: 'Rozliczenia' })));
  }
  const czyZespol = ids.isStaff(i.member);
  if (!czyZespol) return i.reply(ODP(config.texts.errors.noStaff, 'err'));
  if (akcja === 'wplata') return zglosWplate(i);
  if (akcja === 'wplataM') return wyslanaWplata(i);

  if (akcja === 'ltc') {
    const { shopGr, ile } = await sellers.saldo(i.guildId, i.user.id);
    if (!ile || !shopGr) return i.reply(ODP('**Nie masz nic** do zapłaty - __czysto__! Lecimy dalej.', 'info', 'Zapłać LTC'));
    if (await LtcPayment.exists({ guildId: i.guildId, sellerId: i.user.id, status: 'checking' })) return i.reply(ODP('Twój przelew **już jest sprawdzany** - bot da znać na __PV__, jak przejdzie!', 'info', 'Zapłać LTC'));
    const adr = await adres(i.guildId);
    if (!ltc.czyAdres(adr)) return i.reply(ODP('**Właściciel** nie ustawił jeszcze __adresu LTC__ - daj mu znać!', 'err', 'Zapłać LTC'));
    const teraz = new Date();
    const stara = await LtcPayment.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'waiting', expiresAt: { $gt: teraz } });
    if (stara && stara.amountGr === shopGr && stara.address === adr) return i.reply(widokPlatnosci(stara));
    await i.deferReply({ flags: ui.EPH });
    let k;
    try {
      k = await ltc.kurs();
    } catch (err) {
      console.error('⚠️ Kurs LTC:', err.message);
      return i.editReply(ui.forEdit(ODP('**Nie mogę** pobrać kursu LTC - spróbuj __za minutę__!', 'err', 'Zapłać LTC')));
    }
    if (stara) await LtcPayment.updateOne({ _id: stara._id, status: 'waiting' }, { status: 'cancelled', note: 'Nowa płatność' });
    const sprzedaze = await Sale.find({ guildId: i.guildId, sellerId: i.user.id, settled: false }, { _id: 1 }).lean();
    let p = null;
    for (let n = 0; n < 5 && !p; n += 1)
      p = await LtcPayment.create({
        guildId: i.guildId, code: kodPlatnosci(), sellerId: i.user.id, amountGr: shopGr, saleIds: sprzedaze.map((s) => s._id),
        litoshi: ltc.naLitoshi(shopGr, k.pln), ratePln: k.pln, address: adr, expiresAt: new Date(Date.now() + C.paymentValidMin * MIN),
      }).catch((err) => {
        if (err.code === 11000) return null;
        throw err;
      });
    await log(i.guild, 'zarobki', 'Płatność LTC Utworzona', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('person')), ui.row('Kwota', `${ui.code(ui.zl(shopGr))} ${ui.code(ltc.ltcTxt(p.litoshi))}`, e('ltc')), ui.row('Kurs', ui.code(`${k.pln.toFixed(2)} PLN (${k.zrodlo})`), e('chart')), ui.row('Kod', ui.code(p.code), e('ticket'))], { user: i.user });
    return i.editReply(ui.forEdit(widokPlatnosci(p)));
  }

  if (akcja === 'txid') {
    const p = await LtcPayment.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'waiting', createdAt: { $gte: new Date(Date.now() - C.maxWaitH * H) } }).sort({ createdAt: -1 }).lean();
    if (!p) {
      const spr = await LtcPayment.exists({ guildId: i.guildId, sellerId: i.user.id, status: 'checking' });
      return i.reply(ODP(spr ? 'Twój przelew **już jest sprawdzany** - bot da znać na __PV__!' : 'Najpierw kliknij **Zapłać LTC** - dostaniesz __kwotę i adres__!', spr ? 'info' : 'err', 'Podaj TXID'));
    }
    return i.showModal(ui.modal('st:txidM', 'Podaj TXID', [{ id: 'txid', label: 'TXID Transakcji (Hash)', placeholder: 'np. 3f9a...c21b (64 znaki z portfela)', min: 64, max: 100 }]));
  }

  if (akcja === 'txidM') {
    const txid = ui.wartosc(i, 'txid').replace(/\s+/g, '').toLowerCase();
    if (!ltc.czyTxid(txid)) return i.reply(ODP('To **nie wygląda** na TXID - skopiuj __64 znaki__ (hash) z portfela albo eksploratora.', 'err', 'Podaj TXID'));
    const p = await LtcPayment.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'waiting', createdAt: { $gte: new Date(Date.now() - C.maxWaitH * H) } }).sort({ createdAt: -1 });
    if (!p) return i.reply(ODP('Najpierw kliknij **Zapłać LTC**!', 'err', 'Podaj TXID'));
    if (await LtcPayment.exists({ txid })) return i.reply(ODP(POWOD.uzyty, 'err', 'Podaj TXID'));
    await i.deferReply({ flags: ui.EPH });
    let tx;
    try {
      tx = await ltc.transakcja(txid);
    } catch (err) {
      if (err.brak) return i.editReply(ui.forEdit(ODP('**Nie ma** takiej transakcji w sieci __Litecoin__ - sprawdź TXID (świeży przelew może potrzebować __minuty__).', 'err', 'Podaj TXID')));
      // blockchain chwilowo nie odpowiada → zapisujemy TXID, bot sprawdzi sam
      p.set({ txid, status: 'checking', checkedAt: new Date() });
      const ok = await p.save().catch((e2) => (e2.code === 11000 ? null : Promise.reject(e2)));
      if (!ok) return i.editReply(ui.forEdit(ODP(POWOD.uzyty, 'err', 'Podaj TXID')));
      return i.editReply(ui.forEdit(ODP(`**Zapisałem** TXID! Blockchain chwilowo __nie odpowiada__ - sprawdzę sam co ${ui.code(`${C.recheckMin} min`)} i dam znać na **PV**.`, 'info', 'Podaj TXID')));
    }
    const { wynik, wplynelo } = ocen(p, tx);
    if (wynik === 'ok') {
      const r = await zaplac(i.guild, p, tx, wplynelo);
      if (!r) return i.editReply(ui.forEdit(ODP(POWOD.uzyty, 'err', 'Podaj TXID')));
      return i.editReply(ui.forEdit(ODP(`**Zapłacone!** Wpłynęło ${ui.code(ltc.ltcTxt(wplynelo))} - prowizja ${ui.code(ui.zl(p.amountGr))} __rozliczona__, limit **wyzerowany**!`, 'ok', 'Podaj TXID')));
    }
    if (wynik === 'czeka') {
      p.set({ txid, status: 'checking', receivedLitoshi: wplynelo, confirmations: tx.confirmations, checkedAt: new Date() });
      const ok = await p.save().catch((e2) => (e2.code === 11000 ? null : Promise.reject(e2)));
      if (!ok) return i.editReply(ui.forEdit(ODP(POWOD.uzyty, 'err', 'Podaj TXID')));
      await log(i.guild, 'zarobki', 'TXID Czeka Na Potwierdzenie', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('person')), ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('TXID', `[${ui.code(`${txid.slice(0, 10)}…`)}](${C.explorer}${txid})`, e('link'))], { user: i.user });
      return i.editReply(ui.forEdit(ODP(`**Widzę przelew!** ${ui.code(ltc.ltcTxt(wplynelo))} czeka na __potwierdzenie sieci__ - bot sprawdzi sam i da znać na **PV**.`, 'info', 'Podaj TXID')));
    }
    await log(i.guild, 'zarobki', 'Odrzucony TXID', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('person')), ui.row('Powód', ui.code(wynik), e('no')), ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('Oczekiwano', ui.code(ltc.ltcTxt(p.litoshi)), e('ltc')), ui.row('TXID', `[${ui.code(`${txid.slice(0, 10)}…`)}](${C.explorer}${txid})`, e('link'))], { user: i.user });
    return i.editReply(ui.forEdit(ODP(`${POWOD[wynik]}${wynik === 'malo' ? ` Wpłynęło ${ui.code(ltc.ltcTxt(wplynelo))} z ${ui.code(ltc.ltcTxt(p.litoshi))}.` : ''}`, 'err', 'Podaj TXID')));
  }
  return null;
}

// ───────────── AUTOMAT: niepotwierdzone przelewy + sprzątanie ─────────────
async function tick(guild) {
  const teraz = Date.now();
  const lista = await LtcPayment.find({ guildId: guild.id, status: 'checking', $or: [{ checkedAt: null }, { checkedAt: { $lte: new Date(teraz - C.recheckMin * MIN) } }] }).limit(10);
  for (const p of lista) {
    try {
      if (p.createdAt.getTime() + C.maxWaitH * H < teraz) {
        await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { status: 'expired', note: 'Brak potwierdzenia w czasie' });
        await dm(guild, p.sellerId, 'Przelew Niepotwierdzony', `Przelew ${ui.code(p.txid.slice(0, 10))} **nie potwierdził się** w ${C.maxWaitH} h - napisz do __administracji__.`, 'err');
        continue;
      }
      let tx;
      try {
        tx = await ltc.transakcja(p.txid);
      } catch (err) {
        await LtcPayment.updateOne({ _id: p._id }, { checkedAt: new Date() });
        if (!err.brak) continue;
        if (p.createdAt.getTime() + H > teraz) continue; // świeży przelew może jeszcze nie być widoczny
        await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { status: 'cancelled', note: 'TXID nie istnieje' });
        await dm(guild, p.sellerId, 'Przelew Odrzucony', 'Nie znalazłem **Twojego TXID** w sieci Litecoin - kliknij __Zapłać LTC__ jeszcze raz.', 'err');
        continue;
      }
      const { wynik, wplynelo } = ocen(p, tx);
      if (wynik === 'ok') {
        if (await zaplac(guild, p, tx, wplynelo)) await dm(guild, p.sellerId, 'Zapłacone', `**Przelew potwierdzony!** Prowizja ${ui.code(ui.zl(p.amountGr))} __rozliczona__ - lecimy dalej!`, 'ok');
      } else if (wynik === 'czeka') {
        await LtcPayment.updateOne({ _id: p._id }, { confirmations: tx.confirmations, receivedLitoshi: wplynelo, checkedAt: new Date() });
      } else {
        await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { $set: { status: 'cancelled', note: wynik }, $unset: { txid: 1 } });
        await dm(guild, p.sellerId, 'Przelew Odrzucony', POWOD[wynik], 'err');
        await log(guild, 'zarobki', 'Odrzucony TXID', [ui.row('Sprzedawca', `<@${p.sellerId}>`, e('person')), ui.row('Powód', ui.code(wynik), e('no')), ui.row('TXID', `[${ui.code(`${p.txid.slice(0, 10)}…`)}](${C.explorer}${p.txid})`, e('link'))]);
      }
    } catch (err) {
      console.error(`⚠️ LTC ${p.code}:`, err.message);
    }
  }
  // stare, nieopłacone płatności → wygasłe (porządek w bazie)
  await LtcPayment.updateMany({ guildId: guild.id, status: 'waiting', expiresAt: { $lt: new Date(teraz - C.maxWaitH * H) } }, { status: 'expired' });
}

module.exports = { name: 'rozliczenia', prefix: 'st', handle, tick, ocen, zaplac, adres, panelRozliczen };
