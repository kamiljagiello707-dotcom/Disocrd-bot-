// Pliki z public/: ładne adresy (/portfolio → portfolio.html, /projekt/nazwa → projekt.html),
// meta tagi pod podgląd linku (Discord, Messenger, Google), sitemap.xml, robots.txt, gzip, cache, ochrona przed ../
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { config } from './config.js';
import { Projekt, bazaGotowa } from './db.js';
import { adresStrony } from './http.js';
import { pobierz } from './tresci.js';
import { widoczneKategorie } from './publiczne.js';

const gzip = promisify(zlib.gzip);
const TYPY = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.glb': 'model/gltf-binary',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};
const KOMPRESUJ = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.xml']);
const DLUGI_CACHE = /^\/assets\/(fonts|vendor|img|modele)\//;
const pamiecGzip = new Map(); // ścieżka → { mtime, bufor }
const pamiecHtml = new Map(); // ścieżka → { mtime, tekst }

async function plik(sciezka) {
  try {
    const st = await fs.stat(sciezka);
    return st.isFile() ? st : null;
  } catch {
    return null;
  }
}

async function znajdz(p) {
  if (p.includes('\0')) return null;
  if (p.split('/').some((c) => c.startsWith('.'))) return null; // .env, .git itd.
  if (p.endsWith('/')) p += 'index.html';
  const pelna = path.join(config.publiczny, path.normalize(p));
  if (!pelna.startsWith(config.publiczny + path.sep)) return null;
  let st = await plik(pelna);
  if (st) return { pelna, st };
  if (!path.extname(pelna)) {
    st = await plik(`${pelna}.html`);
    if (st) return { pelna: `${pelna}.html`, st };
  }
  return null;
}

const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

async function wyslijBufor(req, res, bufor, typ, status, naglowki = {}) {
  const ext = Object.entries(TYPY).find(([, t]) => t === typ)?.[0] || '';
  if (KOMPRESUJ.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '') && bufor.length > 1024) {
    bufor = await gzip(bufor);
    naglowki['Content-Encoding'] = 'gzip';
  }
  res.writeHead(status, { 'Content-Type': typ, 'Content-Length': bufor.length, Vary: 'Accept-Encoding', ...naglowki });
  res.end(req.method === 'HEAD' ? undefined : bufor);
}

async function wyslijPlik(req, res, { pelna, st }, status = 200) {
  const ext = path.extname(pelna).toLowerCase();
  const typ = TYPY[ext] || 'application/octet-stream';
  const sciezkaUrl = `/${path.relative(config.publiczny, pelna).split(path.sep).join('/')}`;
  const naglowki = {
    'Content-Type': typ,
    'Last-Modified': st.mtime.toUTCString(),
    'Cache-Control': DLUGI_CACHE.test(sciezkaUrl) ? 'public, max-age=604800' : 'no-cache',
    Vary: 'Accept-Encoding',
  };
  if (status === 200) {
    const ims = Date.parse(req.headers['if-modified-since'] || '');
    if (ims && Math.floor(st.mtimeMs / 1000) <= Math.floor(ims / 1000)) {
      res.writeHead(304, naglowki);
      return res.end();
    }
  }
  let bufor = await fs.readFile(pelna);
  if (KOMPRESUJ.has(ext) && /\bgzip\b/.test(req.headers['accept-encoding'] || '') && bufor.length > 1024) {
    const z = pamiecGzip.get(pelna);
    if (z && z.mtime === st.mtimeMs) bufor = z.bufor;
    else {
      const skompresowany = await gzip(bufor);
      pamiecGzip.set(pelna, { mtime: st.mtimeMs, bufor: skompresowany });
      bufor = skompresowany;
    }
    naglowki['Content-Encoding'] = 'gzip';
  }
  naglowki['Content-Length'] = bufor.length;
  res.writeHead(status, naglowki);
  res.end(req.method === 'HEAD' ? undefined : bufor);
}

