// MC SHOP – logo i banery w stylu pixel/voxel (SVG/HTML -> PNG przez Playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const NAME = process.env.NAME || 'MC SHOP';
const OUT = process.argv[2] || path.join(__dirname, 'mcshop');
fs.mkdirSync(OUT, { recursive: true });
const F = (p) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'node_modules/@fontsource', p)).toString('base64');
const FONTS = `
@font-face{font-family:Pix;font-weight:700;src:url(${F('pixelify-sans/files/pixelify-sans-latin-700-normal.woff2')})}
@font-face{font-family:Pix;font-weight:700;src:url(${F('pixelify-sans/files/pixelify-sans-latin-ext-700-normal.woff2')});unicode-range:U+0100-024F}
@font-face{font-family:Fred;font-weight:700;src:url(${F('fredoka/files/fredoka-latin-700-normal.woff2')})}
@font-face{font-family:Fred;font-weight:700;src:url(${F('fredoka/files/fredoka-latin-ext-700-normal.woff2')});unicode-range:U+0100-024F}`;

const C = { ink: '#1b1026', grass: ['#5fbf3a', '#4fa82f', '#6fd247', '#47992a'], dirt: ['#8a5a32', '#7a4d2a', '#9b6a3e', '#6b4223'], stone: ['#8b8b93', '#7a7a82', '#9a9aa2', '#6c6c74'],
  gem: ['#7ff3ff', '#3fd6f0', '#1aa7d0', '#0f6f9e', '#e9ffff'], gold: '#ffd23f' };

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
const pick = (r, a) => a[Math.floor(r() * a.length)];

// ---------- tekstura 8x8 ----------
function texture(kind, r) {
  const N = 8, px = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let col;
    if (kind === 'top') col = pick(r, C.grass);
    else if (kind === 'side') col = y < 2 || (y === 2 && r() < 0.5) ? pick(r, C.grass.slice(0, 2)) : pick(r, C.dirt);
    else if (kind === 'dirt') col = pick(r, C.dirt);
    else col = pick(r, C.stone);
    px.push(`<rect x="${x}" y="${y}" width="1.04" height="1.04" fill="${col}"/>`);
  }
  return px.join('');
}

// ---------- blok izometryczny ----------
function isoBlock(cx, cy, size, seed = 3, outline = true) {
  const r = rng(seed), k = size / 14, c = Math.cos(Math.PI / 6) * k, s = Math.sin(Math.PI / 6) * k;
  // wierzchołek górny = (cx, cy)
  const top = `<g transform="matrix(${c} ${s} ${-c} ${s} ${cx} ${cy})">${texture('top', r)}</g>`;
  const left = `<g transform="matrix(${c} ${s} 0 ${k} ${cx - 8 * c} ${cy + 8 * s})">${texture('side', r)}<rect width="8" height="8" fill="#000" opacity=".18"/></g>`;
  const right = `<g transform="matrix(${c} ${-s} 0 ${k} ${cx} ${cy + 16 * s})">${texture('side', r)}<rect width="8" height="8" fill="#000" opacity=".36"/></g>`;
  const hull = `M${cx} ${cy}L${cx + 8 * c} ${cy + 8 * s}L${cx + 8 * c} ${cy + 8 * s + 8 * k}L${cx} ${cy + 16 * s + 8 * k}L${cx - 8 * c} ${cy + 8 * s + 8 * k}L${cx - 8 * c} ${cy + 8 * s}Z`;
  const ol = size * 0.05;
  return `${outline ? `<path d="${hull}" fill="#fff" stroke="#fff" stroke-width="${ol * 3.2}" stroke-linejoin="round" filter="url(#shadow)"/>` : ''}
    ${top}${left}${right}
    <path d="${hull}" fill="none" stroke="${C.ink}" stroke-width="${ol}" stroke-linejoin="round"/>
    <path d="M${cx - 8 * c} ${cy + 8 * s}L${cx} ${cy + 16 * s}L${cx + 8 * c} ${cy + 8 * s}M${cx} ${cy + 16 * s}V${cy + 16 * s + 8 * k}" fill="none" stroke="${C.ink}" stroke-width="${ol * 0.55}" opacity=".7"/>`;
}

