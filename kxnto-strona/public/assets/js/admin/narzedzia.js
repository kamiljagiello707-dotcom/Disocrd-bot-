// kxnto™ panel – wspólne narzędzia: stan sesji, API z obsługą wygaśnięcia, okna, wgrywanie plików,
// przeciąganie (mysz, dotyk, klawiatura) i budowniczy formularzy (pola → stan obiektu po ścieżkach „a.b.0.c”).
import { $, $$, esc, ikona, plikUrl, api, toast } from '../core.js';

// ───────── stan sesji ─────────
export const A = {
  ja: null,
  brudny: false,
  kategorie: null,
  naWygasniecie: null,
};
export const ma = (u) => !!A.ja && (A.ja.rola === 'owner' || A.ja.uprawnienia.includes(u));
export const owner = () => A.ja?.rola === 'owner';

export async function zap(sciezka, opcje) {
  try {
    return await api(sciezka, opcje);
  } catch (e) {
    if (e.status === 401 && !sciezka.endsWith('/login')) A.naWygasniecie?.();
    throw e;
  }
}

export async function kategorie(swieze = false) {
  if (!A.kategorie || swieze) A.kategorie = (await zap('admin/kategorie')).lista;
  return A.kategorie;
}

// ───────── formatowanie ─────────
const MIES = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
const dwa = (n) => String(n).padStart(2, '0');
export const nr = dwa;
export const godzina = (d) => {
  const x = new Date(d);
  return `${dwa(x.getHours())}:${dwa(x.getMinutes())}`;
};
export const data = (d, zGodzina = true) => {
  const x = new Date(d);
  return `${x.getDate()} ${MIES[x.getMonth()]} ${x.getFullYear()}${zGodzina ? `, ${godzina(x)}` : ''}`;
};
export const odm = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
export function temu(d) {
  if (!d) return '';
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'przed chwilą';
  if (s < 3600) return `${Math.floor(s / 60)} min temu`;
  if (s < 86400) return `${Math.floor(s / 3600)} godz. temu`;
  const dni = Math.floor(s / 86400);
  if (dni < 7) return `${dni} ${odm(dni, 'dzień', 'dni', 'dni')} temu`;
  return data(d, false);
}
export const rozmiar = (b = 0) => (!b ? '0 KB' : b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1).replace('.', ',')} MB`);
export const liczbaPL = (n) => Number(n || 0).toLocaleString('pl-PL');
export const inicjalyZ = (t = '') =>
  String(t)
    .trim()
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((x) => x[0].toUpperCase())
    .join('') || '?';

const PL = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
export const zrobSlug = (v) =>
  String(v || '')
    .toLowerCase()
    .replace(/[ąćęłńóśźż]/g, (c) => PL[c])
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '');

export function odbij(fn, ms = 300) {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
}

// ───────── kawałki widoków ─────────
export function naglowek({ okr = [], tytul, opis = '', akcje = '' }) {
  const sciezka = okr.map((o) => (Array.isArray(o) ? `<a href="${o[1]}">${esc(o[0])}</a>` : `<span>${esc(o)}</span>`)).join(ikona('chevron-r'));
  return `<header class="a-naglowek"><div>${okr.length ? `<div class="okr">${sciezka}</div>` : ''}<h1 data-tytul-widoku>${tytul}</h1>${opis ? `<p>${opis}</p>` : ''}</div>${akcje ? `<div class="akcje">${akcje}</div>` : ''}</header>`;
}
export const ladowanie = (n = 4) => `<div class="a-ladowanie" aria-label="Ładowanie">${'<i></i>'.repeat(n)}</div>`;
export const pusto = (ik, tytul, opis = '', przycisk = '') => `<div class="a-pusto">${ikona(ik)}<h3>${tytul}</h3>${opis ? `<p>${opis}</p>` : ''}${przycisk}</div>`;
export const bladWidoku = (e) => pusto('x', 'Nie udało się wczytać', esc(e.message || 'Spróbuj odświeżyć stronę.'), `<button class="btn btn-maly btn-ghost" type="button" data-ponow>${ikona('refresh')}Spróbuj ponownie</button>`);
export const uchwyt = () =>
  `<button type="button" class="uchwyt" aria-label="Zmień kolejność – przeciągnij albo użyj strzałek" title="Przeciągnij, żeby zmienić kolejność"><svg viewBox="0 0 14 14" aria-hidden="true"><circle cx="4.5" cy="3" r="1.3"/><circle cx="9.5" cy="3" r="1.3"/><circle cx="4.5" cy="7" r="1.3"/><circle cx="9.5" cy="7" r="1.3"/><circle cx="4.5" cy="11" r="1.3"/><circle cx="9.5" cy="11" r="1.3"/></svg></button>`;

export function przyciskLaduje(btn, wl) {
  if (!btn) return;
  if (wl) {
    btn.dataset.stary = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<span class="ladowanie"></span>${btn.textContent.trim()}`;
  } else if (btn.dataset.stary !== undefined) {
    btn.disabled = false;
    btn.innerHTML = btn.dataset.stary;
    delete btn.dataset.stary;
  }
}

