// 🍊 OrangeStore︲OFERTA: kategoria → oferta → produkt. Siedzi w MongoDB (kolekcje items i photos), a bot trzyma go też w pamięci,
// więc menu otwierają się od razu. Każda zmiana idzie przez ten plik – baza i pamięć zawsze mówią to samo.
// SZTUKI: otwarty ticket trzyma swoją sztukę (dwie osoby nie kupią tego samego klucza), a „Zrealizowano” zdejmuje ją ze stanu.
// Wyprzedany produkt dostał nowe sztuki → sprawdzDostawy() mówi o tym modułowi restock.
const config = require('../config.js');
const ui = require('../style/ui.js');
const { bezOgonkow } = require('../style/symbols.js');
const { Item, Photo, Guild, Ticket } = require('../db/models');

// ile czego się zmieści: 25 opcji w menu Discorda i 24 produkty w ofercie
const LIMIT = { kategoria: 25, oferta: 25, produkt: 24 };
const DZIECKO = { kategoria: 'oferta', oferta: 'produkt' };
const pamiec = new Map(); // guildId → Promise<[item…]>

function wszystko(guildId) {
  if (!pamiec.has(guildId)) {
    const p = Item.find({ guildId }).sort({ order: 1, createdAt: 1, _id: 1 }).lean();
    const lista = p.exec().catch((err) => {
      pamiec.delete(guildId);
      throw err;
    });
    pamiec.set(guildId, lista);
  }
  return pamiec.get(guildId);
}
const kategorie = async (guildId) => (await wszystko(guildId)).filter((x) => x.kind === 'kategoria');
const dzieci = async (guildId, key) => (await wszystko(guildId)).filter((x) => x.parent === key);
const jeden = async (guildId, key, kind) => (await wszystko(guildId)).find((x) => x.key === key && (!kind || x.kind === kind)) || null;

// produkt z całą drogą: { ...produkt, oferta, kategoria } (null = już go nie ma)
async function produkt(guildId, key) {
  const p = await jeden(guildId, key, 'produkt');
  const oferta = p && (await jeden(guildId, p.parent, 'oferta'));
  const kategoria = oferta && (await jeden(guildId, oferta.parent, 'kategoria'));
  return kategoria ? { ...p, oferta, kategoria } : null;
}
// „1 miesiąc, Osobny profil” → { czas: '1 miesiąc', zawiera: 'Osobny profil' } (czas = kawałek w stylu „30 dni”, „1 rok”, „na zawsze”)
const CZAS = /^(na zawsze|do\s.+|\d+\s*(h|godz\S*|dzień|dni|tydzień|tygodnie|tygodni|msc|miesiąc|miesiące|miesięcy|rok|lata|lat))$/i;
// czas, który jest już w nazwie produktu („Nitro Gift 1 Miesiąc”), drugi raz się nie pokazuje
function opis(info, nazwa = '') {
  const kawalki = String(info || '').split(',').map((x) => x.trim()).filter(Boolean);
  const czas = kawalki.find((x) => CZAS.test(x)) || '';
  return { czas: String(nazwa).toLowerCase().includes(czas.toLowerCase()) ? '' : czas, zawiera: kawalki.filter((x) => x !== czas).join(', ') };
}
async function produkty(guildId) {
  const lista = (await wszystko(guildId)).filter((x) => x.kind === 'produkt');
  return (await Promise.all(lista.map((x) => produkt(guildId, x.key)))).filter(Boolean);
}

