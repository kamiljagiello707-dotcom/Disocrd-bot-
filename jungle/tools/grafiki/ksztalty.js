// 🐒 Kształty, których nie było w poprzednich botach: SVG → białe PNG 512×512 w ksztalty/ (potrzebny playwright; odpala się raz)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const K = 'fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"';
const SVG = {
  // emotki
  strzalka: `<path fill="#fff" stroke="#fff" stroke-width="5" stroke-linejoin="round" d="M22 50h38V32l44 32-44 32V78H22z"/>`,
  wymiana: `<g ${K}><path d="M24 74V52a12 12 0 0 1 12-12h52"/><path d="M74 24l16 16-16 16"/><path d="M104 54v22a12 12 0 0 1-12 12H40"/><path d="M54 72L38 88l16 16"/></g>`,
  kalkulator: `<path fill="#fff" fill-rule="evenodd" d="M38 18h52a10 10 0 0 1 10 10v72a10 10 0 0 1-10 10H38a10 10 0 0 1-10-10V28a10 10 0 0 1 10-10zm3 13v18h46V31zM41 60v10h12V60zm17 0v10h12V60zm17 0v10h12V60zM41 79v18h12V79zm17 0v10h12V79zm17 0v10h12V79z"/>`,
  wplata: `<g ${K}><path d="M64 20v46"/><path d="M45 48l19 19 19-19"/><path d="M22 72v24a10 10 0 0 0 10 10h64a10 10 0 0 0 10-10V72"/></g>`,
  wyplata: `<g ${K}><path d="M64 68V22"/><path d="M45 40l19-19 19 19"/><path d="M22 72v24a10 10 0 0 0 10 10h64a10 10 0 0 0 10-10V72"/></g>`,
  kodblik: `<path fill="#fff" fill-rule="evenodd" d="M24 34h80a9 9 0 0 1 9 9v42a9 9 0 0 1-9 9H24a9 9 0 0 1-9-9V43a9 9 0 0 1 9-9zm12 22a8 8 0 1 0 .01 0zm28 0a8 8 0 1 0 .01 0zm28 0a8 8 0 1 0 .01 0z"/>`,
  wplatomat: `<path fill="#fff" fill-rule="evenodd" d="M24 20h80a8 8 0 0 1 8 8v26a8 8 0 0 1-8 8H24a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8zm6 17v9h68v-9z"/><path fill="#fff" fill-rule="evenodd" d="M36 51h56v48a9 9 0 0 1-9 9H45a9 9 0 0 1-9-9zm28 19a13 13 0 1 0 .01 0z"/>`,
  pscbez: `<g ${K} stroke-width="8"><path d="M22 42V28h16M90 28h16v14M106 86v14H90M38 100H22V86"/></g><path fill="#fff" d="M38 44h8v40h-8zM52 44h5v40h-5zM63 44h9v40h-9zM78 44h4v40h-4zM87 44h5v40h-5z" /><path stroke="#000" stroke-width="20" stroke-linecap="round" d="M30 104L98 24"/><path stroke="#fff" stroke-width="9" stroke-linecap="round" d="M30 104L98 24"/>`,
  vinted: `<path fill="#fff" stroke="#fff" stroke-width="6" stroke-linejoin="round" d="M46 24c4 9 32 9 36 0l26 15-11 23-11-5v47H42V57l-11 5-11-23z"/>`,
  // rangi
  r_seller: `<g fill="none" stroke="#fff" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"><path d="M18 58a46 46 0 0 1 80-24"/><path d="M110 70a46 46 0 0 1-80 24"/></g><path fill="#fff" stroke="#fff" stroke-width="7" stroke-linejoin="round" d="M110 16v32H78zM18 112V80h32z"/><circle cx="64" cy="64" r="17" fill="#fff"/>`,
  r_client: `<g fill="#fff"><ellipse cx="26" cy="58" rx="12.5" ry="16.5" transform="rotate(-22 26 58)"/><ellipse cx="49" cy="32" rx="13" ry="18" transform="rotate(-7 49 32)"/><ellipse cx="79" cy="32" rx="13" ry="18" transform="rotate(7 79 32)"/><ellipse cx="102" cy="58" rx="12.5" ry="16.5" transform="rotate(22 102 58)"/><path d="M64 58c20 0 38 23 34 41-3 13-18 13-34 9-16 4-31 4-34-9-4-18 14-41 34-41z"/></g>`,
  r_member: `<path fill="#fff" d="M112 14C58 10 14 34 20 82c1 8 3 13 6 17L12 114c-3 4 3 10 7 7l16-15c5 3 11 5 19 5C98 111 116 66 112 14z"/>`,
};
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 512, height: 512 } });
  for (const [n, s] of Object.entries(SVG)) {
    await p.setContent(`<body style="margin:0;background:#000"><svg width="512" height="512" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg">${s}</svg>`);
    fs.writeFileSync(path.join(__dirname, 'ksztalty', `${n}.png`), await p.screenshot());
  }
  await b.close();
})();