// ───────── okna (modale) ─────────
export function okno({ tytul, tresc = '', przyciski = [{ tekst: 'Zamknij' }], szeroki = false, naStart } = {}) {
  return new Promise((koniec) => {
    const poprzedni = document.activeElement;
    const tlo = document.createElement('div');
    tlo.className = 'okno-tlo';
    tlo.innerHTML = `<div class="okno${szeroki ? ' szerokie' : ''}" role="dialog" aria-modal="true" aria-labelledby="okno-tytul">
      <div class="okno-gora"><h3 id="okno-tytul">${tytul}</h3><button type="button" class="ikbtn" data-zamknij aria-label="Zamknij">${ikona('x')}</button></div>
      <div class="okno-tresc"><div class="a-blad-box" data-blad-okna hidden></div>${tresc}</div>
      ${przyciski.length ? `<div class="okno-dol">${przyciski.map((p, i) => `<button type="button" class="btn btn-maly ${p.klasa || 'btn-ghost'}" data-i="${i}">${p.tekst}</button>`).join('')}</div>` : ''}
    </div>`;
    document.body.append(tlo);
    document.documentElement.classList.add('zablokuj');
    let zamkniete = false;
    const zamknij = (w) => {
      if (zamkniete) return;
      zamkniete = true;
      document.removeEventListener('keydown', klaw, true);
      tlo.classList.add('znika');
      setTimeout(() => {
        tlo.remove();
        if (!$('.okno-tlo')) document.documentElement.classList.remove('zablokuj');
      }, 240);
      if (poprzedni?.isConnected) poprzedni.focus?.({ preventScroll: true });
      koniec(w);
    };
    const bladOkna = (msg) => {
      const b = $('[data-blad-okna]', tlo);
      b.innerHTML = `${ikona('x')}<span>${esc(msg)}</span>`;
      b.hidden = false;
      b.scrollIntoView({ block: 'nearest' });
    };
    const uruchom = async (i) => {
      const p = przyciski[i];
      if (!p) return;
      if (!p.akcja) return zamknij(p.wartosc ?? null);
      const btn = $(`.okno-dol [data-i="${i}"]`, tlo);
      przyciskLaduje(btn, true);
      $('[data-blad-okna]', tlo).hidden = true;
      try {
        const w = await p.akcja(tlo);
        if (w !== false) return zamknij(w === undefined ? true : w);
      } catch (e) {
        bladOkna(e.message || 'Ups, coś się wysypało 😬');
      }
      przyciskLaduje(btn, false);
    };
    const klaw = (e) => {
      if (!tlo.isConnected || tlo !== $$('.okno-tlo').at(-1)) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        zamknij(null);
      } else if (e.key === 'Enter' && e.target.matches?.('input:not([type=checkbox]):not([type=radio]):not([type=file])') && tlo.contains(e.target) && !e.target.closest('.chipy')) {
        const g = przyciski.findIndex((p) => p.glowny);
        if (g >= 0) {
          e.preventDefault();
          uruchom(g);
        }
      } else if (e.key === 'Tab') {
        const f = $$('button:not([disabled]), [href], input:not([type=hidden]):not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])', tlo).filter((x) => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', klaw, true);
    let wcisniete = false;
    tlo.addEventListener('pointerdown', (e) => (wcisniete = e.target === tlo));
    tlo.addEventListener('click', (e) => {
      if (e.target === tlo && wcisniete) zamknij(null);
    });
    $('[data-zamknij]', tlo).addEventListener('click', () => zamknij(null));
    $('.okno-dol', tlo)?.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (b) uruchom(Number(b.dataset.i));
    });
    naStart?.(tlo, { zamknij, blad: bladOkna });
    requestAnimationFrame(() => {
      const pierwsze = $('.okno-tresc input:not([type=hidden]):not([type=file]), .okno-tresc textarea, .okno-tresc select', tlo);
      (pierwsze || $('.okno-dol .btn:last-child', tlo) || $('[data-zamknij]', tlo)).focus({ preventScroll: true });
    });
  });
}

