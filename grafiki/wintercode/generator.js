// WinterCode – logo (SVG/HTML -> PNG przez Playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, 'winter');
fs.mkdirSync(OUT, { recursive: true });
const F = (p) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'node_modules/@fontsource', p)).toString('base64');
const FONTS = `
@font-face{font-family:Lucky;src:url(${F('luckiest-guy/files/luckiest-guy-latin-400-normal.woff2')})}
@font-face{font-family:Fred;font-weight:700;src:url(${F('fredoka/files/fredoka-latin-700-normal.woff2')})}
@font-face{font-family:Fred;font-weight:700;src:url(${F('fredoka/files/fredoka-latin-ext-700-normal.woff2')});unicode-range:U+0100-024F}
@font-face{font-family:Lucky;src:url(${F('luckiest-guy/files/luckiest-guy-latin-ext-400-normal.woff2')});unicode-range:U+0100-024F}`;

const C = { ink: '#0a1a33', navy: '#12305c', blue: '#2f7fd6', sky: '#6cc4ff', ice: '#bfe9ff', snow: '#ffffff' };

// ---------- śnieżynka ----------
function arm() {
  return 'M0 0 L0 -100 M0 -36 L-30 -60 M0 -36 L30 -60 M0 -64 L-21 -82 M0 -64 L21 -82';
}
function flake({ cx, cy, s = 1, rot = 0 }) {
  const arms = [0, 60, 120, 180, 240, 300].map((a) => `<path transform="rotate(${a})" d="${arm()}"/>`).join('');
  const tips = [0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a}) translate(0 -104)"><path d="M0 -12 L9 0 L0 12 L-9 0 Z"/></g>`).join('');
  const hex = (r) => 'M' + [0, 1, 2, 3, 4, 5].map((i) => { const t = (Math.PI / 3) * i - Math.PI / 2; return `${(Math.cos(t) * r).toFixed(1)} ${(Math.sin(t) * r).toFixed(1)}`; }).join('L') + 'Z';
  const layer = (stroke, w, fill, extra = '') => `<g stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" fill="${fill}" ${extra}>${arms}${tips}<path d="${hex(44)}"/></g>`;
  return `<g transform="translate(${cx} ${cy}) rotate(${rot}) scale(${s})">
    ${layer('#fff', 40, '#fff', 'filter="url(#shadow)"')}
    ${layer(C.ink, 25, C.ink)}
    ${layer('url(#iceg)', 12, 'url(#iceg)')}
    <g stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85">
      <path d="M0 -50 L0 -88" stroke-width="3"/><path transform="rotate(-60)" d="M0 -50 L0 -88" stroke-width="3"/><path transform="rotate(60)" d="M0 -50 L0 -70" stroke-width="3"/>
    </g>
    <path d="${hex(44)}" fill="${C.ink}" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
    <path d="${hex(34)}" fill="${C.navy}"/>
    <path d="M-12 -11 L-24 0 L-12 11 M12 -11 L24 0 L12 11 M5 -15 L-5 15" fill="none" stroke="${C.sky}" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

const DEFS = `<defs>
  <linearGradient id="iceg" x1="-60" y1="-110" x2="60" y2="110" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#ffffff"/><stop offset=".35" stop-color="${C.ice}"/><stop offset=".75" stop-color="${C.sky}"/><stop offset="1" stop-color="${C.blue}"/></linearGradient>
  <filter id="shadow" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="10" stdDeviation="10" flood-color="#04101f" flood-opacity=".5"/></filter>
  <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>`;

// tekst naklejkowy z czapą śniegu
function sticker(text, { size, fill, grad, snow = false }) {
  const base = `font-family:Lucky;font-size:${size}px;letter-spacing:.02em;line-height:1;white-space:nowrap;`;
  return `<span style="position:relative;display:inline-block;${base}">
    <span style="position:absolute;inset:0;-webkit-text-stroke:${size * 0.34}px #fff;color:#fff;text-shadow:0 ${size * 0.08}px ${size * 0.12}px #04101faa">${text}</span>
    <span style="position:absolute;inset:0;-webkit-text-stroke:${size * 0.15}px ${C.ink};color:${C.ink}">${text}</span>
    <span style="position:relative;background:linear-gradient(180deg,${grad});-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent">${text}</span>
    ${snow ? `<span class="cap" style="position:absolute;left:0;right:0;top:0;height:100%;pointer-events:none"></span>` : ''}
  </span>`;
}

function page(w, h, svg, html = '', bg = 'transparent') {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${FONTS}
  html,body{margin:0;background:${bg}} #c{position:relative;width:${w}px;height:${h}px;overflow:hidden;background:${bg}}
  svg{position:absolute;inset:0}</style></head><body><div id="c">
  <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">${DEFS}${svg}</svg>${html}</div>
  <script>
  // czapy śniegu nad literami słowa "Winter"
  document.fonts.ready.then(()=>{
    document.querySelectorAll('.cap').forEach(cap=>{
      const host=cap.parentElement, textNode=host.children[2], fs=parseFloat(getComputedStyle(host).fontSize);
      const range=document.createRange(); const t=textNode.firstChild; const hb=host.getBoundingClientRect();
      let svg='<svg width="'+hb.width+'" height="'+hb.height+'" style="position:absolute;left:0;top:0;overflow:visible">';
      for(let i=0;i<t.length;i++){ if(t.data[i]===" ")continue; range.setStart(t,i);range.setEnd(t,i+1); const r=range.getBoundingClientRect();
        const x=r.left-hb.left, w=r.width, y=fs*0.06;
        const d='M'+(x+w*0.02)+' '+(y+fs*0.06)+' Q'+(x+w*0.1)+' '+(y-fs*0.1)+' '+(x+w*0.5)+' '+(y-fs*0.09)+' Q'+(x+w*0.92)+' '+(y-fs*0.1)+' '+(x+w*0.98)+' '+(y+fs*0.05)
          +' Q'+(x+w*0.86)+' '+(y+fs*0.1)+' '+(x+w*0.78)+' '+(y+fs*0.07)+' Q'+(x+w*0.7)+' '+(y+fs*(i%2?0.2:0.24))+' '+(x+w*0.6)+' '+(y+fs*0.08)
          +' Q'+(x+w*0.4)+' '+(y+fs*0.13)+' '+(x+w*0.28)+' '+(y+fs*0.08)+' Q'+(x+w*0.18)+' '+(y+fs*(i%2?0.17:0.13))+' '+(x+w*0.1)+' '+(y+fs*0.09)+' Z';
        svg+='<path d="'+d+'" fill="#fff" stroke="${C.ink}" stroke-width="'+(fs*0.045)+'" stroke-linejoin="round"/>';
        svg+='<circle cx="'+(x+w*0.3)+'" cy="'+(y-fs*0.02)+'" r="'+(fs*0.018)+'" fill="${C.ice}"/>';
      }
      cap.innerHTML=svg+'</svg>';
    });
    document.querySelectorAll('[data-fit]').forEach(el=>{const max=+el.dataset.fit;const r=el.firstElementChild.getBoundingClientRect().width;if(r>max)el.style.transform='scale('+(max/r)+')';});
    document.body.dataset.ready=1;
  });
  </script></body></html>`;
}

