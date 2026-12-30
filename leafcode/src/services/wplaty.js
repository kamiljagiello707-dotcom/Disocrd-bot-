// 🍂 LeafCode︲WPŁATY LTC z TXID – wspólne dla rozliczeń developerów (modules/settlements.js) i hostingu (modules/hosting.js).
// Wszystkie wpłaty siedzą w jednej kolekcji (LtcPayment, kind = za co), więc ten sam TXID nie zapłaci dwa razy – także za dwie różne rzeczy.
const { randomInt } = require('crypto');
const config = require('../config.js');
const ui = require('../style/ui.js');
const ltc = require('./ltc.js');
const { LtcPayment } = require('../db/models');

const { e } = ui;
const C = config.ltc;
const TXID = config.texts.settlements.txid; // „Podaj TXID”
const MIN = 60 * 1000;
const H = 60 * MIN;
const POWOD = {
  adres: '**Ten przelew** poszedł na __inny adres__ LTC.',
  malo: '**Kwota** z przelewu jest __za niska__. Napisz do administracji.',
  stary: '**Ten przelew** jest za __stary__.',
  cudzy: '**Ten przelew** należy do __innej osoby__.',
  uzyty: '**Ten TXID** był już __użyty__.',
  brak: '**Nie widać** takiego przelewu. Sprawdź __TXID__ i spróbuj jeszcze raz.',
  czas: '**Przelew** nie potwierdził się __na czas__. Napisz do administracji.',
  zly: '**Zły TXID** - powinien mieć __64 znaki__.',
  bezLtc: '**Wpłata LTC** jest teraz __niedostępna__. Napisz do administracji.',
  bezKursu: '**Kurs LTC** się nie wczytał. Spróbuj __za minutę__.',
  wToku: '**Sprawdzamy** Twój przelew. Wynik wyślemy na __PV__!',
};
const goly = (s) => s.replace(/[*_]+/g, ''); // zdanie bez pogrubień (do logów i bazy)
const linkTx = (txid) => `[${ui.code(`${txid.slice(0, 10)}…${txid.slice(-6)}`)}](${C.explorer}${txid})`;
const okienkoTxid = (customId, tytul) => ui.modal(customId, tytul, [{ id: 'txid', label: 'TXID (numer transakcji)', placeholder: '64 znaki z portfela', max: 200 }]);
// ile i na jaki adres wysłać (st:txid albo ho:txid = przycisk „Podaj TXID”)
const widok = (p, customId, footer, obok) =>
  ui.panel({
    title: 'Płatność LTC',
    blocks: [
      [ui.row('Wyślij', `${ui.code(ltc.ltcTxt(p.litoshi))} (${ui.zl(p.amountGr)})`, e('ltc')), ui.row('Kwota ważna', ui.ts(p.expiresAt), e('zegar'))].join('\n'),
      'sep',
      `${ui.sekcja(e('kopiuj'), 'Adres LTC:')}\n\`\`\`${p.address}\`\`\``,
      ui.cta(`**Po wysłaniu** kliknij __${TXID}__!`),
    ],
    rows: [ui.buttons(ui.button(customId, TXID, e('lupa')), obok)],
    ephemeral: true,
    footer,
  });
// TXID z okienka; można wkleić też cały link z przeglądarki bloków
const txidZ = (i) => /(?<![a-f0-9])[a-f0-9]{64}(?![a-f0-9])/i.exec(ui.wartosc(i, 'txid'))?.[0].toLowerCase() || null;

// wpłaty jednej osoby za jedną rzecz (starsze wpisy nie mają kind, a są za rozliczenia)
const rodzaj = (kind) => (kind === 'rozliczenie' ? { $ne: 'hosting' } : kind);
const swieze = (guildId, sellerId, kind, status) => ({ guildId, sellerId, kind: rodzaj(kind), status, createdAt: { $gte: new Date(Date.now() - C.maxWaitH * H) } });

