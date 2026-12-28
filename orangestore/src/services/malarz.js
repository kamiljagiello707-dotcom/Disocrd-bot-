// 🍊 OrangeStore︲MALARZ: bot sam rysuje karty (sprzedawca, klient, topka, powitania, nowa ranga, awanse). Avatar siedzi w pomarańczy z listkiem,
// kolor karty idzie za rangą, a liczby stoją na kaflach. Klocki (tło, listki, czcionki) leżą w assets/karty, ikonki w emotki/ i ikony-rang/.
// Rysowanie robi biblioteka @napi-rs/canvas (hosting instaluje ją sam z package.json). Gdy jej nie ma albo coś pójdzie nie tak, każda funkcja
// oddaje null, a moduł pokazuje zwykły tekst – karta to ozdoba, nigdy powód błędu.
const fs = require('fs');
const path = require('path');
const config = require('../config.js');

const ROOT = path.join(__dirname, '..', '..');
const plik = (...p) => path.join(ROOT, ...p);
const ORANZ = '#ff9a1f';
const KREM = '#fff3e0';
const NAGLOWEK = 'OrangeNaglowek';
const TEKST = 'OrangeTekst';

// ───────────── BIBLIOTEKA I KLOCKI ─────────────
let C; // undefined = jeszcze nie sprawdzona, null = brak
function biblioteka() {
  if (C !== undefined) return C;
  try {
    C = require('@napi-rs/canvas');
    for (const [f, nazwa] of [['naglowek.ttf', NAGLOWEK], ['tekst.ttf', TEKST]]) if (!C.GlobalFonts.registerFromPath(plik('assets', 'karty', f), nazwa)) throw new Error(`brak czcionki ${f}`);
  } catch (err) {
    C = null;
    console.log(`ℹ️ Karty graficzne wyłączone, bot pokazuje tekst (${String(err.message).split('\n')[0]}). Pomoże „npm install”.`);
  }
  return C;
}
const klocki = new Map();
function obraz(...p) {
  const sciezka = plik(...p);
  if (!klocki.has(sciezka)) klocki.set(sciezka, fs.existsSync(sciezka) ? C.loadImage(sciezka).catch(() => null) : Promise.resolve(null));
  return klocki.get(sciezka);
}
const ikonka = (nazwa) => obraz('emotki', `${nazwa}.png`);
const ikonaRangi = (klucz) => obraz('ikony-rang', `${klucz}.png`);
// avatar z Discorda (null = rysujemy literę); kilka ostatnich zostaje w pamięci
const avatary = new Map();
async function avatar(url) {
  if (!url) return null;
  if (avatary.has(url)) return avatary.get(url);
  const img = await fetch(url, { signal: AbortSignal.timeout(4000) })
    .then(async (r) => (r.ok ? C.loadImage(Buffer.from(await r.arrayBuffer())) : null))
    .catch(() => null);
  if (img) {
    avatary.set(url, img);
    if (avatary.size > 40) avatary.delete(avatary.keys().next().value);
  }
  return img;
}

// ───────────── NICKI ─────────────
// znaki, które mają obie czcionki; ozdobne litery (𝓚𝓪𝓬𝓹𝓮𝓻, ᴋᴀᴄᴘᴇʀ) wracają do zwykłych, emoji wypadają
const ZNA = /[^\u0020-\u007e\u00a1-\u00b4\u00b6-\u0161\u0164-\u017f\u0400-\u045f\u0490\u0491\u2013\u2014\u2018-\u201a\u201c-\u201e\u2020\u2022\u2026\u20ac\u2116\u2122]/gu;
const KAPITALIKI = Object.fromEntries([...'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢɑɛειıøΛλαοκ'].map((z, n) => [z, 'abcdefghijklmnopqrstuvwyzaeeiioAlaok'[n]]));
function czytelny(...nicki) {
  for (const n of nicki) {
    const t = [...String(n || '').replace(/[™®©]/g, '').normalize('NFKC')].map((z) => KAPITALIKI[z] || z).join('').replace(ZNA, '').replace(/\s+/g, ' ').trim();
    if ((t.match(/[\p{L}\p{N}]/gu) || []).length >= 2) return t;
  }
  return 'Ktoś Z Sadu';
}

