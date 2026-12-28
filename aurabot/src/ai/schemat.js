// 🔮 Aurabot︲kształt odpowiedzi AI (JSON Schema) i czyszczenie tego, co przyszło. Długości pilnuje kod, nie AI.
const { jednaEmotka } = require('../style/symbole.js');
const { IKONY } = require('../grafika');

const txt = (description) => ({ type: 'string', description });
const liczba = (description) => ({ type: 'number', description });
const tak = (description) => ({ type: 'boolean', description });
const jeden = (lista, description) => ({ type: 'string', enum: lista, ...(description && { description }) });
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const lista = (items, description) => ({ type: 'array', items, ...(description && { description }) });
const IKONKI = Object.keys(IKONY).filter((k) => !['strzalki', 'dalej', 'powrot', 'tak', 'nie', 'plus'].includes(k));
const ikona = (d = 'ikonka pasująca do nazwy, każda inna') => jeden(IKONKI, d);

// ───────────── czyszczenie ─────────────
const tnij = (s, max) => (s.length > max ? `${s.slice(0, max - 1).replace(/\s+\S*$/, '')}…` : s);
// żadnych linków, wzmianek i znaków, które popsułyby wygląd; gwiazdki i podkreślenia muszą się domykać
function tekst(s, max = 300) {
  let t = String(s ?? '').normalize('NFC')
    .replace(/<[@#][!&]?\d*>|<a?:\w+:\d+>/g, '').replace(/@(everyone|here)/gi, '$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(?:https?:\/\/|www\.|discord\.gg\/)\S+/gi, '')
    .replace(/[\u0000-\u0009\u000b-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/^[>#\-\s]+/gm, '').replace(/```/g, '').replace(/[ \t]+/g, ' ').replace(/ ([,.!?])/g, '$1').trim();
  t = tnij(t, max);
  for (const z of ['**', '__', '`']) if (t.split(z).length % 2 === 0) t = t.replaceAll(z, '');
  return t;
}
const linia = (s, max = 80) => tekst(s, max).replace(/\s*\n\s*/g, ' ').replace(/\*\*|__|`/g, '').trim();
const ikonka = (k, zapas = 'gwiazda') => (IKONY[k] ? k : zapas);
const emotka = jednaEmotka;
// lista: obetnij, wyrzuć puste i powtórki
function porzadek(l, max, fn, klucz = 'nazwa') {
  const bylo = new Set();
  return (Array.isArray(l) ? l : []).map(fn).filter((x) => {
    const k = String(x?.[klucz] ?? '').toLowerCase();
    if (!k || bylo.has(k)) return false;
    bylo.add(k);
    return true;
  }).slice(0, max);
}
// „50 zł” / 50 / „50.00” → grosze
const cena = (v) => {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(',', '.').replace(/[^\d.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.min(100000000, Math.round(n * 100)) : 0;
};

module.exports = { txt, liczba, tak, jeden, obj, lista, ikona, IKONKI, tekst, linia, ikonka, emotka, porzadek, cena };