// nowa kwota w LTC po kursie z teraz; jej końcówka jest inna u każdej osoby, więc po przelewie widać, czyj jest (null = nie ma kursu)
async function wystaw(guildId, sellerId, kind, { amountGr, address, since, ...reszta }) {
  const kurs = await ltc.kurs().catch((err) => console.error('⚠️ Kurs LTC:', err.message));
  if (!kurs) return null;
  const nowa = () => ltc.naLitoshi(amountGr, kurs.cena) + randomInt(1, 1000);
  let litoshi = nowa();
  while (await LtcPayment.exists({ guildId, litoshi })) litoshi = nowa();
  return LtcPayment.create({ guildId, code: ui.kodDuzy(8), sellerId, kind, amountGr, litoshi, rate: kurs.cena, address, since, expiresAt: new Date(Date.now() + C.paymentValidMin * MIN), ...reszta });
}
// do której kwoty pasuje przelew (osoba mogła wygenerować kilka) → { wynik: 'ok' | 'czeka' | powód, p, wplynelo }
async function ocen(platnosci, tx) {
  const ile = (p) => ltc.naAdres(tx, p.address);
  const wplynelo = Math.max(...platnosci.map(ile));
  if (!wplynelo) return { wynik: 'adres', wplynelo };
  const p = platnosci.find((x) => x.litoshi === ile(x)) || platnosci.find((x) => ile(x) >= Math.floor(x.litoshi * (1 - C.tolerancePct / 100)));
  if (!p) return { wynik: 'malo', wplynelo };
  if (tx.time && tx.time < p.since) return { wynik: 'stary', wplynelo };
  if (await LtcPayment.exists({ guildId: p.guildId, sellerId: { $ne: p.sellerId }, litoshi: wplynelo })) return { wynik: 'cudzy', wplynelo };
  return { wynik: tx.confirmations < C.minConfirmations ? 'czeka' : 'ok', p, wplynelo };
}
const zajety = (err) => { // E11000 = ten TXID ma już inna wpłata
  if (err.code === 11000) return null;
  throw err;
};
// zapłacone (atomowo – klik i automat naraz to dalej jedna wpłata); null = ktoś już użył tego TXID
const oznacz = (p, tx, wplynelo) =>
  LtcPayment.findOneAndUpdate(
    { _id: p._id, status: { $in: ['waiting', 'checking'] } },
    { status: 'paid', txid: tx.txid.toLowerCase(), receivedLitoshi: wplynelo, confirmations: tx.confirmations, paidAt: new Date(), checkedAt: new Date() },
    { returnDocument: 'after' },
  ).catch(zajety);
// TXID zapisany przy tej wpłacie, bot sprawdza ją dalej w tle (false = TXID zajęty)
const zapamietaj = async (p, txid, dane = {}) => Boolean((await LtcPayment.updateOne({ _id: p._id, status: 'waiting' }, { txid, txidAt: new Date(), status: 'checking', checkedAt: new Date(), ...dane }).catch(zajety))?.modifiedCount);
const uzyty = (txid, sellerId) => LtcPayment.exists({ txid, $or: [{ sellerId: { $ne: sellerId } }, { status: 'paid' }] });
// osoba podaje TXID jeszcze raz → poprzedni, dalej niepotwierdzony, przestaje się liczyć
const odNowa = (guildId, sellerId, kind) => LtcPayment.updateMany({ guildId, sellerId, kind: rodzaj(kind), status: 'checking' }, { $set: { status: 'waiting' }, $unset: { txid: 1 } });

// wpłata czekająca na potwierdzenie (co config.ltc.recheckMin) → { wynik: 'czeka' } | { wynik: 'ok', p, tx, wplynelo } | { wynik: powód, wplynelo } (wtedy wpłata wraca do „waiting”)
async function sprawdz(p) {
  const odrzuc = async (wynik, wplynelo) => {
    await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { $set: { status: wynik === 'czas' ? 'expired' : 'waiting', note: goly(POWOD[wynik]) }, $unset: { txid: 1 } });
    return { wynik, wplynelo };
  };
  const czeka = async (dane) => {
    await LtcPayment.updateOne({ _id: p._id, status: 'checking' }, { checkedAt: new Date(), ...dane });
    return { wynik: 'czeka' };
  };
  const minelo = Date.now() - p.txidAt.getTime();
  if (minelo > C.maxWaitH * H) return odrzuc('czas');
  let tx;
  try {
    tx = await ltc.transakcja(p.txid);
  } catch (err) {
    // blockchain milczy albo świeżego przelewu jeszcze nie widać → następnym razem
    return err.brak && minelo > H ? odrzuc('brak') : czeka();
  }
  const wszystkie = await LtcPayment.find({ guildId: p.guildId, sellerId: p.sellerId, kind: rodzaj(p.kind === 'hosting' ? 'hosting' : 'rozliczenie'), status: { $in: ['waiting', 'checking'] } }).sort({ amountGr: -1, litoshi: 1 });
  const { wynik, p: pasuje, wplynelo } = await ocen(wszystkie, tx);
  if (wynik === 'czeka') return czeka({ receivedLitoshi: wplynelo, confirmations: tx.confirmations });
  if (wynik !== 'ok') return odrzuc(wynik, wplynelo);
  // poszła inna kwota niż ta, przy której zapisał się TXID
  if (String(pasuje._id) !== String(p._id)) await LtcPayment.updateOne({ _id: p._id }, { $set: { status: 'waiting' }, $unset: { txid: 1 } });
  return { wynik, p: pasuje, tx, wplynelo };
}
// wpłaty do sprawdzenia w tej minucie
const doSprawdzenia = (guildId, kind) => LtcPayment.find({ guildId, kind: rodzaj(kind), status: 'checking', checkedAt: { $lte: new Date(Date.now() - C.recheckMin * MIN) } }).limit(10);
const przeterminuj = (guildId, kind) => LtcPayment.updateMany({ guildId, kind: rodzaj(kind), status: 'waiting', createdAt: { $lt: new Date(Date.now() - C.maxWaitH * H) } }, { status: 'expired' });

module.exports = { POWOD, goly, linkTx, widok, okienkoTxid, txidZ, swieze, wystaw, ocen, oznacz, zapamietaj, uzyty, odNowa, sprawdz, doSprawdzenia, przeterminuj };
