// Serwowanie plików z public/: ładne adresy (/zamow → zamow.html), gzip, cache, ochrona przed ../
import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { promisify } from 'node:util';
import { config } from './config.js';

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
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};
const KOMPRESUJ = new Set(['.html', '.css', '.js', '.json', '.svg', '.txt', '.xml']);
const DLUGI_CACHE = /^\/assets\/(fonts|vendor|img)\//;
const pamiecGzip = new Map(); // ścieżka → { mtime, bufor }

async function plik(sciezka) {
  try {
    const st = await fs.stat(sciezka);
    return st.isFile() ? st : null;
  } catch {
    return null;
  }
}

// zamienia adres na plik w public/ (albo null)
async function znajdz(url) {
  let p;
  try {
    p = decodeURIComponent(url.split('?')[0]);
  } catch {
    return null;
  }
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

async function wyslij(req, res, { pelna, st }, status = 200) {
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

export async function statyczne(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    return res.end();
  }
  const znaleziony = await znajdz(req.url);
  if (znaleziony && !znaleziony.pelna.endsWith('404.html')) return wyslij(req, res, znaleziony);
  const e404 = path.join(config.publiczny, '404.html');
  const st = await plik(e404);
  if (st) return wyslij(req, res, { pelna: e404, st }, 404);
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('404');
}
