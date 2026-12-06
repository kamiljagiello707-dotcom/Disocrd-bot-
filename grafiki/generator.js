// Leaf Code – generator grafik (SVG/HTML -> PNG przez Playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const F = (p) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'node_modules/@fontsource', p)).toString('base64');
const FONTS = `
@font-face{font-family:Lucky;src:url(${F('luckiest-guy/files/luckiest-guy-latin-400-normal.woff2')})}
@font-face{font-family:Lucky;src:url(${F('luckiest-guy/files/luckiest-guy-latin-ext-400-normal.woff2')});unicode-range:U+0100-024F}
@font-face{font-family:Fred;font-weight:600;src:url(${F('fredoka/files/fredoka-latin-600-normal.woff2')})}
@font-face{font-family:Fred;font-weight:600;src:url(${F('fredoka/files/fredoka-latin-ext-600-normal.woff2')});unicode-range:U+0100-024F}
@font-face{font-family:Fred;font-weight:700;src:url(${F('fredoka/files/fredoka-latin-700-normal.woff2')})}
@font-face{font-family:Fred;font-weight:700;src:url(${F('fredoka/files/fredoka-latin-ext-700-normal.woff2')});unicode-range:U+0100-024F}`;

// ---------- paleta ----------
const C = { ink: '#2b1407', dark: '#3d1d0b', brown: '#6b3413', rust: '#b04a14', orange: '#ee7a1c', amber: '#ffa83a', gold: '#ffc867', cream: '#fff1dc' };

