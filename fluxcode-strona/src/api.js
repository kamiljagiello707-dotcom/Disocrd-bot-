// API: zamówienia (publiczne) + panel admina
import fs from 'node:fs';
import crypto from 'node:crypto';
import { config } from './config.js';
import { Zamowienie, KodRabatowy, bazaGotowa } from './db.js';
import { json, czytajJson, limit, ip, BladHttp } from './http.js';
import { sprawdzHaslo, ustawSesje, usunSesje, zalogowany } from './auth.js';
import { powiadomONowym } from './discord.js';
import { wylicz } from '../public/assets/js/cena.js';

// ───────── oferta (przeładowuje się sama po edycji pliku) ─────────
let oferta = null;
let ofertaMtime = 0;
function zaladujOferte() {
  const st = fs.statSync(config.oferta);
  if (!oferta || st.mtimeMs !== ofertaMtime) {
    oferta = JSON.parse(fs.readFileSync(config.oferta, 'utf8'));
    ofertaMtime = st.mtimeMs;
  }
  return oferta;
}

const STATUSY = ['nowe', 'wycena', 'oplacone', 'realizacja', 'testy', 'gotowe', 'anulowane'];
const OPLACONE = ['oplacone', 'realizacja', 'testy', 'gotowe'];
const ALFABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const nowyKod = () => `FLX-${Array.from({ length: 8 }, (_, i) => (i === 4 ? '-' : '') + ALFABET[crypto.randomInt(ALFABET.length)]).join('')}`;
const KOD_ZAM = /^FLX-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const KOD_RAB = /^[A-Z0-9-]{3,24}$/;

// ───────── walidacja ─────────
const tekst = (v, { min = 0, max, nazwa }) => {
  const t = typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim() : '';
  if (t.length < min) throw new BladHttp(400, min > 1 ? `${nazwa}: wpisz co najmniej ${min} ${min < 5 ? 'znaki' : 'znaków'}.` : `Uzupełnij pole „${nazwa}”.`);
  if (t.length > max) throw new BladHttp(400, `${nazwa}: maksymalnie ${max} znaków.`);
  return t;
};
function linkOk(v) {
  if (!v) return '';
  const t = tekst(v, { max: 200, nazwa: 'Link' });
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    if (!['http:', 'https:'].includes(u.protocol)) throw new Error();
    return u.href;
  } catch {
    throw new BladHttp(400, 'Link wygląda na niepoprawny – wklej pełny adres (https://…).');
  }
}

