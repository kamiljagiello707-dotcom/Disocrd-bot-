// 🔮 Aurabot︲kolory: hex ↔ HSL, odcienie i 12 kolorów ikonek (każdy serwer dostaje najbliższy)
const hexNaLiczbe = (hex) => parseInt(String(hex).replace('#', ''), 16);
const poprawnyHex = (v) => {
  const m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(v ?? '').trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return `#${h.toUpperCase()}`;
};
const NAZWY = { czerwony: '#EF4444', bordowy: '#BE123C', pomaranczowy: '#FF8A00', zloty: '#F5B700', zolty: '#FACC15', limonkowy: '#84CC16', zielony: '#22C55E', mietowy: '#14B8A6', turkusowy: '#14B8A6', blekitny: '#38BDF8', niebieski: '#3B82F6', granatowy: '#3B5BDB', fioletowy: '#8B5CF6', rozowy: '#EC4899', bialy: '#E5E7EB', szary: '#A1A1AA', czarny: '#D4D4D8', brazowy: '#C27A3E' };
// „#ff8a00”, „pomarańczowy”, „złote” → hex (null = nie wiadomo)
const kolorZTekstu = (v) => {
  const hex = poprawnyHex(v);
  if (hex) return hex;
  const t = String(v ?? '').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/ł/g, 'l');
  const k = Object.keys(NAZWY).find((n) => t.includes(n.slice(0, Math.max(4, n.length - 2))));
  return k ? NAZWY[k] : null;
};
function hsl(hex) {
  const n = hexNaLiczbe(hex);
  const [r, g, b] = [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  const [max, min] = [Math.max(r, g, b), Math.min(r, g, b)];
  const l = (max + min) / 2;
  const d = max - min;
  if (!d) return [0, 0, l];
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, s, l];
}
function zHsl(h, s, l) {
  const f = (n) => {
    const k = (n + (((h % 360) + 360) % 360) / 30) % 12;
    const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(255 * Math.max(0, Math.min(1, c))).toString(16).padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}
// ten sam odcień, inna jasność; obrot przesuwa barwę (drugi kolor na banerach)
const odcien = (hex, l, { obrot = 0, s = 1 } = {}) => {
  const [h, nas] = hsl(hex);
  return zHsl(h + obrot, Math.min(1, nas * s), l);
};
// za ciemny albo za blady kolor na ciemnym Discordzie robi się nieczytelny → podciągamy jasność
const czytelny = (hex) => {
  const [h, s, l] = hsl(hex);
  return l < 0.42 ? zHsl(h, s, s < 0.12 ? 0.8 : 0.5) : hex;
};

// kolory ikonek: tyle kompletów emotek trzyma aplikacja (limit Discorda to 2000 emotek na bota)
const PALETY = { czerwony: '#F04438', bordowy: '#E11D5B', pomaranczowy: '#FF8A00', zloty: '#F5B700', limonkowy: '#84CC16', zielony: '#22C55E', mietowy: '#14B8A6', blekitny: '#38BDF8', niebieski: '#3B82F6', fioletowy: '#8B5CF6', rozowy: '#EC4899', bialy: '#E5E7EB' };
function paleta(hex) {
  const [h, s] = hsl(hex);
  if (s < 0.14) return 'bialy';
  const roznica = (a, b) => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));
  return Object.keys(PALETY).filter((k) => k !== 'bialy').reduce((a, b) => (roznica(hsl(PALETY[b])[0], h) < roznica(hsl(PALETY[a])[0], h) ? b : a));
}

module.exports = { hexNaLiczbe, poprawnyHex, kolorZTekstu, hsl, zHsl, odcien, czytelny, PALETY, paleta };