export const potwierdz = (tekst, { tak = 'Usuń', tytul = 'Na pewno?', niebezpieczne = true } = {}) =>
  okno({ tytul, tresc: `<p>${tekst}</p>`, przyciski: [{ tekst: 'Anuluj', wartosc: false }, { tekst: tak, klasa: niebezpieczne ? 'btn-zle' : 'btn-akc', wartosc: true, glowny: true }] }).then((w) => w === true);

// ───────── wgrywanie plików ─────────
export function wyslijPlik(sciezka, blob, naPostep) {
  return new Promise((ok, zle) => {
    const x = new XMLHttpRequest();
    x.open('POST', `/api/${sciezka}`);
    x.setRequestHeader('x-kx', '1');
    x.setRequestHeader('Content-Type', blob.type || 'application/octet-stream');
    x.upload.onprogress = (e) => e.lengthComputable && naPostep?.(e.loaded / e.total);
    x.onload = () => {
      let j = {};
      try {
        j = JSON.parse(x.responseText);
      } catch {}
      if (x.status >= 200 && x.status < 300) return ok(j);
      if (x.status === 401) A.naWygasniecie?.();
      zle(Object.assign(new Error(j.blad || 'Nie udało się wgrać pliku.'), { status: x.status }));
    };
    x.onerror = () => zle(new Error('Brak połączenia – plik się nie wgrał. Sprawdź internet.'));
    x.send(blob);
  });
}

const OBRAZKI = /^image\/(png|jpeg|gif|webp)$/;
// zmniejsza obrazek w przeglądarce i zapisuje jako WebP (GIF zostaje, żeby nie zgubić animacji)
export async function przygotujObraz(plik, { maks = 2400, kwadrat = 0 } = {}) {
  if (!OBRAZKI.test(plik.type)) throw new Error(`„${plik.name}” – to nie jest obrazek PNG, JPG, GIF ani WebP.`);
  let bmp;
  try {
    bmp = await createImageBitmap(plik);
  } catch {
    throw new Error(`Nie da się odczytać „${plik.name}” – może plik jest uszkodzony?`);
  }
  const { width: w0, height: h0 } = bmp;
  if (plik.type === 'image/gif' && !kwadrat) {
    bmp.close?.();
    if (plik.size > 8 * 1048576) throw new Error(`GIF „${plik.name}” ma ponad 8 MB – zmniejsz go.`);
    return { blob: plik, w: w0, h: h0 };
  }
  let sx = 0;
  let sy = 0;
  let sw = w0;
  let sh = h0;
  if (kwadrat) {
    const s = Math.min(w0, h0);
    sx = (w0 - s) / 2;
    sy = (h0 - s) / 2;
    sw = sh = s;
  }
  const skala = Math.min(1, (kwadrat || maks) / Math.max(sw, sh));
  const w = Math.max(1, Math.round(sw * skala));
  const h = Math.max(1, Math.round(sh * skala));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingQuality = 'high';
  g.drawImage(bmp, sx, sy, sw, sh, 0, 0, w, h);
  bmp.close?.();
  let blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.86));
  if (!blob || blob.type !== 'image/webp') blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
  if (!blob) throw new Error('Przeglądarka nie dała rady przetworzyć obrazka.');
  if (blob.size > 8 * 1048576) throw new Error(`„${plik.name}” jest za duży nawet po zmniejszeniu.`);
  return { blob, w, h };
}

export async function wgrajObraz(plik, opcje = {}, naPostep) {
  const { blob, w, h } = await przygotujObraz(plik, opcje);
  const rozsz = { 'image/webp': 'webp', 'image/gif': 'gif', 'image/jpeg': 'jpg', 'image/png': 'png' }[blob.type] || 'img';
  const nazwa = `${plik.name.replace(/\.[^.]+$/, '').slice(0, 60)}.${rozsz}`;
  return wyslijPlik(`admin/pliki?rodzaj=obraz&w=${w}&h=${h}&nazwa=${encodeURIComponent(nazwa)}`, blob, naPostep);
}

// strefa „przeciągnij plik tutaj”
export function strefaPlikow(el, naPliki) {
  if (!el) return;
  let licz = 0;
  el.addEventListener('dragenter', (e) => {
    if (!e.dataTransfer?.types?.includes('Files')) return;
    e.preventDefault();
    licz++;
    el.classList.add('nad');
  });
  el.addEventListener('dragover', (e) => {
    if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
  });
  el.addEventListener('dragleave', () => {
    if (--licz <= 0) {
      licz = 0;
      el.classList.remove('nad');
    }
  });
  el.addEventListener('drop', (e) => {
    e.preventDefault();
    licz = 0;
    el.classList.remove('nad');
    const pliki = [...(e.dataTransfer?.files || [])];
    if (pliki.length) naPliki(pliki);
  });
}