function wordmark(size) {
  return `<div style="display:flex;flex-direction:column;align-items:center">
    <div style="transform:rotate(-4deg)">${sticker('Winter', { size, grad: `${C.ice} 0%,${C.sky} 45%,${C.blue} 100%`, snow: true })}</div>
    <div style="transform:rotate(-4deg);margin-top:-${size * 0.08}px">${sticker('Code', { size: size * 0.82, grad: `#fff 50%,${C.ice}` })}</div></div>`;
}

function bgWinter(w, h, seed = 5, mx = 0.84) {
  let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const U = Math.min(w, h) / 1024;
  // góry
  const ridge = (base, amp, step, col, op) => { let d = `M0 ${h}L0 ${base}`; for (let x = 0; x <= w + step; x += step) d += `L${x} ${(base - r() * amp).toFixed(0)}`; return `<path d="${d}L${w} ${h}Z" fill="${col}" opacity="${op}"/>`; };
  const peaks = (base, n, hmin, hmax, col, capCol) => { let g = ''; for (let i = 0; i < n; i++) { const cx = (i + 0.5) * (w / n) + (r() - 0.5) * w / n * 0.6, ph = hmin + r() * (hmax - hmin), pw = ph * (1.2 + r() * 0.6); const top = base - ph;
      g += `<path d="M${cx - pw} ${base + 40 * U}L${cx} ${top}L${cx + pw} ${base + 40 * U}Z" fill="${col}"/>`;
      g += `<path d="M${cx} ${top}L${cx - pw * 0.28} ${top + ph * 0.28}L${cx - pw * 0.12} ${top + ph * 0.22}L${cx} ${top + ph * 0.32}L${cx + pw * 0.14} ${top + ph * 0.22}L${cx + pw * 0.28} ${top + ph * 0.28}Z" fill="${capCol}"/>`; } return g; };
  // choinki
  const tree = (x, y, t, col, snow) => { let g = `<rect x="${x - t * 0.06}" y="${y - t * 0.12}" width="${t * 0.12}" height="${t * 0.14}" fill="#0b1626"/>`;
    for (let k = 0; k < 3; k++) { const ty = y - t * 0.1 - k * t * 0.27, tw = t * (0.42 - k * 0.1), th = t * 0.42; g += `<path d="M${x - tw} ${ty}L${x} ${ty - th}L${x + tw} ${ty}Z" fill="${col}"/><path d="M${x - tw * 0.8} ${ty - th * 0.12}Q${x} ${ty - th * 0.3} ${x + tw * 0.8} ${ty - th * 0.12}L${x} ${ty - th}Z" fill="${snow}" opacity=".85"/>`; } return g; };
  let trees = ''; for (let i = 0; i < 16; i++) { const left = i < 8; const x = left ? r() * w * 0.24 : w - r() * w * 0.24; const t = (120 + r() * 160) * U; trees += tree(x, h * 0.9 + r() * 20 * U, t, i % 3 ? '#0f2c4a' : '#143a5c', '#e8f6ff'); }
  // gwiazdy i płatki
  let stars = ''; for (let i = 0; i < 140 * (w * h) / (1024 * 1024); i++) stars += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h * 0.6).toFixed(0)}" r="${((0.6 + r() * 1.6) * U).toFixed(1)}" fill="#fff" opacity="${(0.3 + r() * 0.7).toFixed(2)}"/>`;
  let snow = ''; for (let i = 0; i < 160 * (w * h) / (1024 * 1024); i++) { const big = r() < 0.15; snow += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${((big ? 5 + r() * 7 : 1.2 + r() * 3) * U).toFixed(1)}" fill="#fff" opacity="${(big ? 0.35 + r() * 0.3 : 0.5 + r() * 0.5).toFixed(2)}"${big ? ' filter="url(#blur)"' : ''}/>`; }
  let flakes = ''; for (let i = 0; i < 7; i++) { const x = r() * w, y = r() * h * 0.75, sc = (12 + r() * 16) * U; flakes += `<g transform="translate(${x} ${y}) rotate(${r() * 60})" stroke="#fff" stroke-width="${2.2 * U}" stroke-linecap="round" opacity=".55">${[0, 60, 120].map(a => `<path transform="rotate(${a})" d="M0 ${-sc}V${sc}M${-sc * 0.3} ${-sc * 0.7}L0 ${-sc * 0.45}L${sc * 0.3} ${-sc * 0.7}M${-sc * 0.3} ${sc * 0.7}L0 ${sc * 0.45}L${sc * 0.3} ${sc * 0.7}"/>`).join('')}</g>`; }
  return `<defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050d24"/><stop offset=".45" stop-color="#0f2f63"/><stop offset=".8" stop-color="#2a6cb3"/><stop offset="1" stop-color="#7cc3ff"/></linearGradient>
    <linearGradient id="aur1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7affd4" stop-opacity="0"/><stop offset=".5" stop-color="#5fffc8" stop-opacity=".55"/><stop offset="1" stop-color="#3fa9ff" stop-opacity="0"/></linearGradient>
    <linearGradient id="aur2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b48cff" stop-opacity="0"/><stop offset=".5" stop-color="#9a7bff" stop-opacity=".45"/><stop offset="1" stop-color="#4fb8ff" stop-opacity="0"/></linearGradient>
    <radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#bfe9ff" stop-opacity=".55"/><stop offset=".5" stop-color="#6cc4ff" stop-opacity=".18"/><stop offset="1" stop-color="#6cc4ff" stop-opacity="0"/></radialGradient>
    <radialGradient id="vig" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#020814" stop-opacity=".7"/></radialGradient>
    <filter id="aurb" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="${22 * U}"/></filter>
    <pattern id="half" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4" cy="4" r="1.3" fill="#020a18"/></pattern>
  </defs>
  <rect width="${w}" height="${h}" fill="url(#sky)"/>
  ${stars}
  <g filter="url(#aurb)">
    <path d="M${-w * 0.1} ${h * 0.32} C${w * 0.2} ${h * 0.05} ${w * 0.45} ${h * 0.45} ${w * 0.7} ${h * 0.18} S${w * 1.05} ${h * 0.1} ${w * 1.1} ${h * 0.22} L${w * 1.1} ${h * 0.36} C${w * 0.9} ${h * 0.26} ${w * 0.8} ${h * 0.4} ${w * 0.65} ${h * 0.34} S${w * 0.25} ${h * 0.28} ${-w * 0.1} ${h * 0.46}Z" fill="url(#aur1)"/>
    <path d="M${-w * 0.1} ${h * 0.18} C${w * 0.3} ${h * 0.3} ${w * 0.5} ${h * 0.02} ${w * 1.1} ${h * 0.12} L${w * 1.1} ${h * 0.2} C${w * 0.6} ${h * 0.12} ${w * 0.35} ${h * 0.4} ${-w * 0.1} ${h * 0.26}Z" fill="url(#aur2)"/>
  </g>
  <circle cx="${w * mx}" cy="${h * 0.14}" r="${46 * U}" fill="#f2fbff"/><circle cx="${w * mx + 18 * U}" cy="${h * 0.14 - 10 * U}" r="${40 * U}" fill="#0b2148" opacity=".0"/>
  <circle cx="${w * mx}" cy="${h * 0.14}" r="${90 * U}" fill="#dff3ff" opacity=".12"/>
  <circle cx="${w * mx - 14 * U}" cy="${h * 0.14 + 8 * U}" r="${9 * U}" fill="#cfe4f3"/><circle cx="${w * mx + 16 * U}" cy="${h * 0.14 - 14 * U}" r="${6 * U}" fill="#cfe4f3"/>
  ${peaks(h * 0.74, 5, 160 * U, 300 * U, '#1b4778', '#dceffd')}
  ${ridge(h * 0.8, 50 * U, 60 * U, '#123764', 1)}
  <rect width="${w}" height="${h}" fill="url(#half)" opacity=".12"/>
  <ellipse cx="${w / 2}" cy="${h * 0.45}" rx="${w * 0.45}" ry="${h * 0.42}" fill="url(#glow)"/>
  <path d="M0 ${h * 0.84} Q${w * 0.25} ${h * 0.78} ${w * 0.5} ${h * 0.84} T${w} ${h * 0.82} V${h} H0 Z" fill="#cfeaff"/>
  ${trees}
  <path d="M0 ${h * 0.91} Q${w * 0.3} ${h * 0.86} ${w * 0.6} ${h * 0.92} T${w} ${h * 0.89} V${h} H0 Z" fill="#fff"/>
  <path d="M0 ${h * 0.95} Q${w * 0.4} ${h * 0.92} ${w} ${h * 0.96} V${h} H0 Z" fill="#e3f4ff"/>
  ${flakes}${snow}
  <rect width="${w}" height="${h}" fill="url(#vig)"/>`;
}


