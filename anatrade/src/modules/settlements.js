// 💧 Anatrade™︲ROZLICZENIA (#rozliczenia): lista ✖ kto ile ma do oddania i ✔ kto rozliczył się w tym tygodniu, pod nią trzy przyciski:
// Zapłać LTC → kwota zamrożona po kursie z teraz (ważna X min) + adres właściciela,
// Podaj TXID → bot sprawdza przelew w blockchainie (adres, kwota, czas, potwierdzenia), a niepotwierdzony sprawdza dalej sam co X min,
// Inna Metoda → dane właściciela i „Zgłoś Wpłatę” ze screenem → karta na #wpłaty-sprzedawców z „Zatwierdź” / „Odrzuć” dla administracji.
// Oddane → sprzedaże rozliczone, limit znowu pusty, log + PV. Raz w tygodniu bot przypomina na PV każdemu, kto ma coś do oddania.
const config = require('../config.js');
const ui = require('../style/ui.js');
const ids = require('../ids.js');
const registry = require('../panels/registry.js');
const sellers = require('../services/sellers.js');
const paydata = require('../services/paydata.js');
const ltc = require('../services/ltc.js');
const proofy = require('../services/proofy.js');
const { Sale, Settlement, LtcPayment, Guild, SettleRequest } = require('../db/models');
const { log } = require('../logs.js');

const { e } = ui;
const C = config.ltc;
const MIN = 60 * 1000;
const H = 60 * MIN;
const ODP = (tresc, rodzaj = 'ok', tytul) => ui.notice(tresc, rodzaj, tytul);
const NIC = () => ODP('**Nie masz** nic do __oddania__!', 'info', 'Rozliczenia');
const adres = async (guildId) => (await Guild.findOne({ guildId }, { ltcAddress: 1 }).lean())?.ltcAddress || C.address || '';
const linkTx = (txid) => `[${ui.code(`${txid.slice(0, 10)}…${txid.slice(-6)}`)}](${C.explorer}${txid})`;
const kod8 = () => ui.losowyKod(8).toUpperCase();
const zamowienia = (n) => ui.odm(n, 'zamówienie', 'zamówienia', 'zamówień');
const goly = (s) => s.replace(/[*_]+/g, ''); // zdanie bez pogrubień (do logów)

// ───────────── SALDA ─────────────
// wszystkie osoby z nierozliczonymi sprzedażami, od największej kwoty → Map(id → ile do oddania, razem z najmniejszą opłatą)
async function salda(guildId) {
  const lista = await Sale.aggregate([{ $match: { guildId, settled: false } }, { $group: { _id: '$sellerId', gr: { $sum: '$shopGr' } } }, { $match: { gr: { $gt: 0 } } }, { $sort: { gr: -1, _id: 1 } }]);
  return new Map(lista.map((d) => [d._id, sellers.zMinimum(guildId, d.gr)]));
}
const suma = (mapa) => [...mapa.values()].reduce((a, b) => a + b, 0);
// północ dnia, w którym zaczyna się tydzień rozliczeń (config.sellers.remindDay)
function poczatekTygodnia(teraz = new Date()) {
  const dzis = ui.dzien(teraz);
  const cofnij = (ui.naDate(dzis).getUTCDay() - config.sellers.remindDay + 7) % 7;
  return ui.poczatekDnia(ui.naDate(ui.plusDni(dzis, -cofnij)));
}
// kto i ile oddał w tym tygodniu → Map(id → kwota)
async function rozliczeniTydzien(guildId) {
  const lista = await Settlement.aggregate([{ $match: { guildId, createdAt: { $gte: poczatekTygodnia() } } }, { $group: { _id: '$sellerId', gr: { $sum: '$shopGr' } } }, { $sort: { gr: -1, _id: 1 } }]);
  return new Map(lista.map((d) => [d._id, d.gr]));
}

