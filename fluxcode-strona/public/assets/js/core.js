// FluxCode – wspólne rzeczy dla każdej podstrony: nawigacja, stopka, przejścia, kursor, animacje, API, toasty
export const SPRITE = 'assets/img/icons.svg';
export const ikona = (nazwa, klasa = '') => `<svg class="ico ${klasa}" aria-hidden="true"><use href="${SPRITE}#${nazwa}"></use></svg>`;
export const logo = (klasa = '') => `<svg class="${klasa}" viewBox="0 0 64 64" aria-hidden="true"><use href="${SPRITE}#logo"></use></svg>`;
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const zl = (n) => (n === null || n === undefined ? 'Do ustalenia' : `${Number(n).toLocaleString('pl-PL', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })} zł`);
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const ruchOk = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const dotyk = window.matchMedia('(hover: none), (pointer: coarse)').matches;

// bezpieczny localStorage (prywatne okno / zablokowane dane → po prostu nic nie pamiętamy)
export const pamiec = {
  get(k, d = null) {
    try {
      const v = localStorage.getItem(k);
      return v === null ? d : JSON.parse(v);
    } catch {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {
      /* brak pamięci – trudno */
    }
  },
  del(k) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* jw. */
    }
  },
};

// ───────── oferta (jeden plik z cenami) ─────────
let ofertaCache = null;
export async function oferta() {
  if (!ofertaCache) {
    ofertaCache = fetch('assets/data/oferta.json', { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error('Brak pliku oferty');
      return r.json();
    });
  }
  return ofertaCache;
}

// ───────── API (zamówienia / admin) ─────────
export async function api(sciezka, { metoda = 'GET', dane, timeout = 12000 } = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(`api/${sciezka}`, {
      method: metoda,
      headers: dane ? { 'Content-Type': 'application/json', 'X-Flux': '1' } : { 'X-Flux': '1' },
      body: dane ? JSON.stringify(dane) : undefined,
      credentials: 'same-origin',
      signal: ctrl.signal,
    });
    let json = null;
    try {
      json = await r.json();
    } catch {
      json = null;
    }
    if (!r.ok || !json) {
      const err = new Error(json?.blad || (r.status === 404 && !json ? 'offline' : 'Coś poszło nie tak – spróbuj za chwilę.'));
      err.status = r.status;
      err.offline = !json;
      throw err;
    }
    return json;
  } catch (e) {
    if (e.name === 'AbortError' || e instanceof TypeError) {
      const err = new Error('Serwer zamówień nie odpowiada.');
      err.offline = true;
      throw err;
    }
    throw e;
  } finally {
    clearTimeout(t);
  }
}

// ───────── toasty ─────────
export function tost(tekst, ik = 'check') {
  let box = $('.tosty');
  if (!box) {
    box = document.createElement('div');
    box.className = 'tosty';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    document.body.append(box);
  }
  const el = document.createElement('div');
  el.className = 'tost';
  el.innerHTML = ikona(ik);
  el.append(document.createTextNode(tekst));
  box.append(el);
  setTimeout(() => {
    el.classList.add('znika');
    setTimeout(() => el.remove(), 400);
  }, 3200);
}

export async function kopiuj(tekst) {
  try {
    await navigator.clipboard.writeText(tekst);
  } catch {
    const t = document.createElement('textarea');
    t.value = tekst;
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.append(t);
    t.select();
    document.execCommand('copy');
    t.remove();
  }
  tost('Skopiowane do schowka!', 'copy');
}

// ───────── nawigacja + menu + stopka (wspólne dla wszystkich stron) ─────────
const LINKI = [
  ['index.html#uslugi', 'Usługi'],
  ['index.html#cennik', 'Cennik'],
  ['index.html#demo', 'Demo'],
  ['index.html#proces', 'Proces'],
  ['index.html#faq', 'FAQ'],
  ['status.html', 'Status'],
];

