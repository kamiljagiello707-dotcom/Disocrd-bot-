// kxnto™ – wspólne narzędzia strony: API, formatowanie, nawigacja, stopka i cały silnik animacji
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const ruchOk = !matchMedia('(prefers-reduced-motion: reduce)').matches;
export const dotyk = matchMedia('(hover: none), (pointer: coarse)').matches;
export const ROK = new Date().getFullYear();

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

// „tekst z *akcentem*” → <em> (kursywa szeryfowa w gradiencie)
export const akcent = (t) => esc(t).replace(/\*([^*]+)\*/g, '<em>$1</em>');

// mini-markdown: akapity, listy „- ”, **pogrubienie**, *kursywa*, `kod`, [link](https://…)
export function md(t) {
  const linia = (s) =>
    esc(s)
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
  return String(t || '')
    .split(/\n{2,}/)
    .map((blok) => {
      const wiersze = blok.split('\n');
      if (wiersze.every((w) => /^\s*[-•]\s+/.test(w))) return `<ul>${wiersze.map((w) => `<li>${linia(w.replace(/^\s*[-•]\s+/, ''))}</li>`).join('')}</ul>`;
      return `<p>${wiersze.map(linia).join('<br>')}</p>`;
    })
    .join('');
}

export const ikona = (n, k = '') => `<svg class="ik ${k}" aria-hidden="true"><use href="/assets/img/icons.svg#${n}"></use></svg>`;
export const plikUrl = (id) => `/api/pliki/${id}`;
let licznikLogo = 0;
export function logoSvg() {
  const id = `kxg${++licznikLogo}`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style="stop-color:var(--akcent)"/><stop offset="1" style="stop-color:var(--akcent-2)"/></linearGradient></defs><path d="M15 15L49 49" stroke="url(#${id})" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M49 15L36.5 27.5M27.5 36.5L15 49" stroke="currentColor" stroke-width="11" stroke-linecap="round" fill="none"/></svg>`;
}
export const logoHtml = () => `<a class="logo" href="/" aria-label="kxnto – strona główna">${logoSvg()}<span>k<b>x</b>nto</span><sup>™</sup></a>`;

export function obrazek(id, alt = '', { wh, ladowanie = 'lazy', klasa = '' } = {}) {
  const wym = wh && wh[0] ? ` width="${wh[0]}" height="${wh[1]}"` : '';
  return `<img src="${plikUrl(id)}" alt="${esc(alt)}"${wym} loading="${ladowanie}" decoding="async"${klasa ? ` class="${klasa}"` : ''}>`;
}
export const zaslepka = (ik, tekst = '', kolor = '') => `<div class="zaslepka"${kolor ? ` style="--k:${esc(kolor)}"` : ''}>${ikona(ik || 'layers')}${tekst ? `<b>${esc(tekst)}</b>` : ''}</div>`;
export const gwiazdki = (n) => `<span class="gwiazdki" aria-label="Ocena ${n} na 5">${[1, 2, 3, 4, 5].map((i) => (i <= n ? ikona('star') : ikona('star', 'pusta'))).join('')}</span>`;
export const inicjaly = (t) =>
  String(t || '?')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((x) => x[0])
    .join('')
    .toUpperCase();
export const nr = (i) => String(i + 1).padStart(2, '0');
export const liczba = (n) => new Intl.NumberFormat('pl-PL').format(n || 0);

// ───────── API ─────────
export async function api(sciezka, { metoda = 'GET', dane, surowe, typ, sygnal } = {}) {
  const opcje = { method: metoda, headers: { 'x-kx': '1' }, credentials: 'same-origin', signal: sygnal };
  if (dane !== undefined) {
    opcje.headers['Content-Type'] = 'application/json';
    opcje.body = JSON.stringify(dane);
  } else if (surowe) {
    opcje.headers['Content-Type'] = typ || 'application/octet-stream';
    opcje.body = surowe;
  }
  let r;
  try {
    r = await fetch(`/api/${sciezka}`, opcje);
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw Object.assign(new Error('Brak połączenia – sprawdź internet i spróbuj jeszcze raz.'), { status: 0 });
  }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.blad || 'Ups, coś się wysypało 😬 Spróbuj za chwilę.'), { status: r.status });
  return j;
}

let stronaObietnica = null;
export const daneStrony = () => (stronaObietnica ||= api('strona'));

