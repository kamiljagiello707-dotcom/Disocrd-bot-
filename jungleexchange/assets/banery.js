// 🌿 JungleExchange ˈ generator banerów 1200×360 (npm run banners)
// Ciemne tło, fale w kolorze marki po bokach, liście z dżungli, logo z lewej, duży napis kursywą i plakietka marki.
// Kolory i ozdoby bierze z config.js → bannerStyle.
// Wymaga @napi-rs/canvas (npm install). Teksty i nazwy plików bierze z config.js → banners.
const fs = require('fs');
const path = require('path');

let canvas;
try {
  canvas = require('@napi-rs/canvas');
} catch {
  console.error('❌ Brak @napi-rs/canvas – wpisz „npm install” i spróbuj jeszcze raz (banery są też gotowe w assets/).');
  process.exit(1);
}
const { createCanvas, loadImage, GlobalFonts } = canvas;
const config = require('../src/config.js');

const W = 1200;
const H = 360;
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts', 'RussoOne-Regular.ttf'), 'Russo');
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts', 'Anton-Regular.ttf'), 'Anton');

const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;
const KOLOR = hex(config.color);
const ST = config.bannerStyle;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');
const FALA = rgb(KOLOR);

// powtarzalne „losowe” liczby, żeby każdy baner wyglądał tak samo przy każdym generowaniu
function losowe(seed) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function tlo(ctx, seed) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, ST.tlo[0]);
  g.addColorStop(1, ST.tlo[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // poświata za logo
  const r = ctx.createRadialGradient(250, 180, 10, 250, 180, 260);
  r.addColorStop(0, `rgba(${FALA},0.35)`);
  r.addColorStop(1, `rgba(${FALA},0)`);
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
  // fale po bokach (kilka warstw)
  const fala = (x0, kier, alfa, przes) => {
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    for (let y = 0; y <= H; y += 10) ctx.lineTo(x0 + kier * (60 + przes + 34 * Math.sin(y / 46 + przes)), y);
    ctx.lineTo(x0, H);
    ctx.closePath();
    const fg = ctx.createLinearGradient(x0, 0, x0 + kier * 160, 0);
    fg.addColorStop(0, `rgba(${FALA},${alfa})`);
    fg.addColorStop(1, `rgba(${FALA},0)`);
    ctx.fillStyle = fg;
    ctx.fill();
  };
  for (const [a, p] of [[0.55, 0], [0.35, 30], [0.2, 60]]) {
    fala(0, 1, a, p);
    fala(W, -1, a, p);
  }
  // linie fal
  ctx.strokeStyle = `rgba(${rgb(ST.jasny)},0.18)`;
  ctx.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, 300 + k * 14 + 12 * Math.sin(x / 70 + k));
    ctx.stroke();
  }
  // drobne kropki (śnieg / gwiazdy)
  const rnd = losowe(seed);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    const s = 1 + rnd() * 2.6;
    ctx.globalAlpha = 0.25 + rnd() * 0.5;
    ctx.beginPath();
    ctx.arc(x, y, s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function gwiazdka(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0);
  ctx.quadraticCurveTo(r * 0.12, r * 0.12, 0, r);
  ctx.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0);
  ctx.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r);
  ctx.fill();
  ctx.restore();
}
const ozdoba = (ctx, x, y, r, kat = 0) => (ST.ozdoby === 'snieg' ? sniezynka(ctx, x, y, r) : ST.ozdoby === 'liscie' ? lisc(ctx, x, y, r, kat) : gwiazdka(ctx, x, y, r));