// ───────────── PĘDZLE ─────────────
const czcionka = (px, rodzina = TEKST) => `${px}px ${rodzina}`;
function zaokraglony(x, a, b, w, h, r) {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
}
// tekst zawsze się mieści: najpierw mniejsza czcionka, potem „…” → użyty rozmiar
function dopasuj(x, tekst, max, px, rodzina, min = Math.round(px * 0.55)) {
  let t = String(tekst);
  let s = px;
  for (x.font = czcionka(s, rodzina); s > min && x.measureText(t).width > max; x.font = czcionka(s, rodzina)) s -= 1;
  while (t.length > 1 && x.measureText(t).width > max) t = `${[...t.replace(/…$/, '')].slice(0, -1).join('').trimEnd()}…`;
  return { t, s, w: x.measureText(t).width };
}
function cien(x, kolor = 'rgba(0,0,0,.55)', blur = 14, y = 4) {
  x.shadowColor = kolor;
  x.shadowBlur = blur;
  x.shadowOffsetY = y;
}
const bezCienia = (x) => cien(x, 'transparent', 0, 0);
const hex = (k) => (typeof k === 'number' ? `#${k.toString(16).padStart(6, '0')}` : k);
function mieszaj(a, b, ile) {
  const [p, q] = [a, b].map((k) => [1, 3, 5].map((n) => parseInt(hex(k).slice(n, n + 2), 16)));
  return `#${p.map((v, n) => Math.round(v + (q[n] - v) * ile).toString(16).padStart(2, '0')).join('')}`;
}
const przezroczysty = (k, a) => `${hex(k)}${Math.round(a * 255).toString(16).padStart(2, '0')}`;
function pionowo(x, y1, y2, ...kolory) {
  const g = x.createLinearGradient(0, y1, 0, y2);
  kolory.forEach((k, n) => g.addColorStop(n / (kolory.length - 1), k));
  return g;
}

// tło z banerów rozciągnięte na dowolną wysokość: rogi zostają na miejscu, środek robi się z ciemnych pasów + poświata w kolorze rangi
async function tlo(x, W, H, kolor, sx, sy) {
  const t = await obraz('assets', 'karty', 'tlo.jpg');
  x.fillStyle = '#1b0d02';
  x.fillRect(0, 0, W, H);
  if (t) {
    const s = Math.max(W / t.width, Math.min(H, 640) / t.height);
    const [w, h] = [t.width * s, t.height * s];
    x.drawImage(t, 0, 0, w, h); // lewa góra
    // prawa strona z drugiego końca obrazka, miękko wtopiona
    const pas = biblioteka().createCanvas(Math.round(W * 0.55), H);
    const p = pas.getContext('2d');
    p.drawImage(t, pas.width - w, 0, w, h);
    p.globalCompositeOperation = 'destination-in';
    const g = p.createLinearGradient(0, 0, pas.width * 0.6, 0);
    g.addColorStop(0, 'transparent');
    g.addColorStop(1, '#000');
    p.fillStyle = g;
    p.fillRect(0, 0, pas.width, H);
    x.drawImage(pas, W - pas.width, 0);
    if (H > h) {
      x.fillStyle = pionowo(x, h - 160, h, 'rgba(27,13,2,0)', '#1b0d02');
      x.fillRect(0, h - 160, W, H - h + 160);
    }
  }
  const swiatlo = x.createRadialGradient(sx, sy, 30, sx, sy, W * 0.62);
  swiatlo.addColorStop(0, przezroczysty(kolor, 0.5));
  swiatlo.addColorStop(0.35, przezroczysty(kolor, 0.16));
  swiatlo.addColorStop(1, 'transparent');
  x.globalCompositeOperation = 'screen';
  x.fillStyle = swiatlo;
  x.fillRect(0, 0, W, H);
  x.globalCompositeOperation = 'source-over';
  x.fillStyle = 'rgba(12,5,0,.34)';
  x.fillRect(0, 0, W, H);
  // pasek na dole jak na banerach
  const dol = x.createLinearGradient(0, 0, W, 0);
  dol.addColorStop(0, ORANZ);
  dol.addColorStop(1, hex(kolor));
  x.fillStyle = dol;
  x.fillRect(0, H - 10, W, 10);
}