function wstawNawigacje(dane) {
  const strona = document.body.dataset.strona;
  const nav = $('[data-nav]');
  if (nav) {
    nav.outerHTML = `
<nav class="nav" aria-label="Główna nawigacja">
  <div class="wrap">
    <a class="marka" href="index.html" aria-label="FluxCode – strona główna">${logo()}<span><b>FLUX</b>CODE</span></a>
    <div class="nav__linki">${LINKI.map(([h, t]) => `<a href="${h}" ${strona === 'status' && h === 'status.html' ? 'class="aktywny"' : ''}>${t}</a>`).join('')}</div>
    <div class="nav__akcje">
      <a class="btn btn--ghost" href="${esc(dane.discord)}" target="_blank" rel="noopener">${ikona('chat')}Discord</a>
      <a class="btn btn--bialy" href="zamow.html" data-magnes>Zamów${ikona('arrow', 'ico--strzalka')}</a>
      <button class="nav__burger" type="button" aria-label="Otwórz menu" aria-expanded="false">${ikona('menu')}</button>
    </div>
  </div>
</nav>
<div class="menu" id="menu" aria-hidden="true">
  <button class="menu__zamknij" type="button" aria-label="Zamknij menu">${ikona('x')}</button>
  ${LINKI.map(([h, t], i) => `<a class="menu__link" href="${h}"><small>0${i + 1}</small>${t}</a>`).join('')}
  <div class="menu__dol">
    <a class="btn btn--bialy btn--duzy" href="zamow.html">Zamów projekt${ikona('arrow', 'ico--strzalka')}</a>
    <a class="btn btn--ghost btn--duzy" href="${esc(dane.discord)}" target="_blank" rel="noopener">${ikona('chat')}Wbijaj na Discord</a>
  </div>
</div>`;
  }
  const stopka = $('[data-stopka]');
  if (stopka) {
    const kat = dane.kategorie.map((k) => `<li><a href="index.html#cennik" data-kat="${k.id}">${esc(k.nazwa)}</a></li>`).join('');
    stopka.outerHTML = `
<footer class="stopka">
  <div class="wrap">
    <div class="stopka__siatka">
      <div>
        <a class="marka" href="index.html">${logo()}<span><b>FLUX</b>CODE</span></a>
        <p class="stopka__opis">Kodujemy boty Discord i strony internetowe, które wyglądają premium i robią robotę za Ciebie.</p>
      </div>
      <div><h5>Oferta</h5><ul>${kat}<li><a href="index.html#cennik" data-kat="dodatki">Dodatki</a></li></ul></div>
      <div><h5>Na skróty</h5><ul><li><a href="zamow.html">Zamów projekt</a></li><li><a href="status.html">Status zamówienia</a></li><li><a href="index.html#demo">Demo bota</a></li><li><a href="index.html#faq">FAQ</a></li></ul></div>
      <div><h5>FluxCode</h5><ul><li><a href="${esc(dane.discord)}" target="_blank" rel="noopener">Discord</a></li><li><a href="regulamin.html">Regulamin</a></li><li><a href="admin.html">Panel zespołu</a></li></ul></div>
    </div>
    <div class="stopka__wielki" aria-hidden="true">FLUXCODE</div>
    <div class="stopka__dol"><span>© ${new Date().getFullYear()} FluxCode. Wszystkie prawa zastrzeżone.</span><span class="mono">Zakodowane z pasją · PL</span></div>
  </div>
</footer>`;
  }

  // nawigacja: tło po zjechaniu, chowanie przy scrollu w dół
  const n = $('.nav');
  if (n) {
    let ostatni = 0;
    const naScroll = () => {
      const y = window.scrollY;
      n.classList.toggle('tlo', y > 30);
      n.classList.toggle('schowaj', y > 400 && y > ostatni && !$('.menu.otwarte'));
      ostatni = y;
    };
    window.addEventListener('scroll', naScroll, { passive: true });
    naScroll();
  }
  // menu mobilne
  const menu = $('#menu');
  const burger = $('.nav__burger');
  if (menu && burger) {
    const ustaw = (otw) => {
      menu.classList.toggle('otwarte', otw);
      menu.setAttribute('aria-hidden', String(!otw));
      burger.setAttribute('aria-expanded', String(otw));
      document.documentElement.style.overflow = otw ? 'hidden' : '';
    };
    burger.addEventListener('click', () => ustaw(true));
    $('.menu__zamknij', menu).addEventListener('click', () => ustaw(false));
    $$('a', menu).forEach((a) => a.addEventListener('click', () => ustaw(false)));
    document.addEventListener('keydown', (e) => e.key === 'Escape' && ustaw(false));
  }
}