export function ustawKolory(t) {
  if (!t) return;
  const s = document.documentElement.style;
  if (t.kolor) s.setProperty('--akcent', t.kolor);
  if (t.kolor2) s.setProperty('--akcent-2', t.kolor2);
}

// ───────── toasty ─────────
export function toast(tekst, typ = 'ok') {
  let box = $('.toasty');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toasty';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    document.body.append(box);
  }
  const t = document.createElement('div');
  t.className = `toast ${typ}`;
  t.innerHTML = `${ikona(typ === 'ok' ? 'check' : 'x')}<span>${esc(tekst)}</span>`;
  box.append(t);
  setTimeout(() => {
    t.classList.add('znika');
    setTimeout(() => t.remove(), 450);
  }, 3800);
}

export async function kopiuj(tekst, co = 'Skopiowano') {
  try {
    await navigator.clipboard.writeText(tekst);
    toast(`${co} 👌`);
  } catch {
    toast('Nie udało się skopiować – zaznacz i skopiuj ręcznie.', 'zle');
  }
}

// ───────── płynny scroll (kółko myszy) ─────────
let scrollCel = 0;
let scrollTeraz = 0;
let scrollTrwa = false;
const maxY = () => document.documentElement.scrollHeight - innerHeight;
const zablokowany = () => document.documentElement.classList.contains('zablokuj');
function krokScrolla() {
  scrollTeraz += (scrollCel - scrollTeraz) * 0.105;
  if (Math.abs(scrollCel - scrollTeraz) < 0.4) {
    scrollTeraz = scrollCel;
    scrollTrwa = false;
  }
  window.scrollTo({ top: scrollTeraz, behavior: 'instant' });
  if (scrollTrwa) requestAnimationFrame(krokScrolla);
}
function startScroll() {
  if (!scrollTrwa) {
    scrollTrwa = true;
    requestAnimationFrame(krokScrolla);
  }
}
function plynnyScroll() {
  scrollCel = scrollTeraz = scrollY;
  if (!ruchOk || dotyk) return;
  addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || e.defaultPrevented || zablokowany() || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      for (let el = e.target; el && el !== document.body && el.nodeType === 1; el = el.parentElement) {
        if (el.hasAttribute('data-natywny')) return;
        const oy = getComputedStyle(el).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) return;
      }
      e.preventDefault();
      let d = e.deltaY;
      if (e.deltaMode === 1) d *= 36;
      else if (e.deltaMode === 2) d *= innerHeight;
      if (!scrollTrwa) scrollCel = scrollTeraz = scrollY;
      scrollCel = Math.max(0, Math.min(maxY(), scrollCel + d));
      startScroll();
    },
    { passive: false },
  );
  addEventListener('scroll', () => {
    if (!scrollTrwa) scrollCel = scrollTeraz = scrollY;
  }, { passive: true });
}
export function przewinDo(cel, odstep = 90) {
  const y = typeof cel === 'number' ? cel : cel ? cel.getBoundingClientRect().top + scrollY - odstep : 0;
  const docel = Math.max(0, Math.min(maxY(), y));
  if (!ruchOk) return window.scrollTo({ top: docel, behavior: 'instant' });
  if (dotyk) return window.scrollTo({ top: docel, behavior: 'smooth' });
  if (!scrollTrwa) scrollTeraz = scrollY;
  scrollCel = docel;
  startScroll();
}

// ───────── odsłanianie przy scrollu + dzielenie nagłówków na słowa ─────────
export function podziel(el) {
  if (el.classList.contains('podzielony')) return;
  let i = 0;
  const idz = (wezel) => {
    for (const w of [...wezel.childNodes]) {
      if (w.nodeType === 3) {
        const frag = document.createDocumentFragment();
        for (const cz of w.textContent.split(/(\s+)/)) {
          if (!cz) continue;
          if (/^\s+$/.test(cz)) frag.append(document.createTextNode(' '));
          else {
            const s = document.createElement('span');
            s.className = 'slowo';
            s.innerHTML = `<span style="--i:${i++}">${esc(cz)}</span>`;
            frag.append(s);
          }
        }
        w.replaceWith(frag);
      } else if (w.nodeType === 1 && w.tagName !== 'BR') {
        // <em> (akcent) traktujemy jako jedno słowo, żeby gradient się nie rwał
        if (w.tagName === 'EM') {
          const s = document.createElement('span');
          s.className = 'slowo';
          const wew = document.createElement('span');
          wew.style.setProperty('--i', i++);
          w.replaceWith(s);
          wew.append(w);
          s.append(wew);
        } else idz(w);
      }
    }
  };
  idz(el);
  el.classList.add('podzielony');
}

