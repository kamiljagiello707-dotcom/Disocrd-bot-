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
  ['kreator.html', 'Kreator', 'kreator'],
  ['portfolio.html', 'Portfolio', 'portfolio'],
  ['index.html#demo', 'Demo'],
  ['status.html', 'Status', 'status'],
];

// adres obrazka z bazy (okładki portfolio, emotki z kreatora)
export const plikUrl = (id) => `api/pliki/${encodeURIComponent(id)}`;

// ───────── okładka projektu bez zdjęcia: czarno-biała kompozycja z tytułu ─────────
const KSZTALTY = {
  boty: (h) => `<rect x="60" y="70" width="280" height="160" rx="14" fill="none" stroke="#fff" stroke-opacity=".5"/><rect x="60" y="70" width="5" height="160" fill="#fff"/><rect x="84" y="94" width="${120 + (h % 90)}" height="12" rx="6" fill="#fff"/><rect x="84" y="124" width="220" height="7" rx="3.5" fill="#fff" fill-opacity=".35"/><rect x="84" y="140" width="${150 + (h % 60)}" height="7" rx="3.5" fill="#fff" fill-opacity=".35"/><rect x="84" y="178" width="232" height="28" rx="7" fill="none" stroke="#fff" stroke-opacity=".4"/>`,
  strony: (h) => `<rect x="50" y="60" width="300" height="180" rx="14" fill="none" stroke="#fff" stroke-opacity=".5"/><path d="M50 88h300" stroke="#fff" stroke-opacity=".4"/><circle cx="70" cy="74" r="4" fill="#fff"/><circle cx="84" cy="74" r="4" fill="#fff" fill-opacity=".5"/><rect x="74" y="112" width="${110 + (h % 70)}" height="16" rx="5" fill="#fff"/><rect x="74" y="140" width="140" height="7" rx="3.5" fill="#fff" fill-opacity=".35"/><rect x="74" y="168" width="64" height="22" rx="11" fill="#fff"/><circle cx="${262 + (h % 20)}" cy="166" r="42" fill="none" stroke="#fff" stroke-opacity=".55"/>`,
  grafiki: (h) => `<circle cx="130" cy="150" r="62" fill="#fff"/><rect x="${206 + (h % 20)}" y="92" width="110" height="110" rx="26" fill="none" stroke="#fff" stroke-opacity=".6"/><path d="M226 ${180 - (h % 30)}l30-40 30 40z" fill="#fff" fill-opacity=".5"/>`,
  serwer: (h) => `<rect x="70" y="70" width="64" height="64" rx="20" fill="#fff"/><rect x="70" y="150" width="64" height="64" rx="32" fill="none" stroke="#fff" stroke-opacity=".5"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="160" y="${78 + i * 28}" width="${90 + ((h >> i) % 80)}" height="10" rx="5" fill="#fff" fill-opacity="${i ? 0.35 : 0.9}"/>`).join('')}`,
};
export function okladka(p) {
  const tytul = String(p.tytul || '');
  const h = [...tytul].reduce((s, z) => (s * 31 + z.charCodeAt(0)) >>> 0, 7);
  const ksztalt = (KSZTALTY[p.kategoria] || KSZTALTY.boty)(h);
  return `<svg class="okladka" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><pattern id="ok${h}" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0v22" fill="none" stroke="#fff" stroke-opacity=".06"/></pattern><radialGradient id="og${h}" cx="${20 + (h % 60)}%" cy="${(h >> 3) % 100}%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="400" height="300" fill="#0b0b0b"/><rect width="400" height="300" fill="url(#ok${h})"/><rect width="400" height="300" fill="url(#og${h})"/>${ksztalt}</svg>`;
}

