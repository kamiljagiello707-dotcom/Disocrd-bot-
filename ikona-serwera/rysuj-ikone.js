// Ikona serwera: niebieska tarcza battle royale (kilof + piorun burzy) + czerwona czapka Mikołaja – autorski projekt
const fs = require('fs');
const { chromium } = require('playwright');
const OUT = process.argv[2];
const N = '#0A1A4A'; // granatowy kontur
const snieg = Array.from({ length: 26 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180, r = 330 + ((i * 53) % 150);
  const x = 512 + Math.cos(a) * r, y = 512 + Math.sin(a) * r * 0.95, s = 5 + ((i * 7) % 9);
  return `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s}" fill="#fff" opacity="${(0.45 + ((i * 13) % 50) / 100).toFixed(2)}"/>`;
}).join('');
const gwiazdka = (x, y, s, o = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -40 L9 -9 L40 0 L9 9 L0 40 L-9 9 L-40 0 L-9 -9 Z" fill="#fff" opacity="${o}"/>`;
const kilof = (rot) => `<g transform="translate(512 610) rotate(${rot})" filter="url(#cien)">
 <rect x="-21" y="-175" width="42" height="370" rx="18" fill="url(#rac)" stroke="${N}" stroke-width="14"/>
 <rect x="-12" y="-150" width="9" height="320" rx="4" fill="#fff" opacity=".3"/>
 <rect x="-26" y="120" width="52" height="70" rx="14" fill="#0F2A6E" stroke="${N}" stroke-width="12"/>
 <path d="M-180 -92 Q0 -318 180 -92 Q0 -212 -180 -92 Z" fill="url(#stal)" stroke="${N}" stroke-width="14" stroke-linejoin="round"/>
 <path d="M-128 -150 Q0 -262 128 -150" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"/>
 <rect x="-34" y="-222" width="68" height="70" rx="12" fill="#1C4BC2" stroke="${N}" stroke-width="12"/>
 <rect x="-24" y="-214" width="16" height="50" rx="6" fill="#fff" opacity=".35"/>
</g>`;
const promienie = Array.from({ length: 12 }, (_, i) => `<path d="M512 470 L${512 + Math.cos((i * 30 * Math.PI) / 180 - 0.09) * 900} ${470 + Math.sin((i * 30 * Math.PI) / 180 - 0.09) * 900} L${512 + Math.cos((i * 30 * Math.PI) / 180 + 0.09) * 900} ${470 + Math.sin((i * 30 * Math.PI) / 180 + 0.09) * 900} Z" fill="#fff" opacity=".06"/>`).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
<defs>
 <radialGradient id="tlo" cx=".5" cy=".44" r=".7"><stop offset="0" stop-color="#5CC8FF"/><stop offset=".45" stop-color="#1E6BEB"/><stop offset="1" stop-color="#081A5C"/></radialGradient>
 <linearGradient id="tarcza" x1="0" y1="0" x2=".2" y2="1"><stop offset="0" stop-color="#6FD0FF"/><stop offset=".55" stop-color="#1F7BF2"/><stop offset="1" stop-color="#0F3FB0"/></linearGradient>
 <linearGradient id="stal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".6" stop-color="#D8EEFF"/><stop offset="1" stop-color="#8CC4F0"/></linearGradient>
 <linearGradient id="rac" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7DB4FF"/><stop offset=".5" stop-color="#3B74E8"/><stop offset="1" stop-color="#1D3F9E"/></linearGradient>
 <linearGradient id="piorun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#8FE3FF"/></linearGradient>
 <linearGradient id="czerw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF5A4E"/><stop offset=".55" stop-color="#E3192B"/><stop offset="1" stop-color="#9E0A18"/></linearGradient>
 <linearGradient id="futro" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#CFE3FF"/></linearGradient>
 <filter id="cien" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="#020A2E" flood-opacity=".6"/></filter>
 <filter id="glow" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="12" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
 <clipPath id="tarczaClip"><path d="M512 250 L774 318 Q786 612 512 892 Q238 612 250 318 Z"/></clipPath>
</defs>
<rect width="1024" height="1024" fill="url(#tlo)"/>
${promienie}
${snieg}
${gwiazdka(170, 300, 0.7, 0.9)}${gwiazdka(860, 640, 0.9)}${gwiazdka(820, 250, 0.5, 0.8)}${gwiazdka(200, 760, 0.55, 0.8)}

<!-- tarcza -->
<g filter="url(#cien)">
 <path d="M512 250 L774 318 Q786 612 512 892 Q238 612 250 318 Z" fill="${N}" stroke="${N}" stroke-width="64" stroke-linejoin="round"/>
 <path d="M512 250 L774 318 Q786 612 512 892 Q238 612 250 318 Z" fill="url(#tarcza)" stroke="#FFFFFF" stroke-width="22" stroke-linejoin="round"/>
</g>
<g clip-path="url(#tarczaClip)">
 <path d="M250 318 L512 250 L774 318 Q700 420 512 430 Q330 440 250 318 Z" fill="#fff" opacity=".18"/>
 <path d="M512 250 L512 892 Q786 612 774 318 Z" fill="#000" opacity=".10"/>
</g>

<!-- dwa skrzyżowane kilofy -->
${kilof(-34)}${kilof(34)}
<!-- piorun burzy -->
<g filter="url(#glow)">
 <path d="M548 418 L452 618 L518 618 L486 806 L604 574 L536 574 L588 418 Z" fill="url(#piorun)" stroke="${N}" stroke-width="16" stroke-linejoin="round"/>
 <path d="M548 436 L474 600 L500 600 L560 436 Z" fill="#fff" opacity=".7"/>
</g>

<!-- czapka Mikołaja na tarczy -->
<g transform="rotate(-16 430 300)" filter="url(#cien)" stroke="${N}" stroke-width="16" stroke-linejoin="round">
 <path d="M250 330 Q300 150 470 120 Q620 95 690 200 Q730 260 760 330 Q620 300 500 302 Q370 304 250 330 Z" fill="url(#czerw)"/>
 <path d="M470 120 Q620 95 690 200 Q730 260 760 330 Q700 230 640 210 Q560 180 470 120 Z" fill="#000" opacity=".16" stroke="none"/>
 <path d="M330 250 Q380 165 470 140" fill="none" stroke="#fff" stroke-width="14" stroke-linecap="round" opacity=".35"/>
 <path d="M688 196 Q770 210 800 300" fill="none" stroke="url(#czerw)" stroke-width="70" stroke-linecap="round"/>
 <path d="M688 196 Q770 210 800 300" fill="none" stroke="${N}" stroke-width="0"/>
 <path d="M230 318 Q236 290 268 292 Q300 270 332 288 Q366 268 400 286 Q436 266 470 284 Q506 264 540 282 Q576 264 610 282 Q646 266 680 286 Q716 272 748 292 Q782 298 780 330 Q784 362 752 368 Q716 388 682 372 Q646 392 612 374 Q576 392 540 374 Q506 392 470 374 Q436 392 400 374 Q366 392 332 374 Q298 390 268 370 Q232 366 230 340 Z" fill="url(#futro)"/>
 <circle cx="804" cy="318" r="58" fill="url(#futro)"/>
 <circle cx="788" cy="300" r="16" fill="#fff" stroke="none"/>
</g>
</svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1024, height: 1024 } });
  await p.setContent(`<html><head><style>html,body{margin:0}</style></head><body>${svg}</body></html>`);
  await p.screenshot({ path: OUT, clip: { x: 0, y: 0, width: 1024, height: 1024 } });
  await b.close();
})();