// ───────── przeciąganie (kolejność) ─────────
export function sortowanie(lista, { element = '[data-id]', siatka = false, naZmiane }) {
  const dzieci = () => $$(':scope > *', lista).filter((x) => x.matches(element));
  const kolejnosc = () => dzieci().map((x) => x.dataset.id);
  const klawiszem = odbij(() => naZmiane(kolejnosc()), 700);
  lista.addEventListener('pointerdown', (e) => {
    const u = e.target.closest('.uchwyt');
    if (!u || lista.classList.contains('bez-sortu') || e.button > 0) return;
    const el = u.closest(element);
    if (!el || el.parentElement !== lista) return;
    e.preventDefault();
    const start = kolejnosc().join();
    u.setPointerCapture(e.pointerId);
    el.classList.add('ciagniety');
    const ruch = (ev) => {
      const pod = document.elementFromPoint(ev.clientX, ev.clientY)?.closest(element);
      if (!pod || pod === el || pod.parentElement !== lista) return;
      const r = pod.getBoundingClientRect();
      const po = siatka ? ev.clientX > r.left + r.width / 2 : ev.clientY > r.top + r.height / 2;
      if (po && pod.nextElementSibling !== el) pod.after(el);
      else if (!po && pod.previousElementSibling !== el) pod.before(el);
      // przewijanie przy krawędzi okna
      if (ev.clientY < 70) scrollBy(0, -14);
      else if (ev.clientY > innerHeight - 70) scrollBy(0, 14);
    };
    const koniec = () => {
      u.removeEventListener('pointermove', ruch);
      u.removeEventListener('pointerup', koniec);
      u.removeEventListener('pointercancel', koniec);
      el.classList.remove('ciagniety');
      if (kolejnosc().join() !== start) naZmiane(kolejnosc());
    };
    u.addEventListener('pointermove', ruch);
    u.addEventListener('pointerup', koniec);
    u.addEventListener('pointercancel', koniec);
  });
  lista.addEventListener('keydown', (e) => {
    const u = e.target.closest('.uchwyt');
    if (!u || lista.classList.contains('bez-sortu')) return;
    const wstecz = e.key === 'ArrowUp' || e.key === 'ArrowLeft';
    if (!wstecz && e.key !== 'ArrowDown' && e.key !== 'ArrowRight') return;
    const el = u.closest(element);
    const sasiad = wstecz ? el.previousElementSibling : el.nextElementSibling;
    e.preventDefault();
    if (!sasiad || !sasiad.matches(element)) return;
    sasiad[wstecz ? 'before' : 'after'](el);
    u.focus();
    klawiszem();
  });
}

// ───────── formularze: pola ↔ obiekt stanu ─────────
export const wez = (o, p) => p.split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
export function ustaw(o, p, v) {
  const cz = p.split('.');
  let a = o;
  cz.slice(0, -1).forEach((k, i) => {
    if (a[k] == null || typeof a[k] !== 'object') a[k] = /^\d+$/.test(cz[i + 1]) ? [] : {};
    a = a[k];
  });
  a[cz.at(-1)] = v;
}

const DEFY = new Map(); // ścieżka → definicja pola (dla list, chipów i obrazków)
const idPola = (p) => `p-${p.replace(/[^\w-]/g, '-')}`;
const HEX = /^#[0-9a-f]{6}$/i;

function licznik(d, p, v) {
  if (!d.max || d.max < 80) return '';
  const n = String(v ?? '').length;
  return `<div class="licznik-znakow${n > d.max * 0.9 ? ' blisko' : ''}" data-licz="${esc(p)}" data-max="${d.max}">${n} / ${d.max}</div>`;
}
const stopkaPola = (d, p, v) => {
  const pom = d.pom ? `<div class="pom">${d.pom}</div>` : '';
  const lz = licznik(d, p, v);
  return pom || lz ? `<div class="stopka-pola">${pom}${lz}</div>` : '';
};

export function chipyWnetrze(lista = []) {
  return lista.map((t, i) => `<span class="chipk">${esc(t)}<button type="button" data-chip-usun="${i}" aria-label="Usuń „${esc(t)}”">${ikona('x')}</button></span>`).join('');
}