// ───────────── PANEL ─────────────
registry.register('settlements', async (guild) => {
  const tx = config.texts.settlements;
  const [dlugi, oddane, adr] = await Promise.all([salda(guild.id), rozliczeniTydzien(guild.id), adres(guild.id)]);
  // ✖ do zapłaty (od największej kwoty), potem ✔ rozliczone w tym tygodniu
  const osoby = [...[...dlugi].map((x) => [...x, 'nie']), ...[...oddane].filter(([id]) => !dlugi.has(id)).map((x) => [...x, 'tak'])].slice(0, 30);
  const linie = osoby.map(([id, gr, znak]) => `> ${ui.S(e(znak))}<@${id}> - ${ui.code(ui.zl(gr))}`);
  const zLtc = ltc.czyAdres(adr);
  return ui.staly({
    title: tx.title,
    blocks: [ui.zaczepka(tx, 'paragon', dlugi.size ? ui.row('Łącznie Do Zapłaty', ui.code(ui.zl(suma(dlugi))), e('pieniadze')) : ui.quote(tx.empty, e('tak')), ...linie)],
    rows: [ui.buttons(zLtc ? ui.button('st:ltc', tx.button, e('ltc')) : null, zLtc ? ui.button('st:txid', tx.txid, e('lupa')) : null, ui.button('st:start', tx.other, e('karta')))],
    banner: 'settlements',
    footer: 'Rozliczenia',
  });
});

async function dm(guild, userId, tytul, wiersze, rows = []) {
  const u = await guild.client.users.fetch(userId).catch(() => null);
  if (u) await u.send(ui.panel({ title: tytul, small: true, blocks: [[].concat(wiersze).filter(Boolean).join('\n')], rows, footer: 'Rozliczenia' })).catch(() => {});
}

// gdzie wpłacać inaczej niż w LTC: dane płatnicze właściciela serwera, a jak ich nie ma – osoby z rolą „Właściciel”
async function daneWlasciciela(guild) {
  const rola = ids.roleId(guild.id, 'owner');
  const osoby = [guild.ownerId, ...(rola ? guild.members.cache.filter((m) => m.roles.cache.has(rola)).keys() : [])];
  for (const id of new Set(osoby)) {
    const d = await paydata.pobierz(guild.id, id);
    if (paydata.zapisane(d).length) return d;
  }
  return null;
}
// prywatna karta: ile i za co, gdzie zapłacić (dane zapisane przez właściciela), wybór metody
async function start(i) {
  const { shopGr, ile } = await sellers.saldo(i.guildId, i.user.id);
  if (!shopGr) return i.reply(NIC());
  if (await wTrakcie(i)) return null;
  const dane = await daneWlasciciela(i.guild);
  // na panelu #rozliczenia LTC ma osobny przycisk, a w „Nierozliczonych Sprzedażach” – ten na karcie
  const zLtc = i.message?.flags?.has?.(64) && ltc.czyAdres(await adres(i.guildId));
  return i.reply(
    ui.panel({
      title: 'Rozlicz Się',
      blocks: [
        [ui.row('Do Oddania', ui.code(ui.zl(shopGr)), e('portfel')), ui.row('Za', ui.code(zamowienia(ile)), e('koszyk'))].join('\n'),
        ...(paydata.zapisane(dane).length ? ['sep', `${ui.sekcja(e('karta'), 'Dane Do Wpłaty:')}\n${paydata.wiersze(dane)}`] : []),
      ],
      rows: [ui.buttons(zLtc ? ui.button('st:ltc', 'Zapłać LTC', e('ltc')) : null, ui.button('st:pay', 'Zgłoś Wpłatę', e('karta')))],
      ephemeral: true,
      footer: 'Rozliczenia',
    }),
  );
}