// liść z dżungli (jak w logo) – kształt z żyłką, lekko przezroczysty
function lisc(ctx, x, y, r, kat) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(kat);
  const g = ctx.createLinearGradient(0, -r, 0, r);
  g.addColorStop(0, ST.jasny);
  g.addColorStop(1, `rgba(${FALA},0.9)`);
  ctx.fillStyle = g;
  ctx.globalAlpha = 0.85;
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.bezierCurveTo(r * 0.62, -r * 0.8, r * 0.8, -r * 0.13, r * 0.64, r * 0.36);
  ctx.bezierCurveTo(r * 0.5, r * 0.78, r * 0.17, r * 0.97, 0, r * 1.07);
  ctx.bezierCurveTo(-r * 0.17, r * 0.97, -r * 0.5, r * 0.78, -r * 0.64, r * 0.36);
  ctx.bezierCurveTo(-r * 0.8, -r * 0.13, -r * 0.62, -r * 0.8, 0, -r);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = ST.tlo[0];
  ctx.lineWidth = Math.max(1.5, r * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, -r * 0.8);
  ctx.lineTo(0, r * 1.0);
  for (const k of [-0.45, -0.1, 0.25]) {
    ctx.moveTo(0, r * k);
    ctx.lineTo(r * 0.5, r * (k - 0.2));
    ctx.moveTo(0, r * k);
    ctx.lineTo(-r * 0.5, r * (k - 0.2));
  }
  ctx.stroke();
  ctx.restore();
}

function sniezynka(ctx, x, y, r) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.moveTo(0, -r * 0.6);
    ctx.lineTo(-r * 0.22, -r * 0.8);
    ctx.moveTo(0, -r * 0.6);
    ctx.lineTo(r * 0.22, -r * 0.8);
    ctx.stroke();
  }
  ctx.restore();
}

async function baner(tytul, plik, seed) {
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  tlo(ctx, seed);
  ozdoba(ctx, 1110, 64, 26, 0.6);
  ozdoba(ctx, 1040, 300, 16, -0.5);
  ozdoba(ctx, 470, 50, 14, 0.3);
  // logo
  const logo = await loadImage(path.join(__dirname, 'logo.png'));
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 24;
  ctx.drawImage(logo, 70, 20, 320, 320);
  ctx.shadowBlur = 0;
  // tytuł kursywą (pochylenie), dopasowany do szerokości
  let size = 112;
  ctx.font = `${size}px Russo`;
  while (ctx.measureText(tytul).width > 700 && size > 50) {
    size -= 4;
    ctx.font = `${size}px Russo`;
  }
  ctx.save();
  ctx.transform(1, 0, -0.18, 1, 0, 0);
  const tx = 470;
  const ty = 190 + size * 0.15;
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillText(tytul, tx + 6, ty + 6);
  const tg = ctx.createLinearGradient(0, ty - size, 0, ty);
  tg.addColorStop(0, ST.tytul[0]);
  tg.addColorStop(0.5, ST.tytul[1]);
  tg.addColorStop(1, ST.tytul[2]);
  ctx.fillStyle = tg;
  ctx.fillText(tytul, tx, ty);
  ctx.restore();
  // plakietka marki
  const marka = config.name.toUpperCase();
  ctx.font = '24px Russo';
  const bw = ctx.measureText(marka).width + 90;
  const bx = 440;
  const by = ty + 26;
  ctx.fillStyle = `rgba(${FALA},0.14)`;
  ctx.strokeStyle = `rgba(${rgb(ST.jasny)},0.7)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, bw, 46, 23);
  ctx.fill();
  ctx.stroke();
  ctx.drawImage(logo, bx + 10, by + 5, 36, 36);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(marka, bx + 56, by + 32);
  fs.writeFileSync(path.join(__dirname, plik), c.toBuffer('image/png'));
  console.log(`✅ ${plik}`);
}

(async () => {
  const lista = config.bannerTitles;
  let i = 0;
  for (const [klucz, tytul] of Object.entries(lista)) {
    const plik = config.banners[klucz];
    if (!plik || /^https?:\/\//.test(plik)) continue; // własny URL – nie nadpisujemy
    await baner(tytul, plik.replace(/^assets\//, ''), (i += 7));
  }
})();