// avatar w pomarańczy: skórka w kolorze karty, zdjęcie, połysk, listki z logo
async function pomarancza(x, cx, cy, r, img, nick, kolor = ORANZ) {
  const skorka = mieszaj(kolor, '#ff7a00', kolor === ORANZ ? 0 : 0.15);
  x.save();
  cien(x, 'rgba(20,8,0,.9)', r * 0.16, r * 0.09);
  const g = x.createLinearGradient(cx + r * 0.6, cy - r, cx - r * 0.6, cy + r);
  g.addColorStop(0, mieszaj(skorka, '#ffffff', 0.28));
  g.addColorStop(0.5, skorka);
  g.addColorStop(1, mieszaj(skorka, '#7a2a00', 0.35));
  x.fillStyle = g;
  x.beginPath();
  x.arc(cx, cy, r, 0, Math.PI * 2);
  x.fill();
  bezCienia(x);
  const w = r * 0.86;
  x.beginPath();
  x.arc(cx, cy, w, 0, Math.PI * 2);
  x.fillStyle = '#2a1303';
  x.fill();
  x.clip();
  if (img) x.drawImage(img, cx - w, cy - w, w * 2, w * 2);
  else {
    x.fillStyle = pionowo(x, cy - w, cy + w, '#ffb743', '#ff7a00');
    x.fillRect(cx - w, cy - w, w * 2, w * 2);
    x.fillStyle = '#fff';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = czcionka(Math.round(w), NAGLOWEK);
    x.fillText([...nick][0].toUpperCase(), cx, cy + w * 0.04);
  }
  x.restore();
  // połysk na skórce
  x.save();
  x.strokeStyle = 'rgba(255,255,255,.6)';
  x.lineCap = 'round';
  x.lineWidth = r * 0.055;
  x.beginPath();
  x.arc(cx, cy, r * 0.93, -Math.PI * 0.36, -Math.PI * 0.14);
  x.stroke();
  x.restore();
  const listki = await obraz('assets', 'karty', 'listki.png');
  if (listki) {
    // w logo pomarańcza ma środek (498,550) i promień 412, a listki leżą na wycinku 760 px szerokości
    const s = r / 412;
    x.save();
    cien(x, 'rgba(30,12,0,.75)', r * 0.05, r * 0.035);
    x.drawImage(listki, cx - 498 * s, cy - 552 * s, 760 * s, 540 * s);
    x.restore();
  }
}

// napis jak na banerach: gruby, pochylony, z bokiem 3D i cieniem; y = linia pisma
function napis3d(x, tekst, cx, y, max, px, gora, dol, bok = '#8f3d00') {
  x.save();
  x.textAlign = 'center';
  x.textBaseline = 'alphabetic';
  x.lineJoin = 'round';
  const { t, s } = dopasuj(x, tekst, max, px, NAGLOWEK, 34);
  x.translate(cx, y);
  x.transform(1, 0, -0.11, 1, 0, 0);
  x.font = czcionka(s, NAGLOWEK);
  const b = Math.max(3, Math.round(s * 0.07));
  cien(x, 'rgba(16,6,0,.95)', s * 0.22, b);
  x.strokeStyle = '#2c1002';
  x.lineWidth = s * 0.17;
  x.strokeText(t, 0, b * 0.5);
  bezCienia(x);
  for (let n = b; n > 0; n -= 1) {
    x.fillStyle = bok;
    x.fillText(t, -n * 0.3, n);
  }
  x.fillStyle = pionowo(x, -s * 0.76, 0, gora, dol);
  x.fillText(t, 0, 0);
  x.restore();
  return s;
}