// ───────────── PŁATNOŚĆ LTC ─────────────
const widokPlatnosci = (p) =>
  ui.panel({
    title: 'Płatność LTC',
    blocks: [
      [ui.row('Wyślij', `${ui.code(ltc.ltcTxt(p.litoshi))} (${ui.zl(p.amountGr)})`, e('ltc')), ui.row('Wygasa', ui.ts(p.expiresAt), e('zegar'))].join('\n'),
      'sep',
      `${ui.sekcja(e('kopiuj'), 'Adres LTC:')}\n\`\`\`${p.address}\`\`\``,
    ],
    rows: [ui.buttons(ui.button('st:txid', config.texts.settlements.txid, e('lupa')))],
    ephemeral: true,
    footer: 'Rozliczenia',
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
  adres: 'Ten przelew **nie poszedł** na nasz __adres LTC__.',
  malo: 'Wpłynęło **za mało**. Napisz do __administracji__.',
  stara: 'Ten przelew jest **starszy** niż Twoja __płatność__.',
  pozno: 'Przelew poszedł **po czasie**. Napisz do __administracji__.',
  uzyty: 'Ten TXID był już **użyty**.',
};

// zapłacone → rozliczenie (atomowo – dwa kliknięcia albo tick nie rozliczą dwa razy); PV „Rozliczenie” wysyła sellers.rozlicz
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
  const st = await sellers.rozlicz(guild, p.sellerId, { byId: p.sellerId, method: 'LTC', txid: r.txid, saleIds: p.saleIds, kwotaGr: p.amountGr, extra: [ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('Potwierdzenia', ui.code(tx.confirmations), e('tak'))] });
  if (!st) await LtcPayment.updateOne({ _id: r._id }, { note: 'Sprzedaże były już rozliczone ręcznie' });
  return r;
}

async function platnoscLtc(i) {
  const { shopGr } = await sellers.saldo(i.guildId, i.user.id);
  if (!shopGr) return i.reply(NIC());
  if (await wTrakcie(i)) return null;
  const adr = await adres(i.guildId);
  if (!ltc.czyAdres(adr)) return i.reply(ODP('Płatność LTC jest teraz **wyłączona**.', 'err'));
  const stara = await LtcPayment.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'waiting', expiresAt: { $gt: new Date() } });
  if (stara?.amountGr === shopGr && stara.address === adr) return i.reply(widokPlatnosci(stara));
  await i.deferReply({ flags: ui.EPH });
  const k = await ltc.kurs().catch((err) => console.error('⚠️ Kurs LTC:', err.message));
  if (!k) return i.editReply(ui.forEdit(ODP('Kurs LTC chwilowo **nie działa**. Spróbuj __za minutę__.', 'err')));
  if (stara) await LtcPayment.updateOne({ _id: stara._id, status: 'waiting' }, { status: 'cancelled', note: 'Nowa płatność' });
  const sprzedaze = await Sale.find({ guildId: i.guildId, sellerId: i.user.id, settled: false }, { _id: 1 }).lean();
  const p = await LtcPayment.create({
    guildId: i.guildId, code: kod8(), sellerId: i.user.id, amountGr: shopGr, saleIds: sprzedaze.map((s) => s._id),
    litoshi: ltc.naLitoshi(shopGr, k.cena), rate: k.cena, address: adr, expiresAt: new Date(Date.now() + C.paymentValidMin * MIN),
  });
  await log(i.guild, 'finanse', 'Nowa Płatność LTC', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('osoba')), ui.row('Kwota', `${ui.code(ui.zl(shopGr))} ${ui.code(ltc.ltcTxt(p.litoshi))}`, e('ltc')), ui.row('Kurs', ui.code(`${ui.kwota(k.cena)} (${k.zrodlo})`), e('wykres'))], { user: i.user });
  return i.editReply(ui.forEdit(widokPlatnosci(p)));
}
// przelew sprawdzany w blockchainie albo wpłata czekająca na akceptację → nie płacimy drugi raz (true = osoba już wie)
const W_TOKU = '**Sprawdzamy** Twoją wpłatę. Damy znać na __PV__.';
async function wTrakcie(i) {
  const filtr = { guildId: i.guildId, sellerId: i.user.id };
  if (!(await LtcPayment.exists({ ...filtr, status: 'checking' })) && !(await SettleRequest.exists({ ...filtr, status: 'pending' }))) return false;
  await i.reply(ODP(W_TOKU, 'info', 'Rozliczenia'));
  return true;
}
const oczekujaca = (i) => LtcPayment.findOne({ guildId: i.guildId, sellerId: i.user.id, status: 'waiting', createdAt: { $gte: new Date(Date.now() - C.maxWaitH * H) } }).sort({ createdAt: -1 });
const NAJPIERW_LTC = 'Najpierw kliknij **Zapłać LTC**, żeby dostać __adres__ i kwotę.';