function sprawdzZamowienie(d, of) {
  const kategoria = String(d.kategoria || '');
  const pakiet = String(d.pakiet || '');
  const dodatki = Array.isArray(d.dodatki) ? d.dodatki.filter((x) => typeof x === 'string').slice(0, 12) : [];
  const wynik = wylicz(of, { kategoria, pakiet, dodatki });
  if (!wynik) throw new BladHttp(400, 'Wybierz kategorię i pakiet.');
  const p = d.projekt || {};
  const k = d.kontakt || {};
  const projekt = {
    nazwa: tekst(p.nazwa, { min: 2, max: 60, nazwa: 'Nazwa projektu' }),
    opis: tekst(p.opis, { min: 15, max: 3000, nazwa: 'Opis' }),
    kolor: /^#[0-9a-f]{6}$/i.test(p.kolor || '') ? p.kolor.toLowerCase() : '',
    jezyk: ['pl', 'en', 'plen'].includes(p.jezyk) ? p.jezyk : 'pl',
    link: linkOk(p.link),
  };
  const discord = tekst(k.discord, { min: 2, max: 40, nazwa: 'Nick na Discordzie' });
  if (!/^[\p{L}\p{N}._#\- ]+$/u.test(discord)) throw new BladHttp(400, 'Nick na Discordzie ma dziwne znaki – wpisz sam nick, np. kuba.dev');
  const email = k.email ? tekst(k.email, { max: 120, nazwa: 'E-mail' }) : '';
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new BladHttp(400, 'E-mail wygląda na niepoprawny.');
  const platnosc = of.platnosci.find((x) => x.id === d.platnosc);
  if (!platnosc) throw new BladHttp(400, 'Wybierz metodę płatności.');
  if (d.zgoda !== true) throw new BladHttp(400, 'Zaakceptuj regulamin, żeby wysłać zamówienie.');
  const kod = typeof d.kod === 'string' && d.kod.trim() ? d.kod.trim().toUpperCase() : '';
  if (kod && !KOD_RAB.test(kod)) throw new BladHttp(400, 'Ten kod rabatowy nie istnieje.');
  return { kategoria, pakiet, dodatki, wynik, projekt, kontakt: { discord, email }, platnosc: platnosc.nazwa, kod };
}

// widok zamówienia dla klienta – bez danych kontaktowych i notatek ekipy
const publiczne = (z) => ({
  kod: z.kod,
  kategoria: z.kategoriaNazwa,
  pakiet: z.pakietNazwa,
  dodatki: z.dodatki.map((d) => d.nazwa),
  projekt: z.projekt.nazwa,
  platnosc: z.platnosc,
  ceny: z.ceny,
  status: z.status,
  notatka: z.notatkaPubliczna,
  historia: z.historia.map((h) => ({ status: h.status, data: h.data })),
  utworzono: z.createdAt,
  zaktualizowano: z.updatedAt,
});
const dlaAdmina = (z) => ({ ...publiczne(z), kontakt: z.kontakt, opis: z.projekt.opis, kolor: z.projekt.kolor, jezyk: z.projekt.jezyk, link: z.projekt.link, kodRabatowy: z.kodRabatowy, notatkaWewnetrzna: z.notatkaWewnetrzna, kategoriaId: z.kategoria, pakietId: z.pakiet, dodatkiId: z.dodatki.map((d) => d.id), historia: z.historia });

function wymagajBazy() {
  if (!bazaGotowa()) throw new BladHttp(503, config.mongo ? 'Baza zamówień chwilowo nie odpowiada – spróbuj za minutę.' : 'Zamówienia online są chwilowo wyłączone.');
}

// ───────── trasy ─────────
async function nowyZamowienie(req, res) {
  limit(`zam:${ip(req)}`, 5, 10 * 60_000);
  const d = await czytajJson(req);
  // pułapka na boty: prawdziwy klient nie widzi tego pola
  if (d.website) return json(res, 201, { kod: nowyKod(), status: 'nowe' });
  wymagajBazy();
  const of = zaladujOferte();
  const z = sprawdzZamowienie(d, of);

  let procent = 0;
  let kodRabatowy = '';
  if (z.kod) {
    const kod = await KodRabatowy.findOneAndUpdate(
      { kod: z.kod, aktywny: true, $or: [{ limit: 0 }, { $expr: { $lt: ['$uzycia', '$limit'] } }] },
      { $inc: { uzycia: 1 } },
      { new: true },
    );
    if (!kod) throw new BladHttp(400, 'Ten kod rabatowy nie działa (wygasł albo skończyły się użycia).');
    procent = kod.procent;
    kodRabatowy = kod.kod;
  }
  const w = wylicz(of, { kategoria: z.kategoria, pakiet: z.pakiet, dodatki: z.dodatki }, procent);

  let zapisane = null;
  for (let proba = 0; proba < 5 && !zapisane; proba++) {
    try {
      zapisane = await Zamowienie.create({
        kod: nowyKod(),
        kategoria: w.kat.id,
        kategoriaNazwa: w.kat.nazwa,
        pakiet: w.pakiet.id,
        pakietNazwa: w.pakiet.nazwa,
        dodatki: w.dodatki.map((x) => ({ id: x.id, nazwa: x.nazwa, cena: x.cena, okres: x.okres || '' })),
        projekt: z.projekt,
        kontakt: z.kontakt,
        platnosc: z.platnosc,
        ekspres: w.dodatki.some((x) => x.id === 'ekspres'),
        kodRabatowy,
        ceny: { cenaPakietu: w.cenaPakietu, suma: w.suma, rabat: w.rabat, rabatProcent: w.rabatProcent, doZaplaty: w.doZaplaty, miesiecznie: w.miesiecznie, doUstalenia: w.doUstalenia },
        historia: [{ status: 'nowe', kto: 'klient' }],
      });
    } catch (e) {
      if (e.code !== 11000) throw e; // 11000 = taki kod już jest, losujemy jeszcze raz
    }
  }
  if (!zapisane) throw new BladHttp(500, 'Nie udało się nadać kodu zamówienia – spróbuj jeszcze raz.');
  powiadomONowym(zapisane).catch((e) => console.error('Webhook:', e.message));
  json(res, 201, { kod: zapisane.kod, status: zapisane.status, ceny: zapisane.ceny });
}

async function statusZamowienia(req, res, kod) {
  limit(`st:${ip(req)}`, 40, 60_000);
  kod = kod.toUpperCase();
  if (!KOD_ZAM.test(kod)) throw new BladHttp(400, 'Kod wygląda tak: FLX-XXXX-XXXX');
  wymagajBazy();
  const z = await Zamowienie.findOne({ kod });
  if (!z) throw new BladHttp(404, 'Nie ma zamówienia z takim kodem – sprawdź, czy nie ma literówki.');
  json(res, 200, publiczne(z));
}

async function sprawdzKod(req, res, kod) {
  limit(`kod:${ip(req)}`, 20, 60_000);
  kod = kod.toUpperCase();
  wymagajBazy();
  const k = KOD_RAB.test(kod) ? await KodRabatowy.findOne({ kod, aktywny: true }) : null;
  if (!k || (k.limit > 0 && k.uzycia >= k.limit)) throw new BladHttp(404, 'Ten kod nie działa albo już wygasł.');
  json(res, 200, { kod: k.kod, procent: k.procent });
}

// ───────── admin ─────────
async function zamowieniaAdmin(req, res, url) {
  const status = url.searchParams.get('status');
  const q = (url.searchParams.get('q') || '').trim().slice(0, 60);
  const filtr = {};
  if (STATUSY.includes(status)) filtr.status = status;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filtr.$or = [{ kod: rx }, { 'kontakt.discord': rx }, { 'projekt.nazwa': rx }, { pakietNazwa: rx }];
  }
  const lista = await Zamowienie.find(filtr).sort({ createdAt: -1 }).limit(300);
  json(res, 200, { zamowienia: lista.map(dlaAdmina) });
}

async function edytujZamowienie(req, res, kod) {
  const d = await czytajJson(req);
  const z = await Zamowienie.findOne({ kod: kod.toUpperCase() });
  if (!z) throw new BladHttp(404, 'Nie ma takiego zamówienia.');
  if (d.status !== undefined) {
    if (!STATUSY.includes(d.status)) throw new BladHttp(400, 'Nieznany status.');
    if (d.status !== z.status) {
      z.status = d.status;
      z.historia.push({ status: d.status, kto: 'admin' });
    }
  }
  if (d.notatkaPubliczna !== undefined) z.notatkaPubliczna = tekst(d.notatkaPubliczna, { max: 1000, nazwa: 'Notatka dla klienta' });
  if (d.notatkaWewnetrzna !== undefined) z.notatkaWewnetrzna = tekst(d.notatkaWewnetrzna, { max: 3000, nazwa: 'Notatka ekipy' });
  if (d.cenaUstalona !== undefined) {
    const n = d.cenaUstalona === null || d.cenaUstalona === '' ? null : Number(d.cenaUstalona);
    if (n !== null && (!Number.isFinite(n) || n < 0 || n > 100000)) throw new BladHttp(400, 'Cena musi być liczbą od 0 do 100000.');
    const of = zaladujOferte();
    const w = wylicz(of, { kategoria: z.kategoria, pakiet: z.pakiet, dodatki: z.dodatki.map((x) => x.id) }, z.ceny.rabatProcent || 0, n);
    if (!w) throw new BladHttp(400, 'Tego pakietu nie ma już w ofercie – zmień cenę ręcznie w bazie.');
    if (w.pakiet.cena !== null) throw new BladHttp(400, 'Cenę ustala się tylko dla pakietów „Custom”.');
    z.ceny = { cenaPakietu: w.cenaPakietu, suma: w.suma, rabat: w.rabat, rabatProcent: w.rabatProcent, doZaplaty: w.doZaplaty, miesiecznie: w.miesiecznie, doUstalenia: w.doUstalenia };
  }
  await z.save();
  json(res, 200, { zamowienie: dlaAdmina(z) });
}

async function statystyki(req, res) {
  const od = new Date();
  od.setHours(0, 0, 0, 0);
  od.setDate(od.getDate() - 13);
  const [wszystkie, poStatusie, obrot, dni, pakiety] = await Promise.all([
    Zamowienie.countDocuments(),
    Zamowienie.aggregate([{ $group: { _id: '$status', ile: { $sum: 1 } } }]),
    Zamowienie.aggregate([{ $match: { status: { $in: OPLACONE } } }, { $group: { _id: null, suma: { $sum: '$ceny.doZaplaty' } } }]),
    Zamowienie.aggregate([
      { $match: { createdAt: { $gte: od } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: 'Europe/Warsaw' } }, ile: { $sum: 1 }, kwota: { $sum: '$ceny.doZaplaty' } } },
    ]),
    Zamowienie.aggregate([{ $group: { _id: { $concat: ['$kategoriaNazwa', ' · ', '$pakietNazwa'] }, ile: { $sum: 1 } } }, { $sort: { ile: -1 } }, { $limit: 8 }]),
  ]);
  const mapa = Object.fromEntries(dni.map((d) => [d._id, d]));
  const fmt = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Warsaw' });
  const lista = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(od.getTime() + (i + 0.5) * 86400_000);
    const klucz = fmt.format(d);
    return { dzien: klucz, ile: mapa[klucz]?.ile || 0, kwota: mapa[klucz]?.kwota || 0 };
  });
  const statusy = Object.fromEntries(poStatusie.map((s) => [s._id, s.ile]));
  json(res, 200, {
    wszystkie,
    nowe: statusy.nowe || 0,
    wToku: (statusy.wycena || 0) + (statusy.oplacone || 0) + (statusy.realizacja || 0) + (statusy.testy || 0),
    gotowe: statusy.gotowe || 0,
    obrot: obrot[0]?.suma || 0,
    statusy,
    dni: lista,
    pakiety: pakiety.map((p) => ({ nazwa: p._id, ile: p.ile })),
  });
}