export function obrazPole(p, v, d) {
  return `<div class="obraz-pole${d.kwadrat ? ' kwadrat' : ''}${v ? ' ma' : ''}" data-obraz="${esc(p)}" style="--ar:${d.ar || '16 / 10'}">
    ${
      v
        ? `<div class="podglad-o"><img src="${plikUrl(v)}" alt="" loading="lazy"></div><div class="akcje-o"><button type="button" data-obraz-zmien>${ikona('upload')}Zmień</button><button type="button" data-obraz-usun>${ikona('trash')}Usuń</button></div>`
        : `<label class="strefa">${ikona('upload')}<b>${d.kwadrat ? 'Wgraj' : 'Wybierz albo upuść obrazek'}</b>${d.kwadrat ? '' : '<small>PNG, JPG, WebP, GIF · max 8 MB</small>'}<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-obraz-plik></label>`
    }
    <div class="postep" hidden><i></i></div></div>`;
}

export function pole(d, stan, pre = '') {
  const p = pre ? `${pre}.${d.k}` : d.k;
  const v = wez(stan, p);
  const id = idPola(p);
  const kl = `pole${d.pol ? ' pol' : ''}`;
  const lab = `<label for="${id}">${esc(d.l)}${d.opc ? ' <small>(opcjonalnie)</small>' : ''}</label>`;
  const ph = d.ph ? ` placeholder="${esc(d.ph)}"` : '';
  const max = d.max ? ` maxlength="${d.max}"` : '';
  switch (d.typ || 'tekst') {
    case 'tekst':
      return `<div class="${kl}">${lab}<input class="wejscie" id="${id}" type="text" data-p="${esc(p)}" data-t="tekst"${max}${ph} value="${esc(v ?? '')}" autocomplete="off"${d.tryb ? ` inputmode="${d.tryb}"` : ''}${d.mono ? ' spellcheck="false"' : ''}>${stopkaPola(d, p, v)}</div>`;
    case 'dlugi':
      return `<div class="${kl}">${lab}<textarea class="wejscie${d.duzy ? ' duzy' : ''}" id="${id}" data-p="${esc(p)}" data-t="tekst"${max}${ph} rows="${d.wiersze || 4}">${esc(v ?? '')}</textarea>${stopkaPola(d, p, v)}</div>`;
    case 'linie':
      return `<div class="${kl}">${lab}<textarea class="wejscie" id="${id}" data-p="${esc(p)}" data-t="linie"${ph} rows="${d.wiersze || 6}">${esc((v || []).join('\n'))}</textarea>${stopkaPola(d, p, '')}</div>`;
    case 'liczba':
      return `<div class="${kl}">${lab}<input class="wejscie" id="${id}" type="number" inputmode="numeric" data-p="${esc(p)}" data-t="liczba"${d.min !== undefined ? ` min="${d.min}"` : ''}${d.maks !== undefined ? ` max="${d.maks}"` : ''} step="${d.krok || 1}"${ph} value="${v ?? ''}">${stopkaPola(d, p, v)}</div>`;
    case 'bool':
      return `<div class="${kl}"><label class="przelacznik-tekst pelny"><span>${esc(d.l)}</span><input type="checkbox" data-p="${esc(p)}" data-t="bool"${v ? ' checked' : ''}></label>${d.pom ? `<div class="pom">${d.pom}</div>` : ''}</div>`;
    case 'kolor': {
      const w = HEX.test(v || '') ? v : '';
      return `<div class="${kl}">${lab}<div class="kolor-pole"><input type="color" aria-label="${esc(d.l)} – próbnik" data-p="${esc(p)}" data-t="kolor" value="${w || d.domyslny || '#7b61ff'}"><input class="wejscie" id="${id}" data-p="${esc(p)}" data-t="kolor" maxlength="7" spellcheck="false" value="${w}" placeholder="${d.pusty ? 'domyślny' : '#7b61ff'}">${d.pusty && w ? `<button type="button" class="ikbtn" data-kolor-czysc="${esc(p)}" title="Przywróć domyślny">${ikona('x')}</button>` : ''}</div>${d.pom ? `<div class="pom">${d.pom}</div>` : ''}</div>`;
    }
    case 'select': {
      const opcje = typeof d.opcje === 'function' ? d.opcje(stan) : d.opcje;
      return `<div class="${kl}">${lab}<select class="wejscie" id="${id}" data-p="${esc(p)}" data-t="tekst">${d.pusta ? `<option value="">${esc(d.pusta)}</option>` : ''}${opcje.map(([wart, nazwa]) => `<option value="${esc(wart)}"${String(v ?? '') === String(wart) ? ' selected' : ''}>${esc(nazwa)}</option>`).join('')}</select>${d.pom ? `<div class="pom">${d.pom}</div>` : ''}</div>`;
    }
    case 'zakres':
      return `<div class="${kl}">${lab}<div class="zakres-pole"><input type="range" id="${id}" min="${d.min ?? 0}" max="${d.maks ?? 100}" step="${d.krok || 1}" data-p="${esc(p)}" data-t="liczba" value="${v ?? d.min ?? 0}"><output data-wyjscie="${esc(p)}" data-jedn="${esc(d.jedn || '')}">${v ?? 0}${esc(d.jedn || '')}</output></div></div>`;
    case 'chipy':
      DEFY.set(p, d);
      return `<div class="${kl}"><label for="${id}">${esc(d.l)}${d.opc ? ' <small>(opcjonalnie)</small>' : ''}</label><div class="chipy" data-chipy="${esc(p)}">${chipyWnetrze(v || [])}<input id="${id}" autocomplete="off" placeholder="${esc(d.ph || 'Wpisz i wciśnij Enter')}" maxlength="${d.dl || 40}"></div><div class="pom">${d.pom || `Enter albo przecinek dodaje · max ${d.ile || 12}`}</div></div>`;
    case 'obraz':
      DEFY.set(p, d);
      return `<div class="${kl}"><span class="etyk">${esc(d.l)}${d.opc ? ' <small>(opcjonalnie)</small>' : ''}</span>${obrazPole(p, v, d)}${d.pom ? `<div class="pom">${d.pom}</div>` : ''}</div>`;
    case 'lista':
      return `<div class="${kl}">${d.l ? `<span class="etyk">${esc(d.l)}</span>` : ''}${listaPol(d, stan, p)}${d.pom ? `<div class="pom">${d.pom}</div>` : ''}</div>`;
    case 'html':
      return d.html;
    default:
      return '';
  }
}
export const pola = (defy, stan, pre = '') => defy.map((d) => pole(d, stan, pre)).join('');