async function podanyTxid(i) {
  const txid = ui.wartosc(i, 'txid').replace(/\s+/g, '').toLowerCase();
  if (!ltc.czyTxid(txid)) return i.reply(ODP('To **nie jest** TXID. Skopiuj __64 znaki__ z portfela.', 'err'));
  const p = await oczekujaca(i);
  if (!p) return i.reply(ODP(NAJPIERW_LTC, 'err'));
  if (await LtcPayment.exists({ txid })) return i.reply(ODP(POWOD.uzyty, 'err'));
  await i.deferReply({ flags: ui.EPH });
  const koniec = (tresc, rodzaj, tytul) => i.editReply(ui.forEdit(ODP(tresc, rodzaj, tytul)));
  // zapamiętaj TXID i sprawdzaj dalej w tle (false = ktoś już go użył)
  const sprawdzaj = async (dane = {}) => {
    p.set({ txid, status: 'checking', checkedAt: new Date(), ...dane });
    return p.save().then(() => true, (err) => (err.code === 11000 ? false : Promise.reject(err)));
  };
  let tx;
  try {
    tx = await ltc.transakcja(txid);
  } catch (err) {
    if (err.brak) return koniec('Tego przelewu **jeszcze nie widać**. Spróbuj __za minutę__.', 'err');
    console.error('⚠️ TXID:', err.message); // blockchain chwilowo nie odpowiada → bot sprawdzi sam za chwilę
    return (await sprawdzaj()) ? koniec(W_TOKU, 'info', 'Rozliczenia') : koniec(POWOD.uzyty, 'err');
  }
  const { wynik, wplynelo } = ocen(p, tx);
  if (wynik === 'ok') return (await zaplac(i.guild, p, tx, wplynelo)) ? koniec(`**Wpłata przyjęta:** ${ui.code(ui.zl(p.amountGr))}`, 'ok', 'Rozliczenia') : koniec(POWOD.uzyty, 'err');
  if (wynik === 'czeka') {
    if (!(await sprawdzaj({ receivedLitoshi: wplynelo, confirmations: tx.confirmations }))) return koniec(POWOD.uzyty, 'err');
    await log(i.guild, 'finanse', 'Płatność LTC Czeka Na Potwierdzenie', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('osoba')), ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('TXID', linkTx(txid), e('lupa'))], { user: i.user });
    return koniec(W_TOKU, 'info', 'Rozliczenia');
  }
  await log(i.guild, 'finanse', 'Odrzucony TXID', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('osoba')), ui.row('Powód', ui.code(goly(POWOD[wynik])), e('nie')), ui.row('Wpłynęło', ui.code(ltc.ltcTxt(wplynelo)), e('ltc')), ui.row('Miało Wpłynąć', ui.code(ltc.ltcTxt(p.litoshi)), e('ltc')), ui.row('TXID', linkTx(txid), e('lupa'))], { user: i.user });
  return koniec(POWOD[wynik], 'err');
}