async function kodyAdmin(req, res, metoda, kod) {
  if (metoda === 'GET') {
    const lista = await KodRabatowy.find().sort({ createdAt: -1 });
    return json(res, 200, { kody: lista.map((k) => ({ kod: k.kod, procent: k.procent, limit: k.limit, uzycia: k.uzycia, aktywny: k.aktywny })) });
  }
  if (metoda === 'POST') {
    const d = await czytajJson(req);
    const nowy = String(d.kod || '').trim().toUpperCase();
    if (!KOD_RAB.test(nowy)) throw new BladHttp(400, 'Kod: 3–24 znaki, tylko litery, cyfry i myślnik.');
    const procent = Math.round(Number(d.procent));
    if (!(procent >= 1 && procent <= 90)) throw new BladHttp(400, 'Rabat od 1 do 90%.');
    const lim = Math.max(0, Math.min(100000, Math.round(Number(d.limit) || 0)));
    try {
      await KodRabatowy.create({ kod: nowy, procent, limit: lim });
    } catch (e) {
      if (e.code === 11000) throw new BladHttp(409, 'Taki kod już istnieje.');
      throw e;
    }
    return json(res, 201, { ok: true });
  }
  if (!kod) throw new BladHttp(404, 'Brak kodu.');
  if (metoda === 'PATCH') {
    const d = await czytajJson(req);
    const k = await KodRabatowy.findOneAndUpdate({ kod }, { aktywny: !!d.aktywny }, { new: true });
    if (!k) throw new BladHttp(404, 'Nie ma takiego kodu.');
    return json(res, 200, { ok: true });
  }
  if (metoda === 'DELETE') {
    await KodRabatowy.deleteOne({ kod });
    return json(res, 200, { ok: true });
  }
  throw new BladHttp(405, 'Nieobsługiwana metoda.');
}

