// Rysuje warstwy naszywki (orzeł, wstęga, napis) do osobnych PNG – potem tekstury.py robi z nich haft.
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const W = 1480, H = 1636, OUT = process.argv[2];
const godlo = fs.readFileSync(path.join(__dirname, 'godlo.svg'), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/fill:#dc143c/g, 'fill:none');
const strona = (tresc, tlo = 'transparent') => `<!doctype html><style>*{margin:0}body{width:${W}px;height:${H}px;background:${tlo};position:relative;overflow:hidden}svg{position:absolute}</style><div style="position:absolute;inset:0;transform:translate(0,34px) scale(.85);transform-origin:740px 750px">${tresc}</div>`;
const luk = 'M 248 1262 Q 740 1452 1232 1262';
const wstega = `M 232 1118 Q 740 1290 1248 1118 L 1300 1330 Q 740 1530 180 1330 Z`;
const ogonL = 'M 372 1150 L 232 1118 L 262 1010 L 190 930 L 306 900 L 330 800 L 452 878 L 500 1010 L 420 1050 Z';
const ogonP = 'M 1108 1150 L 1248 1118 L 1218 1010 L 1290 930 L 1174 900 L 1150 800 L 1028 878 L 980 1010 L 1060 1050 Z';
const warstwy = {
  orzel: `<div style="position:absolute;left:0;top:0">${godlo.replace(/width="3158.385"\s+height="3715.7471"/, `viewBox="0 0 3158.385 3715.7471" width="1230" height="1447"`).replace('<svg', '<svg style="left:125px;top:8px"')}</div>`,
  ogony: `<svg width="${W}" height="${H}"><path d="${ogonL}" fill="#fff"/><path d="${ogonP}" fill="#fff"/></svg>`,
  wstega: `<svg width="${W}" height="${H}"><path d="${wstega}" fill="#fff"/></svg>`,
  scieg: `<svg width="${W}" height="${H}" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="34 7" stroke-linecap="round"><path d="${wstega}"/></svg>`,
  sciegogony: `<svg width="${W}" height="${H}" fill="none" stroke="#fff" stroke-width="9" stroke-dasharray="32 7" stroke-linecap="round"><path d="${ogonL}"/><path d="${ogonP}"/></svg>`,
  napis: `<svg width="${W}" height="${H}"><path id="l" d="${luk}" transform="translate(0,43)" fill="none"/><text font-family="Liberation Sans" font-weight="700" font-size="172" letter-spacing="24" text-anchor="middle" fill="#fff" stroke="#fff" stroke-width="5"><textPath href="#l" startOffset="50.6%">POLICJA</textPath></text></svg>`,
};
(async () => {
  const b = await chromium.launch(); const s = await b.newPage({ viewport: { width: W, height: H } });
  for (const [n, t] of Object.entries(warstwy)) { await s.setContent(strona(t)); await s.screenshot({ path: path.join(OUT, n + '.png'), omitBackground: true }); }
  await s.setContent(strona(['ogony', 'sciegogony', 'orzel', 'wstega', 'scieg'].map(k => warstwy[k].replace(/fill="#fff"/g, 'fill="#5b8fd6"')).join('') + warstwy.napis, '#1b2550')); await s.screenshot({ path: path.join(OUT, '_razem.png') });
  await b.close();
})();
