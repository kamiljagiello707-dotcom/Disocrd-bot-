// 🍁 LeafCode: rysunek liścia (własny kształt) i zimowej czapki – SVG w układzie 1000×1000
const PRAWA = [[0, -430], [38, -318], [104, -346], [84, -196], [106, -172], [190, -262], [214, -204], [330, -262], [306, -170], [404, -120], [322, -62], [336, -18], [252, 6], [302, 60], [214, 78], [206, 132], [96, 104], [30, 146]];
const LEWA = PRAWA.slice(1).reverse().map(([x, y]) => [-x, y]);
const PKT = [...PRAWA, ...LEWA];
const srodek = [0, -60];
// boki lekko wklęsłe, żeby liść był miękki, a nie jak wycięty z papieru
const kontur = () => {
  let d = `M${PKT[0]}`;
  for (let i = 1; i <= PKT.length; i++) {
    const a = PKT[i - 1], b = PKT[i % PKT.length]; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const w = .07; const c = [m[0] + (srodek[0] - m[0]) * w, m[1] + (srodek[1] - m[1]) * w];
    d += `Q${c.map((v) => v.toFixed(1))} ${b}`;
  }
  return `${d}Z`;
};
const LISC = kontur();
const OGON = 'M-15 120C-10 185 -22 238 -56 288C-66 306 -24 332 -10 312C20 262 30 200 20 120Z';
const zyla = (x1, y1, x2, y2, w) => { const dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy), nx = (-dy / l) * w, ny = (dx / l) * w; return `M${x1 + nx} ${y1 + ny}Q${x1 + dx * .5 + nx * .8} ${y1 + dy * .5 + ny * .8} ${x2} ${y2}Q${x1 + dx * .5 - nx * .8} ${y1 + dy * .5 - ny * .8} ${x1 - nx} ${y1 - ny}Z`; };
const ZYLY = [[0, 130, 0, -372, 11], [0, 96, 292, -216, 9], [0, 96, -292, -216, 9], [0, 112, 330, -92, 8], [0, 112, -330, -92, 8], [0, -150, 62, -268, 6], [0, -150, -62, -268, 6], [150, -64, 176, -190, 6], [-150, -64, -176, -190, 6], [170, 8, 236, 52, 6], [-170, 8, -236, 52, 6]].map((z) => zyla(...z)).join('');
const CZAPKA = {
  kopula: 'M-196 46C-214 -92 -128 -204 10 -206C146 -206 226 -92 206 46Z',
  mankiet: 'M-228 30C-236 30 -246 40 -246 58L-240 112C-238 134 -226 142 -206 138C-70 112 74 112 212 138C232 142 244 134 246 112L250 58C252 40 242 30 226 28C76 2 -78 2 -228 30Z',
};
const defs = `<defs>
<linearGradient id="gl" x1=".2" y1="0" x2=".75" y2="1"><stop offset="0" stop-color="#ffb347"/><stop offset=".42" stop-color="#ff8412"/><stop offset="1" stop-color="#f25c00"/></linearGradient>
<linearGradient id="go" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff9a2e"/><stop offset="1" stop-color="#b84300"/></linearGradient>
<linearGradient id="gc" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#ff4d4d"/><stop offset=".5" stop-color="#e01226"/><stop offset="1" stop-color="#a5081a"/></linearGradient>
<linearGradient id="gm" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#cdd6e4"/></linearGradient>
<radialGradient id="gp" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c3cddd"/></radialGradient>
<linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#ffe3c4"/></linearGradient>
<clipPath id="cl"><path d="${LISC}"/></clipPath><clipPath id="cc"><path d="${CZAPKA.kopula}"/></clipPath><clipPath id="cm"><path d="${CZAPKA.mankiet}"/></clipPath></defs>`;
const pompon = () => { let d = ''; const n = 15; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, r = 62, m = (a + b) / 2; d += `${i ? '' : `M${r * Math.cos(a)} ${r * Math.sin(a)}`}Q${(r + 24) * Math.cos(m)} ${(r + 24) * Math.sin(m)} ${r * Math.cos(b)} ${r * Math.sin(b)}`; } return `${d}Z`; };
const PROSTE = Array.from({ length: 13 }, (_, i) => { const x = -216 + i * 36; return `M${x} -4C${x + 5} 50 ${x + 5} 90 ${x} 152`; }).join('');
const LUKI = Array.from({ length: 7 }, (_, i) => { const t = (i - 3) / 3.4; return `M${t * 214} 60C${t * 224} -70 ${t * 150} -170 ${8 + t * 26} -214`; }).join('');
const czapka = (obrys = 36) => `<g><g fill="#120500" stroke="#120500" stroke-width="${obrys * 2}" stroke-linejoin="round"><path d="${CZAPKA.kopula}"/><path d="${CZAPKA.mankiet}"/><path transform="translate(10 -236)" d="${pompon()}"/></g>
<path d="${CZAPKA.kopula}" fill="url(#gc)"/><g clip-path="url(#cc)"><path d="${LUKI}" fill="none" stroke="#7d0412" stroke-opacity=".55" stroke-width="13"/><path d="M-196 46C-214 -92 -128 -204 10 -206C-60 -150 -110 -70 -120 60Z" fill="#fff" opacity=".13"/></g>
<path d="${CZAPKA.mankiet}" fill="url(#gm)"/><g clip-path="url(#cm)"><path d="${PROSTE}" fill="none" stroke="#8e9bb2" stroke-opacity=".55" stroke-width="11"/></g>
<path d="${CZAPKA.mankiet}" fill="none" stroke="#120500" stroke-width="13" stroke-linejoin="round"/><path transform="translate(10 -236)" d="${pompon()}" fill="url(#gp)"/><path transform="translate(10 -236)" d="M-34 -22q8 -18 26 -24M-8 14q20 6 34 -8M-40 20q12 14 28 14" fill="none" stroke="#a9b5c9" stroke-width="8" stroke-linecap="round"/></g>`;
// </> pośrodku liścia
const NAWIAS = 'M-118 -78L-206 0L-118 78M118 -78L206 0L118 78M44 -112L-44 112';
const kod = (s = 1) => `<g transform="translate(0 -48) scale(${s})" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${NAWIAS}" stroke="#120500" stroke-width="96"/><path d="${NAWIAS}" stroke="url(#gk)" stroke-width="46"/></g>`;
// cały znak: liść (obrót), opcjonalnie czapka; obrys = grubość czarnej ramki
function znak({ czapka: cz = true, kod: k = true, obrot = -10, obrys = 30, poswiata = true } = {}) {
  const kszt = `<path d="${LISC}"/><path d="${OGON}"/>`;
  return `${defs}<g transform="translate(500 ${cz ? 566 : 540}) rotate(${obrot})">
${poswiata ? `<g fill="#ff8a1f" stroke="#ff8a1f" stroke-width="${obrys * 2 + 22}" stroke-linejoin="round">${kszt}${cz ? `<g transform="translate(10 -330) rotate(14) scale(.78)" stroke-width="${(obrys + 11) * 2 / .78}"><path d="${CZAPKA.kopula}"/><path d="${CZAPKA.mankiet}"/><path transform="translate(10 -236)" d="${pompon()}"/></g>` : ''}</g>` : ''}
<g fill="#120500" stroke="#120500" stroke-width="${obrys * 2}" stroke-linejoin="round">${kszt}</g>
<path d="${OGON}" fill="url(#go)"/><path d="${LISC}" fill="url(#gl)"/>
<g clip-path="url(#cl)"><path d="M0 -460L-460 -460L-460 300L0 300L0 130Z" fill="#fff" opacity=".10"/><path d="M420 -160L336 -10L300 70L200 140L30 160L90 60L250 -20Z" fill="#a83200" opacity=".30"/><path d="M-420 -160L-336 -10L-300 70L-200 140L-30 160L-110 80L-250 10Z" fill="#a83200" opacity=".22"/><path d="${ZYLY}" fill="#8a2c00" opacity=".62"/></g>
<path d="M-300 -226C-262 -214 -238 -196 -222 -170M-366 -112C-340 -98 -322 -90 -300 -86" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".8"/>
${k ? kod(.98) : ''}${cz ? `<g transform="translate(10 -330) rotate(14) scale(.78)">${czapka(36)}</g>` : ''}</g>`;
}
module.exports = { znak, defs, LISC, OGON, czapka };
