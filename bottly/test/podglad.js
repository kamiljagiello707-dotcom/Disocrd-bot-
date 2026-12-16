// Podgląd wiadomości do PNG (szerokość telefonu). Wymaga Playwright: npm i -D playwright && npx playwright install chromium
// Uruchom po `npm test`: node test/podglad.js [skala]
const fs = require('fs');
const path = require('path');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Brak Playwright – zainstaluj: npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const ROOT = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'podglad');
const { emotki, zapis } = JSON.parse(fs.readFileSync(path.join(OUT, 'wiadomosci.json'), 'utf8'));
const skala = Number(process.argv[2]) || 1;

const data = (p) => `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const emotkaSrc = (id) => (emotki[id] ? data(path.join(ROOT, 'emotki', `${emotki[id]}.png`)) : '');
const NAZWY = {};

function inline(s) {
  let h = esc(s);
  const kody = [];
  h = h.replace(/`([^`\n]+)`/g, (_, c) => {
    kody.push(c);
    return `\u0000${kody.length - 1}\u0000`;
  });
  h = h
    .replace(/&lt;a?:(\w+):(\d+)&gt;/g, (_, n, id) => `<img class="em" src="${emotkaSrc(id)}" alt="${n}">`)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/&lt;@&amp;(\d+)&gt;/g, () => '<span class="men role">@🛠️ ˈ Obsługa</span>')
    .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="men">@${NAZWY[id] || 'kuba_gamer'}</span>`)
    .replace(/&lt;#(\d+)&gt;/g, () => '<span class="men">#kanał</span>')
    .replace(/&lt;t:(\d+):(\w)&gt;/g, (_, t, f) => `<span class="ts">${f === 'R' ? (Number(t) * 1000 > Date.now() ? 'za 20 sekund' : '2 minuty temu') : '16.12.2026 12:00'}</span>`);
  return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${kody[i]}</code>`);
}

