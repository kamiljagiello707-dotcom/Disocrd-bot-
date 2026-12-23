// 💧 Anatrade™︲liczenie kaski: kurs „X$ za 1 PLN” (mniejsze i większe kwoty), w obie strony – PLN → kaska i kaska → PLN.
// Wszystko w groszach i liczbach całkowitych, więc nic się nie rozjeżdża przez ułamki.
const config = require('../config.js');

const NBSP = '\u00a0'; // twarda spacja – „10 500$” nie łamie się na telefonie w połowie

// progi od najniższego: [{ odGr, kurs }]
const progi = (t) => [...(t?.tiers || [])].sort((a, b) => a.odGr - b.odGr);
// kurs dla kwoty: ostatni próg, który ta kwota przekracza
const kursDla = (t, gr) => progi(t).filter((p, n) => !n || gr >= p.odGr).pop()?.kurs || 0;
// ile kaski za tyle groszy (w dół – nigdy nie obiecujemy więcej, niż wychodzi z kursu)
const zaGrosze = (t, gr) => Math.floor((gr * kursDla(t, gr)) / 100);

// najmniej groszy, za które wychodzi CO NAJMNIEJ tyle kaski (sprawdza każdy próg i bierze najtańszy)
function ileGroszy(t, kasa) {
  const lista = progi(t);
  const oferty = lista.map((p, n) => {
    const gr = Math.max(n ? p.odGr : 0, Math.ceil((kasa * 100) / p.kurs));
    return lista[n + 1] && gr >= lista[n + 1].odGr ? null : gr; // nie mieści się w tym progu – policzy go wyższy
  });
  const dobre = oferty.filter((x) => x !== null);
  return dobre.length ? Math.min(...dobre) : 0;
}

// zamówienie klienta: { gr, kasa, kurs, zaMalo }
function wylicz(t, wejscie) {
  if (!wejscie || !progi(t).length) return null;
  const gr = wejscie.typ === 'pln' ? wejscie.gr : ileGroszy(t, wejscie.kasa);
  // kaska tuż pod progiem kosztuje tyle, co sam próg (1.06kk = 100 PLN), a za tę kwotę jest jej więcej (1.1kk) → klient dostaje więcej
  const naProgu = progi(t).some((p, n) => n && p.odGr === gr);
  const kasa = wejscie.typ === 'pln' || naProgu ? zaGrosze(t, gr) : wejscie.kasa;
  return { gr, kasa, kurs: kursDla(t, gr), zaMalo: gr < (t.minGr || 0) };
}

const MNOZNIK = { k: 1e3, kk: 1e6, m: 1e6, mln: 1e6 };
// „50”, „50 zł”, „12,50pln” → PLN • „500k”, „1.5kk”, „2m”, „750000$”, „1 500 000” → kaska w grze
// sama liczba do config.cennik.plnBare = PLN, większa = kaska
function parsuj(txt) {
  let s = String(txt ?? '').toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');
  if (/^\d{1,3}(\.\d{3})+(\$|kasy|kaski)?$/.test(s)) s = s.replace(/\./g, ''); // „1.500.000” = tysiące
  const pln = /^(\d{1,7}(?:\.\d{1,2})?)(?:zł|zl|pln|złotych|zlotych)$/.exec(s);
  if (pln) return Number(pln[1]) > 0 ? { typ: 'pln', gr: Math.round(Number(pln[1]) * 100) } : null;
  const m = /^(\d+(?:\.\d+)?)(kk|k|mln|m)?(\$|kasy|kaski)?$/.exec(s);
  const n = m && Number(m[1]);
  if (!m || !Number.isFinite(n) || n <= 0) return null;
  if (!m[2] && !m[3] && n <= config.cennik.plnBare) return /^\d+(\.\d{1,2})?$/.test(m[1]) ? { typ: 'pln', gr: Math.round(n * 100) } : null;
  const kasa = Math.round(n * (MNOZNIK[m[2]] || 1));
  return kasa > 0 && kasa <= 1e12 ? { typ: 'kasa', kasa } : null;
}

// kurs w okienku: „10500”, „10 500$”, „10.5k” → liczba
function liczba(txt) {
  const s = String(txt ?? '').toLowerCase().replace(/\s+/g, '').replace(/,/g, '.');
  const m = /^(\d+(?:\.\d+)?)(kk|k|mln|m)?\$?$/.exec(/^\d{1,3}(\.\d{3})+\$?$/.test(s) ? s.replace(/\./g, '') : s);
  const n = m ? Math.round(Number(m[1]) * (MNOZNIK[m[2]] || 1)) : 0;
  return n > 0 && n <= 1e10 ? n : null;
}

// „525 000$” (cała kwota, spacje co 3 cyfry)
const pelna = (n) => `${String(Math.floor(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP)}$`;
// „525k$”, „1.05kk$” (krótkie podglądy, w dół do dwóch miejsc)
function krotka(n) {
  const v = Math.floor(Number(n) || 0);
  const x = (dziel) => String(Math.floor((v / dziel) * 100) / 100);
  if (v >= 1e6) return `${x(1e6)}kk$`;
  return v >= 1e3 ? `${x(1e3)}k$` : `${v}$`;
}
// karta legit check: krótko, ale zawsze dokładnie – „367.5k$”, „1.875kk$”, a gdy się nie da, „1 234 567$”
function dokladna(n) {
  const v = Math.floor(Number(n) || 0);
  if (v >= 1e6 && v % 1e3 === 0) return `${v / 1e6}kk$`;
  return v >= 1e3 && v < 1e6 && v % 100 === 0 ? `${v / 1e3}k$` : pelna(v).replace(/\u00a0/g, ' ');
}
// „100 PLN”, „12.50 PLN” – jak na zdjęciu wzoru: pełne kwoty bez groszy
const pln = (gr) => `${gr % 100 ? (gr / 100).toFixed(2) : gr / 100}${NBSP}${config.currency}`;

module.exports = { progi, wylicz, parsuj, liczba, pelna, krotka, dokladna, pln };