let obserwator = null;
export function odslon(korzen = document) {
  const el = $$('[data-odslon], [data-podziel], [data-odslon-linia], [data-licznik], .umiejetnosc, .usluga', korzen);
  for (const e of el) if (e.hasAttribute('data-podziel')) podziel(e);
  if (!ruchOk || !('IntersectionObserver' in window)) {
    el.forEach((e) => {
      e.classList.add('widac');
      if (e.hasAttribute('data-licznik')) e.textContent = liczba(+e.dataset.licznik) + (e.dataset.sufiks || '');
    });
    return;
  }
  obserwator ||= new IntersectionObserver(
    (wpisy) => {
      for (const w of wpisy) {
        if (!w.isIntersecting) continue;
        w.target.classList.add('widac');
        if (w.target.hasAttribute('data-licznik')) animujLicznik(w.target);
        obserwator.unobserve(w.target);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  el.forEach((e) => obserwator.observe(e));
}
function animujLicznik(el) {
  const cel = Number(el.dataset.licznik) || 0;
  const suf = el.dataset.sufiks || '';
  const t0 = performance.now();
  const czas = 1600;
  const krok = (t) => {
    const p = Math.min(1, (t - t0) / czas);
    el.textContent = liczba(Math.round(cel * (1 - Math.pow(1 - p, 4)))) + suf;
    if (p < 1) requestAnimationFrame(krok);
  };
  requestAnimationFrame(krok);
}

// ───────── magnes, tilt, parallax, podświetlenie pod kursorem ─────────
export function magnesy(korzen = document) {
  if (dotyk || !ruchOk) return;
  for (const el of $$('[data-magnes]', korzen)) {
    if (el.dataset.magnesOk) continue;
    el.dataset.magnesOk = '1';
    const sila = Number(el.dataset.magnes) || 0.3;
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * sila}px, ${(e.clientY - r.top - r.height / 2) * sila}px)`;
    });
    el.addEventListener('pointerleave', () => (el.style.transform = ''));
  }
}
export function tilt(korzen = document) {
  if (dotyk || !ruchOk) return;
  for (const el of $$('[data-tilt]', korzen)) {
    if (el.dataset.tiltOk) continue;
    el.dataset.tiltOk = '1';
    const cel = el.querySelector('.okl') || el;
    el.addEventListener('pointermove', (e) => {
      const r = cel.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      cel.style.setProperty('--ry', `${(x - 0.5) * 7}deg`);
      cel.style.setProperty('--rx', `${(0.5 - y) * 7}deg`);
      cel.style.setProperty('--mx', `${x * 100}%`);
      cel.style.setProperty('--my', `${y * 100}%`);
    });
    el.addEventListener('pointerleave', () => {
      cel.style.setProperty('--rx', '0deg');
      cel.style.setProperty('--ry', '0deg');
    });
  }
}
export function poswiata(korzen = document) {
  if (dotyk) return;
  for (const el of $$('.usluga', korzen)) {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  }
}
const paralaksy = new Set();
export function parallax(korzen = document) {
  if (!ruchOk) return;
  $$('[data-parallax]', korzen).forEach((el) => paralaksy.add(el));
}
function krokParalaksy() {
  for (const el of paralaksy) {
    if (!el.isConnected) {
      paralaksy.delete(el);
      continue;
    }
    const r = el.getBoundingClientRect();
    if (r.bottom < -200 || r.top > innerHeight + 200) continue;
    const p = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
    el.style.transform = `translate3d(0, ${(-p * Number(el.dataset.parallax) * 100).toFixed(2)}px, 0)`;
  }
}

// ───────── kursor-pierścień z etykietą ─────────
function kursor() {
  if (dotyk || !ruchOk) return;
  const k = document.createElement('div');
  k.className = 'kursor';
  k.innerHTML = '<span></span>';
  document.body.append(k);
  const napis = k.firstChild;
  let x = -100;
  let y = -100;
  let kx = x;
  let ky = y;
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX;
    y = e.clientY;
    k.classList.add('widac');
    const cel = e.target.closest?.('[data-kursor], a, button, label, [role="button"], input[type="checkbox"], select');
    const tekst = cel?.closest('[data-kursor]')?.dataset.kursor || '';
    k.classList.toggle('z-tekstem', !!tekst);
    k.classList.toggle('nad', !tekst && !!cel);
    if (tekst) napis.textContent = tekst;
  }, { passive: true });
  document.addEventListener('pointerleave', () => k.classList.remove('widac'));
  addEventListener('pointerdown', () => k.classList.add('wcisniety'));
  addEventListener('pointerup', () => k.classList.remove('wcisniety'));
  const ruch = () => {
    kx += (x - kx) * 0.2;
    ky += (y - ky) * 0.2;
    k.style.translate = `${kx}px ${ky}px`;
    requestAnimationFrame(ruch);
  };
  requestAnimationFrame(ruch);
}

// ───────── przejścia między stronami ─────────
function przejscia() {
  const html = document.documentElement;
  // zasłona jest już w HTML (żeby nic nie mignęło przed startem skryptu) – jak jej nie ma, tworzymy
  if (!$('.przejscie')) {
    const nakladka = document.createElement('div');
    nakladka.className = 'przejscie';
    nakladka.innerHTML = `<div class="znak">${logoSvg()}</div>`;
    document.body.append(nakladka);
  }
  addEventListener('pageshow', (e) => {
    if (e.persisted) html.classList.remove('wychodzi', 'wchodzi');
  });
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== '_self') return;
    if (a.hasAttribute('download') || a.dataset.bezPrzejscia !== undefined) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || /^\/(api|admin)/.test(url.pathname)) return;
    // kotwica na tej samej stronie → płynny scroll
    if (url.pathname === location.pathname && url.hash) {
      const cel = document.getElementById(decodeURIComponent(url.hash.slice(1)));
      if (cel) {
        e.preventDefault();
        zamknijMenu();
        przewinDo(cel);
        history.replaceState(null, '', url.hash);
      }
      return;
    }
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    zamknijMenu();
    html.classList.add('wychodzi');
    setTimeout(() => (location.href = url.href), ruchOk ? 620 : 0);
  });
}
// wejście na stronę: zasłona zjeżdża, gdy treść jest gotowa
export function odslonStrone() {
  const html = document.documentElement;
  requestAnimationFrame(() => requestAnimationFrame(() => html.classList.remove('wchodzi')));
}

// ───────── nawigacja ─────────
const NAV = [
  ['Start', '/#start', 'start'],
  ['Usługi', '/#uslugi', 'uslugi'],
  ['Portfolio', '/portfolio', 'portfolio'],
  ['Proces', '/#proces', 'proces'],
  ['Opinie', '/#opinie', 'opinie'],
  ['FAQ', '/#faq', 'faq'],
];
function zamknijMenu() {
  document.documentElement.classList.remove('menu-otwarte', 'zablokuj');
  $('.burger')?.setAttribute('aria-expanded', 'false');
}
export function nawigacja({ strona = '' } = {}) {
  const naGlownej = location.pathname === '/';
  const href = (h, id) => (naGlownej && id !== 'portfolio' ? `#${id}` : naGlownej && id === 'portfolio' ? '#portfolio' : h);
  const linki = NAV.map(([n, h, id], i) => `<li><a href="${href(h, id)}" data-sekcja="${id}"${strona === id ? ' class="aktywny"' : ''}><small>${nr(i)}</small>${n}</a></li>`).join('');
  const nav = document.createElement('header');
  nav.className = 'nav';
  nav.innerHTML = `<div class="kontener">${logoHtml()}<nav aria-label="Główna"><ul class="nav-linki">${linki}</ul></nav><div class="nav-prawo"><span class="nav-status"><i class="kropka-live"></i><span data-status>Dostępny</span></span><a class="btn btn-maly" href="${naGlownej ? '#kontakt' : '/#kontakt'}" data-magnes="0.25">Kontakt ${ikona('arrow')}</a><button class="burger" aria-label="Menu" aria-expanded="false" aria-controls="menu-mobilne">${ikona('menu')}</button></div></div>`;
  const menu = document.createElement('div');
  menu.className = 'menu-mobilne';
  menu.id = 'menu-mobilne';
  menu.innerHTML = `<ul>${NAV.map(([n, h, id], i) => `<li><a href="${href(h, id)}"><small>${nr(i)}</small>${n}</a></li>`).join('')}<li><a href="${naGlownej ? '#kontakt' : '/#kontakt'}"><small>07</small>Kontakt</a></li></ul><div class="nav-status"><i class="kropka-live"></i><span data-status>Dostępny</span></div>`;
  document.body.prepend(menu);
  document.body.prepend(nav);
  const burger = $('.burger', nav);
  burger.addEventListener('click', () => {
    const otw = !document.documentElement.classList.contains('menu-otwarte');
    document.documentElement.classList.toggle('menu-otwarte', otw);
    document.documentElement.classList.toggle('zablokuj', otw);
    burger.setAttribute('aria-expanded', String(otw));
    burger.innerHTML = ikona(otw ? 'x' : 'menu');
  });
  addEventListener('keydown', (e) => e.key === 'Escape' && document.documentElement.classList.contains('menu-otwarte') && burger.click());
  // tło po zjechaniu + chowanie przy scrollu w dół
  let ostatni = scrollY;
  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('tlo', y > 30);
    nav.classList.toggle('ukryj', y > 400 && y > ostatni + 2 && !document.documentElement.classList.contains('menu-otwarte'));
    if (y < ostatni - 2) nav.classList.remove('ukryj');
    ostatni = y;
  }, { passive: true });
  // podświetlanie aktywnej sekcji na stronie głównej
  if (naGlownej && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (w) => {
        for (const x of w) {
          if (!x.isIntersecting) continue;
          $$('.nav-linki a', nav).forEach((a) => a.classList.toggle('aktywny', a.dataset.sekcja === x.target.id));
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    setTimeout(() => NAV.forEach(([, , id]) => document.getElementById(id) && io.observe(document.getElementById(id))), 300);
  }
  return nav;
}
export function ustawStatus(t) {
  $$('[data-status]').forEach((s) => (s.textContent = t.dostepny ? t.dostepnyTekst || 'Dostępny' : 'Brak wolnych terminów'));
  $$('.kropka-live').forEach((k) => k.classList.toggle('off', !t.dostepny));
}

// ───────── stopka ─────────
const SOCIALE = [
  ['discordLink', 'discord', 'Discord'],
  ['instagram', 'instagram', 'Instagram'],
  ['tiktok', 'tiktok', 'TikTok'],
  ['youtube', 'youtube', 'YouTube'],
  ['github', 'github', 'GitHub'],
  ['behance', 'behance', 'Behance'],
  ['dribbble', 'dribbble', 'Dribbble'],
  ['x', 'xsoc', 'X'],
];
export const socialeHtml = (k) =>
  SOCIALE.filter(([klucz]) => k?.[klucz])
    .map(([klucz, ik, nazwa]) => `<a class="soc" href="${esc(k[klucz])}" target="_blank" rel="noopener noreferrer" aria-label="${nazwa}" data-magnes="0.3">${ikona(ik)}</a>`)
    .join('');

export function stopka(dane) {
  const t = dane?.tresci || {};
  const kat = (dane?.kategorie || []).filter((k) => k.ile).slice(0, 6);
  const k = t.kontakt || {};
  const el = document.createElement('footer');
  el.className = 'stopka';
  const naGlownej = location.pathname === '/';
  const kotwica = (id) => (naGlownej ? `#${id}` : `/#${id}`);
  el.innerHTML = `<div class="kontener">
    <div class="stopka-siatka">
      <div>${logoHtml()}<p class="opis">${esc(t.seo?.opis || '')}</p><span class="chip"><i class="kropka-live${t.dostepny === false ? ' off' : ''}"></i><span data-status>${esc(t.dostepny === false ? 'Brak wolnych terminów' : t.dostepnyTekst || 'Dostępny')}</span></span><div class="sociale" style="padding:18px 0 0">${socialeHtml(k)}</div></div>
      <div><h5>Nawigacja</h5><ul>${[['Start', kotwica('start')], ['Usługi', kotwica('uslugi')], ['Proces', kotwica('proces')], ['Portfolio', '/portfolio'], ['Cennik', kotwica('cennik')], ['Opinie', kotwica('opinie')], ['O mnie', kotwica('o-mnie')], ['FAQ', kotwica('faq')]].map(([n, h]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul></div>
      <div><h5>Portfolio</h5><ul>${kat.length ? kat.map((x) => `<li><a href="/portfolio?kategoria=${encodeURIComponent(x.slug)}">${esc(x.nazwa)}</a></li>`).join('') : '<li><a href="/portfolio">Wszystkie projekty</a></li>'}</ul></div>
      <div><h5>Kontakt</h5><ul>${k.email ? `<li><a href="mailto:${esc(k.email)}">${esc(k.email)}</a></li>` : ''}${k.discord ? `<li><a href="${esc(k.discordLink || kotwica('kontakt'))}"${k.discordLink ? ' target="_blank" rel="noopener noreferrer"' : ''}>Discord: ${esc(k.discord)}</a></li>` : ''}<li><a href="${kotwica('kontakt')}">Formularz kontaktowy</a></li><li><a href="/polityka-prywatnosci">Polityka prywatności</a></li></ul></div>
    </div>
    <div class="wielki-napis" aria-hidden="true">kxnto</div>
    <div class="stopka-dol"><span>© ${ROK} kxnto™. ${esc(t.stopka?.tekst || '')}</span><span class="zegar">${ikona('clock')}<span>Polska, <b data-zegar>--:--</b></span></span><button class="do-gory" aria-label="Do góry" data-magnes="0.3">${ikona('arrow-up')}</button></div>
  </div>`;
  $('.do-gory', el).addEventListener('click', () => przewinDo(0));
  const zegar = $('[data-zegar]', el);
  const tik = () => (zegar.textContent = new Intl.DateTimeFormat('pl-PL', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Warsaw' }).format(new Date()));
  tik();
  setInterval(tik, 15_000);
  return el;
}

// ───────── start każdej strony ─────────
export function start({ strona } = {}) {
  plynnyScroll();
  nawigacja({ strona });
  przejscia();
  kursor();
  const petla = () => {
    krokParalaksy();
    requestAnimationFrame(petla);
  };
  if (ruchOk) requestAnimationFrame(petla);
}

// wspólne „dociągnięcie” animacji po wyrenderowaniu treści
export function ozyw(korzen = document) {
  odslon(korzen);
  magnesy(korzen);
  tilt(korzen);
  parallax(korzen);
  poswiata(korzen);
}

export function marquee(elementy, { czas = 40, wstecz = false, odstep } = {}) {
  const tor = `<div class="marquee-tor" style="--czas:${czas}s${odstep ? `;--odstep:${odstep}px` : ''}">${elementy}</div>`;
  return `<div class="marquee${wstecz ? ' wstecz' : ''}">${tor}${tor.replace('class="marquee-tor"', 'class="marquee-tor" aria-hidden="true"')}</div>`;
}

// karta projektu (portfolio, „podobne projekty”) – ikonaKat: slug kategorii → ikona do zaślepki bez okładki
export function kartaProjektu(p, { ikonaKat = {}, opoz = 0 } = {}) {
  const href = `/projekt/${encodeURIComponent(p.slug)}`;
  const znaczki = [p.wyrozniony ? `<span class="znaczek wyr">${ikona('star')}Wyróżniony</span>` : '', p.model ? `<span class="znaczek">${ikona('cube')}3D</span>` : ''].join('');
  const tagi = [...(p.technologie || []), ...(p.tagi || [])].slice(0, 4);
  return `<article class="karta-p" data-tilt data-odslon style="--opoz:${opoz.toFixed(2)}s">
    <div class="okl" data-kursor="Zobacz">${znaczki ? `<div class="znaczki">${znaczki}</div>` : ''}${p.okladka ? obrazek(p.okladka, p.tytul, { wh: p.okladkaWH }) : zaslepka(ikonaKat[p.kategoria] || 'layers', '', p.kolor)}${p.ileZdjec > 1 ? `<span class="znaczek zdjecia">${ikona('image')}${p.ileZdjec}</span>` : ''}</div>
    <div class="opis-k">
      <div class="info"><div><h3><a href="${href}">${esc(p.tytul)}</a></h3><div class="kat">${esc([p.kategoriaNazwa, p.klient].filter(Boolean).join(' · '))}</div></div>${p.rok ? `<span class="rok">${esc(p.rok)}</span>` : ''}</div>
      ${p.lead ? `<p class="lead">${esc(p.lead)}</p>` : ''}
      ${tagi.length ? `<div class="tagi tagi-l">${tagi.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>` : ''}
    </div>
  </article>`;
}