// ───────────── RĘCZNA WPŁATA (karta na #wpłaty-sprzedawców) ─────────────
const STATUS = { accepted: 'Zatwierdzona', rejected: 'Odrzucona' };
async function karta(guild, w) {
  const user = await guild.client.users.fetch(w.sellerId).catch(() => null);
  const czeka = w.status === 'pending';
  const tekst = [
    ui.row('Sprzedawca', `<@${w.sellerId}>`, e('osoba')),
    ui.row('Wpłacone', `${ui.code(ui.zl(w.amountGr))} ${ui.code(w.method)}`, e('pieniadze')),
    w.amountGr === w.debtGr ? null : ui.row('Do Oddania', ui.code(ui.zl(w.debtGr)), e('portfel')), // tylko gdy wpłynęła inna kwota
    w.note ? ui.row('Dopisek', ui.code(w.note), e('olowek')) : null,
    czeka ? null : ui.row('Status', ui.code(STATUS[w.status]), e('info')),
    w.reason ? ui.row('Powód', ui.code(w.reason), e('olowek')) : null,
    w.decidedBy ? ui.row('Sprawdza', `<@${w.decidedBy}>`, e('korona')) : null,
  ].filter(Boolean).join('\n');
  return ui.panel({
    title: 'Wpłata Sprzedawcy',
    blocks: [{ text: tekst, thumbnail: user?.displayAvatarURL({ size: 256 }) }],
    rows: [ui.buttons(czeka ? ui.button(`st:ok:${w.code}`, 'Zatwierdź', e('tak')) : null, czeka ? ui.button(`st:no:${w.code}`, 'Odrzuć', e('nie')) : null, ui.button(`st:ev:${w.code}`, 'Zobacz Screeny', e('obraz')))],
    color: { accepted: ui.KOLORY.ok, rejected: ui.KOLORY.err }[w.status],
    footer: 'Rozliczenia',
  });
}

async function okienkoWplaty(i) {
  const { shopGr } = await sellers.saldo(i.guildId, i.user.id);
  if (!shopGr) return i.reply(NIC());
  if (await wTrakcie(i)) return null;
  return i.showModal(
    ui.modal('st:payM', 'Zgłoś Wpłatę', [
      { id: 'method', label: 'Metoda', type: 'select', placeholder: 'Wybierz metodę...', options: config.sellers.payMethods.map((m) => ({ label: m, value: m })) },
      { id: 'amount', label: `Kwota (${config.currency})`, value: (shopGr / 100).toFixed(2), max: 12 },
      { id: 'proof', label: 'Screen Wpłaty', type: 'file', maxValues: 5 },
      { id: 'note', label: 'Dopisek (Opcjonalnie)', placeholder: 'np. przelew z konta Jan K.', required: false, max: 200 },
    ]),
  );
}
async function wyslanaWplata(i) {
  const amountGr = ui.grosze(ui.wartosc(i, 'amount'));
  const pliki = ui.pliki(i, 'proof');
  const method = ui.wartosc(i, 'method');
  if (!amountGr) return i.reply(ODP(`**Kwotę** wpisz jako liczbę, np. ${ui.code('25.50')}.`, 'err'));
  if (!config.sellers.payMethods.includes(method)) return i.reply(ODP('**Wybierz** metodę z __listy__.', 'err'));
  if (!pliki.length) return i.reply(ODP('**Dodaj** screen __wpłaty__.', 'err'));
  const id = ids.channelId(i.guildId, 'settleAcc');
  const ch = id && (await i.guild.channels.fetch(id).catch(() => null));
  if (!ch) return i.reply(ODP(config.texts.errors.notSetup, 'err'));
  if (await wTrakcie(i)) return null;
  await i.deferReply({ flags: ui.EPH });
  const sprzedaze = await Sale.find({ guildId: i.guildId, sellerId: i.user.id, settled: false }, { _id: 1 }).lean();
  const { shopGr } = await sellers.saldo(i.guildId, i.user.id);
  if (!shopGr) return i.editReply(ui.forEdit(NIC()));
  const proofs = await proofy.zapisz(i.guild, 'Wpłata Sprzedawcy', [ui.row('Sprzedawca', `<@${i.user.id}>`, e('osoba')), ui.row('Wpłacone', `${ui.code(ui.zl(amountGr))} ${ui.code(method)}`, e('pieniadze'))], pliki, { user: i.user });
  const w = await SettleRequest.create({ guildId: i.guildId, code: kod8(), sellerId: i.user.id, method, amountGr, debtGr: shopGr, saleIds: sprzedaze.map((x) => x._id), proofs, note: ui.clean(ui.wartosc(i, 'note')) });
  const msg = await ch.send(await karta(i.guild, w)).catch(async (err) => {
    await SettleRequest.deleteOne({ _id: w._id });
    throw err;
  });
  await SettleRequest.updateOne({ _id: w._id }, { channelId: ch.id, messageId: msg.id });
  registry.refreshSoon(i.guild, 'admin');
  return i.editReply(ui.forEdit(ODP(W_TOKU, 'ok', 'Rozliczenia')));
}

