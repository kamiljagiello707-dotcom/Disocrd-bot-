// 🔮 Aurabot︲rysowanie: ikonki, banery i logo serwera (SVG → PNG). Wszystko powstaje na miejscu, w kolorze danego serwera.
const fs = require('fs');
const path = require('path');
const { hsl, odcien, PALETY } = require('./kolory.js');

const ASSETS = path.join(__dirname, '..', '..', 'assets');
const IKONY = JSON.parse(fs.readFileSync(path.join(ASSETS, 'ikony.json'), 'utf8'));
let Resvg = null;
try {
  ({ Resvg } = require('@resvg/resvg-js'));
} catch (err) {
  console.warn('⚠️ Biblioteka do grafik nie działa na tym hostingu – panele pójdą bez banerów i ze zwykłymi emotkami.', err.message);
}
const CZCIONKI = fs.readdirSync(path.join(ASSETS, 'czcionki')).filter((f) => f.endsWith('.ttf')).map((f) => path.join(ASSETS, 'czcionki', f));
const dziala = () => Boolean(Resvg);
const png = (svg, szer) => new Resvg(svg, { fitTo: { mode: 'width', value: szer }, font: { fontFiles: CZCIONKI, loadSystemFonts: false, defaultFontFamily: 'Sora' } }).render().asPng();

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// ten sam serwer i sekcja → zawsze ten sam baner
function los(ziarno) {
  let h = 2166136261;
  for (const c of String(ziarno)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
// miękkie światło bez filtrów: elipsa z gradientem do zera (a/b/c = kolory palety, w = biel, d = ciemny)
const swiatlo = (cx, cy, rx, ry, kto, moc) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#s${kto})" fill-opacity="${moc}"/>`;
const SWIATLA = (k) => Object.entries({ a: k.a, b: k.b, c: k.c, j: k.j, w: '#fff', d: k.t2 }).map(([n, c]) => `<radialGradient id="s${n}"><stop offset="0" stop-color="${c}"/><stop offset=".45" stop-color="${c}" stop-opacity=".5"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient><linearGradient id="z${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".62" stop-color="${c}" stop-opacity=".8"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>`).join('');
const ikona = (klucz, x, y, bok, atr) => `<g transform="translate(${x} ${y}) scale(${bok / 256})" ${atr}>${(IKONY[klucz] || IKONY.iskry).s}</g>`;

// ───────────── IKONKA (emotka) ─────────────
function ikonka(klucz, nazwaPalety, bok = 96) {
  const k = PALETY[nazwaPalety] || PALETY.fioletowy;
  const szary = hsl(k)[1] < 0.14;
  const [jasny, mocny, tlo1, tlo2] = szary ? ['#FFFFFF', '#CBD0D8', '#3A3D45', '#23252B'] : [odcien(k, 0.74), odcien(k, 0.53), odcien(k, 0.2, { s: 0.75 }), odcien(k, 0.11, { s: 0.7 })];
  const s = klucz === 'strzalki' ? 176 : 150;
  const m = (256 - s) / 2;
  const kafel = klucz === 'strzalki' ? '' : `<rect x="8" y="8" width="240" height="240" rx="66" fill="url(#t)"/><rect x="11" y="11" width="234" height="234" rx="63" fill="none" stroke="${mocny}" stroke-opacity=".55" stroke-width="6"/>`;
  return png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${tlo1}"/><stop offset="1" stop-color="${tlo2}"/></linearGradient><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="256"><stop offset="0" stop-color="${jasny}"/><stop offset="1" stop-color="${mocny}"/></linearGradient></defs>${kafel}${ikona(klucz, m, m, s, 'fill="url(#g)"')}</svg>`, bok);
}

// ───────────── BANER ─────────────
const W = 1200;
const H = 400;
// tła: każde ma inny charakter, serwer wybiera jedno (albo AI dobiera do klimatu)
const TLA = {
  poswiata: { nazwa: 'Poświata', rys: (r, k) => {
    // zorza: wstęgi z pionowych pasów, każda faluje inaczej
    const wstega = (y, amp, wys, kto, moc) => {
      const [f, g] = [r() * 6, 0.5 + r() * 0.5];
      const p = Array.from({ length: 101 }, (_, i) => [i * 13 - 24, y + Math.sin(i * 0.105 * g + f) * amp + Math.sin(i * 0.042 + f * 2) * amp * 0.6]);
      return p.slice(1).map(([x, yy], i) => `<path d="M${p[i][0]} ${(p[i][1] - wys).toFixed(1)}L${x + 0.7} ${(yy - wys).toFixed(1)}L${x + 0.7} ${(yy + 50).toFixed(1)}L${p[i][0]} ${(p[i][1] + 50).toFixed(1)}Z" fill="url(#z${kto})" fill-opacity="${(moc * (0.62 + 0.24 * Math.sin(i * 0.23 + f) + 0.14 * Math.sin(i * 0.61 + f * 3))).toFixed(2)}"/>`).join('');
    };
    return `${swiatlo(980, 40, 560, 300, 'b', 0.55)}${swiatlo(240, 420, 640, 260, 'a', 0.6)}<g fill="#fff">${Array.from({ length: 50 }, () => `<circle cx="${(r() * W).toFixed(1)}" cy="${(r() * H).toFixed(1)}" r="${(0.7 + r() * 1.5).toFixed(2)}" fill-opacity="${(0.2 + r() * 0.6).toFixed(2)}"/>`).join('')}</g>${wstega(190, 26, 210, 'b', 0.7)}${wstega(290, 34, 230, 'a', 0.75)}${wstega(380, 22, 170, 'c', 0.6)}`;
  } },
  fale: { nazwa: 'Fale', rys: (r, k) => {
    let s = '';
    for (let n = 0; n < 15; n += 1) {
      const y = 30 + n * 27;
      const a = 16 + r() * 8;
      s += `<path d="M-20 ${y} C 200 ${y - a * 3} 380 ${y + a * 3} 620 ${y} S 1010 ${y - a * 3} 1220 ${y}" fill="none" stroke="${n % 3 ? k.a : k.b}" stroke-width="${n % 3 ? 1.6 : 3}" stroke-opacity="${0.14 + (n / 15) * 0.42}"/>`;
    }
    return `${swiatlo(260, 420, 837, 342, 'a', 0.75)}${s}`;
  } },
  siatka: { nazwa: 'Siatka', rys: (r, k) => {
    let s = '';
    for (let i = -14; i <= 14; i += 1) s += `<line x1="${600 + i * 26}" y1="232" x2="${600 + i * 150}" y2="410"/>`;
    for (let i = 0; i < 9; i += 1) s += `<line x1="0" x2="${W}" y1="${232 + i * i * 2.6 + i * 3}" y2="${232 + i * i * 2.6 + i * 3}"/>`;
    return `${swiatlo(600, 236, 864, 126, 'a', 0.95)}<rect y="229" width="${W}" height="3" fill="${k.j}" fill-opacity=".9"/><g stroke="${k.a}" stroke-width="2" stroke-opacity=".5">${s}</g><g fill="${k.j}">${Array.from({ length: 34 }, () => `<circle cx="${r() * W}" cy="${r() * 215}" r="${0.7 + r() * 1.4}" fill-opacity="${0.2 + r() * 0.6}"/>`).join('')}</g>`;
  } },
  krysztal: { nazwa: 'Kryształ', rys: (r, k) => {
    const kol = 9; const rz = 4; let s = '';
    const pkt = Array.from({ length: rz + 1 }, (_, y) => Array.from({ length: kol + 1 }, (_, x) => [x * (W / kol) + (x % kol ? (r() - 0.5) * 80 : 0), y * (H / rz) + (y % rz ? (r() - 0.5) * 60 : 0)]));
    for (let y = 0; y < rz; y += 1) for (let x = 0; x < kol; x += 1) {
      const [a, b, c, d] = [pkt[y][x], pkt[y][x + 1], pkt[y + 1][x + 1], pkt[y + 1][x]];
      for (const t of r() > 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) s += `<path d="M${t.map((q) => q.map((v) => v.toFixed(1)).join(' ')).join('L')}Z" fill="${[k.a, k.b, k.c, k.t2][Math.floor(r() * 4)]}" fill-opacity="${(0.08 + r() * 0.34).toFixed(2)}"/>`;
    }
    return `${s}${swiatlo(240, 200, 459, 432, 'a', 0.5249999999999999)}`;
  } },
  smugi: { nazwa: 'Smugi', rys: (r, k) => {
    let s = '';
    for (let i = 0; i < 26; i += 1) {
      const x = -200 + r() * 1500; const g = 3 + r() * 46;
      s += `<path d="M${x} -20h${g}l-180 440h${-g}Z" fill="${r() > 0.4 ? k.a : k.b}" fill-opacity="${(0.06 + r() * 0.3).toFixed(2)}"/>`;
    }
    return `${swiatlo(1050, 60, 567, 396, 'b', 0.675)}${s}`;
  } },
};
const ozdoby = (r, k) => {
  const plus = (x, y) => `<path d="M${x - 7} ${y}h14M${x} ${y - 7}v14" stroke="${k.j}" stroke-width="3" stroke-linecap="round" stroke-opacity=".55"/>`;
  const kropki = (x, y, n, m) => Array.from({ length: n * m }, (_, i) => `<circle cx="${x + (i % n) * 14}" cy="${y + Math.floor(i / n) * 14}" r="2.1" fill="${k.j}" fill-opacity=".4"/>`).join('');
  return `${plus(1130, 60)}${plus(1096, 338)}${plus(470, 48)}${kropki(1066, 100, 7, 3)}${kropki(40, 338, 5, 3)}<path d="M28 74V28h46M${W - 28} ${H - 74}v46h-46" fill="none" stroke="${k.j}" stroke-width="4" stroke-linecap="round" stroke-opacity=".7"/>`;
};
// szerokość napisu (Unbounded 800): z grubsza, po szerokości liter – wystarcza, żeby nic nie wyszło za baner
const SZER = { I: 0.36, J: 0.72, L: 0.68, Ł: 0.74, ' ': 0.34, M: 1.06, W: 1.2, O: 0.98, Ó: 0.98, Q: 0.98, G: 0.95, C: 0.92, Ć: 0.92, 1: 0.5, '-': 0.5, '.': 0.32, "'": 0.3, '!': 0.36 };
const szerokosc = (s) => [...s].reduce((n, c) => n + (SZER[c] ?? 0.86), 0);
function lamanie(tytul) {
  const slowa = tytul.split(' ');
  if (slowa.length === 1) return [tytul];
  if (szerokosc(tytul) < 8.2) return [tytul];
  let naj = null;
  for (let i = 1; i < slowa.length; i += 1) {
    const l = [slowa.slice(0, i).join(' '), slowa.slice(i).join(' ')];
    const m = Math.max(...l.map(szerokosc));
    if (!naj || m < naj.m) naj = { l, m };
  }
  return naj.l;
}
const paletaBanera = (hex) => {
  const h = hsl(hex)[0];
  const obrot = h > 12 && h < 75 ? -20 : 32; // ciepłe kolory idą w stronę czerwieni, reszta w bok koła barw
  const szary = hsl(hex)[1] < 0.14;
  return szary
    ? { a: '#8B919E', b: '#C9CED8', c: '#5B606B', j: '#FFFFFF', t1: '#191B20', t2: '#0C0D10', n2: '#C4C9D4' }
    : { a: odcien(hex, 0.5), b: odcien(hex, 0.52, { obrot }), c: odcien(hex, 0.42, { obrot: -obrot }), j: odcien(hex, 0.8), t1: odcien(hex, 0.115, { s: 0.75 }), t2: odcien(hex, 0.045, { s: 0.7 }), n2: odcien(hex, 0.7) };
};

function baner({ tytul, marka, ikona: ik, kolor, tlo = 'poswiata' }) {
  const k = paletaBanera(kolor);
  const r = los(`${marka}|${tytul}|${tlo}`);
  const linie = lamanie(String(tytul).toUpperCase().replace(/\s+/g, ' ').trim().slice(0, 40));
  const rozmiar = Math.min(linie.length > 1 ? 92 : 112, 672 / Math.max(...linie.map(szerokosc)));
  const odstep = rozmiar * 1.12;
  const podpis = String(marka).toUpperCase().slice(0, 30);
  const wys = linie.length * odstep + 46;
  const y0 = (H - wys) / 2 + rozmiar * 0.86;
  const X = 408;
  const napisy = linie.map((l, i) => {
    const y = y0 + i * odstep;
    const a = `x="${X}" y="${y.toFixed(1)}" font-family="Unbounded" font-weight="800" font-size="${rozmiar.toFixed(1)}"`;
    return `<text ${a} fill="${k.t2}" fill-opacity=".75" transform="translate(5 7)">${esc(l)}</text><text ${a} fill="url(#n)">${esc(l)}</text>`;
  }).join('');
  const yp = y0 + (linie.length - 1) * odstep + 52;
  return png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}"><defs>${SWIATLA(k)}
<linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k.t1}"/><stop offset="1" stop-color="${k.t2}"/></linearGradient>
<linearGradient id="n" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#fff"/><stop offset="1" stop-color="${k.j}"/></linearGradient>
<linearGradient id="k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k.b}"/><stop offset="1" stop-color="${k.a}"/></linearGradient>
<linearGradient id="p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${k.t2}" stop-opacity=".25"/><stop offset=".34" stop-color="${k.t2}" stop-opacity=".62"/><stop offset="1" stop-color="${k.t2}" stop-opacity=".3"/></linearGradient></defs>
<g><rect width="${W}" height="${H}" fill="url(#t)"/>${(TLA[tlo] || TLA.poswiata).rys(r, k)}<rect width="${W}" height="${H}" fill="url(#p)"/>${ozdoby(r, k)}
${swiatlo(212, 204, 250, 240, 'a', 0.95)}
<rect x="98" y="86" width="228" height="228" rx="62" fill="url(#k)"/><path d="M160 86h104a62 62 0 0 1 62 62v20c-70 26-160 26-228 0v-20a62 62 0 0 1 62-62Z" fill="#fff" fill-opacity=".16"/><rect x="101" y="89" width="222" height="222" rx="59" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4"/>
${ikona(ik, 142, 136, 140, `fill="${k.t2}" fill-opacity=".35"`)}${ikona(ik, 142, 130, 140, 'fill="#fff"')}
${napisy}<rect x="${X + 2}" y="${(yp - 15).toFixed(1)}" width="44" height="6" rx="3" fill="${k.a}"/><text x="${X + 62}" y="${(yp - 3).toFixed(1)}" font-family="Sora" font-weight="600" font-size="26" letter-spacing="5" fill="${k.n2}">${esc(podpis)}</text>
<rect y="${H - 6}" width="${W}" height="6" fill="url(#k)"/></g></svg>`, 1100);
}

// ───────────── LOGO SERWERA ─────────────
const STYLE_LOGO = ['Szkło', 'Neon', 'Czysty', 'Litera'];
function logo({ marka, ikona: ik, kolor, styl = 0, bok = 512 }) {
  const k = paletaBanera(kolor);
  const litera = esc(([...String(marka).replace(/[^\p{L}\d]/gu, '')][0] || 'A').toUpperCase());
  const srodek = [
    `<rect x="112" y="112" width="288" height="288" rx="84" fill="${k.t2}" fill-opacity=".3"/><rect x="112" y="104" width="288" height="288" rx="84" fill="#fff" fill-opacity=".2"/><rect x="115" y="107" width="282" height="282" rx="81" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5"/>${ikona(ik, 162, 158, 188, `fill="${k.t2}" fill-opacity=".35"`)}${ikona(ik, 162, 152, 188, 'fill="#fff"')}`,
    `${swiatlo(256, 256, 250, 250, 'a', 0.8)}<circle cx="256" cy="256" r="164" fill="none" stroke="url(#k)" stroke-width="16"/>${swiatlo(256, 256, 150, 150, 'j', 0.35)}${ikona(ik, 156, 156, 200, 'fill="url(#n)"')}`,
    ikona(ik, 126, 132, 260, `fill="${k.t2}" fill-opacity=".3"`) + ikona(ik, 126, 122, 260, 'fill="#fff"'),
    `<text x="256" y="372" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="330" fill="${k.t2}" fill-opacity=".45">${litera}</text><text x="256" y="360" text-anchor="middle" font-family="Unbounded" font-weight="800" font-size="330" fill="#fff">${litera}</text>`,
  ][styl] ;
  const tlo = styl === 1 ? '<rect width="512" height="512" fill="url(#t)"/>' : `<rect width="512" height="512" fill="url(#k)"/>${swiatlo(400, 60, 300, 190, 'w', 0.22)}${swiatlo(90, 500, 280, 150, 'd', 0.45)}`;
  return png(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${SWIATLA(k)}<linearGradient id="k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k.b}"/><stop offset="1" stop-color="${k.a}"/></linearGradient><linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${k.t1}"/><stop offset="1" stop-color="${k.t2}"/></linearGradient><linearGradient id="n" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="256"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="${k.j}"/></linearGradient></defs>${tlo}${srodek}</svg>`, bok);
}

module.exports = { IKONY, TLA, STYLE_LOGO, dziala, png, ikonka, baner, logo, ikona, los, paletaBanera, SWIATLA, swiatlo };