// ciemny kafelek: ikonka, duża liczba i podpis, jedno pod drugim
async function kafel(x, a, b, w, h, { ikona, wartosc, dopisek = '', opis }, kolor) {
  x.save();
  cien(x, 'rgba(0,0,0,.5)', 18, 6);
  zaokraglony(x, a, b, w, h, 26);
  x.fillStyle = 'rgba(24,11,2,.84)';
  x.fill();
  bezCienia(x);
  x.lineWidth = 2.5;
  x.strokeStyle = pionowo(x, b, b + h, przezroczysty(kolor, 0.95), przezroczysty(kolor, 0.14));
  x.stroke();
  const sr = a + w / 2;
  const img = await ikonka(ikona);
  if (img) x.drawImage(img, sr - 25, b + 16, 50, 50);
  x.textBaseline = 'alphabetic';
  x.textAlign = 'left';
  // „5 371” duże, „PLN” mniejsze
  x.font = czcionka(25, NAGLOWEK);
  const dw = dopisek ? x.measureText(dopisek).width + 10 : 0;
  const l = dopasuj(x, wartosc, w - 28 - dw, 54, NAGLOWEK, 24);
  const lewa = sr - (l.w + dw) / 2;
  const y = b + 122;
  x.fillStyle = pionowo(x, y - 42, y + 4, '#ffffff', '#ffe2bd');
  x.fillText(l.t, lewa, y);
  if (dopisek) {
    x.font = czcionka(25, NAGLOWEK);
    x.fillStyle = mieszaj(kolor, '#ffffff', 0.2);
    x.fillText(dopisek, lewa + l.w + 10, y);
  }
  x.textAlign = 'center';
  x.fillStyle = mieszaj(kolor, KREM, 0.6);
  const o = dopasuj(x, opis, w - 24, 31, TEKST, 22);
  x.fillText(o.t, sr, b + h - 24);
  x.restore();
}
function gwiazda(x, cx, cy, r) {
  x.beginPath();
  for (let n = 0; n < 10; n += 1) {
    const [k, q] = [(Math.PI / 5) * n - Math.PI / 2, n % 2 ? r * 0.48 : r];
    x.lineTo(cx + Math.cos(k) * q, cy + Math.sin(k) * q);
  }
  x.closePath();
}
// pięć gwiazdek z ułamkiem (4.6 = ostatnia pełna w 60%) i podpis
function gwiazdki(x, a, cy, { srednia, podpis }) {
  x.save();
  const [r, krok] = [23, 52];
  x.lineJoin = 'round';
  for (let n = 0; n < 5; n += 1) {
    const cx = a + r + n * krok;
    gwiazda(x, cx, cy, r);
    x.lineWidth = 6;
    x.strokeStyle = 'rgba(40,16,0,.9)';
    x.stroke();
    x.fillStyle = 'rgba(255,255,255,.16)';
    x.fill();
    const ile = Math.max(0, Math.min(1, srednia - n));
    if (!ile) continue;
    x.save();
    x.beginPath();
    x.rect(cx - r, cy - r, r * 2 * ile, r * 2);
    x.clip();
    gwiazda(x, cx, cy, r);
    x.fillStyle = pionowo(x, cy - r, cy + r, '#ffe27a', '#ffa41f');
    x.fill();
    x.restore();
  }
  x.textBaseline = 'middle';
  x.textAlign = 'left';
  x.font = czcionka(36, NAGLOWEK);
  x.fillStyle = '#fff';
  const [tx, l] = [a + 5 * krok + 14, srednia.toFixed(1)];
  x.fillText(l, tx, cy + 2);
  const lw = x.measureText(l).width;
  x.font = czcionka(30);
  x.fillStyle = 'rgba(255,243,224,.75)';
  x.fillText(podpis, tx + lw + 14, cy + 2);
  x.restore();
}
// plakietka „🥭 Stały Klient” → szerokość
async function plakietka(x, a, b, { ikona, tekst }, kolor, h = 56, max = 700) {
  x.save();
  const img = await ikona;
  const iw = img ? h - 12 : 0;
  const o = dopasuj(x, tekst, max - iw - 48, Math.round(h * 0.54), TEKST);
  const w = o.w + iw + (img ? 40 : 44);
  zaokraglony(x, a, b, w, h, h / 2);
  x.fillStyle = pionowo(x, b, b + h, przezroczysty(kolor, 0.34), przezroczysty(kolor, 0.16));
  x.fill();
  x.lineWidth = 2.5;
  x.strokeStyle = przezroczysty(kolor, 0.85);
  x.stroke();
  if (img) x.drawImage(img, a + 9, b + 6, iw, iw);
  x.fillStyle = '#fff';
  x.textBaseline = 'middle';
  x.textAlign = 'left';
  x.fillText(o.t, a + iw + (img ? 18 : 22), b + h / 2 + 2);
  x.restore();
  return w;
}
// pasek do następnej rangi: { ile: 0–1, lewy, prawy, ikona }
async function pasek(x, a, b, w, { ile, lewy, prawy, ikona }, kolor) {
  x.save();
  const h = 34;
  zaokraglony(x, a, b, w, h, h / 2);
  x.fillStyle = 'rgba(16,7,0,.85)';
  x.fill();
  x.lineWidth = 2.5;
  x.strokeStyle = 'rgba(255,255,255,.16)';
  x.stroke();
  const g = x.createLinearGradient(a, 0, a + w, 0);
  g.addColorStop(0, mieszaj(kolor, '#7a2a00', 0.3));
  g.addColorStop(1, mieszaj(kolor, '#ffffff', 0.25));
  zaokraglony(x, a + 5, b + 5, Math.max(h - 10, (w - 10) * Math.min(1, ile)), h - 10, (h - 10) / 2);
  x.fillStyle = g;
  cien(x, przezroczysty(kolor, 0.8), 16, 0);
  x.fill();
  bezCienia(x);
  zaokraglony(x, a + 12, b + 8, Math.max(4, (w - 24) * Math.min(1, ile) - 6), 6, 3);
  x.fillStyle = 'rgba(255,255,255,.35)';
  x.fill();
  const img = await ikona;
  if (img) {
    x.beginPath();
    x.arc(a + w - 6, b + h / 2, 33, 0, Math.PI * 2);
    x.fillStyle = '#2a1303';
    x.fill();
    x.strokeStyle = przezroczysty(kolor, 0.9);
    x.stroke();
    x.drawImage(img, a + w - 28, b + h / 2 - 22, 44, 44);
  }
  x.font = czcionka(32);
  x.textBaseline = 'alphabetic';
  x.textAlign = 'left';
  x.fillStyle = KREM;
  x.fillText(lewy, a + 4, b + h + 44);
  if (prawy) {
    x.textAlign = 'right';
    x.fillStyle = mieszaj(kolor, '#ffffff', 0.35);
    x.fillText(prawy, a + w - 4, b + h + 44);
  }
  x.restore();
}