// decyzja administracji (atomowo – dwa kliknięcia nie rozliczą dwa razy)
async function decyzja(i, code, ok, reason = '') {
  await i.deferReply({ flags: ui.EPH });
  const w = await SettleRequest.findOneAndUpdate({ guildId: i.guildId, code, status: 'pending' }, { status: ok ? 'accepted' : 'rejected', decidedBy: i.user.id, reason }, { new: true });
  if (!w) return i.editReply(ui.forEdit(ODP('Ta wpłata jest już **sprawdzona**.', 'err')));
  if (ok) {
    const st = await sellers.rozlicz(i.guild, w.sellerId, { byId: i.user.id, method: w.method, saleIds: w.saleIds, kwotaGr: w.debtGr, extra: [ui.row('Wpłacone', ui.code(ui.zl(w.amountGr)), e('pieniadze')), w.proofs.length ? ui.row('Screeny', proofy.linki(w.proofs), e('obraz')) : null] });
    if (!st) await SettleRequest.updateOne({ _id: w._id }, { reason: 'Rozliczone już wcześniej' });
  } else {
    await dm(i.guild, w.sellerId, 'Wpłata Odrzucona', [ui.row('Kwota', ui.code(ui.zl(w.amountGr)), e('pieniadze')), ui.row('Powód', ui.code(reason), e('info'))]);
    await log(i.guild, 'finanse', 'Wpłata Odrzucona', [ui.row('Sprzedawca', `<@${w.sellerId}>`, e('osoba')), ui.row('Kwota', ui.code(ui.zl(w.amountGr)), e('pieniadze')), ui.row('Powód', ui.code(reason), e('info')), ui.row('Sprawdza', `<@${i.user.id}>`, e('korona'))]);
  }
  const ch = w.channelId && (await i.guild.channels.fetch(w.channelId).catch(() => null));
  const msg = ch && w.messageId && (await ch.messages.fetch(w.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await karta(i.guild, await SettleRequest.findById(w._id).lean()))).catch(() => {});
  registry.refreshSoon(i.guild, 'admin');
  return i.editReply(ui.forEdit(ODP(`Wpłata od <@${w.sellerId}> jest **${ok ? 'zatwierdzona' : 'odrzucona'}**.`)));
}

// ───────────── PRZYCISKI ─────────────
async function handle(i) {
  const [, akcja, kod] = i.customId.split(':');
  // karty na #wpłaty-sprzedawców – tylko administracja
  if (['ok', 'no', 'noM', 'ev'].includes(akcja)) {
    if (!ids.isAdmin(i.member)) return i.reply(ODP(config.texts.errors.noAdmin, 'err'));
    if (akcja === 'ok') {
      const w = await SettleRequest.findOne({ guildId: i.guildId, code: kod }, { sellerId: 1 }).lean();
      return ids.swojeKonto(i.member, w?.sellerId) ? i.reply(ODP(config.texts.errors.self, 'err')) : decyzja(i, kod, true);
    }
    if (akcja === 'noM') return decyzja(i, kod, false, ui.clean(ui.wartosc(i, 'reason')));
    if (akcja === 'no') return i.showModal(ui.modal(`st:noM:${kod}`, 'Odrzuć Wpłatę', [{ id: 'reason', label: 'Powód', placeholder: 'np. wpłata nie doszła', max: 200 }]));
    await i.deferReply({ flags: ui.EPH });
    const w = await SettleRequest.findOne({ guildId: i.guildId, code: kod }).lean();
    return i.editReply(ui.forEdit((w && (await proofy.widok(i.guild, w.proofs, 'Screeny Wpłaty'))) || ODP('Tych screenów **już nie ma**.', 'err')));
  }
  // osoby, które już nie sprzedają, też muszą móc oddać zaległą kwotę
  if (!ids.isSeller(i.member) && !(await sellers.saldo(i.guildId, i.user.id)).ile) return i.reply(ODP(config.texts.errors.noSeller, 'err'));
  if (akcja === 'start') return start(i);
  if (akcja === 'pay') return okienkoWplaty(i);
  if (akcja === 'payM') return wyslanaWplata(i);
  if (akcja === 'ltc') return platnoscLtc(i);
  if (akcja === 'txid') {
    if (await wTrakcie(i)) return null;
    if (!(await oczekujaca(i))) return i.reply(ODP(NAJPIERW_LTC, 'err'));
    return i.showModal(ui.modal('st:txidM', config.texts.settlements.txid, [{ id: 'txid', label: 'TXID (Numer Transakcji)', placeholder: '64 znaki z Twojego portfela', max: 100 }]));
  }
  return akcja === 'txidM' ? podanyTxid(i) : null;
}