// ---------- pixelowy diament (sprite) ----------
const GEM = [
  '...kkkkkkk...',
  '..kwwaabbbk..',
  '.kwaaabbbbck.',
  'kkkkkkkkkkkkk',
  '.kaaabbbbcck.',
  '..kaabbbcck..',
  '...kabbbck...',
  '....kabck....',
  '.....kbk.....',
  '......k......',
];
// sparkle
const SPARK = ['..w..', '..w..', 'wwwww', '..w..', '..w..'];
function sprite(rows, x, y, px, pal, rot = 0) {
  let g = '';
  rows.forEach((row, j) => [...row].forEach((ch, i) => { if (pal[ch]) g += `<rect x="${i * px}" y="${j * px}" width="${px + 0.5}" height="${px + 0.5}" fill="${pal[ch]}"/>`; }));
  const w = rows[0].length * px, h = rows.length * px;
  return `<g transform="translate(${x} ${y}) rotate(${rot}) translate(${-w / 2} ${-h / 2})">${g}</g>`;
}
const GEMPAL = { k: C.ink, w: C.gem[4], a: C.gem[0], b: C.gem[1], c: C.gem[3] };
function gem(x, y, px, rot = 0, outline = true) {
  const white = Object.fromEntries(Object.keys(GEMPAL).map((k) => [k, '#fff']));
  return `${outline ? `<g filter="url(#shadow)">${sprite(GEM, x, y, px, white, rot).replace(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, a, b, c2, d) => `<rect x="${a - px * 0.6}" y="${b - px * 0.6}" width="${+c2 + px * 1.2}" height="${+d + px * 1.2}"`)}</g>` : ''}${sprite(GEM, x, y, px, GEMPAL, rot)}`;
}

// logo-znak: blok + diament + iskry; (cx, cy) = środek całości
function emblem(cx, cy, size) {
  const top = cy - 0.285 * size;
  const sp = (x, y, p) => sprite(SPARK, x, y, p, { w: '#fff' });
  return `${isoBlock(cx, top, size, 5)}
    ${gem(cx, top - 0.3 * size, size * 0.05, -8)}
    ${sp(cx - size * 0.6, top - size * 0.2, size * 0.024)}${sp(cx + size * 0.58, top - size * 0.42, size * 0.03)}${sp(cx + size * 0.62, top + size * 0.5, size * 0.02)}`;
}