// ───────────── KARTY ─────────────
const W = 1000;
// karta osoby: { avatar, nick, kolor, ranga: { ikona, tekst }, pasek, gwiazdki, chipy: [{ ikona, tekst }], kafle: [{ ikona, wartosc, dopisek, opis }] }
async function rysujOsobe({ nick, kolor = ORANZ, ranga, pasek: p, gwiazdki: gw, chipy = [], kafle = [] }, [zdjecie]) {
  const k = hex(kolor);
  const H = kafle.length ? 630 : 430;
  const c = C.createCanvas(W, H);
  const x = c.getContext('2d');
  const [cx, cy, r] = [186, 214, 128];
  await tlo(x, W, H, k, cx, cy);
  await pomarancza(x, cx, cy, r, zdjecie, nick, k);
  const [a, szer] = [356, W - 356 - 48];
  const srodek = p || gw || chipy.length;
  let y = srodek ? 122 : 206;
  x.save();
  x.textAlign = 'left';
  x.textBaseline = 'alphabetic';
  const n = dopasuj(x, nick, szer, 66, NAGLOWEK, 34);
  cien(x);
  x.fillStyle = pionowo(x, y - 52, y + 6, '#ffffff', '#ffe2bd');
  x.fillText(n.t, a, y);
  x.restore();
  y += 26;
  if (ranga) {
    await plakietka(x, a, y, { ikona: ikonaRangi(ranga.ikona), tekst: ranga.tekst }, k, 56, szer);
    y += 56;
  }
  if (p) await pasek(x, a, y + 32, szer - 20, { ...p, ikona: p.ikona ? ikonaRangi(p.ikona) : null }, k);
  if (gw) {
    gwiazdki(x, a, y + 50, gw);
    y += 76;
  }
  if (chipy.length) {
    // z nazwami, dopóki mieszczą się w jednym rzędzie; inaczej same ikonki
    const zNazwami = chipy.length <= 3;
    let cX = a;
    for (const ch of chipy.slice(0, 10)) {
      const img = await ikonka(ch.ikona);
      if (zNazwami) {
        const zostalo = a + szer - cX;
        if (zostalo < 130) break;
        cX += (await plakietka(x, cX, y + 22, { ikona: Promise.resolve(img), tekst: ch.tekst }, k, 48, zostalo)) + 12;
      } else if (img) {
        x.drawImage(img, cX, y + 20, 56, 56);
        cX += 68;
      }
    }
  }
  // kafelek z kwotą jest szerszy od reszty
  const [m, odstep, dol] = [36, 16, 194];
  const waga = (kf) => (kf.dopisek ? 1.5 : 1);
  const jedna = (W - m * 2 - odstep * (kafle.length - 1)) / kafle.reduce((s, kf) => s + waga(kf), 0);
  let kx = m;
  for (const kf of kafle) {
    await kafel(x, kx, H - dol - 40, jedna * waga(kf), dol, kf, k);
    kx += jedna * waga(kf) + odstep;
  }
  return c.encode('jpeg', 92);
}

