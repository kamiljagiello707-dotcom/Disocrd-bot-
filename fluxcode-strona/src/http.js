// Drobne narzędzia HTTP: nagłówki bezpieczeństwa, JSON, ciało żądania, ciasteczka, limity
import { config } from './config.js';

export const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join('; ');

export function naglowkiBezpieczenstwa(req, res) {
  res.setHeader('Content-Security-Policy', CSP);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (czyHttps(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
}

export const czyHttps = (req) => req.socket.encrypted || (config.zaProxy && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https');

export function ip(req) {
  if (config.zaProxy) {
    const f = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (f) return f;
  }
  return req.socket.remoteAddress || '?';
}

export function json(res, status, dane) {
  const body = JSON.stringify(dane);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': Buffer.byteLength(body) });
  res.end(body);
}

export class BladHttp extends Error {
  constructor(status, wiadomosc) {
    super(wiadomosc);
    this.status = status;
  }
}

export function czytajJson(req, limit = 20 * 1024) {
  return new Promise((resolve, reject) => {
    if (!String(req.headers['content-type'] || '').startsWith('application/json')) return reject(new BladHttp(415, 'Zły format danych.'));
    let rozmiar = 0;
    const kawalki = [];
    req.on('data', (c) => {
      rozmiar += c.length;
      if (rozmiar > limit) {
        reject(new BladHttp(413, 'Za dużo danych – skróć opis albo wgraj mniejsze obrazki.'));
        req.destroy();
        return;
      }
      kawalki.push(c);
    });
    req.on('end', () => {
      try {
        const dane = JSON.parse(Buffer.concat(kawalki).toString('utf8') || '{}');
        if (!dane || typeof dane !== 'object' || Array.isArray(dane)) throw new Error();
        resolve(dane);
      } catch {
        reject(new BladHttp(400, 'Nie udało się odczytać danych.'));
      }
    });
    req.on('error', () => reject(new BladHttp(400, 'Połączenie przerwane.')));
  });
}

export function ciasteczka(req) {
  const wynik = {};
  for (const kaw of String(req.headers.cookie || '').split(';')) {
    const i = kaw.indexOf('=');
    if (i < 1) continue;
    const k = kaw.slice(0, i).trim();
    try {
      wynik[k] = decodeURIComponent(kaw.slice(i + 1).trim());
    } catch {
      /* zepsute ciasteczko – pomijamy */
    }
  }
  return wynik;
}

// ───────── limity (okno czasowe na IP, w pamięci – to tylko ochrona przed spamem) ─────────
const kubly = new Map();
export function limit(klucz, ile, oknoMs) {
  const teraz = Date.now();
  let k = kubly.get(klucz);
  if (!k || k.reset <= teraz) {
    k = { ile: 0, reset: teraz + oknoMs };
    kubly.set(klucz, k);
  }
  k.ile++;
  if (k.ile > ile) throw new BladHttp(429, `Wolniej, wolniej 😄 Spróbuj za ${Math.ceil((k.reset - teraz) / 1000)} s.`);
}
setInterval(() => {
  const teraz = Date.now();
  for (const [k, v] of kubly) if (v.reset <= teraz) kubly.delete(k);
}, 60_000).unref();