// ---------- tło: wieczorne pixelowe niebo + teren z bloków ----------
function background(w, h, seed = 1, { ground = 0.8, block = 40 } = {}) {
  const r = rng(seed);
  let stars = '';
  for (let i = 0; i < (w * h) / 9000; i++) { const p = 3 + Math.floor(r() * 2) * 2; stars += `<rect x="${Math.floor(r() * w / 4) * 4}" y="${Math.floor(r() * h * 0.45 / 4) * 4}" width="${p}" height="${p}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`; }
  // chmury z kwadratów
  let clouds = '';
  for (let i = 0; i < Math.max(3, w / 300); i++) {
    const cx = r() * w, cy = h * (0.12 + r() * 0.3), u = 14 + Math.floor(r() * 3) * 4, n = 4 + Math.floor(r() * 4);
    let g = '';
    for (let j = 0; j < n; j++) g += `<rect x="${cx + j * u}" y="${cy}" width="${u}" height="${u}"/>`;
    for (let j = 1; j < n - 1; j++) if (r() < 0.7) g += `<rect x="${cx + j * u}" y="${cy - u}" width="${u}" height="${u}"/>`;
    clouds += `<g fill="#ffe3f1" opacity=".55">${g}</g>`;
  }
  // słońce pixelowe
  const sun = `<g opacity=".95"><rect x="${w * 0.78}" y="${h * 0.42}" width="${h * 0.22}" height="${h * 0.22}" fill="#ffd66b"/><rect x="${w * 0.78 + h * 0.03}" y="${h * 0.42 + h * 0.03}" width="${h * 0.16}" height="${h * 0.16}" fill="#fff2b0"/></g>`;
  // dalekie wzgórza (schodkowe)
  const hills = (base, amp, step, col, seed2) => { const rr = rng(seed2); let d = `M0 ${h}`; let y = base; for (let x = 0; x <= w + step; x += step) { y = Math.max(base - amp, Math.min(base + amp * 0.3, y + (rr() - 0.5) * amp * 0.7)); const yy = Math.round(y / 8) * 8; d += `L${x} ${yy}L${x + step} ${yy}`; } return `<path d="${d}L${w} ${h}Z" fill="${col}"/>`; };
  // teren z bloków
  let terrain = '';
  const B = block, cols = Math.ceil(w / B) + 1, baseY = h * ground;
  let hgt = 0;
  for (let i = 0; i < cols; i++) {
    hgt = Math.max(-1, Math.min(0, hgt + (r() < 0.3 ? (r() < 0.5 ? -1 : 1) : 0)));
    const topY = Math.round(baseY / B) * B + hgt * B;
    for (let y = topY, k = 0; y < h; y += B, k++) {
      const kind = k === 0 ? 'side' : k < 3 ? 'dirt' : 'stone';
      terrain += `<g transform="translate(${i * B} ${y}) scale(${B / 8})">${texture(kind, r)}</g>`;
    }
    // trawa / kwiatki
    if (r() < 0.25) terrain += `<rect x="${i * B + B * 0.3}" y="${topY - B * 0.25}" width="${B * 0.12}" height="${B * 0.25}" fill="#4fa82f"/><rect x="${i * B + B * 0.25}" y="${topY - B * 0.38}" width="${B * 0.22}" height="${B * 0.16}" fill="${pick(r, ['#ff5d73', '#ffd23f', '#ffffff'])}"/>`;
  }
  return `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1b5c"/><stop offset=".45" stop-color="#7b3f8f"/><stop offset=".75" stop-color="#e2668a"/><stop offset="1" stop-color="#ffb36b"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff2c4" stop-opacity=".45"/><stop offset="1" stop-color="#fff2c4" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  ${stars}${sun}${clouds}
  ${hills(h * 0.66, h * 0.16, 48, '#5b3a7d', seed + 1)}
  ${hills(h * 0.74, h * 0.12, 40, '#3f2b63', seed + 2)}
  ${terrain}
  <rect width="${w}" height="${h}" fill="url(#vig)"/>`;
}

// ---------- ikony pixelowe (sprite 12x12) ----------
const ICONS = {
  welcome: { pal: { k: C.ink, w: '#ffffff', g: '#d8f3ff', y: '#ffd23f' }, rows: [
    '.kkkkkkkkkk.', 'kwwwwwwwwwwk', 'kwkwkwkkkwwk', 'kwkwkwwkwwwk', 'kwkkkwwkwwwk', 'kwkwkwwkwwwk', 'kwkwkwkkkwwk', 'kwwwwwwwwwwk', '.kkkwwkkkkk.', '...kwk......', '...kk.......' ] },
  price: { pal: { k: C.ink, y: '#ffd23f', o: '#e6a21a', w: '#fff6c2' }, rows: [
    '...kkkkkk...', '..kyyyyyyk..', '.kywwyyyyok.', 'kyywykkyyyok', 'kyyykyyyyyok', 'kyyyykkyyyok', 'kyyyyyykyyok', 'kyyykkkyyyok', '.kyyyyyyyok.', '..kooooook..', '...kkkkkk...' ] },
  verify: { pal: { k: C.ink, b: '#3fd6f0', d: '#1aa7d0', w: '#ffffff' }, rows: [
    'kkkkkkkkkkkk', 'kbbbbbbbbbdk', 'kbbbbbbbbwdk', 'kbbbbbbbwwdk', 'kbwbbbbwwbdk', 'kbwwbbwwbbdk', '.kbwwwwbbdk.', '.kbbwwbbbdk.', '..kbbbbbdk..', '...kbbbdk...', '....kkkk....' ] },
  ticket: { pal: { k: C.ink, y: '#ffd23f', o: '#e6a21a', r: '#ff5d73' }, rows: [
    'kkkkkkkkkkkk', 'kyyykyyyyyok', 'kyyy.yrrryok', '.kyykyyyyyk.', '..kk.yrryyk.', '.kyykyyyyyk.', 'kyyy.yrrryok', 'kyyykyyyyyok', 'kkkkkkkkkkkk' ] },
  legit: { pal: { k: C.ink, g: '#6fd247', d: '#3f8f25', w: '#ffffff' }, rows: [
    '...kkkkkk...', '..kggggggk..', '.kggggggwgk.', 'kgggggggwwdk', 'kgwgggggwgdk', 'kgwwgggwwgdk', 'kggwwgwwggdk', 'kgggwwwgggdk', '.kgggwggggk.', '..kddddddk..', '...kkkkkk...' ] },
  review: { pal: { k: C.ink, y: '#ffd23f', o: '#e6a21a', w: '#fff6c2' }, rows: [
    '.....kk.....', '....kyyk....', '....kwyk....', 'kkkkkyyykkkk', 'kywwyyyyyyok', '.kyyyyyyyok.', '..kyyyyyok..', '..kyyyyyyk..', '.kyyokkoyyk.', '.kyok..koyk.', 'kkkk....kkkk' ] },
};
function icon(kind, x, y, px, rot = 0) {
  const ic = ICONS[kind];
  const white = Object.fromEntries(Object.keys(ic.pal).map((k) => [k, '#fff']));
  const outline = sprite(ic.rows, x, y, px, white, rot).replace(/<rect x="([\d.]+)" y="([\d.]+)" width="([\d.]+)" height="([\d.]+)"/g, (m, a, b, c2, d) => `<rect x="${a - px * 0.7}" y="${b - px * 0.7}" width="${+c2 + px * 1.4}" height="${+d + px * 1.4}"`);
  return `<g filter="url(#shadow)">${outline}</g>${sprite(ic.rows, x, y, px, ic.pal, rot)}`;
}