// ---------- ikony ----------
const ICON = {
  gift: `<rect x="-46" y="-14" width="92" height="62" rx="8"/><rect x="-52" y="-34" width="104" height="26" rx="8"/>
    <path d="M-8 -34 V48 M8 -34 V48" stroke-width="5"/>
    <path d="M0 -34 Q-30 -66 -40 -46 Q-44 -34 0 -34 Q30 -66 40 -46 Q44 -34 0 -34 Z"/>`,
  percent: `<path d="${(() => { let p = ''; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, rr = i % 2 ? 50 : 62; p += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr).toFixed(1); } return p + 'Z'; })()}"/>
    <text x="0" y="4" font-family="Lucky" font-size="58" text-anchor="middle" dominant-baseline="middle" fill="${C.ink}" stroke="none">%</text>`,
  sale: `<path d="${(() => { let p = ''; for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, rr = i % 2 ? 50 : 62; p += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr).toFixed(1); } return p + 'Z'; })()}"/>
    <text x="0" y="-12" font-family="Lucky" font-size="40" text-anchor="middle" dominant-baseline="middle" fill="${C.ink}" stroke="none">10</text>
    <text x="0" y="24" font-family="Lucky" font-size="28" text-anchor="middle" dominant-baseline="middle" fill="${C.ink}" stroke="none">ZŁ</text>`,
  megaphone: `<path d="M-44 -16 L10 -44 Q18 -48 18 -38 V38 Q18 48 10 44 L-44 16 Z"/>
    <rect x="-58" y="-18" width="18" height="36" rx="6"/>
    <path d="M-40 16 L-30 48 Q-28 54 -20 52 L-12 50 Q-6 48 -8 42 L-16 22 Z"/>
    <path d="M32 -22 Q44 -26 50 -34 M34 0 H54 M32 22 Q44 26 50 34" fill="none" stroke-linecap="round"/>`,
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
    <circle r="30" fill="#fff"/>
    <path d="M-14 0 L-3 11 L16 -10" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`,
  review: `<path d="${(() => { let p = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, rr = i % 2 ? 24 : 56; p += (i ? 'L' : 'M') + (Math.cos(a) * rr).toFixed(1) + ' ' + (Math.sin(a) * rr + 4).toFixed(1); } return p + 'Z'; })()}"/>
    <circle cx="-12" cy="-6" r="5" fill="#fff" stroke="none" opacity=".8"/>`,
};
function icon(kind, x, y, sc = 1, rot = 0) {
  const body = ICON[kind];
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">
    <g stroke="#fff" stroke-width="22" stroke-linejoin="round" fill="#fff" filter="url(#shadow)">${body.replace(/fill="[^"]*"/g, 'fill="#fff"').replace(/<text[\s\S]*?<\/text>/g, '')}</g>
    <g stroke="${C.ink}" stroke-width="7" stroke-linejoin="round" fill="url(#iceg2)">${body}</g>
  </g>`;
}