function listaPol(d, stan, p, otwarte = new Set()) {
  DEFY.set(p, d);
  const lista = wez(stan, p) || [];
  const max = d.ile || 20;
  return `<div class="lista-pol" data-lista="${esc(p)}">
    ${lista
      .map((el, i) => {
        const t = d.tytulZ ? el?.[d.tytulZ] : '';
        return `<details class="el-listy" data-i="${i}"${otwarte.has(i) ? ' open' : ''}>
        <summary><span class="nr">${dwa(i + 1)}</span><b data-tytul-el>${esc(t || '')}</b>
          <span class="akcje-w"><button type="button" class="ikbtn" data-lista-akcja="gora" data-i="${i}" title="W górę"${i === 0 ? ' disabled' : ''}>${ikona('arrow-up')}</button><button type="button" class="ikbtn" data-lista-akcja="dol" data-i="${i}" title="W dół"${i === lista.length - 1 ? ' disabled' : ''}>${ikona('chevron-d')}</button><button type="button" class="ikbtn zle" data-lista-akcja="usun" data-i="${i}" title="Usuń">${ikona('trash')}</button></span>
          ${ikona('chevron-d', 'strz')}</summary>
        <div class="siatka-pol">${pola(d.pola, stan, `${p}.${i}`)}</div></details>`;
      })
      .join('')}
    ${lista.length < max ? `<button type="button" class="btn btn-maly btn-ghost dodaj" data-lista-akcja="dodaj">${ikona('plus')}${esc(d.dodaj || 'Dodaj')}</button>` : `<span class="limit">Limit: ${max} pozycji.</span>`}
  </div>`;
}

function nowyElement(d) {
  if (d.nowy) return structuredClone(d.nowy);
  const o = {};
  for (const x of d.pola) {
    if (x.typ === 'chipy' || x.typ === 'linie') o[x.k] = [];
    else if (x.typ === 'bool') o[x.k] = !!x.domyslna;
    else if (x.typ === 'liczba' || x.typ === 'zakres') o[x.k] = x.domyslna ?? null;
    else o[x.k] = x.domyslna ?? '';
  }
  return o;
}

