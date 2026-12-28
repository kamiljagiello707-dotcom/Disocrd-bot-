// tło (dno morza w czerwieni) – wszystko w SVG, losowość ze stałego ziarna
const { logo, krab, defs, C } = require('./krab.js'); const fs = require('fs');
const rng = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
// koralowiec: gałęzie z zaokrąglonymi końcami
function koral(x, y, wys, ziarno, { kol = '#7d0c1b', swiatlo = '#c81f2c', kat = -90, gr = wys / 9, sz = 34 } = {}) { const r = rng(ziarno); const a = []; const b = [];
  const g = (x1, y1, k, l, w, n) => { const x2 = x1 + Math.cos(k * Math.PI / 180) * l; const y2 = y1 + Math.sin(k * Math.PI / 180) * l; const kx = (x1 + x2) / 2 + (r() - .5) * l * .35; const ky = (y1 + y2) / 2 + (r() - .5) * l * .2;
    a.push(`<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}Q${kx.toFixed(1)} ${ky.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="${w.toFixed(1)}"/>`);
    b.push(`<path d="M${(x1 - w * .2).toFixed(1)} ${y1.toFixed(1)}Q${(kx - w * .2).toFixed(1)} ${ky.toFixed(1)} ${(x2 - w * .2).toFixed(1)} ${y2.toFixed(1)}" stroke-width="${(w * .28).toFixed(1)}"/>`);
    if (n <= 0) return; const ile = r() < .35 ? 3 : 2; for (let i = 0; i < ile; i++) g(x2, y2, k + (i - (ile - 1) / 2) * sz * (1 + r() * .5) + (r() - .5) * 14, l * (.62 + r() * .2), w * .72, n - 1); };
  g(x, y, kat, wys * .36, gr, 4); return `<g fill="none" stroke-linecap="round"><g stroke="${kol}">${a.join('')}</g><g stroke="${swiatlo}" opacity=".75">${b.join('')}</g></g>`; }
