// 🐼 PandaShop︲liczenie kasy: kursy progowe trybów (X$ za 1 zł), w obie strony – zł → kasa i kasa → zł
// Wszystko na groszach i liczbach całkowitych, więc nic się nie „rozjeżdża” przez ułamki.
const config = require('../config.js');

const C = config.cennik || {};
const KR = C.short || { k: 'k', m: 'kk' };

// progi od najniższego
const progi = (tryb) => [...(tryb?.tiers || [])].map((t) => ({ od: Number(t.od), kurs: Number(t.kurs) })).sort((a, b) => a.od - b.od);

// kurs dla kwoty w groszach: próg z największym „od” ≤ kwota
function kursDla(tryb, gr) {
  const lista = progi(tryb);
  let k = lista[0];
  for (const t of lista) if (gr >= Math.round(t.od * 100)) k = t;
  return k;
}

// ile kasy za tyle groszy (zawsze w dół – nigdy nie obiecujemy więcej, niż wychodzi z kursu)
const zaGrosze = (tryb, gr) => {
  const k = kursDla(tryb, gr);
  return k ? Math.floor((gr * k.kurs) / 100) : 0;
};

// najmniej groszy, za które dostaniesz CO NAJMNIEJ tyle kasy (sprawdza każdy próg i bierze najtańszy wariant)
function ileGroszy(tryb, kasa) {
  const lista = progi(tryb);
  let best = null;
  lista.forEach((t, i) => {
    const odGr = Math.round(t.od * 100);
    const doGr = lista[i + 1] ? Math.round(lista[i + 1].od * 100) : Infinity;
    let gr = Math.max(odGr, Math.ceil((kasa * 100) / t.kurs));
    while (gr < doGr && Math.floor((gr * t.kurs) / 100) < kasa) gr += 1; // dociągnięcie po zaokrągleniu
    if (gr >= doGr) return; // w tym progu się nie mieści – policzy go wyższy próg
    if (best === null || gr < best) best = gr;
  });
  return best ?? 0;
}

// minimalne zamówienie (grosze)
const minGr = (tryb) => Math.round(Number(tryb?.min || 0) * 100);

// pełne wyliczenie zamówienia: { gr, kasa, kurs, ponizejMin }
function wylicz(tryb, wejscie) {
  if (!wejscie || !tryb) return null;
  let gr;
  let kasa;
  if (wejscie.typ === 'pln') {
    gr = wejscie.gr;
    kasa = zaGrosze(tryb, gr);
  } else {
    kasa = wejscie.kasa;
    gr = ileGroszy(tryb, kasa);
  }
  return { gr, kasa, kurs: kursDla(tryb, gr)?.kurs || 0, ponizejMin: gr < minGr(tryb) };
}

// „50”, „50 zł”, „12,50pln” → złotówki • „500k”, „1.5kk”, „2m”, „750000$”, „1 500 000” → kasa w grze
// sama liczba do config.cennik.plnBare = złotówki, większa = kasa
function parsuj(txt) {
  let s = String(txt ?? '').toLowerCase().replace(/\s+/g, '').replace(/[‚,]/g, '.');
  if (!s) return null;
  if (/^\d{1,3}(\.\d{3})+(\$|kasy)?$/.test(s)) s = s.replace(/\./g, ''); // „1.500.000” = tysiące
  const zl = /^(\d+(?:\.\d{1,2})?)(?:zł|zl|pln|złotych|zlotych)$/.exec(s);
  if (zl) return { typ: 'pln', gr: Math.round(Number(zl[1]) * 100) };
  const m = /^(\d+(?:\.\d+)?)(kk|k|m|mln)?(\$|kasy)?$/.exec(s);
  if (!m) return null;
  const n = Number(m[1]);
  if (!Number.isFinite(n) || n <= 0) return null;
  if (!m[2] && !m[3]) {
    if (n <= (C.plnBare ?? 5000)) return /^\d+(\.\d{1,2})?$/.test(m[1]) ? { typ: 'pln', gr: Math.round(n * 100) } : null;
    return Number.isInteger(n) ? { typ: 'kasa', kasa: n } : null;
  }
  const mn = { k: 1e3, kk: 1e6, m: 1e6, mln: 1e6 }[m[2]] || 1;
  const kasa = Math.round(n * mn);
  return kasa > 0 && kasa <= 1e13 ? { typ: 'kasa', kasa } : null;
}

// sama kasa (kurs w „Zmień Cennik”): „12000”, „12k”, „12 500” → liczba
function liczba(txt) {
  const s = String(txt ?? '').toLowerCase().replace(/\s+/g, '').replace(',', '.');
  const m = /^(\d+(?:\.\d+)?)(kk|k|m)?\$?$/.exec(s);
  if (!m) return null;
  const n = Math.round(Number(m[1]) * ({ k: 1e3, kk: 1e6, m: 1e6 }[m[2]] || 1));
  return Number.isFinite(n) && n > 0 ? n : null;
}

// „600 000$” (pełna kwota, spacje co 3 cyfry)
const pelna = (n, waluta = '$') => `${Math.floor(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ')}${waluta}`;
// „525k$”, „1.05kk$” (do LC i krótkich opisów)
function krotka(n, waluta = '$') {
  const v = Math.floor(Number(n) || 0);
  const obetnij = (x) => String(Math.floor(x * 100) / 100);
  if (v >= 1e6) return `${obetnij(v / 1e6)}${KR.m}${waluta}`;
  if (v >= 1e3) return `${obetnij(v / 1e3)}${KR.k}${waluta}`;
  return `${v}${waluta}`;
}

// „0: 12000 / 100: 12500” → progi (do okienka „Zmień Cennik”)
function progiZTekstu(txt) {
  const linie = String(txt ?? '')
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!linie.length || linie.length > 6) return { err: 'Wpisz od **1** do **6** progów - każdy w nowej linii, np. `0: 12000`.' };
  const out = [];
  for (const l of linie) {
    const m = /^(\d+(?:[.,]\d{1,2})?)\s*(?:zł|zl|pln)?\s*(?::|=|-|–|>|=>|->)\s*(.+)$/i.exec(l);
    const od = m && Number(m[1].replace(',', '.'));
    const kurs = m && liczba(m[2]);
    if (!m || !Number.isFinite(od) || !kurs) return { err: `Nie rozumiem linii \`${l.slice(0, 40)}\` - wzór to \`od ilu zł: ile kasy za 1 zł\`, np. \`100: 12500\`.` };
    if (out.some((t) => t.od === od)) return { err: `Próg \`${od} zł\` jest wpisany **dwa razy**.` };
    out.push({ od, kurs });
  }
  out.sort((a, b) => a.od - b.od);
  if (out[0].od !== 0) return { err: 'Pierwszy próg musi zaczynać się od `0` - np. `0: 12000`.' };
  return { tiers: out };
}
// progi → tekst do okienka
const progiDoTekstu = (tryb) => progi(tryb).map((t) => `${t.od}: ${t.kurs}`).join('\n');

module.exports = { progi, kursDla, zaGrosze, ileGroszy, minGr, wylicz, parsuj, liczba, pelna, krotka, progiZTekstu, progiDoTekstu };
