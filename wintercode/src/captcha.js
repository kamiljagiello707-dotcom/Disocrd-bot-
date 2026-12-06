// ❄️ WinterCode︲obrazek captcha do weryfikacji (zimowy: granatowe tło, śnieżki, krzywe linie, przekręcone litery)
// Działa na @napi-rs/canvas – jak go brak, weryfikacja pokazuje kod tekstem (bot się nie wywali).
const path = require('path');

let canvas = null;
try {
  canvas = require('@napi-rs/canvas');
  canvas.GlobalFonts.registerFromPath(path.join(__dirname, '..', 'assets', 'fonts', 'LuckiestGuy.ttf'), 'WinterCaptcha');
} catch {
  canvas = null;
}

const ZNAKI = 'ABCDEFGHJKLMNPRSTUVWXYZ23456789'; // bez 0/O, 1/I – żeby nikt się nie mylił
const losujKod = (n = 5) => Array.from({ length: n }, () => ZNAKI[Math.floor(Math.random() * ZNAKI.length)]).join('');
const los = (a, b) => a + Math.random() * (b - a);

function rysuj(kod) {
  if (!canvas) return null;
  const W = 420;
  const H = 150;
  const c = canvas.createCanvas(W, H);
  const x = c.getContext('2d');
  const tlo = x.createLinearGradient(0, 0, W, H);
  tlo.addColorStop(0, '#0a1a33');
  tlo.addColorStop(1, '#123a6b');
  x.fillStyle = tlo;
  x.fillRect(0, 0, W, H);
  // zorza
  const zorza = x.createLinearGradient(0, 0, W, 0);
  zorza.addColorStop(0, 'rgba(56,189,148,0)');
  zorza.addColorStop(0.5, 'rgba(56,189,148,0.25)');
  zorza.addColorStop(1, 'rgba(139,92,246,0.2)');
  x.fillStyle = zorza;
  x.beginPath();
  x.moveTo(0, 40);
  x.bezierCurveTo(W * 0.3, 0, W * 0.6, 70, W, 20);
  x.lineTo(W, 55);
  x.bezierCurveTo(W * 0.6, 100, W * 0.3, 30, 0, 75);
  x.fill();
  // śnieżki
  for (let i = 0; i < 70; i++) {
    x.fillStyle = `rgba(230,247,255,${los(0.25, 0.8)})`;
    x.beginPath();
    x.arc(los(0, W), los(0, H), los(0.8, 2.6), 0, Math.PI * 2);
    x.fill();
  }
  // linie-zakłócacze pod literami
  for (let i = 0; i < 4; i++) {
    x.strokeStyle = `rgba(108,196,255,${los(0.35, 0.6)})`;
    x.lineWidth = los(1.5, 3);
    x.beginPath();
    x.moveTo(0, los(20, H - 20));
    x.bezierCurveTo(W * 0.3, los(0, H), W * 0.6, los(0, H), W, los(20, H - 20));
    x.stroke();
  }
  // litery
  const krok = (W - 60) / kod.length;
  [...kod].forEach((ch, i) => {
    x.save();
    x.translate(30 + krok * i + krok / 2 + los(-6, 6), H / 2 + 22 + los(-10, 10));
    x.rotate(los(-0.35, 0.35));
    x.font = `${Math.round(los(58, 70))}px WinterCaptcha`;
    x.textAlign = 'center';
    x.lineJoin = 'round';
    x.lineWidth = 9;
    x.strokeStyle = '#ffffff';
    x.strokeText(ch, 0, 0);
    x.lineWidth = 5;
    x.strokeStyle = '#0a1a33';
    x.strokeText(ch, 0, 0);
    const g = x.createLinearGradient(0, -50, 0, 0);
    g.addColorStop(0, '#e6f7ff');
    g.addColorStop(1, '#7cc4f5');
    x.fillStyle = g;
    x.fillText(ch, 0, 0);
    x.restore();
  });
  // linia przez litery
  x.strokeStyle = 'rgba(10,26,51,0.7)';
  x.lineWidth = 3;
  x.beginPath();
  x.moveTo(10, los(60, 100));
  x.bezierCurveTo(W * 0.35, los(30, 120), W * 0.65, los(30, 120), W - 10, los(60, 100));
  x.stroke();
  return c.toBuffer('image/png');
}

module.exports = { losujKod, rysuj, dziala: () => Boolean(canvas) };
