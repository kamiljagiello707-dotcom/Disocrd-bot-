const { tlo, maskotka, DEFS, FONT, ikona, C } = require('./scena.js');
// linie = 1 albo 2 wiersze; druga linia czerwona. Rozmiar dobiera się sam do szerokości.
const W = 1500; const H = 500;
function baner(linie, ik, poza = {}) { if (!linie) { linie = null; } const x = 826; const maxW = 624; const dwie = linie.length > 1;
  return { html: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs>${DEFS}<style>${FONT}text{font-family:Bungee;text-anchor:middle}</style>
  <linearGradient id="n1" x1="0" y1="0" x2="0" y2="1"><stop offset=".12" stop-color="#fff"/><stop offset=".62" stop-color="#ffe3d3"/><stop offset="1" stop-color="#ffb596"/></linearGradient><linearGradient id="n2" x1="0" y1="0" x2="0" y2="1"><stop offset=".1" stop-color="#ff9a5e"/><stop offset=".55" stop-color="#ff4a35"/><stop offset="1" stop-color="#d9162a"/></linearGradient></defs>
  ${tlo(W, H, { cx: 252, cy: 250 })}
  ${linie ? maskotka(252, 256, 376, poza) : ''}
  <g id="napis" transform="translate(${x} 0) skewX(-7)">${linie.map((l, i) => `<g class="ln" data-i="${i}"><text class="cien" fill="#000" stroke="#000" stroke-width="20" stroke-linejoin="round" opacity=".55" filter="url(#bl9)">${l}</text><text class="gl" fill="${C.k}" stroke="${C.k}" stroke-width="16" stroke-linejoin="round">${l}</text>${[7, 6, 5, 4, 3, 2, 1].map((k) => `<text class="eks" data-k="${k}" fill="#7a0a18">${l}</text>`).join('')}<text class="lic" fill="url(#${dwie && i ? 'n2' : 'n1'})">${l}</text></g>`).join('')}
   <g id="pod"><text font-size="31" letter-spacing="5" fill="${C.k}" stroke="${C.k}" stroke-width="8" stroke-linejoin="round" y="2">CRAB COMMUNITY</text><text font-size="31" letter-spacing="5"><tspan fill="#ff5a3c">CRAB</tspan><tspan fill="#fff"> COMMUNITY</tspan></text><path d="M-262 -11H-196M196 -11H262" stroke="#ff5a3c" stroke-width="5" stroke-linecap="round"/></g></g>
  <g transform="translate(1318 250)"><circle r="112" fill="#ff2a22" opacity=".45" filter="url(#bl30)"/><circle r="104" fill="#22040c" fill-opacity=".62"/><circle r="104" fill="url(#bab)"/><circle r="104" fill="none" stroke="#ffb59c" stroke-width="4"/><circle r="92" fill="none" stroke="#ff5a3c" stroke-opacity=".5" stroke-width="2"/>
   <g transform="scale(.47) translate(-128 -128)"><g fill="${C.k}" stroke="${C.k}" stroke-width="15" stroke-linejoin="round">${ikona(ik)}</g><g transform="translate(0 7)" fill="#8e0d1c">${ikona(ik)}</g><g fill="url(#ikg)">${ikona(ik)}</g></g>
   <path d="M-76 -34A84 84 0 0 1 -26 -79" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".92"/><circle cx="-6" cy="-85" r="5" fill="#fff" opacity=".9"/><path d="M50 68A84 84 0 0 0 78 32" fill="none" stroke="#ffc9b5" stroke-width="5" stroke-linecap="round" opacity=".7"/></g>
  <defs><linearGradient id="ikg" gradientUnits="userSpaceOnUse" x1="0" y1="24" x2="0" y2="232"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#ffd9c6"/><stop offset="1" stop-color="#ff8a66"/></linearGradient></defs></svg>`,
  uloz: { maxW, dwie, H } }; }
// w przeglądarce: dobór rozmiaru i ustawienie w pionie
const uklad = ({ maxW, dwie, H }) => { const ln = [...document.querySelectorAll('.ln')]; const wys = []; let maxF = dwie ? 104 : 128; const rozm = ln.map((g) => { const t = g.querySelector('.lic'); t.setAttribute('font-size', 100); return Math.min(maxF, 100 * maxW / t.getBBox().width); });
  if (dwie) { const m = Math.min(...rozm) * 1.22; rozm.forEach((r, i) => { rozm[i] = Math.min(r, m); }); }
  const cap = .72; const kreski = dwie && /[ĆŃÓŚŹŻ]/.test(ln[1].querySelector('.lic').textContent); const odst = dwie ? (kreski ? 46 : 26) : 0; const pod = 58; const suma = rozm.reduce((a, r) => a + r * cap, 0) + odst + pod; let y = (H - suma) / 2 - 2;
  ln.forEach((g, i) => { y += rozm[i] * cap; g.querySelectorAll('text').forEach((t) => { t.setAttribute('font-size', rozm[i]); const k = +(t.dataset.k || 0); t.setAttribute('y', y + (t.classList.contains('cien') ? 14 : t.classList.contains('gl') ? 5 : k * 1.15)); if (k) t.setAttribute('x', k * .5); }); y += odst; });
  document.querySelector('#pod').setAttribute('transform', `translate(0 ${y - odst + pod})`); };
module.exports = { baner, uklad, W, H };