function wstawNawigacje(dane) {
  const strona = document.body.dataset.strona;
  const nav = $('[data-nav]');
  if (nav) {
    nav.outerHTML = `
<nav class="nav" aria-label="Główna nawigacja">
  <div class="wrap">
    <a class="marka" href="index.html" aria-label="FluxCode – strona główna">${logo()}<span><b>FLUX</b>CODE</span></a>
    <div class="nav__linki">${LINKI.map(([h, t, s]) => `<a href="${h}" ${s && strona === s ? 'class="aktywny"' : ''}>${t}</a>`).join('')}</div>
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
      <div><h5>Na skróty</h5><ul><li><a href="zamow.html">Zamów projekt</a></li><li><a href="kreator.html">Kreator bota</a></li><li><a href="portfolio.html">Portfolio</a></li><li><a href="status.html">Status zamówienia</a></li><li><a href="index.html#demo">Demo bota</a></li><li><a href="index.html#faq">FAQ</a></li></ul></div>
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

// ───────── pasek postępu scrolla ─────────
function pasekScrolla() {
  const p = document.createElement('div');
  p.className = 'postep-scrolla';
  p.setAttribute('aria-hidden', 'true');
  document.body.append(p);
  let czeka = false;
  const rysuj = () => {
    czeka = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    p.style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max) : 0})`;
  };
  addEventListener('scroll', () => !czeka && (czeka = requestAnimationFrame(rysuj)), { passive: true });
  rysuj();
}

// ───────── fala po kliknięciu przycisku ─────────
function fale() {
  if (!ruchOk) return;
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest?.('.btn, .zakladki button, .chip, .filtr');
    if (!b) return;
    const r = b.getBoundingClientRect();
    const f = document.createElement('span');
    const d = Math.max(r.width, r.height) * 2.2;
    f.className = 'fala';
    f.style.cssText = `width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px`;
    b.append(f);
    f.addEventListener('animationend', () => f.remove());
  });
}

// ───────── etykiety „odszyfrowują się” przy pojawieniu ─────────
const ZNAKI = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*/<>';
export function szyfr(el) {
  if (!ruchOk || el.dataset.szyfr || el.children.length) return;
  el.dataset.szyfr = '1';
  const cel = el.textContent;
  const start = performance.now();
  const czas = 700;
  const krok = (t) => {
    const p = Math.min(1, (t - start) / czas);
    const ile = Math.floor(cel.length * p);
    el.textContent = cel.slice(0, ile) + [...cel.slice(ile)].map((z) => (z === ' ' || z === '—' ? z : ZNAKI[Math.floor(Math.random() * ZNAKI.length)])).join('');
    if (p < 1) requestAnimationFrame(krok);
    else el.textContent = cel;
  };
  requestAnimationFrame(krok);
}

// ───────── parallax: [data-parallax="0.1"] przesuwa się wolniej/szybciej niż scroll ─────────
function parallax() {
  if (!ruchOk) return;
  const el = $$('[data-parallax]');
  if (!el.length) return;
  let czeka = false;
  const rysuj = () => {
    czeka = false;
    for (const e of el) {
      const r = e.parentElement.getBoundingClientRect();
      if (r.bottom < -200 || r.top > innerHeight + 200) continue;
      const srodek = r.top + r.height / 2 - innerHeight / 2;
      e.style.transform = `translate3d(0, ${(srodek * Number(e.dataset.parallax)).toFixed(1)}px, 0)`;
    }
  };
  addEventListener('scroll', () => !czeka && (czeka = requestAnimationFrame(rysuj)), { passive: true });
  rysuj();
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
            if (w.target.classList.contains('etykieta')) szyfr(w.target);
            w.target.dispatchEvent(new CustomEvent('widoczny'));
            obserwator.unobserve(w.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' },
    );
  }
  podzielSlowa(root);
  $$('.odslon, .slowa, .odslon-obraz', root).forEach((el) => !el.classList.contains('widoczny') && obserwator.observe(el));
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
  pasekScrolla();
  fale();
  parallax();
  const gotowe = loader();
  gotowe.then(() => odslaniaj());
  return { dane, gotowe };
}