// ───────── przejścia między stronami (kurtyna) ─────────
function przejscia() {
  const k = document.createElement('div');
  k.className = 'kurtyna start';
  k.setAttribute('aria-hidden', 'true');
  k.innerHTML = '<i></i><i></i><i></i><i></i><i></i>';
  document.body.append(k);
  const odslon = () => {
    k.classList.add('start');
    k.classList.remove('wejscie');
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        k.classList.remove('start');
        k.classList.add('wyjscie');
      }),
    );
  };
  // pierwsze wejście z loaderem – kurtyna od razu schowana
  if ($('.loader')) k.classList.remove('start');
  else odslon();
  window.addEventListener('pageshow', (e) => e.persisted && odslon());

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === '_blank' || a.hasAttribute('download')) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    const tenSam = url.pathname === location.pathname || (url.pathname.endsWith('/') && location.pathname.endsWith('index.html')) || (url.pathname.endsWith('index.html') && location.pathname.endsWith('/'));
    if (tenSam && url.hash) return; // kotwica na tej samej stronie – zwykły smooth scroll
    if (!ruchOk) return;
    e.preventDefault();
    k.classList.remove('wyjscie', 'start');
    k.classList.add('wejscie');
    setTimeout(() => {
      location.href = url.href;
    }, 620);
  });
}

// ───────── loader (tylko pierwsze wejście w sesji) ─────────
function loader() {
  const l = $('.loader');
  if (!l) return Promise.resolve();
  let byl = false;
  try {
    byl = sessionStorage.getItem('flx-loader') === '1';
    sessionStorage.setItem('flx-loader', '1');
  } catch {
    byl = false;
  }
  if (byl || !ruchOk) {
    l.remove();
    return Promise.resolve();
  }
  const pasek = $('.loader__pasek i', l);
  const proc = $('.loader__proc', l);
  return new Promise((ok) => {
    let p = 0;
    const krok = () => {
      p = Math.min(100, p + Math.random() * 18 + 6);
      pasek.style.width = `${p}%`;
      proc.textContent = `${String(Math.floor(p)).padStart(3, '0')}%`;
      if (p < 100) setTimeout(krok, 90 + Math.random() * 90);
      else
        setTimeout(() => {
          l.classList.add('koniec');
          setTimeout(() => l.remove(), 1000);
          ok();
        }, 250);
    };
    setTimeout(krok, 300);
  });
}

// ───────── własny kursor ─────────
function kursor() {
  if (dotyk || !ruchOk) return;
  const r = document.createElement('div');
  const d = document.createElement('div');
  r.className = 'kursor';
  d.className = 'kursor-kropka';
  document.body.append(r, d);
  let mx = -100;
  let my = -100;
  let rx = mx;
  let ry = my;
  window.addEventListener(
    'pointermove',
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      d.style.transform = `translate(${mx}px, ${my}px)`;
      document.body.classList.add('ma-kursor');
      const tekst = e.target.closest?.('input:not([type=checkbox]), textarea');
      const cel = !tekst && e.target.closest?.('a, button, summary, label, select, [data-kursor]');
      r.classList.toggle('tekst', Boolean(tekst));
      r.classList.toggle('nad', Boolean(cel));
    },
    { passive: true },
  );
  document.addEventListener('pointerleave', () => document.body.classList.remove('ma-kursor'));
  const petla = () => {
    rx += (mx - rx) * 0.18;
    ry += (my - ry) * 0.18;
    r.style.transform = `translate(${rx}px, ${ry}px)`;
    requestAnimationFrame(petla);
  };
  petla();
}

