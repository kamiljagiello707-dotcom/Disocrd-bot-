// 💠 MixCode︲generator banerów 1200×360 (npm run banners)
// Ciemne tło, fale fioletowe z lewej i turkusowe z prawej (jak dwie połówki logo), siatka „kodu”, znaczki </> i { },
// logo z lewej, duży napis z gradientem i plakietka marki. Kolory bierze z config.js → bannerStyle.
// Wymaga @napi-rs/canvas (npm install). Teksty i nazwy plików bierze z config.js → banners / bannerTitles.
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

const ST = config.bannerStyle;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');
const LEWY = rgb(ST.lewy);
const PRAWY = rgb(ST.prawy);

// powtarzalne „losowe” liczby – baner wygląda tak samo przy każdym generowaniu
function losowe(seed) {
  let s = seed;
  return () => (s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296;
}

function tlo(ctx, seed) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, ST.tlo[0]);
  g.addColorStop(0.55, ST.tlo[1]);
  g.addColorStop(1, ST.tlo[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // siatka jak w edytorze kodu
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    ctx.beginPath();
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    ctx.beginPath();
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(W, y + 0.5);
    ctx.stroke();
  }
  // poświaty: fiolet za logo, turkus z prawej
  const poswiata = (x, y, r, kolor, a) => {
    const rg = ctx.createRadialGradient(x, y, 10, x, y, r);
    rg.addColorStop(0, `rgba(${kolor},${a})`);
    rg.addColorStop(1, `rgba(${kolor},0)`);
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, W, H);
  };
  poswiata(230, 180, 280, LEWY, 0.42);
  poswiata(1060, 120, 300, PRAWY, 0.22);
  // fale po bokach – lewa fioletowa, prawa turkusowa
  const fala = (x0, kier, kolor, alfa, przes) => {
    ctx.beginPath();
    ctx.moveTo(x0, 0);
    for (let y = 0; y <= H; y += 10) ctx.lineTo(x0 + kier * (55 + przes + 30 * Math.sin(y / 46 + przes)), y);
    ctx.lineTo(x0, H);
    ctx.closePath();
    const fg = ctx.createLinearGradient(x0, 0, x0 + kier * 150, 0);
    fg.addColorStop(0, `rgba(${kolor},${alfa})`);
    fg.addColorStop(1, `rgba(${kolor},0)`);
    ctx.fillStyle = fg;
    ctx.fill();
  };
  for (const [a, p] of [[0.5, 0], [0.3, 30], [0.16, 60]]) {
    fala(0, 1, LEWY, a, p);
    fala(W, -1, PRAWY, a, p);
  }
  // linie fal na dole – przechodzą z fioletu w turkus
  for (let k = 0; k < 4; k++) {
    const lg = ctx.createLinearGradient(0, 0, W, 0);
    lg.addColorStop(0, `rgba(${LEWY},0.32)`);
    lg.addColorStop(1, `rgba(${PRAWY},0.32)`);
    ctx.strokeStyle = lg;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 8) ctx.lineTo(x, 306 + k * 13 + 10 * Math.sin(x / 75 + k));
    ctx.stroke();
  }
  // drobne kropki
  const rnd = losowe(seed);
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 40; i++) {
    ctx.globalAlpha = 0.2 + rnd() * 0.45;
    ctx.beginPath();
    ctx.arc(rnd() * W, rnd() * H, 1 + rnd() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// romb z logo (biały środek „miX”)
function romb(ctx, x, y, r, a = 0.85) {
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.lineTo(x + r * 0.62, y);
  ctx.lineTo(x, y + r);
  ctx.lineTo(x - r * 0.62, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
// znaczki kodu: </>  { }
function znak(ctx, tekst, x, y, size, kolor, kat) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(kat);
  ctx.font = `${size}px Russo`;
  ctx.fillStyle = `rgba(${kolor},0.55)`;
  ctx.fillText(tekst, 0, 0);
  ctx.restore();
}

async function baner(tytul, plik, seed) {
  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');
  tlo(ctx, seed);
  znak(ctx, '</>', 1068, 82, 40, PRAWY, 0.12);
  znak(ctx, '{ }', 1000, 318, 30, LEWY, -0.1);
  znak(ctx, '</>', 470, 64, 26, LEWY, -0.08);
  romb(ctx, 1150, 210, 14, 0.7);
  romb(ctx, 455, 300, 9, 0.55);
  // logo
  const logo = await loadImage(path.join(__dirname, 'logo.png'));
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 26;
  ctx.drawImage(logo, 60, 15, 330, 330);
  ctx.shadowBlur = 0;
  // tytuł kursywą, dopasowany do szerokości
  let size = 112;
  ctx.font = `${size}px Russo`;
  while (ctx.measureText(tytul).width > 680 && size > 50) {
    size -= 4;
    ctx.font = `${size}px Russo`;
  }
  ctx.save();
  ctx.transform(1, 0, -0.16, 1, 0, 0);
  const tx = 480;
  const ty = 188 + size * 0.15;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillText(tytul, tx + 6, ty + 6);
  const szer = ctx.measureText(tytul).width;
  const tg = ctx.createLinearGradient(tx, ty - size, tx + szer, ty);
  tg.addColorStop(0, ST.tytul[0]);
  tg.addColorStop(0.45, ST.tytul[1]);
  tg.addColorStop(1, ST.tytul[2]);
  ctx.fillStyle = tg;
  ctx.fillText(tytul, tx, ty);
  ctx.restore();
  // plakietka marki
  const marka = `${config.name.toUpperCase()}™`;
  ctx.font = '24px Russo';
  const bw = ctx.measureText(marka).width + 90;
  const bx = 452;
  const by = ty + 26;
  const pg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  pg.addColorStop(0, `rgba(${LEWY},0.22)`);
  pg.addColorStop(1, `rgba(${PRAWY},0.16)`);
  ctx.fillStyle = pg;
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
  let i = 0;
  for (const [klucz, tytul] of Object.entries(config.bannerTitles)) {
    const plik = config.banners[klucz];
    if (!plik || /^https?:\/\//.test(plik)) continue; // własny URL – nie nadpisujemy
    await baner(tytul, plik.replace(/^assets\//, ''), (i += 7));
  }
})();
