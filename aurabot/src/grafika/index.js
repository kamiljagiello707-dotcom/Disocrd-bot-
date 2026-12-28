// 🔮 Aurabot︲grafiki: zleca rysowanie osobnemu procesowi i pamięta ostatnie banery
const { fork } = require('child_process');
const path = require('path');
const { dziala, TLA, STYLE_LOGO, IKONY } = require('./rysuj.js');

const CZAS = 15_000;
let proces = null;
let nr = 0;
let wpadki = [];
const czeka = new Map();

function start() {
  if (proces?.connected) return proces;
  // 3 wywałki w ciągu minuty → chwila przerwy (panele idą bez banerów)
  wpadki = wpadki.filter((t) => Date.now() - t < 60_000);
  if (wpadki.length >= 3) return null;
  const p = fork(path.join(__dirname, 'pracownik.js'), [], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'], execArgv: [] });
  p.on('message', ({ id, wynik }) => {
    czeka.get(id)?.(wynik ? Buffer.from(wynik, 'base64') : null);
    czeka.delete(id);
  });
  const koniec = () => {
    if (proces !== p) return;
    proces = null;
    if (czeka.size) wpadki.push(Date.now());
    for (const [id, oddaj] of [...czeka]) { czeka.delete(id); oddaj(null); }
  };
  p.on('exit', koniec);
  p.on('error', koniec);
  p.unref();
  p.channel?.unref?.();
  proces = p;
  return p;
}
const zlec = (co, dane) => new Promise((gotowe) => {
  const p = dziala() ? start() : null;
  if (!p) return gotowe(null);
  const id = (nr += 1);
  const limit = setTimeout(() => { czeka.delete(id); gotowe(null); }, CZAS);
  czeka.set(id, (b) => { clearTimeout(limit); gotowe(b); });
  p.send({ id, co, dane }, (err) => { if (err && czeka.has(id)) { const f = czeka.get(id); czeka.delete(id); f(null); } });
});

// ostatnio używane banery zostają w pamięci (ok. 0,25 MB każdy)
const PAMIEC = 60;
const banery = new Map();
async function baner(dane) {
  const klucz = JSON.stringify([dane.tytul, dane.marka, dane.ikona, dane.kolor, dane.tlo]);
  if (banery.has(klucz)) {
    const b = banery.get(klucz);
    banery.delete(klucz);
    banery.set(klucz, b);
    return b;
  }
  const b = await zlec('baner', dane);
  if (b) {
    banery.set(klucz, b);
    if (banery.size > PAMIEC) banery.delete(banery.keys().next().value);
  }
  return b;
}
const zamknij = () => { const p = proces; proces = null; p?.kill(); };

module.exports = { baner, ikonka: (klucz, paleta) => zlec('ikonka', { klucz, paleta }), logo: (dane) => zlec('logo', dane), zamknij, dziala, TLA, STYLE_LOGO, IKONY };
