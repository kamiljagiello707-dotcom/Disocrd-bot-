// 🍊 OrangeStore︲ROZLICZENIA (#rozliczenia): co X dni o 00:00 nowa lista – kto ile sprzedał, ile ma do zapłaty i ✖ / ✔ czy zapłacone. Dwa przyciski:
//   Zapłać LTC → kwota w LTC po kursie z teraz (ważna X min) i adres właściciela
//   Podaj TXID → bot sam sprawdza przelew w blockchainie (adres, kwota, data, potwierdzenia), a niepotwierdzony sprawdza dalej co X min
// Zapłacone → ✔ na liście, PV i log, a zawieszenie za rozliczenia znika samo. Nowe rozliczenie i przypomnienia (config.settlements.remindDays) lecą na PV.
// Wszystko liczy się od dat w bazie, więc działa też po restarcie. Kwotę, termin, adres i kto płaci ustawia Panel Rozliczeń (settlepanel.js).
const { randomInt } = require('crypto');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const state = require('../state.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const ltc = require('../services/ltc.js');
const ustawienia = require('../services/ustawienia.js');
const zawieszenia = require('./suspensions.js');
const { Guild, Sale, Period, Due, LtcPayment } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const TX = config.texts.settlements;
const S = config.settlements;
const C = config.ltc;
const MIN = 60 * 1000;
const H = 60 * MIN;
const DZIEN = 24 * H;
const NA_LISCIE = 25; // tyle osób mieści się w jednej wiadomości
const [RECZNIE, DAROWANE] = ['Ręcznie', 'Darowane'];
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const goly = (s) => s.replace(/[*_]+/g, ''); // zdanie bez pogrubień (do logów)
const linkTx = (txid) => `[${ui.code(`${txid.slice(0, 10)}…${txid.slice(-6)}`)}](${C.explorer}${txid})`;

// ───────────── DANE ─────────────
const ustawieniaSerwera = async (guildId) => (await Guild.findOne({ guildId }, { ltcAddress: 1, settleNext: 1 }).lean()) || {};
const adres = async (guildId) => (await ustawieniaSerwera(guildId)).ltcAddress || C.address;
const nastepne = async (guildId) => (await ustawieniaSerwera(guildId)).settleNext || '';
const niezaplacone = (guildId, sellerId) => Due.find({ guildId, sellerId, paidAt: null }).sort({ number: 1 }).lean();
const suma = (lista) => lista.reduce((a, d) => a + d.amountGr, 0);
const dlug = async (guildId, sellerId) => suma(await niezaplacone(guildId, sellerId));
// kto ile ma do zapłaty (ze wszystkich rozliczeń), od największej kwoty → Map(id → kwota)
async function dlugi(guildId) {
  const lista = await Due.aggregate([{ $match: { guildId, paidAt: null } }, { $group: { _id: '$sellerId', gr: { $sum: '$amountGr' } } }, { $sort: { gr: -1, _id: 1 } }]);
  return new Map(lista.map((d) => [d._id, d.gr]));
}
// ile kto sprzedał od podanej daty → Map(id → kwota)
async function obroty(guildId, osoby, od) {
  const lista = await Sale.aggregate([{ $match: { guildId, sellerId: { $in: osoby }, ...(od ? { createdAt: { $gte: od } } : {}) } }, { $group: { _id: '$sellerId', gr: { $sum: '$amountGr' } } }]);
  return new Map(lista.map((d) => [d._id, d.gr]));
}
const platnicy = (guildId) => sellers.aktywni(guildId, { free: false });

// ───────────── LISTA ─────────────
// „✖︲@osoba” i pod spodem szare „Obrót: … • Do zapłaty: …” (znak: tak = zapłacone, nie = czeka)
const osoba = (id, obrot, gr, znak = 'zegar') => `${ui.linia(e(znak), `<@${id}>`)}\n> -# Obrót: ${ui.code(ui.zl(obrot))} • ${znak === 'tak' ? 'Zapłacone' : 'Do zapłaty'}: ${ui.code(ui.zl(gr))}`;
function wyglad(linie, przyciski) {
  const reszta = linie.length > NA_LISCIE ? [ui.quote(`i jeszcze ${ui.code(ui.odm(linie.length - NA_LISCIE, 'osoba', 'osoby', 'osób'))}`)] : [];
  return ui.panel({
    title: TX.title,
    blocks: [[...linie.slice(0, NA_LISCIE), ...reszta].join('\n')],
    rows: przyciski ? [ui.buttons(ui.button('st:ltc', TX.pay, e('ltc')), ui.button('st:txid', TX.txid, e('lupa')))] : [],
    banner: 'settlements',
    footer: TX.title,
  });
}
// lista jednego rozliczenia: najnowsza ma przyciski i całą zaległość, starsze zostają jako historia
async function karta(guild, okres, najnowsza = true) {
  const [lista, razem] = await Promise.all([Due.find({ guildId: guild.id, number: okres.number }).sort({ turnoverGr: -1, _id: 1 }).lean(), dlugi(guild.id)]);
  const linie = lista.map((d) => osoba(d.sellerId, d.turnoverGr, !d.paidAt && najnowsza ? razem.get(d.sellerId) || d.amountGr : d.amountGr, d.paidAt ? 'tak' : 'nie'));
  return wyglad(linie, najnowsza);
}
// zanim minie pierwszych X dni: kto będzie płacił i ile
async function zapowiedz(guild) {
  const osoby = (await platnicy(guild.id)).map((s) => s.userId);
  if (!osoby.length) return wyglad([ui.quote(TX.empty, e('info'))], true);
  const ile = await obroty(guild.id, osoby);
  return wyglad(osoby.map((id) => osoba(id, ile.get(id), ustawienia.wez(guild.id, 'settleGr'))), true);
}
const ostatnie = (guildId) => Period.findOne({ guildId }).sort({ number: -1 }).lean();
registry.register('settlements', async (guild) => {
  const okres = await ostatnie(guild.id);
  return okres ? karta(guild, okres) : zapowiedz(guild);
});
const wiadomosc = async (guild, { channelId, messageId }) => {
  const ch = channelId && (await guild.channels.fetch(channelId).catch(() => null));
  return ch && messageId ? ch.messages.fetch(messageId).catch(() => null) : null;
};
// ktoś zapłacił → ✔ na każdej liście, której to dotyczy
async function odswiez(guild, numery) {
  const okresy = await Period.find({ guildId: guild.id, number: { $in: [...new Set(numery)] } }).lean();
  const nowy = await ostatnie(guild.id);
  for (const o of okresy.filter((x) => x.number !== nowy.number)) {
    const msg = await wiadomosc(guild, o);
    if (msg) await ui.edytuj(msg, await karta(guild, o, false)).catch((err) => console.error('⚠️ Stara lista rozliczeń:', err.message));
  }
  for (const k of ['settlements', 'settlePanel']) registry.refreshSoon(guild, k, 1000);
}

// ───────────── NOWE ROZLICZENIE ─────────────
// pierwsza osoba zaczyna sprzedawać → pierwsze rozliczenie za X dni
async function zaplanuj(guild) {
  if ((await nastepne(guild.id)) || !(await platnicy(guild.id)).length) return;
  await Guild.updateOne({ guildId: guild.id, settleNext: { $in: ['', null] } }, { settleNext: ui.plusDni(ui.dzien(), ustawienia.wez(guild.id, 'settleDays')) });
}
// przerwane w połowie (restart) dokończy się samo: ten sam dzień to dalej to samo rozliczenie, a każda osoba jest w nim raz
async function nowe(guild, dzis) {
  const gid = guild.id;
  const wszyscy = await platnicy(gid);
  const osoby = wszyscy.filter((s) => ui.dzien(s.since) <= ui.plusDni(dzis, -S.minDays)).map((s) => s.userId);
  if (osoby.length) {
    const poprzednie = await Period.findOne({ guildId: gid, day: { $ne: dzis } }).sort({ number: -1 }).lean();
    const okres = await Period.findOneAndUpdate({ guildId: gid, day: dzis }, { $setOnInsert: { number: (poprzednie?.number || 0) + 1, amountGr: ustawienia.wez(gid, 'settleGr') } }, { upsert: true, returnDocument: 'after' }).lean();
    const ile = await obroty(gid, osoby, poprzednie?.createdAt);
    for (const sellerId of osoby) await Due.updateOne({ guildId: gid, number: okres.number, sellerId }, { $setOnInsert: { day: dzis, amountGr: okres.amountGr, turnoverGr: ile.get(sellerId) || 0 } }, { upsert: true });
  }
  // nikt już nie sprzedaje → termin ustawi się od nowa razem z pierwszą osobą
  await Guild.updateOne({ guildId: gid }, { settleNext: wszyscy.length ? ui.plusDni(dzis, ustawienia.wez(gid, 'settleDays')) : '' });
  for (const k of ['settlements', 'settlePanel']) registry.refreshSoon(guild, k);
}
// lista nowego rozliczenia: nowa wiadomość z pingiem, a poprzednia traci przyciski (panel sprzed pierwszego rozliczenia znika)
async function wyslijListe(guild) {
  const okres = await ostatnie(guild.id);
  if (!okres || okres.messageId) return;
  const id = ids.channelId(guild.id, 'settlements');
  const ch = id && (await guild.channels.fetch(id).catch(() => null));
  if (!ch) return;
  const osoby = (await Due.distinct('sellerId', { guildId: guild.id, number: okres.number, paidAt: null })).slice(0, NA_LISCIE);
  const msg = await ch.send({ ...(await karta(guild, okres)), allowedMentions: { users: osoby } });
  await Period.updateOne({ _id: okres._id }, { channelId: ch.id, messageId: msg.id });
  const stary = state.get(guild.id).panels.settlements;
  await state.ustaw(guild.id, 'panels', 'settlements', { channelId: ch.id, messageId: msg.id });
  const poprzednie = await Period.findOne({ guildId: guild.id, number: { $lt: okres.number } }).sort({ number: -1 }).lean();
  const m = stary && (await wiadomosc(guild, stary));
  if (!m) return;
  if (!poprzednie) return void (await m.delete().catch(() => {}));
  await Period.updateOne({ _id: poprzednie._id }, { channelId: m.channelId, messageId: m.id }); // po /setup lista mogła wisieć gdzie indziej
  await ui.edytuj(m, await karta(guild, poprzednie, false)).catch((err) => console.error('⚠️ Stara lista rozliczeń:', err.message));
}

// ───────────── PV ─────────────
const pv = async (guild, userId, tytul, linie, rows = []) => (await guild.client.users.fetch(userId).catch(() => null))?.send(ui.panel({ title: tytul, blocks: [[].concat(linie).filter((x) => x !== null).join('\n')], rows, footer: TX.title })).catch(() => {});
const doListy = (guild) => (ids.channelUrl(guild.id, 'settlements') ? [ui.buttons(ui.linkButton(ids.channelUrl(guild.id, 'settlements'), 'Zapłać Rozliczenie', e('ltc')))] : []);
const przypomnienie = async (guild, id) => pv(guild, id, 'Przypomnienie', ui.quote(`**Czeka** na Ciebie __rozliczenie__: ${ui.code(ui.zl(await dlug(guild.id, id)))}`, e('dzwonek')), doListy(guild));
// po X dniach w południe; bot był wyłączony dłużej → leci tylko jedno
async function przypomnij(guild) {
  const okres = await ostatnie(guild.id);
  const dni = okres ? (Date.now() - ui.poczatekDnia(ui.naDate(okres.day)).getTime()) / DZIEN : 0;
  const krok = S.remindDays.filter((d) => dni >= d + 0.5).length;
  if (!krok) return;
  for (const d of await Due.find({ guildId: guild.id, number: okres.number, paidAt: null, reminders: { $lt: krok } }).lean()) {
    const moje = await Due.updateOne({ _id: d._id, reminders: d.reminders }, { reminders: krok, remindedAt: new Date() });
    if (moje.modifiedCount) await przypomnienie(guild, d.sellerId);
  }
}
// „Przypomnij Wszystkim” w Panelu Rozliczeń → do ilu osób poszło
async function przypomnijWszystkim(guild) {
  const osoby = [...(await dlugi(guild.id)).keys()];
  for (const id of osoby) await przypomnienie(guild, id);
  await Due.updateMany({ guildId: guild.id, paidAt: null }, { remindedAt: new Date() });
  return osoby.length;
}

// ───────────── ZAPŁACONE ─────────────
// dueIds = które opłaty (brak = wszystkie zaległe tej osoby) → { gr, numery rozliczeń }; dwa kliknięcia naraz nie policzą nic dwa razy
async function oplac(guild, sellerId, { dueIds, method = 'LTC', txid = '', byId = null, wplynelo }) {
  const lista = (await niezaplacone(guild.id, sellerId)).filter((d) => !dueIds || dueIds.some((x) => String(x) === String(d._id)));
  const moje = [];
  for (const d of lista) if ((await Due.updateOne({ _id: d._id, paidAt: null }, { paidAt: new Date(), method, txid, byId })).modifiedCount) moje.push(d);
  const gr = suma(moje);
  const darowane = method === DAROWANE;
  if (!gr && !wplynelo) return { gr, numery: [] };
  // przelew za coś, co administracja odhaczyła już ręcznie = nadpłata
  await log(guild, 'finanse', !gr ? 'Nadpłata' : darowane ? 'Rozliczenie Darowane' : 'Rozliczenie Opłacone', [
    ui.row('Sprzedawca', `<@${sellerId}>`, e('osoba')),
    gr ? ui.row('Kwota', ui.code(ui.zl(gr)), e('pieniadze')) : null,
    ui.row('Metoda', ui.code(method), e(method === 'LTC' ? 'ltc' : 'karta')),
    wplynelo ? ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')) : null,
    txid ? ui.row('TXID', linkTx(txid), e('lupa')) : null,
    byId ? ui.row('Odhacza', `<@${byId}>`, e('korona')) : null,
  ], { color: ui.KOLORY.ok });
  if (!gr) return { gr, numery: [] };
  await odswiez(guild, moje.map((d) => d.number));
  await pv(guild, sellerId, 'Rozliczenie Opłacone', ui.quote(darowane ? `**Tego rozliczenia** nie musisz __płacić__: ${ui.code(ui.zl(gr))}` : `**Dzięki!** Twoje rozliczenie ${ui.code(ui.zl(gr))} jest __opłacone__.`, e('tak')));
  if (!(await dlug(guild.id, sellerId))) await zawieszenia.poWplacie(guild, sellerId);
  return { gr, numery: moje.map((d) => d.number) };
}
// pomyłka przy odhaczaniu (wpłat LTC cofnąć się nie da – są sprawdzone w blockchainie) → ile wróciło na listę
async function cofnij(guild, sellerId, numery, byId) {
  const filtr = { guildId: guild.id, sellerId, number: { $in: numery }, paidAt: { $ne: null }, method: { $in: [RECZNIE, DAROWANE] } };
  const lista = await Due.find(filtr).lean();
  if (!lista.length) return 0;
  await Due.updateMany(filtr, { paidAt: null, method: '', byId: null });
  await odswiez(guild, numery);
  await log(guild, 'finanse', 'Cofnięta Wpłata', [ui.row('Sprzedawca', `<@${sellerId}>`, e('osoba')), ui.row('Kwota', ui.code(ui.zl(suma(lista))), e('pieniadze')), ui.row('Cofa', `<@${byId}>`, e('korona'))], { color: ui.KOLORY.err });
  return suma(lista);
}

// ───────────── PŁATNOŚĆ LTC ─────────────
const widokPlatnosci = (p) =>
  ui.panel({
    title: 'Płatność LTC',
    blocks: [
      [ui.row('Wyślij', `${ui.code(ltc.ltcTxt(p.litoshi))} (${ui.zl(p.amountGr)})`, e('ltc')), ui.row('Kwota Ważna', ui.ts(p.expiresAt), e('zegar'))].join('\n'),
      'sep',
      `${ui.sekcja(e('kopiuj'), 'Adres LTC:')}\n\`\`\`${p.address}\`\`\``,
      ui.cta(`**Wysłane?** Kliknij __${TX.txid}__, a resztę **sprawdzimy** sami!`),
    ],
    rows: [ui.buttons(ui.button('st:txid', TX.txid, e('lupa')))],
    ephemeral: true,
    footer: TX.title,
  });
const swieze = (i, status) => ({ guildId: i.guildId, sellerId: i.user.id, status, createdAt: { $gte: new Date(Date.now() - C.maxWaitH * H) } });
const NIC = '**Nie masz** nic do __zapłaty__!';
const W_TOKU = '**Sprawdzamy** Twój przelew. Damy znać na __PV__!';
const BEZ_LTC = '**Płatność LTC** jest chwilowo __wyłączona__. Napisz do **administracji**.';
const BEZ_KURSU = '**Kurs LTC** chwilowo nie działa. Spróbuj __za minutę__.';
// kwota za wszystkie zaległe opłaty; jej końcówka jest inna u każdej osoby, więc po przelewie widać, czyj jest
async function wystaw(i, lista, adr) {
  const { cena } = await ltc.kurs();
  const nowa = () => ltc.naLitoshi(suma(lista), cena) + randomInt(1, 1000);
  let litoshi = nowa();
  while (await LtcPayment.exists({ guildId: i.guildId, litoshi })) litoshi = nowa();
  return LtcPayment.create({
    guildId: i.guildId, code: ui.kodDuzy(8), sellerId: i.user.id, amountGr: suma(lista), dueIds: lista.map((d) => d._id), litoshi, rate: cena, address: adr,
    since: new Date(Math.min(...lista.map((d) => d.createdAt.getTime())) - DZIEN), expiresAt: new Date(Date.now() + C.paymentValidMin * MIN),
  });
}
async function zaplacLtc(i) {
  const lista = await niezaplacone(i.guildId, i.user.id);
  if (!lista.length) return ODP(NIC, 'info');
  if (await LtcPayment.exists(swieze(i, 'checking'))) return ODP(W_TOKU, 'info');
  const adr = await adres(i.guildId);
  if (!ltc.czyAdres(adr)) return ODP(BEZ_LTC, 'err');
  const stara = await LtcPayment.findOne({ ...swieze(i, 'waiting'), expiresAt: { $gt: new Date() }, amountGr: suma(lista), address: adr }).sort({ createdAt: -1 });
  const p = stara || (await wystaw(i, lista, adr).catch((err) => console.error('⚠️ Kurs LTC:', err.message)));
  return p ? widokPlatnosci(p) : ODP(BEZ_KURSU, 'err');
}

// ───────────── TXID ─────────────
const POWOD = {
  adres: 'Ten przelew **nie poszedł** na nasz __adres LTC__.',
  malo: '**Wpłynęło** za __mało__. Napisz do **administracji**.',
  stary: 'Ten przelew jest **starszy** niż Twoje __rozliczenie__.',
  cudzy: 'To jest przelew **innej __osoby__**.',
  uzyty: 'Ten TXID był już **użyty**.',
  brak: '**Nie ma** takiego przelewu. Podaj TXID __jeszcze raz__!',
  czas: '**Przelew** nie został potwierdzony __na czas__. Napisz do **administracji**.',
};
// do której kwoty pasuje przelew (osoba mogła kliknąć „Zapłać LTC” kilka razy) → { wynik: 'ok' | 'czeka' | powód, p, wplynelo }
async function ocen(platnosci, tx) {
  const ile = (p) => ltc.naAdres(tx, p.address);
  const wplynelo = Math.max(...platnosci.map(ile));
  if (!wplynelo) return { wynik: 'adres', wplynelo };
  const p = platnosci.find((x) => ile(x) >= Math.floor(x.litoshi * (1 - C.tolerancePct / 100)));
  if (!p) return { wynik: 'malo', wplynelo };
  if (tx.time && tx.time < p.since) return { wynik: 'stary', wplynelo };
  if (await LtcPayment.exists({ guildId: p.guildId, sellerId: { $ne: p.sellerId }, litoshi: wplynelo })) return { wynik: 'cudzy', wplynelo };
  return { wynik: tx.confirmations < C.minConfirmations ? 'czeka' : 'ok', p, wplynelo };
}
// zapłacone (atomowo – klik i automat naraz to dalej jedna wpłata); null = ktoś już użył tego TXID
async function przyjmij(guild, p, tx, wplynelo) {
  const r = await LtcPayment.findOneAndUpdate({ _id: p._id, status: { $in: ['waiting', 'checking'] } }, { status: 'paid', txid: tx.txid.toLowerCase(), receivedLitoshi: wplynelo, confirmations: tx.confirmations, paidAt: new Date(), checkedAt: new Date() }, { returnDocument: 'after' }).catch((err) => {
    if (err.code === 11000) return null;
    throw err;
  });
  if (!r) return null;
  await LtcPayment.updateMany({ guildId: guild.id, sellerId: p.sellerId, status: 'waiting' }, { status: 'cancelled', note: 'Zapłacone inną kwotą' });
  const { gr } = await oplac(guild, p.sellerId, { dueIds: p.dueIds, txid: r.txid, wplynelo });
  if (!gr) await LtcPayment.updateOne({ _id: r._id }, { note: 'Rozliczenie było już opłacone' });
  return r;
}
const opisLogu = (sellerId, txid, wplynelo) => [ui.row('Sprzedawca', `<@${sellerId}>`, e('osoba')), wplynelo ? ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')) : null, ui.row('TXID', linkTx(txid), e('lupa'))];

async function podanyTxid(i) {
  const txid = /(?<![a-f0-9])[a-f0-9]{64}(?![a-f0-9])/i.exec(ui.wartosc(i, 'txid'))?.[0].toLowerCase(); // można wkleić też cały link z przeglądarki bloków
  if (!txid) return ODP('To **nie jest** TXID. Skopiuj __64 znaki__ z portfela.', 'err');
  const lista = await niezaplacone(i.guildId, i.user.id);
  if (!lista.length) return ODP(NIC, 'info');
  if (await LtcPayment.exists({ txid, $or: [{ sellerId: { $ne: i.user.id } }, { status: 'paid' }] })) return ODP(POWOD.uzyty, 'err');
  // TXID poprzednio podany przez tę osobę, a jeszcze niepotwierdzony → liczy się nowy
  await LtcPayment.updateMany({ guildId: i.guildId, sellerId: i.user.id, status: 'checking' }, { $set: { status: 'waiting' }, $unset: { txid: 1 } });
  let platnosci = await LtcPayment.find(swieze(i, 'waiting')).sort({ amountGr: -1, litoshi: 1 });
  if (!platnosci.length) {
    // przelew bez klikania „Zapłać LTC” – liczymy po kursie z teraz
    const adr = await adres(i.guildId);
    if (!ltc.czyAdres(adr)) return ODP(BEZ_LTC, 'err');
    const p = await wystaw(i, lista, adr).catch((err) => console.error('⚠️ Kurs LTC:', err.message));
    if (!p) return ODP(BEZ_KURSU, 'err');
    platnosci = [p];
  }
  // zapamiętaj TXID i sprawdzaj dalej w tle
  const dalej = async (p, dane = {}) => {
    const ok = await LtcPayment.updateOne({ _id: p._id, status: 'waiting' }, { txid, txidAt: new Date(), status: 'checking', checkedAt: new Date(), ...dane }).then((r) => r.modifiedCount > 0, (err) => (err.code === 11000 ? false : Promise.reject(err)));
    return ok ? ODP(W_TOKU, 'info') : ODP(POWOD.uzyty, 'err');
  };
  let tx;
  try {
    tx = await ltc.transakcja(txid);
  } catch (err) {
    if (!err.brak) console.error('⚠️ TXID:', err.message); // świeżego przelewu może jeszcze nie być widać, a blockchain chwilowo nie odpowiadać
    return dalej(platnosci[0]);
  }
  const { wynik, p, wplynelo } = await ocen(platnosci, tx);
  if (wynik === 'ok') return (await przyjmij(i.guild, p, tx, wplynelo)) ? ODP(`**Wpłata przyjęta!** Rozliczenie ${ui.code(ui.zl(p.amountGr))} jest __opłacone__.`) : ODP(POWOD.uzyty, 'err');
  if (wynik === 'czeka') {
    await log(i.guild, 'finanse', 'Wpłata LTC', [...opisLogu(i.user.id, txid, wplynelo), ui.row('Status', ui.code('Czeka na potwierdzenie'), e('zegar'))], { user: i.user });
    return dalej(p, { receivedLitoshi: wplynelo, confirmations: tx.confirmations });
  }
  await log(i.guild, 'finanse', 'Wpłata LTC Odrzucona', [...opisLogu(i.user.id, txid, wplynelo), ui.row('Miało Wpłynąć', ui.code(ltc.ltcTxt(platnosci[0].litoshi)), e('ltc')), ui.row('Powód', ui.code(goly(POWOD[wynik])), e('nie'))], { user: i.user, color: ui.KOLORY.err });
  return ODP(POWOD[wynik], 'err');
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja] = i.customId.split(':');
  if (akcja === 'oddaj') return require('./straznik.js').handle(i); // „Oddaj Rangi” ze starszych alarmów (miało ten sam początek ID)
  if (akcja === 'txid') {
    if (!(await Due.exists({ guildId: i.guildId, sellerId: i.user.id, paidAt: null }))) return i.reply(ODP(NIC, 'info'));
    return i.showModal(ui.modal('st:txidM', TX.txid, [{ id: 'txid', label: 'TXID (Numer Transakcji)', placeholder: '64 znaki z Twojego portfela', max: 200 }]));
  }
  if (akcja !== 'ltc' && akcja !== 'txidM') return null;
  await i.deferReply({ flags: ui.EPH });
  return i.editReply(ui.forReply(await (akcja === 'ltc' ? zaplacLtc(i) : podanyTxid(i))));
}

// ───────────── AUTOMAT (co minutę) ─────────────
async function sprawdz(guild, p) {
  const odrzuc = async (wynik, wplynelo) => {
    await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { $set: { status: wynik === 'czas' ? 'expired' : 'waiting', note: goly(POWOD[wynik]) }, $unset: { txid: 1 } });
    await pv(guild, p.sellerId, 'Wpłata LTC', ui.quote(POWOD[wynik], e('nie')), doListy(guild));
    await log(guild, 'finanse', 'Wpłata LTC Odrzucona', [...opisLogu(p.sellerId, p.txid, wplynelo), ui.row('Powód', ui.code(goly(POWOD[wynik])), e('nie'))], { color: ui.KOLORY.err });
  };
  const minelo = Date.now() - p.txidAt.getTime();
  if (minelo > C.maxWaitH * H) return odrzuc('czas');
  const sprawdzone = (dane) => LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { checkedAt: new Date(), ...dane });
  let tx;
  try {
    tx = await ltc.transakcja(p.txid);
  } catch (err) {
    // blockchain milczy albo świeżego przelewu jeszcze nie widać → następnym razem
    return err.brak && minelo > H ? odrzuc('brak') : sprawdzone();
  }
  const wszystkie = await LtcPayment.find({ guildId: guild.id, sellerId: p.sellerId, status: { $in: ['waiting', 'checking'] } }).sort({ amountGr: -1, litoshi: 1 });
  const { wynik, p: pasuje, wplynelo } = await ocen(wszystkie, tx);
  if (wynik === 'czeka') return sprawdzone({ receivedLitoshi: wplynelo, confirmations: tx.confirmations });
  if (wynik !== 'ok') return odrzuc(wynik, wplynelo);
  // poszła inna kwota niż ta, przy której zapisał się TXID (osoba klikała „Zapłać LTC” kilka razy)
  if (String(pasuje._id) !== String(p._id)) await LtcPayment.updateOne({ _id: p._id }, { $set: { status: 'waiting' }, $unset: { txid: 1 } });
  return przyjmij(guild, pasuje, tx, wplynelo);
}
async function tick(guild) {
  const dzis = ui.dzien();
  const kiedy = await nastepne(guild.id);
  if (kiedy && kiedy <= dzis) await nowe(guild, dzis);
  await wyslijListe(guild);
  const teraz = Date.now();
  for (const p of await LtcPayment.find({ guildId: guild.id, status: 'checking', checkedAt: { $lte: new Date(teraz - C.recheckMin * MIN) } }).limit(10)) await sprawdz(guild, p).catch((err) => console.error(`⚠️ LTC ${p.code}:`, err.message));
  await LtcPayment.updateMany({ guildId: guild.id, status: 'waiting', createdAt: { $lt: new Date(teraz - C.maxWaitH * H) } }, { status: 'expired' });
  await przypomnij(guild);
}

module.exports = { name: 'rozliczenia', prefix: 'st', handle, tick, RECZNIE, DAROWANE, adres, nastepne, dlug, dlugi, zaplanuj, oplac, cofnij, przypomnijWszystkim, linkTx };