// ───────── router ─────────
export async function api(req, res) {
  const url = new URL(req.url, 'http://x');
  const sciezka = url.pathname.replace(/^\/api\/?/, '').replace(/\/+$/, '');
  const czesci = sciezka.split('/').map((c) => {
    try {
      return decodeURIComponent(c);
    } catch {
      return '';
    }
  });
  const m = req.method;
  try {
    // zmiany tylko z naszej strony (nagłówek wymusza preflight CORS u obcych domen)
    if (m !== 'GET' && m !== 'HEAD' && req.headers['x-flux'] !== '1') throw new BladHttp(403, 'Brak dostępu.');

    if (sciezka === 'zdrowie') return json(res, 200, { ok: true, baza: bazaGotowa(), zamowieniaOnline: bazaGotowa(), admin: !!config.adminHaslo });
    if (sciezka === 'zamowienia' && m === 'POST') return await nowyZamowienie(req, res);
    if (czesci[0] === 'zamowienia' && czesci.length === 2 && m === 'GET') return await statusZamowienia(req, res, czesci[1]);
    if (czesci[0] === 'kod' && czesci.length === 2 && m === 'GET') return await sprawdzKod(req, res, czesci[1]);

    if (czesci[0] === 'admin') {
      if (czesci[1] === 'login' && m === 'POST') {
        limit(`login:${ip(req)}`, 6, 15 * 60_000);
        if (!config.adminHaslo) throw new BladHttp(503, config.adminZaKrotkie ? 'ADMIN_PASSWORD w .env jest za krótkie (min. 10 znaków).' : 'Panel wyłączony – ustaw ADMIN_PASSWORD w pliku .env.');
        const d = await czytajJson(req);
        if (!sprawdzHaslo(d.haslo)) throw new BladHttp(401, 'Złe hasło.');
        ustawSesje(req, res);
        return json(res, 200, { ok: true });
      }
      if (czesci[1] === 'wyloguj' && m === 'POST') {
        usunSesje(req, res);
        return json(res, 200, { ok: true });
      }
      if (!zalogowany(req)) throw new BladHttp(401, 'Sesja wygasła – zaloguj się jeszcze raz.');
      limit(`adm:${ip(req)}`, 300, 60_000);
      if (czesci[1] === 'ja') return json(res, 200, { ok: true, baza: bazaGotowa() });
      wymagajBazy();
      if (czesci[1] === 'zamowienia' && czesci.length === 2 && m === 'GET') return await zamowieniaAdmin(req, res, url);
      if (czesci[1] === 'zamowienia' && czesci.length === 3 && m === 'PATCH') return await edytujZamowienie(req, res, czesci[2]);
      if (czesci[1] === 'zamowienia' && czesci.length === 3 && m === 'DELETE') {
        const r = await Zamowienie.deleteOne({ kod: czesci[2].toUpperCase() });
        if (!r.deletedCount) throw new BladHttp(404, 'Nie ma takiego zamówienia.');
        return json(res, 200, { ok: true });
      }
      if (czesci[1] === 'statystyki' && m === 'GET') return await statystyki(req, res);
      if (czesci[1] === 'kody' && czesci.length <= 3) return await kodyAdmin(req, res, m, czesci[2]?.toUpperCase());
    }
    throw new BladHttp(404, 'Nie ma takiego adresu API.');
  } catch (e) {
    if (e instanceof BladHttp) return json(res, e.status, { blad: e.message });
    if (e?.name === 'ValidationError') return json(res, 400, { blad: 'Coś się nie zgadza w danych – sprawdź formularz.' });
    console.error('API:', e);
    return json(res, 500, { blad: 'Ups, coś się wysypało 😬 Spróbuj za chwilę.' });
  }
}
