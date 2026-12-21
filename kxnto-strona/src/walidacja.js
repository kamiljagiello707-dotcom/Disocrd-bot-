// Sprawdzanie danych z formularzy – każda wartość przechodzi tędy, zanim trafi do bazy
import { BladHttp } from './http.js';

export function tekst(v, { min = 0, max = 200, nazwa = 'Pole', wiele = false } = {}) {
  let t = typeof v === 'string' ? v.replace(/\r\n?/g, '\n') : typeof v === 'number' ? String(v) : '';
  t = wiele ? t.replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : t.replace(/\s+/g, ' ').trim();
  // znaki sterujące i niewidzialne (poza \n) wycinamy
  t = t.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, '');
  if (t.length < min) throw new BladHttp(400, min > 1 ? `${nazwa}: wpisz co najmniej ${min} ${min < 5 ? 'znaki' : 'znaków'}.` : `Uzupełnij pole „${nazwa}”.`);
  if (t.length > max) throw new BladHttp(400, `${nazwa}: maksymalnie ${max} znaków.`);
  return t;
}

export function link(v, nazwa = 'Link') {
  if (v === undefined || v === null || v === '') return '';
  const t = tekst(v, { max: 300, nazwa });
  if (!t) return '';
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`);
    if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) throw new Error();
    return u.href;
  } catch {
    throw new BladHttp(400, `${nazwa}: wklej pełny adres (https://…).`);
  }
}

export function email(v, { wymagany = false } = {}) {
  const t = tekst(v, { max: 120, nazwa: 'E-mail' }).toLowerCase();
  if (!t && !wymagany) return '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t)) throw new BladHttp(400, 'E-mail wygląda na niepoprawny.');
  return t;
}

export const kolor = (v) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : '');

export function liczba(v, { min = 0, max = 1e9, calk = true, domyslna = null } = {}) {
  if (v === '' || v === null || v === undefined) return domyslna;
  const n = Number(v);
  if (!Number.isFinite(n)) return domyslna;
  const w = Math.min(max, Math.max(min, n));
  return calk ? Math.round(w) : w;
}

export const bool = (v, domyslna = false) => (typeof v === 'boolean' ? v : domyslna);

// lista krótkich tekstów (tagi, technologie, punkty) – bez duplikatów
export function lista(v, { max = 20, dl = 60, nazwa = 'Lista', wiele = false } = {}) {
  const wynik = [];
  for (const x of Array.isArray(v) ? v : []) {
    const t = tekst(x, { max: dl, nazwa, wiele });
    if (t && !wynik.some((y) => y.toLowerCase() === t.toLowerCase())) wynik.push(t);
  }
  if (wynik.length > max) throw new BladHttp(400, `${nazwa}: maksymalnie ${max} pozycji.`);
  return wynik;
}

const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
export function slug(v, zapas = 'projekt') {
  const s = String(v || '')
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (c) => PL[c])
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');
  return s || zapas;
}
export const SLUG = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;

export const ID = /^[a-f0-9]{24}$/;
export function id(v, nazwa = 'Plik') {
  if (v === '' || v === null || v === undefined) return '';
  if (typeof v !== 'string' || !ID.test(v)) throw new BladHttp(400, `${nazwa}: zły identyfikator.`);
  return v;
}