// ---------- tekst pixelowy 3D ----------
function pixText(t, { size, fill = '#ffffff', fill2 = '#ffd23f', depth = 0.08 }) {
  const steps = Math.round(size * depth / 3), st = size * 0.09;
  let ext = '';
  for (let i = steps; i >= 1; i--) ext += `<span style="position:absolute;left:${i * 3 * 0.7}px;top:${i * 3}px;color:${C.ink};-webkit-text-stroke:${st}px ${C.ink}">${t}</span>`;
  return `<span style="position:relative;display:inline-block;font-family:Pix;font-weight:700;font-size:${size}px;line-height:1;white-space:nowrap;letter-spacing:.02em">
    <span style="position:absolute;left:0;top:0;color:#fff;-webkit-text-stroke:${st * 2.6}px #fff;filter:drop-shadow(0 ${size * 0.06}px ${size * 0.06}px #1b1026aa)">${t}</span>
    ${ext}
    <span style="position:absolute;left:0;top:0;color:${C.ink};-webkit-text-stroke:${st}px ${C.ink}">${t}</span>
    <span style="position:relative;background:linear-gradient(180deg,${fill} 0 50%,${fill2} 50% 100%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent">${t}</span>
  </span>`;
}
function wordmark(size) {
  const [a, ...b] = NAME.split(' ');
  return `<div style="display:flex;flex-direction:column;align-items:center">
    <div style="transform:rotate(-3deg)">${pixText(a, { size, fill: '#8cf05a', fill2: '#4fa82f' })}</div>
    ${b.length ? `<div style="transform:rotate(-3deg);margin-top:${size * 0.02}px">${pixText(b.join(' '), { size: size * 0.86, fill: '#ffffff', fill2: '#ffd23f' })}</div>` : ''}</div>`;
}

const DEFS = `<defs>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#1b1026" flood-opacity=".55"/></filter>
  <radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#0d0618" stop-opacity=".6"/></radialGradient>
</defs>`;