// ---------- RNG ----------
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// ---------- liść klonu (rysowany) ----------
function leafPath(jit = 0, seed = 7) {
  const r = rng(seed); const J = () => (r() - 0.5) * 2 * jit;
  const P = (a, rad) => { const t = (a * Math.PI) / 180; return [Math.cos(t) * rad + J(), Math.sin(t) * rad + J()]; };
  const lobes = [[158, 70], [213, 94], [270, 104], [327, 94], [382, 70]];
  const valleys = [[185.5, 34], [241.5, 44], [298.5, 44], [354.5, 34]];
  const pts = [P(102, 13)];
  lobes.forEach(([a, L], i) => {
    pts.push(P(a - 29, 0.52 * L), P(a - 21, 0.84 * L), P(a - 10, 0.66 * L), P(a, L), P(a + 10, 0.66 * L), P(a + 21, 0.84 * L), P(a + 29, 0.52 * L));
    if (valleys[i]) pts.push(P(...valleys[i]));
  });
  pts.push(P(438, 13));
  return { d: 'M' + pts.map((p) => p.map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z', tips: lobes.map(([a, L]) => P(a, L * 0.78)) };
}

let uid = 0;
// pełny "naklejkowy" liść; cx,cy = środek, s = skala (1 => ~200px), rot
function bigLeaf({ cx, cy, s = 1, rot = 0, badge = true, outline = true }) {
  const id = 'L' + uid++;
  const { d, tips } = leafPath(1.6, 11);
  const veins = tips.map(([x, y]) => `<path d="M0 6 Q${(x * 0.5 + y * 0.08).toFixed(1)} ${(y * 0.5 - x * 0.08).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}"/>`).join('');
  return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s}) translate(0 22)">
  <defs>
    <linearGradient id="${id}g" x1="-40" y1="-105" x2="30" y2="35" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${C.gold}"/><stop offset=".45" stop-color="${C.orange}"/><stop offset="1" stop-color="${C.rust}"/></linearGradient>
    <clipPath id="${id}c"><path d="${d}"/></clipPath>
  </defs>
  ${outline ? `<path d="${d}" fill="#fff" stroke="#fff" stroke-width="22" stroke-linejoin="round" filter="url(#shadow)"/>
  <path d="M2 4 Q6 35 -8 64" fill="none" stroke="#fff" stroke-width="26" stroke-linecap="round"/>` : ''}
  <path d="M2 4 Q6 35 -8 64" fill="none" stroke="${C.ink}" stroke-width="15" stroke-linecap="round"/>
  <path d="M2 4 Q6 35 -8 64" fill="none" stroke="${C.brown}" stroke-width="6" stroke-linecap="round"/>
  <path d="${d}" fill="url(#${id}g)"/>
  <g clip-path="url(#${id}c)">
    <path d="M0 8 L2 -120 L140 -120 L140 60 Z" fill="${C.rust}" opacity=".28"/>
    <path d="M-70 -30 Q-50 -80 -8 -96 Q-30 -66 -56 -22 Z" fill="#fff" opacity=".3"/>
    <circle cx="-30" cy="-72" r="6" fill="#fff" opacity=".7"/><circle cx="-52" cy="-44" r="3.5" fill="#fff" opacity=".6"/>
  </g>
  <g fill="none" stroke="${C.dark}" stroke-width="4.5" stroke-linecap="round" opacity=".75">${veins}</g>
  <path d="${d}" fill="none" stroke="${C.ink}" stroke-width="7" stroke-linejoin="round"/>
  ${badge ? codeBadge(62, 34, 0.95) : ''}
</g>`;
}
function codeBadge(x, y, s) {
  return `<g transform="translate(${x} ${y}) scale(${s}) rotate(-8)">
    <rect x="-40" y="-24" width="80" height="48" rx="16" fill="#fff"/>
    <rect x="-34" y="-18" width="68" height="36" rx="11" fill="${C.ink}"/>
    <path d="M-15 -8 L-24 0 L-15 8 M15 -8 L24 0 L15 8 M5 -11 L-5 11" fill="none" stroke="${C.gold}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

// ---------- tło jesienne ----------
function background(w, h, seed = 1, { round = 0 } = {}) {
  const r = rng(seed);
  const { d } = leafPath(0, 3);
  const cols = [C.orange, C.amber, C.rust, '#d8601a', '#8a3a12', C.gold];
  let layers = '';
  const leaf = (blur, n, smin, smax, op) => {
    let g = `<g filter="url(#b${blur})" opacity="${op}">`;
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h, s = smin + r() * (smax - smin), rot = r() * 360, c = cols[Math.floor(r() * cols.length)];
      g += `<g transform="translate(${x.toFixed(0)} ${y.toFixed(0)}) rotate(${rot.toFixed(0)}) scale(${s.toFixed(2)})"><path d="${d}" fill="${c}"/><path d="M0 0 L0 -70 M0 0 L-60 -45 M0 0 L60 -45" stroke="#00000040" stroke-width="5" fill="none"/></g>`;
    }
    return g + '</g>';
  };
  const area = (w * h) / (1200 * 400);
  layers += leaf(12, Math.round(10 * area), 0.9, 1.6, 0.55);
  layers += leaf(5, Math.round(16 * area), 0.45, 0.8, 0.6);
  layers += leaf(1, Math.round(12 * area), 0.16, 0.32, 0.9);
  let streaks = '';
  for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h, l = 120 + r() * 260, a = -30 + r() * 60; streaks += `<line x1="${x}" y1="${y}" x2="${x + Math.cos(a) * l}" y2="${y + Math.sin(a) * l}" stroke="${C.gold}" stroke-width="1.6" opacity=".35"/>`; }
  let dots = '';
  for (let i = 0; i < Math.round(70 * area); i++) dots += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${(0.8 + r() * 3).toFixed(1)}" fill="#fff4e0" opacity="${(0.3 + r() * 0.6).toFixed(2)}"/>`;
  return `<defs>
    <radialGradient id="bgg" cx=".55" cy=".45" r=".8"><stop offset="0" stop-color="#b8601f"/><stop offset=".55" stop-color="#7a3712"/><stop offset="1" stop-color="#2e1406"/></radialGradient>
    <radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#140700" stop-opacity=".65"/></radialGradient>
    <pattern id="half" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="3.5" cy="3.5" r="1.3" fill="#1a0a02"/></pattern>
    <filter id="b12" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="12"/></filter>
    <filter id="b5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
    <filter id="b1"><feGaussianBlur stdDeviation=".6"/></filter>
    <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#1a0800" flood-opacity=".55"/></filter>
    <clipPath id="frame"><rect width="${w}" height="${h}" rx="${round}"/></clipPath>
  </defs>
  <g clip-path="url(#frame)">
    <rect width="${w}" height="${h}" fill="url(#bgg)"/>
    ${layers}
    <rect width="${w}" height="${h}" fill="url(#half)" opacity=".18"/>
    ${streaks}${dots}
    <rect width="${w}" height="${h}" fill="url(#vig)"/>
  </g>`;
}

