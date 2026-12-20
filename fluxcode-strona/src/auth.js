// Sesja admina: podpisane ciasteczko HttpOnly (HMAC), bez trzymania sesji w pamięci
import crypto from 'node:crypto';
import { config } from './config.js';
import { ciasteczka, czyHttps } from './http.js';

const NAZWA = 'flx_sesja';
const podpis = (tresc) => crypto.createHmac('sha256', config.sekret).update(tresc).digest('base64url');

export function sprawdzHaslo(haslo) {
  if (!config.adminHaslo || typeof haslo !== 'string') return false;
  const a = crypto.createHash('sha256').update(haslo).digest();
  const b = crypto.createHash('sha256').update(config.adminHaslo).digest();
  return crypto.timingSafeEqual(a, b);
}

export function ustawSesje(req, res) {
  const tresc = Buffer.from(JSON.stringify({ exp: Date.now() + config.sesjaGodzin * 3600_000, n: crypto.randomBytes(8).toString('hex') })).toString('base64url');
  const wartosc = `${tresc}.${podpis(tresc)}`;
  res.setHeader('Set-Cookie', `${NAZWA}=${wartosc}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${config.sesjaGodzin * 3600}${czyHttps(req) ? '; Secure' : ''}`);
}

export function usunSesje(req, res) {
  res.setHeader('Set-Cookie', `${NAZWA}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${czyHttps(req) ? '; Secure' : ''}`);
}

export function zalogowany(req) {
  const w = ciasteczka(req)[NAZWA];
  if (!w || !config.adminHaslo) return false;
  const [tresc, sig] = w.split('.');
  if (!tresc || !sig) return false;
  const oczekiwany = podpis(tresc);
  if (sig.length !== oczekiwany.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(oczekiwany))) return false;
  try {
    return JSON.parse(Buffer.from(tresc, 'base64url').toString()).exp > Date.now();
  } catch {
    return false;
  }
}