// konfetti po prawej stronie banera (za każdym razem tak samo rozsypane)
function sypnij(x, kolor) {
  let ziarno = 7;
  const los = () => (ziarno = (ziarno * 16807) % 2147483647) / 2147483647;
  const barwy = [hex(kolor), ORANZ, '#ffe27a', '#b4ff2d', '#ffffff'];
  for (let n = 0; n < 90; n += 1) {
    const [a, b, s] = [520 + los() * 940, 20 + los() * 440, 7 + los() * 11];
    if (a > 640 && a < 1320 && b > 110 && b < 380) continue; // pod napisem zostaje czysto
    x.save();
    x.translate(a, b);
    x.rotate(los() * Math.PI);
    x.globalAlpha = 0.55 + los() * 0.45;
    x.fillStyle = barwy[Math.floor(los() * barwy.length)];
    if (n % 3) x.fillRect(-s, -s * 0.32, s * 2, s * 0.64);
    else {
      x.beginPath();
      x.arc(0, 0, s * 0.45, 0, Math.PI * 2);
      x.fill();
    }
    x.restore();
  }
}
// baner osoby (1500×500 jak reszta banerów): { avatar, nick, kolor, gora, dol, ikona, konfetti }
async function rysujBaner({ nick, kolor = ORANZ, gora, dol, ikona, konfetti = false }, [zdjecie]) {
  const k = hex(kolor);
  const c = C.createCanvas(1500, 500);
  const x = c.getContext('2d');
  await tlo(x, 1500, 500, k, 312, 250);
  await pomarancza(x, 312, 262, 158, zdjecie, nick, k);
  const cx = 978;
  const img = ikona ? await ikonaRangi(ikona) : null;
  if (img) {
    x.save();
    x.globalAlpha = 0.16;
    x.drawImage(img, cx - 210, 40, 420, 420);
    x.restore();
  }
  if (konfetti) sypnij(x, k);
  napis3d(x, gora, cx, 224, 800, 118, '#ffffff', '#ffe2bd');
  napis3d(x, dol, cx, 352, 800, 104, mieszaj(k, '#ffffff', 0.3), mieszaj(k, '#ff7a00', k === ORANZ ? 1 : 0.25), mieszaj(k, '#3a1500', 0.65));
  return c.encode('jpeg', 92);
}