// ───────────── AUTOMAT: niepotwierdzone przelewy, sprzątanie i przypomnienia ─────────────
async function sprawdz(guild, p) {
  const zakoncz = async (status, note, tresc) => {
    await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { $set: { status, note }, $unset: { txid: 1 } });
    await dm(guild, p.sellerId, 'Płatność LTC', ui.quote(tresc, e('nie')));
    await log(guild, 'finanse', 'Płatność LTC Odrzucona', [ui.row('Sprzedawca', `<@${p.sellerId}>`, e('osoba')), ui.row('Powód', ui.code(goly(tresc)), e('nie')), ui.row('TXID', linkTx(p.txid), e('lupa'))]);
  };
  if (p.createdAt.getTime() + C.maxWaitH * H < Date.now()) return zakoncz('expired', 'Brak potwierdzenia w czasie', 'Przelew **nie został** potwierdzony na czas. Napisz do __administracji__.');
  let tx;
  try {
    tx = await ltc.transakcja(p.txid);
  } catch (err) {
    await LtcPayment.updateOne({ _id: p._id }, { checkedAt: new Date() });
    if (!err.brak || p.createdAt.getTime() + H > Date.now()) return null; // sieć milczy albo świeży przelew jeszcze nie jest widoczny
    return zakoncz('cancelled', 'TXID nie istnieje', '**Nie ma** takiego przelewu. Zgłoś płatność __jeszcze raz__.');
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
// raz w tygodniu: PV do każdego, kto ma coś do oddania (dzień zapisany w bazie – restart nie wyśle dwa razy)
async function przypomnij(guild, teraz = new Date()) {
  const [dzien, godzina] = new Intl.DateTimeFormat('en-GB', { timeZone: config.timezone, weekday: 'short', hour: '2-digit', hour12: false }).formatToParts(teraz).filter((x) => x.type !== 'literal').map((x) => x.value);
  if (['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(dzien) !== config.sellers.remindDay || Number(godzina) < config.sellers.remindHour) return 0;
  const dzis = ui.dzien(teraz);
  const moja = await Guild.updateOne({ guildId: guild.id, remindedWeek: { $ne: dzis } }, { remindedWeek: dzis });
  if (!moja.modifiedCount) return 0;
  const dlugi = await salda(guild.id);
  const url = ids.channelUrl(guild.id, 'settlements');
  const rows = url ? [ui.buttons(ui.linkButton(url, 'Rozlicz Się', e('paragon')))] : [];
  for (const [id, gr] of dlugi) await dm(guild, id, 'Rozliczenia', ui.row('Do Oddania', ui.code(ui.zl(gr)), e('portfel')), rows);
  await registry.refresh(guild, 'settlements');
  return dlugi.size;
}

module.exports = { name: 'rozliczenia', prefix: 'st', handle, tick, start, ocen, adres, salda, suma };