// ---------- ikony ----------
const ICON = {
  welcome: `<path d="M-46 -34 Q-46 -50 -30 -50 H34 Q50 -50 50 -34 V12 Q50 28 34 28 H-6 L-30 48 L-26 28 H-30 Q-46 28 -46 12 Z"/>
    <text x="2" y="1" font-family="Lucky" font-size="34" text-anchor="middle" dominant-baseline="middle" fill="${C.ink}" stroke="none">HEJ!</text>`,
  price: `<path d="M-48 -16 L-16 -48 H40 Q48 -48 48 -40 V16 L16 48 Q10 54 4 48 L-48 -4 Q-54 -10 -48 -16 Z" transform="rotate(90)"/>
    <circle cx="26" cy="-26" r="8" fill="#fff"/>
    <text x="-6" y="10" font-family="Lucky" font-size="34" text-anchor="middle" dominant-baseline="middle" fill="${C.ink}" stroke="none">zł</text>`,
  verify: `<path d="M0 -52 L42 -36 V0 Q42 34 0 54 Q-42 34 -42 0 V-36 Z"/>
    <path d="M-18 0 L-4 14 L22 -14" fill="none" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>`,
  ticket: `<path d="M-52 -30 H52 V-12 A12 12 0 0 0 52 12 V30 H-52 V12 A12 12 0 0 0 -52 -12 Z" transform="rotate(-12)"/>
    <g transform="rotate(-12)" stroke-width="5" stroke-linecap="round"><path d="M-22 -30 V30" stroke-dasharray="7 8"/><path d="M-6 -10 H34 M-6 8 H22" /></g>`,
  legit: `<path d="${(() => { let p = ''; for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, rr = i % 2 ? 42 : 52; p += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr).toFixed(1); } return p + 'Z'; })()}"/>
    <circle r="30" fill="${C.gold}"/>
    <path d="M-14 0 L-3 11 L16 -10" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  review: `<path d="${(() => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? 24 : 56; p += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr + 4).toFixed(1); } return p + 'Z'; })()}"/>
    <circle cx="-12" cy="-6" r="5" fill="#fff" stroke="none" opacity=".8"/>`,
};
function icon(kind, x, y, s = 1, rot = 0) {
  const body = ICON[kind];
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">
    <g stroke="#fff" stroke-width="22" stroke-linejoin="round" fill="#fff" filter="url(#shadow)">${body.replace(/fill="[^"]*"/g, 'fill="#fff"').replace(/<text[\s\S]*?<\/text>/g, '')}</g>
    <g stroke="${C.ink}" stroke-width="7" stroke-linejoin="round" fill="${C.amber}">${body}</g>
  </g>`;
}

// ---------- tekst naklejkowy (HTML) ----------
function sticker(text, { size, fill = C.cream, stroke = C.ink, outer = '#fff', sw = 0.16, font = 'Lucky', ls = '0.02em' }) {
  const base = `font-family:${font};font-size:${size}px;letter-spacing:${ls};line-height:1;white-space:nowrap;`;
  return `<span class="st" style="${base}">
    <span style="position:absolute;inset:0;-webkit-text-stroke:${size * sw * 2.2}px ${outer};color:${outer};text-shadow:0 ${size * 0.08}px ${size * 0.1}px #1a080099">${text}</span>
    <span style="position:absolute;inset:0;-webkit-text-stroke:${size * sw}px ${stroke};color:${stroke}">${text}</span>
    <span style="position:relative;color:${fill};background:linear-gradient(180deg,${fill} 55%,${fill === C.cream ? '#ffd9a8' : C.rust});-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent">${text}</span>
  </span>`;
}