const BANNERS = [
  { file: 'baner-powitalnia', title: 'Powitalnia', sub: 'Witaj na serwerze WinterCode!', icon: 'welcome' },
  { file: 'baner-cennik', title: 'Cennik', sub: 'Sprawdź nasze ceny', icon: 'price' },
  { file: 'baner-weryfikacja', title: 'Weryfikacja', sub: 'Zweryfikuj się, aby wejść', icon: 'verify' },
  { file: 'baner-tickety', title: 'Tickety', sub: 'Potrzebujesz pomocy? Otwórz ticket', icon: 'ticket' },
  { file: 'baner-legit-check', title: 'Legit Check', sub: 'Sprawdzone transakcje', icon: 'legit' },
  { file: 'baner-rekrutacja', title: 'Rekrutacja', pill: '❄ SZUKAMY DEVELOPERÓW', sub: 'Masz pasję do kodowania? Dołącz do WinterCode!', icon: 'megaphone' },
  { file: 'baner-promocja-exchange', title: 'Promocja', pill: '❄ BOT EXCHANGE', sub: 'Tylko dziś za jedyne 10 zł!', icon: 'sale', ix: 1112, iy: 112, is: 0.92 },
  { file: 'baner-konkurs', title: 'Konkurs', sub: 'Dołącz i wygraj nagrody!', icon: 'gift' },
  { file: 'baner-promocja', title: 'Promocja', sub: 'Złap okazję, zanim zniknie!', icon: 'percent', ix: 1112, iy: 112, is: 0.92 },
  { file: 'baner-opinie', title: 'Opinie', sub: 'Co mówią nasi klienci', icon: 'review' },
];
function bannerPage(b, i) {
  const W = 1200, H = 400;
  const svg = `<defs><clipPath id="frame"><rect width="${W}" height="${H}" rx="44"/></clipPath>
      <linearGradient id="iceg2" x1="0" y1="-50" x2="0" y2="50" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="${C.ice}"/><stop offset="1" stop-color="${C.sky}"/></linearGradient></defs>
    <g clip-path="url(#frame)">${bgWinter(W, H, 40 + i * 13, 0.79)}
      ${flake({ cx: 205, cy: 200, s: 1.12, rot: 8 + i * 4 })}
      ${icon(b.icon, b.ix || 1100, b.iy || 96, b.is || 0.78, 10)}
    </g>
    <rect x="4" y="4" width="${W - 8}" height="${H - 8}" rx="42" fill="none" stroke="${C.sky}" stroke-width="5"/>
    <rect x="13" y="13" width="${W - 26}" height="${H - 26}" rx="34" fill="none" stroke="#fff" stroke-width="2" opacity=".45" stroke-dasharray="2 10" stroke-linecap="round"/>`;
  const html = `
    <div style="position:absolute;left:390px;right:40px;top:0;bottom:30px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px">
      <div style="font-family:Fred;font-weight:700;font-size:22px;color:#fff;background:${C.ink}d9;border:3px solid ${C.sky};border-radius:999px;padding:7px 22px;letter-spacing:.06em;box-shadow:0 6px 14px #04101f80;transform:rotate(-2deg)">${b.pill || '❄ WINTERCODE'}</div>
      <div data-fit="620" style="transform-origin:center;margin-top:8px">${sticker(b.title.toUpperCase(), { size: 112, grad: `#fff 0%,${C.ice} 55%,${C.sky} 100%`, snow: true })}</div>
      <div style="font-family:Fred;font-weight:700;font-size:27px;color:#fff;text-shadow:0 3px 0 ${C.ink},0 0 12px #000a">${b.sub}</div>
    </div>`;
  return page(W, H, svg, html);
}

const jobs = [
  // sam znak (śnieżynka), przezroczyste tło
  ['wintercode-znak', 1024, 1024, page(1024, 1024, flake({ cx: 512, cy: 512, s: 3.3, rot: 8 }))],
  // logo pełne: znak + napis, przezroczyste
  ['wintercode-logo', 1024, 1024, page(1024, 1024, flake({ cx: 512, cy: 330, s: 2.3, rot: 8 }),
    `<div style="position:absolute;left:0;right:0;bottom:70px;display:flex;justify-content:center">${wordmark(230)}</div>`)],
  // logo poziome, przezroczyste
  ['wintercode-logo-poziome', 1500, 560, page(1500, 560, flake({ cx: 290, cy: 280, s: 1.95, rot: 8 }),
    `<div style="position:absolute;left:560px;right:20px;top:0;bottom:0;display:flex;align-items:center;justify-content:center">${wordmark(210)}</div>`)],
  // ikona serwera z tłem
  ['wintercode-ikona', 1024, 1024, page(1024, 1024, bgWinter(1024, 1024, 7) + flake({ cx: 512, cy: 300, s: 2.0, rot: 8 }),
    `<div style="position:absolute;left:0;right:0;bottom:150px;display:flex;justify-content:center">${wordmark(215)}</div>`, '#06142b')],
  // ikona: sama śnieżynka na tle
  ['wintercode-ikona-sniezynka', 1024, 1024, page(1024, 1024, bgWinter(1024, 1024, 7) + flake({ cx: 512, cy: 470, s: 2.9, rot: 8 }), '', '#06142b')],
  // samo tło (bez logo)
  ['wintercode-tlo', 1920, 1080, page(1920, 1080, bgWinter(1920, 1080, 11), '', '#06142b')],
  // logo na tle – szerokie (baner serwera 16:9)
  ['wintercode-baner-serwera', 1920, 1080, page(1920, 1080, bgWinter(1920, 1080, 11, 0.1) + flake({ cx: 600, cy: 470, s: 3.0, rot: 8 }),
    `<div style="position:absolute;left:900px;right:120px;top:0;bottom:180px;display:flex;align-items:center;justify-content:center">${wordmark(270)}</div>`, '#06142b')],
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
