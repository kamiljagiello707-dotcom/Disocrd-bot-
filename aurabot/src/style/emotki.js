// 🔮 Aurabot︲własne ikonki: 104 sztuki w 12 kolorach jako emotki aplikacji (działają na każdym serwerze).
// Komplet w danym kolorze wgrywa się wtedy, gdy pierwszy serwer go wybierze – do tego czasu widać zwykłe emotki.
const grafika = require('../grafika');
const { PALETY } = require('../grafika/kolory.js');

const mapa = new Map(); // „fioletowy:ticket” → „<:aura_fioletowy_ticket:123>”
const LIMIT = 2000; // Discord: tyle emotek może mieć jedna aplikacja
let klient = null;
const nazwa = (pal, k) => `aura_${pal}_${k}`;
const daj = (pal, k) => mapa.get(`${pal}:${k}`) || grafika.IKONY[k]?.e || (k ? '✨' : '');

async function start(client) {
  klient = client;
  try {
    for (const x of (await client.application.emojis.fetch()).values()) {
      const m = /^aura_([a-z]+)_(\w+)$/.exec(x.name);
      if (m && PALETY[m[1]] && grafika.IKONY[m[2]]) mapa.set(`${m[1]}:${m[2]}`, `<:${x.name}:${x.id}>`);
    }
  } catch (err) {
    console.error('⚠️ Ikonki:', err.message);
  }
  return mapa.size;
}
const komplet = (pal) => Object.keys(grafika.IKONY).every((k) => mapa.has(`${pal}:${k}`));
const trwa = new Map();
// dogrywa brakujące ikonki; zwraca liczbę nowych
function zapewnij(pal) {
  if (!klient || !grafika.dziala() || komplet(pal)) return Promise.resolve(0);
  if (!trwa.has(pal)) trwa.set(pal, wgraj(pal).catch((err) => (console.error('⚠️ Ikonki:', err.message), 0)).finally(() => trwa.delete(pal)));
  return trwa.get(pal);
}
async function wgraj(pal) {
  let nowe = 0;
  for (const k of Object.keys(grafika.IKONY)) {
    if (mapa.has(`${pal}:${k}`)) continue;
    if (mapa.size >= LIMIT) break;
    const png = await grafika.ikonka(k, pal);
    if (!png) break;
    const x = await klient.application.emojis.create({ name: nazwa(pal, k), attachment: png });
    mapa.set(`${pal}:${k}`, `<:${x.name}:${x.id}>`);
    nowe += 1;
  }
  if (nowe) console.log(`✅ Ikonki (${pal}): wgrane ${nowe}`);
  return nowe;
}
module.exports = { start, daj, zapewnij, komplet, mapa };
