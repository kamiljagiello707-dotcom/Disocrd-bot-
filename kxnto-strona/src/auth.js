// Konta panelu: OWNER (login + hasło z .env) i ADMINI (zakłada ich owner, hasła jako scrypt w bazie).
// Sesja = podpisane ciasteczko HttpOnly (HMAC). Zmiana hasła / uprawnień / blokada konta od razu ją unieważnia.
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import { Admin, bazaGotowa } from './db.js';
import { ciasteczka, czyHttps } from './http.js';

const scrypt = promisify(crypto.scrypt);
const NAZWA = 'kx_sesja';

export const UPRAWNIENIA = {
  portfolio: 'Projekty – dodawanie i edycja',
  usuwanie: 'Projekty – usuwanie',
  kategorie: 'Kategorie',
  opinie: 'Opinie',
  wiadomosci: 'Wiadomości z formularza',
  tresci: 'Treści strony',
};
export const WSZYSTKIE = Object.keys(UPRAWNIENIA);

const podpis = (tresc) => crypto.createHmac('sha256', config.sekret).update(tresc).digest('base64url');
// „wersja” ownera = odcisk hasła z .env → zmiana hasła wylogowuje wszędzie
const wersjaOwnera = () => crypto.createHmac('sha256', config.sekret).update(`owner:${config.ownerHaslo}`).digest('base64url').slice(0, 12);

const rowne = (a, b) => {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
};

export async function hashHasla(haslo, sol = crypto.randomBytes(16).toString('hex')) {
  const klucz = await scrypt(haslo, sol, 64, { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 });
  return { hash: klucz.toString('hex'), sol };
}

export function silneHaslo(haslo) {
  if (typeof haslo !== 'string' || haslo.length < 10) return 'Hasło musi mieć minimum 10 znaków.';
  if (haslo.length > 128) return 'Hasło może mieć maksymalnie 128 znaków.';
  if (!/[a-ząćęłńóśźż]/i.test(haslo) || !/\d/.test(haslo)) return 'Hasło musi mieć litery i cyfry.';
  return '';
}

// zwraca konto po poprawnym logowaniu albo null
export async function zaloguj(login, haslo) {
  const l = String(login || '').trim().toLowerCase();
  if (typeof haslo !== 'string' || !haslo || !l) return null;
  if (config.ownerHaslo && rowne(l, config.ownerLogin)) {
    return rowne(haslo, config.ownerHaslo) ? { login: config.ownerLogin, rola: 'owner', v: wersjaOwnera() } : null;
  }
  if (!bazaGotowa()) return null;
  const a = await Admin.findOne({ login: l });
  // przy nieznanym loginie i tak liczymy hash – żeby czas odpowiedzi nie zdradzał, czy konto istnieje
  const { hash } = await hashHasla(haslo, a?.sol || '0'.repeat(32));
  if (!a || !a.aktywny || !crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(a.hash, 'hex'))) return null;
  a.ostatnio = new Date();
  await a.save();
  return { login: a.login, rola: 'admin', v: a.wersja };
}

export function ustawSesje(req, res, konto) {
  const tresc = Buffer.from(JSON.stringify({ u: konto.login, r: konto.rola, v: konto.v, exp: Date.now() + config.sesjaGodzin * 3600_000 })).toString('base64url');
  res.setHeader('Set-Cookie', `${NAZWA}=${tresc}.${podpis(tresc)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${config.sesjaGodzin * 3600}${czyHttps(req) ? '; Secure' : ''}`);
}

export function usunSesje(req, res) {
  res.setHeader('Set-Cookie', `${NAZWA}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0${czyHttps(req) ? '; Secure' : ''}`);
}

function czytajSesje(req) {
  const w = ciasteczka(req)[NAZWA];
  if (!w) return null;
  const [tresc, sig] = w.split('.');
  if (!tresc || !sig) return null;
  const oczekiwany = podpis(tresc);
  if (sig.length !== oczekiwany.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(oczekiwany))) return null;
  try {
    const s = JSON.parse(Buffer.from(tresc, 'base64url').toString());
    return s.exp > Date.now() ? s : null;
  } catch {
    return null;
  }
}

// kto jest zalogowany: { login, nazwa, rola, uprawnienia[] } albo null
export async function kto(req) {
  if (req._kto !== undefined) return req._kto;
  req._kto = null;
  const s = czytajSesje(req);
  if (!s) return null;
  if (s.r === 'owner') {
    if (config.ownerHaslo && s.u === config.ownerLogin && s.v === wersjaOwnera()) req._kto = { login: s.u, nazwa: 'Owner', rola: 'owner', uprawnienia: [...WSZYSTKIE, 'admini', 'dziennik'] };
    return req._kto;
  }
  if (s.r !== 'admin' || !bazaGotowa()) return null;
  const a = await Admin.findOne({ login: s.u }).lean();
  if (a && a.aktywny && a.wersja === s.v) req._kto = { login: a.login, nazwa: a.nazwa || a.login, rola: 'admin', uprawnienia: a.uprawnienia.filter((u) => WSZYSTKIE.includes(u)) };
  return req._kto;
}

export const ma = (k, uprawnienie) => !!k && (k.rola === 'owner' || k.uprawnienia.includes(uprawnienie));