function page(w, h, svg, html = '', transparent = true) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
  html,body{margin:0;background:${transparent ? 'transparent' : '#000'}}
  #c{position:relative;width:${w}px;height:${h}px;overflow:hidden}
  svg{position:absolute;inset:0}
  .st{position:relative;display:inline-block}
  .pill{font-family:Fred;font-weight:700;color:${C.cream};background:${C.ink}d9;border:3px solid ${C.amber};border-radius:999px;padding:8px 22px;display:inline-block;letter-spacing:.04em;box-shadow:0 6px 14px #1a080080}
  </style></head><body><div id="c"><svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>${html}</div>
  <script>
  // dopasuj szerokość tytułów
  document.fonts.ready.then(()=>{document.querySelectorAll('[data-fit]').forEach(el=>{const max=+el.dataset.fit;const r=el.firstElementChild.getBoundingClientRect().width;if(r>max){el.style.transform='scale('+(max/r)+')';}});document.body.dataset.ready=1;});
  </script></body></html>`;
}

// ---------- logotyp (słowo) ----------
function wordmark(size) {
  return `<div style="display:flex;flex-direction:column;align-items:center;gap:${size * 0.02}px">
    <div style="transform:rotate(-4deg)">${sticker('Leaf', { size, fill: C.amber })}</div>
    <div style="transform:rotate(-4deg) translateY(-${size * 0.22}px)">${sticker('Code', { size: size * 0.8, fill: C.cream })}</div></div>`;
}

// ---------- banery kanałów ----------
const BANNERS = [
  { file: 'baner-powitalnia', title: 'Powitalnia', sub: 'Witaj na serwerze Leaf Code!', icon: 'welcome' },
  { file: 'baner-cennik', title: 'Cennik', sub: 'Sprawdź nasze ceny', icon: 'price' },
  { file: 'baner-weryfikacja', title: 'Weryfikacja', sub: 'Zweryfikuj się, aby wejść', icon: 'verify' },
  { file: 'baner-tickety', title: 'Tickety', sub: 'Potrzebujesz pomocy? Otwórz ticket', icon: 'ticket' },
  { file: 'baner-legit-check', title: 'Legit Check', sub: 'Sprawdzone transakcje', icon: 'legit' },
  { file: 'baner-opinie', title: 'Opinie', sub: 'Co mówią nasi klienci', icon: 'review' },
];

function bannerPage(b, i) {
  const W = 1200, H = 400;
  const svg = background(W, H, 100 + i * 17, { round: 44 }) +
    `<g clip-path="url(#frame)">
      <ellipse cx="215" cy="210" rx="190" ry="170" fill="#ffb347" opacity=".22" filter="url(#b12)"/>
      ${bigLeaf({ cx: 205, cy: 190, s: 1.38, rot: -10 })}
      ${icon(b.icon, 1105, 92, 0.78, 10)}
    </g>
    <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="42" fill="none" stroke="${C.amber}" stroke-width="5" opacity=".9"/>
    <rect x="13" y="13" width="${W - 26}" height="${H - 26}" rx="34" fill="none" stroke="#fff" stroke-width="2" opacity=".35" stroke-dasharray="2 10" stroke-linecap="round"/>`;
  const html = `
    <div style="position:absolute;left:390px;right:40px;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
      <div class="pill" style="font-size:22px;transform:rotate(-2deg)">🍁 LEAF CODE</div>
      <div data-fit="620" style="transform-origin:center">${sticker(b.title.toUpperCase(), { size: 118 })}</div>
      <div style="font-family:Fred;font-weight:600;font-size:27px;color:${C.cream};text-shadow:0 3px 0 ${C.ink},0 0 12px #000a;margin-top:-4px">${b.sub}</div>
    </div>`;
  return page(W, H, svg, html);
}

// ---------- pozostałe ----------
function logoPage() { // przezroczysty liść 1024
  const S = 1024;
  const svg = `<defs><filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#1a0800" flood-opacity=".45"/></filter></defs>${bigLeaf({ cx: 512, cy: 470, s: 3.6, rot: -8 })}`;
  return page(S, S, svg);
}
function iconPage() { // awatar / ikona serwera 1024
  const S = 1024;
  const svg = background(S, S, 9) + `<ellipse cx="512" cy="470" rx="380" ry="360" fill="#ffb347" opacity=".25" filter="url(#b12)"/>${bigLeaf({ cx: 512, cy: 470, s: 3.3, rot: -8 })}`;
  return page(S, S, svg, '', false);
}
function iconTextPage() { // ikona z napisem
  const S = 1024;
  const svg = background(S, S, 21) + bigLeaf({ cx: 512, cy: 330, s: 2.5, rot: -10, badge: false });
  const html = `<div style="position:absolute;left:0;right:0;bottom:40px;display:flex;justify-content:center">${wordmark(230)}</div>`;
  return page(S, S, svg, html, false);
}
function serverBannerPage() { // baner serwera 960x540
  const W = 960, H = 540;
  const svg = background(W, H, 33) + `<ellipse cx="300" cy="270" rx="260" ry="220" fill="#ffb347" opacity=".2" filter="url(#b12)"/>${bigLeaf({ cx: 270, cy: 250, s: 1.75, rot: -12 })}`;
  const html = `<div style="position:absolute;left:430px;right:30px;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center">
    ${wordmark(170)}
    <div class="pill" style="font-size:24px;margin-top:-10px">SKLEP • BOTY • STRONY</div></div>`;
  return page(W, H, svg, html, false);
}
function logoWidePage() { // logo poziome, przezroczyste
  const W = 1400, H = 560;
  const svg = `<defs><filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="8" flood-color="#1a0800" flood-opacity=".45"/></filter></defs>${bigLeaf({ cx: 280, cy: 265, s: 2.0, rot: -12 })}`;
  const html = `<div style="position:absolute;left:520px;right:20px;top:0;bottom:0;display:flex;align-items:center;justify-content:center">${wordmark(210)}</div>`;
  return page(W, H, svg, html);
}

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: 1 });
  const jobs = [
    ['logo-lisc', logoPage(), 1024, 1024, true],
    ['logo-poziome', logoWidePage(), 1400, 560, true],
    ['ikona-serwera', iconPage(), 1024, 1024, false],
    ['ikona-z-napisem', iconTextPage(), 1024, 1024, false],
    ['baner-serwera', serverBannerPage(), 960, 540, false],
    ...BANNERS.map((b, i) => [b.file, bannerPage(b, i), 1200, 400, true]),
  ];
  for (const [name, html, w, h, transparent] of jobs) {
    const p = await ctx.newPage();
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(html);
    await p.waitForSelector('body[data-ready]');
    await p.locator('#c').screenshot({ path: path.join(OUT, name + '.png'), omitBackground: transparent });
    await p.close();
    console.log('✔', name);
  }
  await browser.close();
})();
