// WinterCode – logo (SVG/HTML -> PNG przez Playwright)
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const OUT = process.argv[2] || path.join(__dirname, 'winter');
fs.mkdirSync(OUT, { recursive: true });
const F = (p) => 'data:font/woff2;base64,' + fs.readFileSync(path.join(__dirname, 'node_modules/@fontsource', p)).toString('base64');
const FONTS = `
@font-face{font-family:Lucky;src:url(${F('luckiest-guy/files/luckiest-guy-latin-400-normal.woff2')})}
@font-face{font-family:Fred;font-weight:700;src:url(${F('fredoka/files/fredoka-latin-700-normal.woff2')})}`;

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
      for(let i=0;i<t.length;i++){ range.setStart(t,i);range.setEnd(t,i+1); const r=range.getBoundingClientRect();
        const x=r.left-hb.left, w=r.width, y=fs*0.06;
        const d='M'+(x+w*0.02)+' '+(y+fs*0.06)+' Q'+(x+w*0.1)+' '+(y-fs*0.1)+' '+(x+w*0.5)+' '+(y-fs*0.09)+' Q'+(x+w*0.92)+' '+(y-fs*0.1)+' '+(x+w*0.98)+' '+(y+fs*0.05)
          +' Q'+(x+w*0.86)+' '+(y+fs*0.1)+' '+(x+w*0.78)+' '+(y+fs*0.07)+' Q'+(x+w*0.7)+' '+(y+fs*(i%2?0.2:0.24))+' '+(x+w*0.6)+' '+(y+fs*0.08)
          +' Q'+(x+w*0.4)+' '+(y+fs*0.13)+' '+(x+w*0.28)+' '+(y+fs*0.08)+' Q'+(x+w*0.18)+' '+(y+fs*(i%2?0.17:0.13))+' '+(x+w*0.1)+' '+(y+fs*0.09)+' Z';
        svg+='<path d="'+d+'" fill="#fff" stroke="${C.ink}" stroke-width="'+(fs*0.045)+'" stroke-linejoin="round"/>';
        svg+='<circle cx="'+(x+w*0.3)+'" cy="'+(y-fs*0.02)+'" r="'+(fs*0.018)+'" fill="${C.ice}"/>';
      }
      cap.innerHTML=svg+'</svg>';
    });
    document.body.dataset.ready=1;
  });
  </script></body></html>`;
}

function wordmark(size) {
  return `<div style="display:flex;flex-direction:column;align-items:center">
    <div style="transform:rotate(-4deg)">${sticker('Winter', { size, grad: `${C.ice} 0%,${C.sky} 45%,${C.blue} 100%`, snow: true })}</div>
    <div style="transform:rotate(-4deg);margin-top:-${size * 0.08}px">${sticker('Code', { size: size * 0.82, grad: `#fff 50%,${C.ice}` })}</div></div>`;
}

function bgWinter(w, h, seed = 5) {
  let s = seed; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  let dots = '';
  for (let i = 0; i < (w * h) / 2500; i++) dots += `<circle cx="${(r() * w).toFixed(0)}" cy="${(r() * h).toFixed(0)}" r="${(1 + r() * 4).toFixed(1)}" fill="#fff" opacity="${(0.25 + r() * 0.7).toFixed(2)}"${r() < 0.3 ? ' filter="url(#blur)"' : ''}/>`;
  return `<defs><radialGradient id="wbg" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="#2e6fb8"/><stop offset=".55" stop-color="#143a6e"/><stop offset="1" stop-color="#06142b"/></radialGradient>
    <pattern id="half" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="4" cy="4" r="1.4" fill="#020a18"/></pattern></defs>
    <rect width="${w}" height="${h}" fill="url(#wbg)"/><rect width="${w}" height="${h}" fill="url(#half)" opacity=".2"/>
    <path d="M0 ${h * 0.86} Q${w * 0.25} ${h * 0.78} ${w * 0.5} ${h * 0.85} T${w} ${h * 0.82} V${h} H0 Z" fill="#dff3ff" opacity=".9"/>
    <path d="M0 ${h * 0.92} Q${w * 0.3} ${h * 0.86} ${w * 0.6} ${h * 0.93} T${w} ${h * 0.9} V${h} H0 Z" fill="#fff"/>
    ${dots}`;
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
  ['wintercode-ikona', 1024, 1024, page(1024, 1024, bgWinter(1024, 1024) + flake({ cx: 512, cy: 300, s: 2.0, rot: 8 }),
    `<div style="position:absolute;left:0;right:0;bottom:120px;display:flex;justify-content:center">${wordmark(215)}</div>`, '#06142b')],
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