// ───────── animacje przy scrollu ─────────
export function podzielSlowa(root = document) {
  $$('[data-slowa]', root).forEach((el) => {
    if (el.dataset.podzielone) return;
    el.dataset.podzielone = '1';
    let i = 0;
    const idz = (wezel) => {
      [...wezel.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((cz) => {
            if (!cz) return;
            if (/^\s+$/.test(cz)) frag.append(document.createTextNode(' '));
            else {
              const s = document.createElement('span');
              s.className = 's';
              const w = document.createElement('span');
              w.textContent = cz;
              w.style.setProperty('--i', i++);
              s.append(w);
              frag.append(s);
            }
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') idz(n);
      });
    };
    idz(el);
    el.classList.add('slowa');
  });
}

let obserwator = null;
export function odslaniaj(root = document) {
  if (!obserwator) {
    obserwator = new IntersectionObserver(
      (wpisy) => {
        wpisy.forEach((w) => {
          if (w.isIntersecting) {
            w.target.classList.add('widoczny');
            w.target.dispatchEvent(new CustomEvent('widoczny'));
            obserwator.unobserve(w.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
  }
  podzielSlowa(root);
  $$('.odslon, .slowa', root).forEach((el) => !el.classList.contains('widoczny') && obserwator.observe(el));
}

// ───────── karty: reflektor + 3D tilt, przyciski magnetyczne ─────────
export function karty(root = document) {
  $$('.karta', root).forEach((k) => {
    if (k.dataset.karta) return;
    k.dataset.karta = '1';
    k.addEventListener('pointermove', (e) => {
      const b = k.getBoundingClientRect();
      const x = e.clientX - b.left;
      const y = e.clientY - b.top;
      k.style.setProperty('--mx', `${x}px`);
      k.style.setProperty('--my', `${y}px`);
      if (k.classList.contains('tilt') && !dotyk && ruchOk) {
        k.style.setProperty('--ry', `${((x / b.width) - 0.5) * 9}deg`);
        k.style.setProperty('--rx', `${((y / b.height) - 0.5) * -9}deg`);
      }
    });
    k.addEventListener('pointerleave', () => {
      k.style.setProperty('--rx', '0deg');
      k.style.setProperty('--ry', '0deg');
    });
  });
  if (dotyk || !ruchOk) return;
  $$('[data-magnes]', root).forEach((b) => {
    if (b.dataset.magnesOk) return;
    b.dataset.magnesOk = '1';
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px, ${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
    });
    b.addEventListener('pointerleave', () => {
      b.style.transform = '';
    });
  });
}

// licznik liczb (count-up) – np. ceny i statystyki
export function licz(el, do_, { czas = 900, format = (v) => Math.round(v) } = {}) {
  const od = Number(el.dataset.wartosc || 0);
  el.dataset.wartosc = do_;
  if (!ruchOk || od === do_) {
    el.textContent = format(do_);
    return;
  }
  const start = performance.now();
  const krok = (t) => {
    const p = Math.min(1, (t - start) / czas);
    const e = 1 - (1 - p) ** 4;
    el.textContent = format(od + (do_ - od) * e);
    if (p < 1) requestAnimationFrame(krok);
  };
  requestAnimationFrame(krok);
}

// ───────── start każdej strony ─────────
export async function start() {
  const tlo = document.createElement('div');
  tlo.className = 'siatka';
  document.body.prepend(tlo);
  let dane = { discord: '#', kategorie: [] };
  try {
    dane = await oferta();
  } catch (e) {
    console.error('Oferta:', e.message);
  }
  wstawNawigacje(dane);
  przejscia();
  kursor();
  karty();
  const gotowe = loader();
  gotowe.then(() => odslaniaj());
  return { dane, gotowe };
}
