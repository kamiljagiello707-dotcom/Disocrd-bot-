const fs = require('fs'); const { chromium } = require('playwright'); const { znak } = require('./lisc.js'); const tlo = require('./tlo.js');
const F = (p, r) => { const u = (n) => `url(data:font/woff2;base64,${fs.readFileSync(`node_modules/@fontsource/${p}/files/${p}-${n}-${r}-normal.woff2`).toString('base64')})`; return `@font-face{font-family:"${p}";font-weight:${r};src:${u('latin-ext')};unicode-range:U+0100-02BA,U+2C60-2C7F,U+A720-A7FF}@font-face{font-family:"${p}";font-weight:${r};src:${u('latin')};unicode-range:U+0000-00FF,U+2000-206F,U+2122}`; };
const MONO = `@font-face{font-family:"JetBrains Mono";src:url(data:font/ttf;base64,${fs.readFileSync('/mnt/skills/examples/canvas-design/canvas-fonts/JetBrainsMono-Bold.ttf').toString('base64')})}`;
const css = F(process.env.KROJ || 'baloo-2', process.env.KROJ ? (process.env.KROJ === 'fredoka' ? 700 : 400) : 800) + MONO; const kroj = process.env.KROJ || 'baloo-2';
const W = 1500, H = 500;
// napis jak naklejka: pomarańczowa poświata, czarny obrys, wypełnienie
const naklejka = (t, x, y, px, fill, kotw = 'start') => { const a = `x="${x}" y="${y}" font-family="${kroj}" font-weight="800" font-size="${px}" text-anchor="${kotw}" letter-spacing="-1"`; return { a, t, px, fill }; };
const rysuj = (lista) => [['#ff8a1f', .27], ['#120500', .19]].map(([k, g]) => lista.map((n) => `<text ${n.a} fill="${k}" stroke="${k}" stroke-width="${n.px * g}" stroke-linejoin="round">${n.t}</text>`).join('')).join('') + lista.map((n) => `<text ${n.a} fill="${n.fill}">${n.t}</text>`).join('');
const szer = (t) => [...t].reduce((x, c) => x + (/[iljt.,!]/i.test(c) && !/[LJT]/.test(c) ? .34 : /[mwMW]/.test(c) ? .86 : /[A-ZĄĆĘŁŃÓŚŹŻ]/.test(c) ? .64 : c === ' ' ? .26 : .55), 0); // przybliżona szerokość napisu w em
const strona = (tloUrl, l1, l2, plik, o = {}) => { const px = Math.min(l2 ? 162 : 200, 860 / Math.max(szer(l1), szer(l2 || ''))) * (o.skala || 1); const X = 985; const sr = 268;
  const n = l2 ? [naklejka(l1, X, sr - px * .06, px, 'url(#gb)', 'middle'), naklejka(l2, X, sr + px * .80, px, 'url(#gl)', 'middle')] : [naklejka(l1, X, sr + px * .34, px, 'url(#gb)', 'middle')];
  const pw = plik.length * 15.6 + 74; const py = l2 ? sr - px * 1.18 - 44 : sr - px * .78 - 34;
  return `<body style="margin:0"><div style="position:relative;width:${W}px;height:${H}px;background:url(${tloUrl})"><svg style="position:absolute;inset:0" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#fff"/><stop offset="1" stop-color="#e3e6ee"/></linearGradient></defs>
<g filter="drop-shadow(0 14px 22px rgba(0,0,0,.55))"><svg x="28" y="-2" width="500" height="500" viewBox="-10 -60 1020 1020">${znak()}</svg></g>
<g filter="drop-shadow(0 10px 16px rgba(0,0,0,.5))">${rysuj(n)}</g>
<g transform="translate(${X - pw / 2} ${py})"><rect width="${pw}" height="44" rx="22" fill="#120500" fill-opacity=".78" stroke="#ff8a1f" stroke-width="2.5"/><path d="M27 14l-9 8 9 8M37 14l9 8-9 8" transform="translate(4 0)" fill="none" stroke="#ff8a1f" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/><text x="60" y="30" font-family="JetBrains Mono" font-size="24" fill="#ffe6cc" >${plik}</text></g></svg></div>`; };
module.exports = { css, strona, naklejka, rysuj, F, MONO, W, H };
if (require.main === module) (async () => { const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(`<style>${css}body{margin:0}</style>${tlo(W, H)}`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: 'tlo.png' });
  const url = `data:image/png;base64,${fs.readFileSync('tlo.png').toString('base64')}`; const T = [['Stwórz', 'Ticket', 'tickety.js'], ['Portfolio', '', 'portfolio.js'], ['Metody', 'Płatności', 'platnosci.js'], ['Kolejka', 'Projektów', 'kolejka.js']];
  let i = 0; for (const t of T) { await p.setContent(`<style>${css}</style>${strona(url, ...t)}`); await p.evaluate(() => document.fonts.ready); await p.screenshot({ path: `b${++i}.png` }); } await b.close(); })();