// ───────────── SZTUKI ─────────────
// ile sztuk trzymają otwarte tickety → Map(klucz → sztuki)
async function naTicketach(guildId) {
  const lista = await Ticket.aggregate([{ $match: { guildId, status: 'open', realizedAt: null, order: { $ne: null } } }, { $group: { _id: '$order.itemKey', n: { $sum: '$order.qty' } } }]);
  return new Map(lista.map((x) => [x._id, x.n]));
}
const trzymane = new Map(); // „serwer:klucz” → sztuki dla ticketów, których kanał dopiero powstaje
async function zajete(guildId) {
  const m = await naTicketach(guildId);
  for (const [klucz, n] of trzymane) {
    const [g, key] = klucz.split(':');
    if (g === guildId) m.set(key, (m.get(key) || 0) + n);
  }
  return m;
}
// ile sztuk można jeszcze kupić (bez limitu = Infinity)
const wolne = (p, z) => (p.stock === null ? Infinity : Math.max(0, p.stock - (z.get(p.key) || 0)));
// sztuki dla ticketa, który się właśnie zakłada → { zwolnij } albo { zostalo } (za mało)
async function zajmij(guildId, key, qty) {
  const klucz = `${guildId}:${key}`;
  const przedeMna = trzymane.get(klucz) || 0; // od razu, przed pierwszym await – przy dwóch kliknięciach naraz wygrywa pierwsze
  trzymane.set(klucz, przedeMna + qty);
  const zwolnij = () => {
    const n = (trzymane.get(klucz) || 0) - qty;
    if (n > 0) trzymane.set(klucz, n);
    else trzymane.delete(klucz);
  };
  try {
    const [p, z] = await Promise.all([jeden(guildId, key, 'produkt'), naTicketach(guildId)]);
    const zostalo = !p ? 0 : p.stock === null ? Infinity : Math.max(0, p.stock - (z.get(key) || 0) - przedeMna);
    if (zostalo >= qty) return { zwolnij };
    zwolnij();
    return { zostalo };
  } catch (err) {
    zwolnij();
    throw err;
  }
}
// zamówienie zrealizowane → sztuki znikają ze stanu
async function sprzedane(guild, order) {
  if (!order?.itemKey) return;
  const r = await Item.findOneAndUpdate({ guildId: guild.id, key: order.itemKey, stock: { $gt: 0 } }, [{ $set: { stock: { $max: [0, { $subtract: ['$stock', order.qty] }] } } }], { returnDocument: 'after', updatePipeline: true }).lean();
  if (r) pamiec.delete(guild.id);
}
// zapamiętuje, które produkty się wyprzedały, i oddaje klucze tych, do których właśnie dojechały sztuki (każdy tylko raz).
// Nie częściej niż co config.restock.cooldownMin – za szybka dostawa poczeka na swoją kolej.
async function sprawdzDostawy(guildId) {
  const teraz = new Date();
  const od = new Date(teraz.getTime() - config.restock.cooldownMin * 60 * 1000);
  const znowu = [];
  for (const p of await wszystko(guildId)) {
    const pusto = p.stock === 0;
    if (p.kind !== 'produkt' || pusto === Boolean(p.soldOutAt)) continue;
    // warunek w bazie: dwa sprawdzenia naraz nie zrobią dwóch ogłoszeń
    const r = pusto
      ? await Item.updateOne({ guildId, key: p.key, soldOutAt: null }, { soldOutAt: teraz })
      : await Item.updateOne({ guildId, key: p.key, soldOutAt: { $ne: null }, $or: [{ restockAt: null }, { restockAt: { $lte: od } }] }, { soldOutAt: null, restockAt: teraz });
    if (!r.modifiedCount) continue;
    pamiec.delete(guildId);
    if (!pusto) znowu.push(p.key);
  }
  return znowu;
}