function md(src) {
  const out = [];
  String(src)
    .split('\n')
    .forEach((linia) => {
      let cytat = false;
      if (/^>\s?/.test(linia)) {
        cytat = true;
        linia = linia.replace(/^>\s?/, '');
      }
      let h;
      const blok = /^(#\s*)?```(.*)```$/.exec(linia);
      if (blok) h = `<div class="cb ${blok[1] ? 'big' : ''}">${esc(blok[2])}</div>`;
      else if (/^-#\s/.test(linia)) h = `<div class="sub">${inline(linia.slice(3))}</div>`;
      else if (/^###\s/.test(linia)) h = `<div class="h3">${inline(linia.slice(4))}</div>`;
      else if (/^-\s/.test(linia)) h = `<div class="li">• ${inline(linia.slice(2))}</div>`;
      else h = `<div>${inline(linia) || '&nbsp;'}</div>`;
      out.push(cytat ? `<div class="q">${h}</div>` : h);
    });
  return out.join('');
}

function komponent(c) {
  switch (c.type) {
    case 17:
      return `<div class="kont" style="--ac:#${(c.accent_color ?? 0x4e5058).toString(16).padStart(6, '0')}">${c.components.map(komponent).join('')}</div>`;
    case 10:
      return `<div class="td">${md(c.content)}</div>`;
    case 14:
      return '<hr>';
    case 9:
      return `<div class="sek"><div class="sekt">${c.components.map(komponent).join('')}</div>${c.accessory?.type === 11 ? '<div class="thumb"></div>' : komponent(c.accessory)}</div>`;
    case 12:
      return c.items
        .map((it) => {
          const n = it.media.url.replace('attachment://baner-', '').replace('.png', '');
          const p = path.join(ROOT, 'assets', 'banery', `${n}.png`);
          return fs.existsSync(p) ? `<img class="baner" src="${data(p)}">` : '';
        })
        .join('');
    case 13:
      return `<div class="plik">📄 <span>${esc(c.file.url.replace('attachment://', ''))}</span></div>`;
    case 1:
      return `<div class="rzad">${c.components.map(komponent).join('')}</div>`;
    case 2: {
      const em = c.emoji?.id ? `<img class="em" src="${emotkaSrc(c.emoji.id)}">` : c.emoji?.name ? `${c.emoji.name} ` : '';
      return `<span class="btn s${c.style}">${em}${esc(c.label)}${c.style === 5 ? ' ↗' : ''}</span>`;
    }
    case 3:
    case 5:
      return `<div class="sel"><span>${esc(c.placeholder || '')}</span><span>⌄</span></div>`;
    default:
      return '';
  }
}

function strona(wpis) {
  const top = wpis.payload.components.filter((c) => c.type !== 17).map(komponent).join('');
  const kont = wpis.payload.components.filter((c) => c.type === 17).map(komponent).join('');
  const ephem = wpis.payload.flags & 64;
  return `<html><head><style>
body{margin:0;background:#313338;color:#dbdee1;font:15px/1.375 "Noto Sans",Helvetica,Arial,sans-serif;width:420px}
.msg{display:flex;gap:12px;padding:12px 10px 14px 12px}.av{width:40px;height:40px;border-radius:50%;flex:none;background:linear-gradient(135deg,#b9a6ff,#5b3fe0)}
.body{min-width:0;flex:1}.meta{display:flex;gap:6px;align-items:center;margin-bottom:4px}.name{color:#b9a6ff;font-weight:600}.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:700;padding:0 4px;border-radius:3px}.time{color:#949ba4;font-size:12px}
.kont{background:#2b2d31;border:1px solid #3f4147;border-left:4px solid var(--ac);border-radius:8px;padding:12px 12px 10px;margin-top:4px}
.td{overflow-wrap:anywhere}.td+.td{margin-top:6px}hr{border:0;border-top:1px solid #3f4147;margin:10px 0}
.q{border-left:4px solid #4e5058;padding-left:10px}.sub{font-size:12.5px;color:#949ba4}.h3{font-size:17px;font-weight:700;color:#f2f3f5;margin:2px 0}
.cb{background:#1e1f22;border:1px solid #232428;border-radius:4px;padding:6px 8px;font:600 13px ui-monospace,Menlo,Consolas,monospace;color:#f2f3f5;white-space:pre-wrap}.cb.big{font-size:18px;padding:8px 10px}
code{background:#1e1f22;border:1px solid #232428;border-radius:4px;padding:0 3px;font:12.5px ui-monospace,Menlo,Consolas,monospace}
b{color:#f2f3f5}.em{width:20px;height:20px;vertical-align:-4px}.men{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}.men.role{background:rgba(139,108,255,.2);color:#b9a6ff}
.ts{background:rgba(255,255,255,.06);border-radius:3px;padding:0 2px}
.sek{display:flex;gap:10px;justify-content:space-between}.sekt{min-width:0}.thumb{width:72px;height:72px;border-radius:8px;flex:none;background:linear-gradient(135deg,#5865f2,#3ba55c)}
.baner{width:100%;border-radius:8px;display:block}.plik{background:#2b2d31;border:1px solid #3f4147;border-radius:8px;padding:10px;color:#00a8fc}
.rzad{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0}.btn{display:inline-flex;align-items:center;gap:4px;padding:6px 14px;border-radius:8px;background:#4e5058;color:#fff;font-size:14px;font-weight:500}
.btn.s1{background:#5865f2}.btn.s3{background:#248046}.btn.s4{background:#da373c}.btn .em{width:18px;height:18px}
.sel{background:#1e1f22;border:1px solid #232428;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;color:#949ba4;margin:4px 0}
.eph{font-size:12px;color:#949ba4;margin-top:6px}
</style></head><body><div class="msg"><div class="av"></div><div class="body"><div class="meta"><span class="name">Bottly</span><span class="tag">APL.</span><span class="time">dzisiaj o 12:00</span></div>
${top}${kont}${ephem ? '<div class="eph">👁 Tylko Ty to widzisz</div>' : ''}</div></div></body></html>`;
}

// Co pokazać: ostatni stan każdego panelu + wybrane wiadomości
function wybierz() {
  const wybrane = new Map();
  const dodaj = (nazwa, wpis) => wpis && wybrane.set(nazwa, wpis);
  const tytul = (w) => /```[^`]*```/.exec(JSON.stringify(w.payload.components))?.[0] || '';
  for (const w of zapis) {
    if (w.rodzaj === 'modal') continue;
    const t = tytul(w);
    const k = (re) => re.test(t);
    if (k(/×  (TICKETY|GOTOWE|PŁATNO|LEGIT|DZIENNE|PANEL|WERYFIKACJA)/)) dodaj(`panel-${t.replace(/[^A-ZĄĆĘŁŃÓŚŹŻ ]/g, '').trim().replace(/\s+/g, '-').toLowerCase()}`, w);
    else if (k(/×  ZAMÓWIENIE/)) dodaj('ticket-karta', w);
    else if (k(/LEGIT CHECK #0001/)) dodaj('lc-karta', w);
    else if (k(/LEGIT CHECK #0002/)) dodaj('lc-auto', w);
    else if (k(/× ZAMÓWIENIE/)) dodaj('pv-zamowienie', w);
    else if (k(/TICKET ZAMKNIĘTY/) && w.rodzaj === 'pv') dodaj('pv-zamkniecie', w);
    else if (k(/× POWIADOMIENIE/)) dodaj('pv-powiadomienie', w);
    else if (k(/USTAWIENIA TICKETA/)) dodaj('ustawienia-ticketa', w);
    else if (k(/MOJE STATYSTYKI/)) dodaj('klient-staty', w);
    else if (k(/TOPKA/)) dodaj('klient-topka', w);
    else if (k(/× STATYSTYKI/)) dodaj('admin-staty', w);
    else if (k(/× WITAJ/)) dodaj('powitanie', w);
    else if (k(/BOT TICKETÓW/)) dodaj('cennik-karta', w);
    else if (k(/KALKULATOR/)) dodaj('kalkulator', w);
    else if (k(/TICKET ZAMKNIĘTY/) && /logi/.test(w.gdzie)) dodaj('log-zamkniecie', w);
    else if (/Gotowe!\*\* Ticket czeka/.test(JSON.stringify(w.payload))) dodaj('odp-gotowe', w);
    else if (/Pobudka/.test(JSON.stringify(w.payload))) dodaj('ticket-zawolanie', w);
    else if (/Wycena gotowa/.test(JSON.stringify(w.payload))) dodaj('ticket-wycena', w);
  }
  return wybrane;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 420, height: 400 }, deviceScaleFactor: skala });
  const wybrane = wybierz();
  for (const [nazwa, w] of wybrane) {
    await p.setContent(strona(w));
    await p.screenshot({ path: path.join(OUT, `${nazwa}.png`), fullPage: true });
  }
  await b.close();
  console.log(`podgląd: ${wybrane.size} PNG w test/podglad/ → ${[...wybrane.keys()].join(', ')}`);
})();