function page(w, h, svg, html = '', bg = 'transparent') {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
  html,body{margin:0;background:${bg}} #c{position:relative;width:${w}px;height:${h}px;overflow:hidden}
  svg{position:absolute;inset:0;shape-rendering:crispEdges}</style></head><body><div id="c">
  <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${DEFS}${svg}</svg>${html}</div>
  <script>document.fonts.ready.then(()=>{document.querySelectorAll('[data-fit]').forEach(el=>{const max=+el.dataset.fit;const r=el.firstElementChild.getBoundingClientRect().width;if(r>max)el.style.transform='scale('+(max/r)+')';});document.body.dataset.ready=1;});</script>
  </body></html>`;
}

// ---------- banery ----------
const BANNERS = [
  { file: 'baner-powitalnia', title: 'Powitalnia', sub: `Witaj na serwerze ${NAME}!`, icon: 'welcome' },
  { file: 'baner-cennik', title: 'Cennik', sub: 'Sprawdź nasze ceny', icon: 'price' },
  { file: 'baner-weryfikacja', title: 'Weryfikacja', sub: 'Zweryfikuj się, aby wejść', icon: 'verify' },
  { file: 'baner-tickety', title: 'Tickety', sub: 'Potrzebujesz pomocy? Otwórz ticket', icon: 'ticket' },
  { file: 'baner-legit-check', title: 'Legit Check', sub: 'Sprawdzone transakcje', icon: 'legit' },
  { file: 'baner-opinie', title: 'Opinie', sub: 'Co mówią nasi klienci', icon: 'review' },
  { file: 'baner-konkurs', title: 'Konkurs', sub: 'Dołącz i wygraj nagrody!', icon: 'review' },
  { file: 'baner-promocja', title: 'Promocja', sub: 'Złap okazję, zanim zniknie!', icon: 'price' },
];
function bannerPage(b, i) {
  const W = 1200, H = 400;
  const svg = `<defs><clipPath id="frame"><rect width="${W}" height="${H}" rx="36"/></clipPath></defs>
    <g clip-path="url(#frame)">${background(W, H, 10 + i * 7, { ground: 0.9, block: 40 })}
      ${emblem(205, 192, 190)}
      ${icon(b.icon, 1105, 92, 7, 8)}
    </g>
    <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="34" fill="none" stroke="${C.ink}" stroke-width="8"/>
    <rect x="12" y="12" width="${W - 24}" height="${H - 24}" rx="28" fill="none" stroke="#8cf05a" stroke-width="4"/>`;
  const html = `<div style="position:absolute;left:390px;right:40px;top:0;bottom:60px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
      <div style="font-family:Pix;font-weight:700;font-size:24px;color:#fff;background:${C.ink}e6;border:4px solid #8cf05a;padding:5px 18px;letter-spacing:.06em;box-shadow:6px 6px 0 #1b102680">⛏ ${NAME}</div>
      <div data-fit="640" style="transform-origin:center;margin-top:6px">${pixText(b.title.toUpperCase(), { size: 104 })}</div>
      <div style="font-family:Fred;font-weight:700;font-size:27px;color:#fff;text-shadow:3px 3px 0 ${C.ink}">${b.sub}</div>
    </div>`;
  return page(W, H, svg, html);
}

const jobs = [
  ['logo-znak', 1024, 1024, page(1024, 1024, emblem(512, 512, 540))],
  ['logo-pelne', 1024, 1024, page(1024, 1024, emblem(512, 320, 330), `<div style="position:absolute;left:0;right:0;bottom:90px;display:flex;justify-content:center">${wordmark(210)}</div>`)],
  ['logo-poziome', 1500, 560, page(1500, 560, emblem(290, 280, 300), `<div style="position:absolute;left:560px;right:20px;top:0;bottom:0;display:flex;align-items:center;justify-content:center">${wordmark(200)}</div>`)],
  ['ikona-serwera', 1024, 1024, page(1024, 1024, background(1024, 1024, 4, { ground: 0.82, block: 64 }) + emblem(512, 460, 470), '', '#2a1b5c')],
  ['baner-serwera', 1920, 1080, page(1920, 1080, background(1920, 1080, 8, { ground: 0.84, block: 80 }) + emblem(560, 470, 520),
    `<div style="position:absolute;left:900px;right:100px;top:0;bottom:200px;display:flex;align-items:center;justify-content:center">${wordmark(250)}</div>`, '#2a1b5c')],
  ...BANNERS.map((b, i) => [b.file, 1200, 400, bannerPage(b, i)]),
];

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ deviceScaleFactor: 1 });
  for (const [name, w, h, html] of jobs) {
    const p = await ctx.newPage();
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(html);
    await p.waitForSelector('body[data-ready]');
    await p.locator('#c').screenshot({ path: path.join(OUT, name + '.png'), omitBackground: true });
    await p.close();
    console.log('✔', name);
  }
  await browser.close();
})();