// topka: podium z trzema pomarańczami, dalej lista; ja = wyróżniony wiersz { avatar, nick, kwota, dopisek, ja, nr }
const PODIUM = { 1: { cx: 500, r: 108, h: 212, kolor: '#ffb31f' }, 2: { cx: 186, r: 84, h: 150, kolor: '#cfd8e3' }, 3: { cx: 814, r: 84, h: 122, kolor: '#e08a4a' } };
async function rysujTopke(osoby, zdjecia) {
  const reszta = osoby.slice(3);
  const [dolPodium, wiersz] = [640, 84];
  const H = dolPodium + (reszta.length ? 26 + reszta.length * wiersz : 0) + 34;
  const c = C.createCanvas(W, H);
  const x = c.getContext('2d');
  await tlo(x, W, H, ORANZ, 500, 260);
  for (const nr of [2, 3, 1]) {
    const o = osoby[nr - 1];
    if (!o) continue;
    const { cx, r, h, kolor } = PODIUM[nr];
    const [w, gora] = [nr === 1 ? 326 : 300, dolPodium - h];
    x.save();
    cien(x, 'rgba(0,0,0,.6)', 26, 8);
    zaokraglony(x, cx - w / 2, gora, w, h, [28, 28, 12, 12]);
    x.fillStyle = pionowo(x, gora, dolPodium, mieszaj(kolor, '#2a1303', 0.45), '#1d0c01');
    x.fill();
    bezCienia(x);
    x.lineWidth = 3;
    x.strokeStyle = pionowo(x, gora, dolPodium, kolor, przezroczysty(kolor, 0.1));
    x.stroke();
    x.textAlign = 'center';
    x.textBaseline = 'alphabetic';
    x.fillStyle = '#fff';
    const n = dopasuj(x, o.nick, w - 28, nr === 1 ? 38 : 33, NAGLOWEK, 20);
    cien(x);
    x.fillText(n.t, cx, gora + 58);
    x.fillStyle = mieszaj(kolor, '#ffffff', 0.25);
    dopasuj(x, o.kwota, w - 28, nr === 1 ? 38 : 33, TEKST);
    x.fillText(o.kwota, cx, gora + (nr === 1 ? 106 : 100));
    if (nr === 1) {
      x.font = czcionka(30);
      x.fillStyle = 'rgba(255,243,224,.7)';
      x.fillText(o.dopisek, cx, gora + 150);
    }
    x.restore();
    const cy = gora - r - 26;
    await pomarancza(x, cx, cy, r, zdjecia[nr - 1], o.nick, kolor);
    // numerek na dole owocu
    x.save();
    x.beginPath();
    x.arc(cx, cy + r - 2, r * 0.3, 0, Math.PI * 2);
    cien(x);
    x.fillStyle = pionowo(x, cy + r * 0.7, cy + r * 1.3, mieszaj(kolor, '#ffffff', 0.35), kolor);
    x.fill();
    bezCienia(x);
    x.lineWidth = 5;
    x.strokeStyle = '#2a1303';
    x.stroke();
    x.fillStyle = '#2a1303';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.font = czcionka(Math.round(r * 0.36), NAGLOWEK);
    x.fillText(String(nr), cx, cy + r);
    x.restore();
  }
  const korona = osoby[0] && (await ikonaRangi('owner'));
  if (korona) x.drawImage(korona, 500 - 50, dolPodium - PODIUM[1].h - PODIUM[1].r * 2 - 26 - 82, 100, 100);
  for (const [i, o] of reszta.entries()) {
    const b = dolPodium + 26 + i * wiersz;
    x.save();
    zaokraglony(x, 36, b, W - 72, wiersz - 12, 22);
    x.fillStyle = o.ja ? przezroczysty(ORANZ, 0.34) : 'rgba(24,11,2,.8)';
    x.fill();
    x.lineWidth = 2.5;
    x.strokeStyle = o.ja ? ORANZ : 'rgba(255,154,31,.22)';
    x.stroke();
    const sr = b + (wiersz - 12) / 2;
    x.textBaseline = 'middle';
    x.textAlign = 'center';
    x.fillStyle = ORANZ;
    dopasuj(x, String(o.nr), 72, 34, NAGLOWEK, 18);
    x.fillText(String(o.nr), 82, sr + 2);
    x.save();
    x.beginPath();
    x.arc(156, sr, 28, 0, Math.PI * 2);
    x.fillStyle = '#ff8a14';
    x.fill();
    x.clip();
    const z = zdjecia[i + 3];
    if (z) x.drawImage(z, 128, sr - 28, 56, 56);
    else {
      x.fillStyle = '#fff';
      x.font = czcionka(28, NAGLOWEK);
      x.fillText([...o.nick][0].toUpperCase(), 156, sr + 2);
    }
    x.restore();
    x.textAlign = 'right';
    x.font = czcionka(34, NAGLOWEK);
    x.fillStyle = '#fff';
    x.fillText(o.kwota, W - 58, sr + 2);
    const kw = x.measureText(o.kwota).width;
    x.font = czcionka(28);
    x.fillStyle = 'rgba(255,243,224,.62)';
    x.fillText(o.dopisek, W - 58 - kw - 20, sr + 2);
    const dw = x.measureText(o.dopisek).width;
    x.textAlign = 'left';
    x.fillStyle = KREM;
    const n = dopasuj(x, o.nick, W - 58 - kw - 20 - dw - 24 - 202, 36, TEKST, 22);
    x.fillText(n.t, 202, sr + 2);
    x.restore();
  }
  return c.encode('jpeg', 92);
}