// podpina obsługę wszystkich pól w kontenerze; naZmiane(ścieżka) woła się po każdej zmianie
export function podepnij(kont, stan, { naZmiane } = {}) {
  const zmiana = (p) => naZmiane?.(p);
  kont.addEventListener('input', (e) => {
    const el = e.target.closest('[data-p]');
    if (!el || !kont.contains(el)) return;
    if (el.type === 'radio' && !el.checked) return;
    const p = el.dataset.p;
    const t = el.dataset.t;
    let v;
    if (t === 'bool') v = el.checked;
    else if (t === 'liczba') v = el.value === '' ? null : Number(el.value);
    else if (t === 'linie') v = el.value.split('\n').map((s) => s.trim()).filter(Boolean);
    else if (t === 'kolor') {
      const w = el.value.trim();
      const wpis = el.type !== 'color';
      el.classList.toggle('zle', wpis && !!w && !HEX.test(w));
      if (w && !HEX.test(w)) return;
      v = w.toLowerCase();
      for (const x of $$(`[data-p="${CSS.escape(p)}"][data-t="kolor"]`, kont)) if (x !== el) x.value = v || (x.type === 'color' ? x.value : '');
    } else v = el.value;
    ustaw(stan, p, v);
    const lz = $(`[data-licz="${CSS.escape(p)}"]`, kont);
    if (lz) {
      const n = el.value.length;
      lz.textContent = `${n} / ${lz.dataset.max}`;
      lz.classList.toggle('blisko', n > lz.dataset.max * 0.9);
    }
    const out = $(`[data-wyjscie="${CSS.escape(p)}"]`, kont);
    if (out) out.textContent = `${v ?? 0}${out.dataset.jedn || ''}`;
    const det = el.closest('.el-listy');
    if (det) {
      const wrap = det.closest('[data-lista]');
      const d = DEFY.get(wrap.dataset.lista);
      if (d?.tytulZ && p === `${wrap.dataset.lista}.${det.dataset.i}.${d.tytulZ}`) $('[data-tytul-el]', det).textContent = v || '';
    }
    zmiana(p);
  });

  // chipy
  const dodajChip = (box, tekst) => {
    const p = box.dataset.chipy;
    const d = DEFY.get(p) || {};
    const lista = [...(wez(stan, p) || [])];
    let dodane = 0;
    for (const s of String(tekst).split(/[,\n]/)) {
      const t = s.trim().slice(0, d.dl || 40);
      if (!t || lista.some((x) => x.toLowerCase() === t.toLowerCase())) continue;
      if (lista.length >= (d.ile || 12)) {
        toast(`Max ${d.ile || 12} pozycji w „${d.l}”.`, 'zle');
        break;
      }
      lista.push(t);
      dodane++;
    }
    if (!dodane) return false;
    ustaw(stan, p, lista);
    odswiezChipy(box, lista);
    zmiana(p);
    return true;
  };
  const odswiezChipy = (box, lista) => {
    $$('.chipk', box).forEach((x) => x.remove());
    box.querySelector('input').insertAdjacentHTML('beforebegin', chipyWnetrze(lista));
  };
  kont.addEventListener('keydown', (e) => {
    const inp = e.target.closest('.chipy input');
    if (!inp) return;
    const box = inp.closest('.chipy');
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (dodajChip(box, inp.value) || !inp.value.trim()) inp.value = '';
    } else if (e.key === 'Backspace' && !inp.value) {
      const lista = [...(wez(stan, box.dataset.chipy) || [])];
      if (!lista.length) return;
      lista.pop();
      ustaw(stan, box.dataset.chipy, lista);
      odswiezChipy(box, lista);
      zmiana(box.dataset.chipy);
    }
  });
  kont.addEventListener('paste', (e) => {
    const inp = e.target.closest('.chipy input');
    const t = e.clipboardData?.getData('text') || '';
    if (!inp || !/[,\n]/.test(t)) return;
    e.preventDefault();
    dodajChip(inp.closest('.chipy'), t);
  });
  kont.addEventListener('focusout', (e) => {
    const inp = e.target.closest?.('.chipy input');
    if (inp && inp.value.trim() && dodajChip(inp.closest('.chipy'), inp.value)) inp.value = '';
  });

  kont.addEventListener('click', async (e) => {
    const chipX = e.target.closest('[data-chip-usun]');
    if (chipX) {
      const box = chipX.closest('.chipy');
      const lista = [...(wez(stan, box.dataset.chipy) || [])];
      lista.splice(Number(chipX.dataset.chipUsun), 1);
      ustaw(stan, box.dataset.chipy, lista);
      odswiezChipy(box, lista);
      box.querySelector('input').focus();
      return zmiana(box.dataset.chipy);
    }
    const chipy = e.target.closest('.chipy');
    if (chipy && e.target === chipy) return chipy.querySelector('input').focus();

    const czysc = e.target.closest('[data-kolor-czysc]');
    if (czysc) {
      const p = czysc.dataset.kolorCzysc;
      ustaw(stan, p, '');
      const tekst = $(`input.wejscie[data-p="${CSS.escape(p)}"]`, kont);
      if (tekst) tekst.value = '';
      czysc.remove();
      return zmiana(p);
    }

    const la = e.target.closest('[data-lista-akcja]');
    if (la && kont.contains(la)) {
      e.preventDefault();
      e.stopPropagation();
      const wrap = la.closest('[data-lista]');
      const p = wrap.dataset.lista;
      const d = DEFY.get(p);
      const lista = [...(wez(stan, p) || [])];
      const otwarte = new Set($$(':scope > .el-listy[open]', wrap).map((x) => Number(x.dataset.i)));
      const i = Number(la.dataset.i);
      const zamien = (a, b) => {
        [lista[a], lista[b]] = [lista[b], lista[a]];
        const oa = otwarte.has(a);
        const ob = otwarte.has(b);
        otwarte.delete(a);
        otwarte.delete(b);
        if (oa) otwarte.add(b);
        if (ob) otwarte.add(a);
      };
      const akcja = la.dataset.listaAkcja;
      if (akcja === 'dodaj') {
        lista.push(nowyElement(d));
        otwarte.add(lista.length - 1);
      } else if (akcja === 'gora' && i > 0) zamien(i, i - 1);
      else if (akcja === 'dol' && i < lista.length - 1) zamien(i, i + 1);
      else if (akcja === 'usun') {
        const t = d.tytulZ ? lista[i]?.[d.tytulZ] : '';
        if (!(await potwierdz(`Usunąć ${t ? `„${esc(t)}”` : 'tę pozycję'}?`))) return;
        lista.splice(i, 1);
        const nowe = new Set();
        otwarte.forEach((x) => x !== i && nowe.add(x > i ? x - 1 : x));
        otwarte.clear();
        nowe.forEach((x) => otwarte.add(x));
      } else return;
      ustaw(stan, p, lista);
      wrap.outerHTML = listaPol(d, stan, p, otwarte);
      if (akcja === 'dodaj') {
        const nowy = $$(`[data-lista="${CSS.escape(p)}"] > .el-listy`, kont).at(-1);
        nowy?.querySelector('input, textarea')?.focus();
      }
      return zmiana(p);
    }

    const op = e.target.closest('[data-obraz]');
    if (op && e.target.closest('[data-obraz-usun]')) {
      ustaw(stan, op.dataset.obraz, '');
      op.outerHTML = obrazPole(op.dataset.obraz, '', DEFY.get(op.dataset.obraz) || {});
      return zmiana(op.dataset.obraz);
    }
    if (op && e.target.closest('[data-obraz-zmien]')) {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = 'image/png,image/jpeg,image/webp,image/gif';
      inp.onchange = () => inp.files[0] && wgrajDoPola(op, inp.files[0]);
      inp.click();
    }
  });

  const wgrajDoPola = async (op, plik) => {
    const p = op.dataset.obraz;
    const d = DEFY.get(p) || {};
    const pasek = $('.postep', op);
    pasek.hidden = false;
    op.dataset.wgrywa = '1';
    try {
      const w = await wgrajObraz(plik, { maks: d.maks || 2400, kwadrat: d.kwadrat ? d.rozm || 512 : 0 }, (x) => pasek.style.setProperty('--p', `${Math.round(x * 100)}%`));
      ustaw(stan, p, w.id);
      const nowe = document.createElement('div');
      nowe.innerHTML = obrazPole(p, w.id, d);
      op.replaceWith(nowe.firstElementChild);
      zmiana(p);
    } catch (e) {
      toast(e.message, 'zle');
      pasek.hidden = true;
      delete op.dataset.wgrywa;
    }
  };
  kont.addEventListener('change', (e) => {
    const inp = e.target.closest('[data-obraz-plik]');
    if (inp?.files?.[0]) wgrajDoPola(inp.closest('[data-obraz]'), inp.files[0]);
  });
  kont.addEventListener('drop', (e) => {
    const op = e.target.closest('[data-obraz]');
    if (!op || !e.dataTransfer?.files?.length) return;
    e.preventDefault();
    $('.strefa', op)?.classList.remove('nad');
    wgrajDoPola(op, e.dataTransfer.files[0]);
  });
  kont.addEventListener('dragover', (e) => {
    const s = e.target.closest('[data-obraz] .strefa');
    if (s && e.dataTransfer?.types?.includes('Files')) {
      e.preventDefault();
      s.classList.add('nad');
    }
  });
  kont.addEventListener('dragleave', (e) => e.target.closest?.('[data-obraz] .strefa')?.classList.remove('nad'));
}

export const trwaWgrywanie = (kont) => !!$('[data-obraz][data-wgrywa], .g-el.wgrywa, [data-model-wgrywa]', kont);

export function generujHaslo(dl = 16) {
  const znaki = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (;;) {
    const los = crypto.getRandomValues(new Uint32Array(dl));
    const h = [...los].map((x) => znaki[x % znaki.length]).join('');
    if (/\d/.test(h) && /[a-z]/i.test(h)) return h;
  }
}