// ───────────── ZMIANY ─────────────
async function dodaj(guildId, dane) {
  const rodzenstwo = (await wszystko(guildId)).filter((x) => x.kind === dane.kind && x.parent === (dane.parent || ''));
  const order = Math.max(0, ...rodzenstwo.map((x) => x.order)) + 1;
  let nowy = null;
  for (let n = 0; n < 5 && !nowy; n += 1)
    nowy = await Item.create({ ...dane, guildId, order, key: ui.kodDuzy(8) }).catch((err) => {
      if (err.code === 11000) return null; // klucz się powtórzył – losujemy jeszcze raz
      throw err;
    });
  if (!nowy) throw new Error('Nie udało się wylosować klucza produktu');
  pamiec.delete(guildId);
  return nowy.toObject();
}
// → { stary, nowy } albo null (ktoś go właśnie usunął)
async function zmien(guildId, key, zmiany) {
  const stary = await Item.findOneAndUpdate({ guildId, key }, { $set: zmiany }, { runValidators: true }).lean();
  pamiec.delete(guildId);
  return stary ? { stary, nowy: { ...stary, ...zmiany } } : null;
}
// usuwa razem z tym, co jest w środku → ile produktów zniknęło (null = już go nie było)
async function usun(guildId, key) {
  const x = await jeden(guildId, key);
  if (!x) return null;
  const pod = await dzieci(guildId, key);
  const glebiej = (await Promise.all(pod.map((y) => dzieci(guildId, y.key)))).flat();
  const lista = [x, ...pod, ...glebiej];
  await Item.deleteMany({ guildId, key: { $in: lista.map((y) => y.key) } });
  await Photo.deleteMany({ guildId, itemKey: { $in: lista.map((y) => y.key) } });
  pamiec.delete(guildId);
  return lista.filter((y) => y.kind === 'produkt').length;
}
// nowe zdjęcia zastępują stare; pusta lista = same usuwamy
async function ustawZdjecia(guildId, key, zdjecia) {
  await Photo.deleteMany({ guildId, itemKey: key });
  await Photo.insertMany(zdjecia.map((x, n) => ({ guildId, itemKey: key, nr: n + 1, name: x.name, data: x.data })));
  return zmien(guildId, key, { photos: zdjecia.length });
}
const zdjecia = (guildId, key) => Photo.find({ guildId, itemKey: key }).sort({ nr: 1 }).lean();
// oferta startowa z config.js – tylko raz na serwer (usunięte produkty nie wracają po drugim /setup)
async function zasiej(guildId) {
  const r = await Guild.updateOne({ guildId, katalogSeeded: { $ne: true } }, { katalogSeeded: true });
  if (!r.modifiedCount || (await Item.exists({ guildId }))) return 0;
  const lista = [];
  const wpis = (kind, parent, dane) => {
    const key = ui.kodDuzy(8);
    lista.push({ guildId, key, kind, parent, order: lista.length + 1, ...dane });
    return key;
  };
  for (const [kNazwa, kIkona, oferty] of config.katalog.start) {
    const k = wpis('kategoria', '', { name: kNazwa, icon: kIkona });
    for (const [oNazwa, oIkona, prod] of oferty) {
      const o = wpis('oferta', k, { name: oNazwa, icon: oIkona });
      for (const [name, info, cenaPln, stock = null] of prod) wpis('produkt', o, { name, info, stock, priceGr: Math.round(cenaPln * 100) });
    }
  }
  await Item.insertMany(lista);
  pamiec.delete(guildId);
  return lista.filter((x) => x.kind === 'produkt').length;
}