// ───────────── KOLEJKA ─────────────
// rysuje po jednej karcie naraz (słaby hosting nie dostanie zadyszki); przy natłoku i przy błędzie → null, czyli zwykły tekst
let ostatnia = Promise.resolve();
let czeka = 0;
const MAX = 8;
const rysuj = (fn, adresy) => async (dane) => {
  if (config.cards === false || czeka >= MAX || !biblioteka()) return null;
  czeka += 1;
  try {
    const zdjecia = await Promise.all(adresy(dane).map(avatar)); // poza kolejką, żeby wolny internet nikogo nie blokował
    const moja = ostatnia.then(() => fn(dane, zdjecia));
    ostatnia = moja.catch(() => {});
    return await moja;
  } catch (err) {
    console.error('⚠️ Karta graficzna:', err.message);
    return null;
  } finally {
    czeka -= 1;
  }
};
const jeden = (d) => [d.avatar];

// osoba z Discorda (GuildMember albo User) → { nick, avatar } na kartę; dopisek z limitem („[LIMIT 100]”) znika
function wizytowka(kto) {
  if (!kto) return { nick: czytelny(), avatar: null };
  const user = kto.user || kto;
  return { nick: czytelny(String(kto.displayName || '').replace(/\s*\[[^\]]*\]\s*$/, ''), user.globalName, user.username), avatar: kto.displayAvatarURL({ extension: 'png', size: 256, forceStatic: true }) };
}
// po samym ID, także kogoś, kogo nie ma już na serwerze
const poId = async (guild, id) => wizytowka((await guild.members.fetch(id).catch(() => null)) || (await guild.client.users.fetch(id).catch(() => null)));

module.exports = { osoba: rysuj(rysujOsobe, jeden), baner: rysuj(rysujBaner, jeden), topka: rysuj(rysujTopke, (lista) => lista.map((o) => o.avatar)), wizytowka, poId, czytelny };