// HTML z podmienionymi meta tagami: {{TYTUL}} {{OPIS}} {{OBRAZ}} {{URL}} {{KOLOR}} {{KOLOR2}}
async function wyslijHtml(req, res, { pelna, st }, meta, status = 200, dodatkowe = {}) {
  let wpis = pamiecHtml.get(pelna);
  if (!wpis || wpis.mtime !== st.mtimeMs) {
    wpis = { mtime: st.mtimeMs, tekst: await fs.readFile(pelna, 'utf8') };
    pamiecHtml.set(pelna, wpis);
  }
  const tresci = await pobierz();
  const adres = adresStrony(req);
  const wartosci = {
    TYTUL: meta.tytul || tresci.seo.tytul,
    OPIS: meta.opis || tresci.seo.opis,
    OBRAZ: meta.obraz ? `${adres}${meta.obraz}` : `${adres}/assets/img/og.jpg`,
    URL: `${adres}${meta.sciezka || ''}`,
    KOLOR: tresci.kolor,
    KOLOR2: tresci.kolor2,
  };
  const html = wpis.tekst.replace(/\{\{(TYTUL|OPIS|OBRAZ|URL|KOLOR2|KOLOR)\}\}/g, (_, k) => esc(wartosci[k]));
  return wyslijBufor(req, res, Buffer.from(html), TYPY['.html'], status, { 'Cache-Control': 'no-cache', ...dodatkowe });
}

async function strona404(req, res) {
  const e404 = await znajdz('/404.html');
  if (e404) return wyslijHtml(req, res, e404, { tytul: 'Nie ma takiej strony – kxnto™' }, 404);
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404');
}

async function sitemap(req, res) {
  const adres = adresStrony(req);
  const wpisy = [`${adres}/`, `${adres}/portfolio`, `${adres}/polityka-prywatnosci`].map((u) => `<url><loc>${esc(u)}</loc></url>`);
  if (bazaGotowa()) {
    const slugi = (await widoczneKategorie()).map((k) => k.slug);
    const projekty = await Projekt.find({ widoczny: true, kategoria: { $in: slugi } }).select('slug updatedAt').limit(5000).lean();
    for (const p of projekty) wpisy.push(`<url><loc>${esc(`${adres}/projekt/${p.slug}`)}</loc><lastmod>${p.updatedAt.toISOString().slice(0, 10)}</lastmod></url>`);
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${wpisy.join('')}</urlset>`;
  return wyslijBufor(req, res, Buffer.from(xml), TYPY['.xml'], 200, { 'Cache-Control': 'public, max-age=3600' });
}

export async function statyczne(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  let p;
  try {
    p = decodeURIComponent(req.url.split('?')[0]);
  } catch {
    return strona404(req, res);
  }
  if (p.length > 1 && p.endsWith('/') && !p.startsWith('/assets/')) p = p.replace(/\/+$/, '');

  if (p === '/sitemap.xml') return sitemap(req, res);
  if (p === '/robots.txt') {
    const tekst = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${adresStrony(req)}/sitemap.xml\n`;
    return wyslijBufor(req, res, Buffer.from(tekst), TYPY['.txt'], 200, { 'Cache-Control': 'public, max-age=3600' });
  }

  const projekt = p.match(/^\/projekt\/([a-z0-9-]{1,60})$/);
  if (projekt) {
    const szablon = await znajdz('/projekt.html');
    if (!szablon) return strona404(req, res);
    if (!bazaGotowa()) return wyslijHtml(req, res, szablon, { sciezka: p });
    const slugi = (await widoczneKategorie()).map((k) => k.slug);
    const pr = await Projekt.findOne({ slug: projekt[1], widoczny: true, kategoria: { $in: slugi } })
      .select('tytul lead okladka')
      .lean();
    if (!pr) return strona404(req, res);
    return wyslijHtml(req, res, szablon, { tytul: `${pr.tytul} – kxnto™`, opis: pr.lead || `Projekt ${pr.tytul} z portfolio kxnto™.`, obraz: pr.okladka ? `/api/pliki/${pr.okladka}` : '', sciezka: p });
  }

  if (p === '/projekt' || p === '/projekt.html' || p === '/404' || p === '/404.html') return strona404(req, res);
  const znaleziony = await znajdz(p);
  if (!znaleziony) return strona404(req, res);
  if (znaleziony.pelna.endsWith('.html')) {
    const nazwa = path.basename(znaleziony.pelna, '.html');
    const meta = {
      index: { sciezka: '/' },
      portfolio: { tytul: 'Portfolio – kxnto™', opis: 'Wszystkie projekty kxnto™: strony, sklepy, boty Discord, pluginy, modele 3D, grafika i branding.', sciezka: '/portfolio' },
      admin: { tytul: 'Panel – kxnto™', sciezka: '/admin' },
      'polityka-prywatnosci': { tytul: 'Polityka prywatności – kxnto™', sciezka: '/polityka-prywatnosci' },
    }[nazwa] || { sciezka: p };
    return wyslijHtml(req, res, znaleziony, meta, 200, nazwa === 'admin' ? { 'X-Robots-Tag': 'noindex, nofollow' } : {});
  }
  return wyslijPlik(req, res, znaleziony);
}