const babel = (x, y, r, o = 1, bl = 0) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" opacity="${o}"${bl ? ` filter="url(#bl${bl})"` : ''}><circle r="${r}" fill="url(#bab)"/><circle r="${r}" fill="none" stroke="#ff9c80" stroke-opacity=".75" stroke-width="${Math.max(1, r * .06)}"/><path d="M${-r * .62} ${-r * .28}A${r * .68} ${r * .68} 0 0 1 ${-r * .12} ${-r * .66}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="${Math.max(1.2, r * .12)}" stroke-linecap="round"/><circle cx="${r * .42}" cy="${r * .44}" r="${r * .1}" fill="#fff" fill-opacity=".6"/></g>`;
const fala = (w, y, amp, dl, faza, h) => { let d = `M-10 ${y + Math.sin(faza) * amp}`; for (let x = 0; x <= w + 20; x += 20) d += `L${x} ${(y + Math.sin(faza + x / dl) * amp + Math.sin(faza * 2 + x / dl * 2.3) * amp * .35).toFixed(1)}`; return `${d}L${w + 20} ${h + 10}L-10 ${h + 10}Z`; };

const DEFS = `${defs}<filter id="bl2"><feGaussianBlur stdDeviation="2"/></filter><filter id="bl5" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5"/></filter><filter id="bl9" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="9"/></filter><filter id="bl30" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="30"/></filter>
 <radialGradient id="bab" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff6a4a" stop-opacity=".04"/><stop offset=".75" stop-color="#ff5a3c" stop-opacity=".12"/><stop offset="1" stop-color="#ffb199" stop-opacity=".5"/></radialGradient>
 <linearGradient id="tlo" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="#24040d"/><stop offset=".5" stop-color="#0e0207"/><stop offset="1" stop-color="#1d040b"/></linearGradient>
 <linearGradient id="prom" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6a4d" stop-opacity=".5"/><stop offset="1" stop-color="#ff3a2d" stop-opacity="0"/></linearGradient>
 <linearGradient id="f1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0242c"/><stop offset="1" stop-color="#5a0612"/></linearGradient><linearGradient id="f2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5f0a16"/><stop offset="1" stop-color="#28040c"/></linearGradient>
 <radialGradient id="lun"><stop offset="0" stop-color="#ff3b2c" stop-opacity=".9"/><stop offset=".42" stop-color="#d0122a" stop-opacity=".42"/><stop offset="1" stop-color="#e0142a" stop-opacity="0"/></radialGradient>
 <filter id="szum" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .75  0 0 0 0 .7  .55 .55 0 0 -.42"/></filter>`;

// tło w dowolnym rozmiarze; cx, cy = gdzie świeci łuna (za krabem), t = 0..1 pętla animacji
function tlo(w, h, { cx = w * .19, cy = h * .5, skala = h / 500, duch = true, duchX = w * .62, t = 0, ziarno = 7, rogi = true, ramka = true, luna = 1, anim = false } = {}) { const r = rng(ziarno); const T = t * Math.PI * 2; const s = skala; const o = [];
  o.push(`<rect width="${w}" height="${h}" fill="url(#tlo)"/>`);
  o.push(`<g style="mix-blend-mode:screen" filter="url(#bl9)">${[[.05, .05, .1], [.2, .07, .2], [.42, .05, .1], [.58, .09, .22], [.8, .06, .12], [.95, .06, .1]].map(([x, sz, op], i) => { const q = Math.sin(T + i * 1.3) * .012; return `<path d="M${(x + q) * w} -20L${(x + sz + q) * w} -20L${(x + sz * 2.2 - .16 + q * 3) * w} ${h * 1.05}L${(x - .2 + q * 3) * w} ${h * 1.05}Z" fill="url(#prom)" opacity="${op * 1.15}"/>`; }).join('')}</g>`);
  // warstwice
  const lin = []; for (let i = 0; i < 9; i++) { const y0 = h * (.04 + i * .115); let d = ''; for (let x = -20; x <= w + 20; x += 24) d += `${d ? 'L' : 'M'}${x} ${(y0 + Math.sin(x / (170 * s) + i * .55) * 26 * s + Math.sin(x / (74 * s) + i * 1.4) * 9 * s).toFixed(1)}`; lin.push(`<path d="${d}"/>`); }
  o.push(`<g fill="none" stroke="#ff5140" stroke-opacity=".13" stroke-width="${1.5 * s}">${lin.join('')}</g>`);
  if (duch) o.push(`<g transform="translate(${duchX} ${h * .56}) rotate(-8) scale(${1.05 * s}) translate(-500 -470)" opacity=".055" filter="url(#bl2)">${krab()}</g>`);
  o.push(`<ellipse cx="${cx}" cy="${cy}" rx="${390 * s}" ry="${330 * s}" fill="url(#lun)" opacity="${((.86 + Math.sin(T) * .08) * luna).toFixed(3)}"/>`);
  o.push(`<g fill="none" stroke="#ff7a5c" stroke-opacity=".35"><circle cx="${cx}" cy="${cy}" r="${222 * s}" stroke-width="${2 * s}" pathLength="870" stroke-dasharray="1.8 8.2" stroke-linecap="round" transform="rotate(${(t * 360 / 87 * 6).toFixed(3)} ${cx} ${cy})"/><circle cx="${cx}" cy="${cy}" r="${246 * s}" stroke-width="${1.4 * s}" stroke-opacity=".22"/></g>`);
  // dalekie bąbelki i iskry
  for (let i = 0; i < 46; i++) { const x = r() * w; const y0 = r() * h; const rr = (1 + r() * 2.6) * s; const n = 1 + Math.floor(r() * 2); const y = ((y0 - t * h * n) % h + h) % h; o.push(`<circle cx="${(x + Math.sin(T + i) * 4 * s).toFixed(1)}" cy="${y.toFixed(1)}" r="${rr.toFixed(1)}" fill="${r() < .5 ? '#ff9f7d' : '#ff4a38'}" opacity="${(.25 + r() * .6).toFixed(2)}"/>`); }
  // dno
  o.push(`<path d="${fala(w, h - 60 * s, 13 * s, 150 * s, T + 1, h)}" fill="url(#f2)" opacity=".85"/>`);
  const kr = (x, wys, z, op = {}) => koral(x, h + 6 * s, wys * s, z, op);
  o.push(`<g opacity=".95">${kr(w * .37, 120, 21)}${kr(w * .435, 84, 5, { kol: '#5e0815', swiatlo: '#97131f' })}${kr(w * .74, 92, 12, { kol: '#5e0815', swiatlo: '#97131f' })}${kr(w * .8, 128, 33)}</g>`);
  o.push(`<path d="${fala(w, h - 30 * s, 9 * s, 110 * s, T * -1 + 2, h)}" fill="url(#f1)"/><path d="${fala(w, h - 30 * s, 9 * s, 110 * s, T * -1 + 2, h).replace(/L[^L]+L[^L]+Z$/, '')}" fill="none" stroke="#ff8a66" stroke-width="${2.6 * s}" opacity=".8"/>`);
  if (rogi) { o.push(`<g filter="url(#bl2)">${koral(w - 34 * s, h + 14 * s, 270 * s, 9, { kol: '#c01a28', swiatlo: '#ff6a4a', kat: -102 })}${koral(26 * s, h + 14 * s, 210 * s, 17, { kol: '#c01a28', swiatlo: '#ff6a4a', kat: -78 })}</g>`);
    o.push(`<g filter="url(#bl5)" opacity=".95">${koral(w + 14 * s, -26 * s, 250 * s, 3, { kol: '#9c1220', swiatlo: '#ff5a3c', kat: 128 })}${koral(-20 * s, -30 * s, 200 * s, 14, { kol: '#9c1220', swiatlo: '#ff5a3c', kat: 52 })}</g>`); }
  // bliższe bąbelki
  const B = [[.335, .2, 15], [.36, .33, 8], [.032, .47, 13], [.055, .36, 7], [.315, .74, 10], [.47, .1, 9], [.55, .9, 8], [.7, .08, 12], [.725, .17, 6], [.965, .5, 14], [.945, .38, 7], [.87, .9, 10], [.255, .06, 8]];
  B.forEach(([x, y, q], i) => { const yy = ((y - t * 1.12) % 1.12 + 1.12) % 1.12; o.push(babel(x * w + Math.sin(T * (1 + i % 2) + i) * 7 * s, (yy - (anim ? .06 : 0)) * h, q * s, .9)); });
  if (ramka) { const m = 16 * s; const l = 74 * s; const R = 22 * s; o.push(`<g fill="none" stroke="#ffb59c" stroke-width="${2.4 * s}" stroke-linecap="round" stroke-opacity=".75"><path d="M${m} ${m + l}V${m + R}Q${m} ${m} ${m + R} ${m}H${m + l * 1.6}"/><path d="M${w - m} ${h - m - l}V${h - m - R}Q${w - m} ${h - m} ${w - m - R} ${h - m}H${w - m - l * 1.6}"/></g>`);
    o.push(`<g fill="#ffb59c" fill-opacity=".75">${[0, 1, 2, 3, 4].map((i) => `<path d="M${(m + l * 1.6 + 16 * s + i * 11 * s)} ${m - 4 * s}l${7 * s} 0l${-5 * s} ${8 * s}l${-7 * s} 0Z"/><path d="M${(w - m - l * 1.6 - 22 * s - i * 11 * s)} ${h - m - 4 * s}l${7 * s} 0l${-5 * s} ${8 * s}l${-7 * s} 0Z"/>`).join('')}</g>`); }
  if (!anim) o.push(`<rect width="${w}" height="${h}" filter="url(#szum)" opacity=".1" style="mix-blend-mode:overlay"/>`);
  return o.join(''); }

// krab na środku (cx, cy) o szerokości sz
const maskotka = (cx, cy, sz, o = {}) => { const k = sz / 960; return `<g transform="translate(${cx} ${cy}) rotate(${o.obrot || 0}) scale(${k}) translate(-500 -500)">${o.poswiata === false ? '' : `<g filter="url(#bl30)" opacity=".9"><g transform="translate(0 6)">${krabSyl(o)}</g></g>`}${logo(o)}</g>`; };
const krabSyl = (o) => logo({ ...o, bialy: '#ff3a2a', gr: 84 }).replace(/<g transform="translate\(0 [^"]*"><g transform="translate\(1000 0\)[\s\S]*/, (m) => m.split('</g></g><g transform="translate(0')[0]);
const FONT = ['latin', 'latin-ext'].map((z) => `@font-face{font-family:Bungee;src:url(data:font/woff2;base64,${fs.readFileSync(`${__dirname}/node_modules/@fontsource/bungee/files/bungee-${z}-400-normal.woff2`).toString('base64')});${z === 'latin-ext' ? 'unicode-range:U+0100-02FF,U+1E00-1EFF;' : ''}}`).join('');
const ikona = (n) => fs.readFileSync(`${__dirname}/node_modules/@phosphor-icons/core/assets/fill/${n}-fill.svg`, 'utf8').replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, '');
module.exports = { tlo, maskotka, babel, koral, DEFS, FONT, ikona, rng, C };