// ───────────── WYSZUKIWARKA ─────────────
// „Nitro na miesiąc” → słowa bez ogonków i znaków („netfliks” = „netflix”); skróty z config.katalog.alias (dc, yt, mc…)
const slowa = (s) => bezOgonkow(s).toLowerCase().replace(/v-?bucks/g, 'vbucks').replace(/ks/g, 'x').replace(/\b(\d+)x\b/g, 'x$1').split(/[^a-z0-9+]+/).filter(Boolean);
const zapytanie = (s) => slowa(s).filter((x) => !['na', 'do', 'za', 'i', 'x'].includes(x)).map((x) => [x, config.katalog.alias[x]].filter(Boolean)); // [słowo, jego skrót]
// jedna literówka w słowie od 4 liter dalej pasuje
function blisko(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i += 1;
  const [x, y] = [a.slice(i), b.slice(i)];
  return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
const trafienie = (szukane, slowo) => (slowo === szukane ? 3 : slowo.startsWith(szukane) ? 2 : szukane.length > 2 && slowo.includes(szukane) ? 1 : szukane.length > 3 && blisko(szukane, slowo) ? 1 : 0);
// → produkty od najlepiej pasującego; każde wpisane słowo musi gdzieś pasować
async function szukaj(guildId, tekst) {
  const q = zapytanie(tekst);
  if (!q.length) return [];
  const wynik = [];
  for (const p of await produkty(guildId)) {
    const nazwa = slowa(p.name);
    const reszta = [...slowa(p.oferta.name), ...slowa(p.kategoria.name), ...slowa(p.info)];
    let punkty = 0;
    const pasuje = q.every((x) => {
      const n = Math.max(0, ...nazwa.flatMap((y) => x.map((z) => trafienie(z, y)))) * 2;
      const r = Math.max(0, ...reszta.flatMap((y) => x.map((z) => trafienie(z, y))));
      punkty += Math.max(n, r);
      return n || r;
    });
    if (pasuje) wynik.push({ p, punkty: punkty - (p.stock === 0 ? 0.5 : 0) - nazwa.length / 100 }); // przy remisie wyżej krótsza nazwa: „Spotify Premium” przed „Spotify Premium 1 Rok”
  }
  return wynik.sort((a, b) => b.punkty - a.punkty).map((x) => x.p);
}

// ta sama nazwa bez względu na wielkość liter, ogonki i znaki
const taSama = (a, b) => {
  const [x, y] = [a, b].map((s) => slowa(s).join(' ') || String(s ?? '').trim().toLowerCase());
  return x === y;
};
// to, co klient wpisał sam w okienku → produkt, ale tylko wtedy, gdy nie ma wątpliwości, o który chodzi (null = cenę poda sprzedawca).
// Liczby muszą się zgadzać co do jednej („2000 Robux” to nie „1000 Robux”), a przy słowach przechodzi początek, końcówka („robuxów”) i jedna literówka.
function pewne(szukane, slowo) {
  if (slowo === szukane) return true;
  if (/\d/.test(szukane + slowo)) return false;
  return (szukane.length > 3 && slowo.startsWith(szukane)) || (slowo.length > 4 && szukane.startsWith(slowo) && szukane.length < slowo.length + 4) || (szukane.length > 4 && blisko(szukane, slowo));
}
async function dopasuj(guildId, tekst) {
  const lista = await produkty(guildId);
  const rowne = lista.filter((p) => taSama(p.name, tekst));
  if (rowne.length) return rowne.length === 1 ? rowne[0] : null;
  const q = zapytanie(tekst).filter(([x]) => !['pod', 'dla', 'z', 'ze', 'w'].includes(x));
  const jest = (x, gdzie) => gdzie.some((y) => x.some((z) => pewne(z, y)));
  const pasuje = lista.filter((p) => {
    const nazwa = slowa(p.name);
    if (!q.length || !q.every((x) => jest(x, [...nazwa, ...slowa(p.info)]))) return false;
    if (nazwa.some((y) => /\d/.test(y) && y !== '1' && !q.some((x) => x.includes(y)))) return false; // liczba z nazwy, której klient nie podał („Office 2021”)
    const marka = nazwa.filter((y) => y.length > 3 && !/\d/.test(y)).slice(0, 1);
    return q.filter((x) => jest(x, nazwa)).length > 1 || q.some((x) => jest(x, marka)); // samo „klucz” albo „gra” to za mało
  });
  return pasuje.length === 1 ? pasuje[0] : null;
}

module.exports = { LIMIT, DZIECKO, opis, kategorie, dzieci, jeden, produkt, produkty, zajete, wolne, zajmij, sprzedane, sprawdzDostawy, dodaj, zmien, usun, ustawZdjecia, zdjecia, zasiej, szukaj, taSama, dopasuj };
