// FluxCode – portfolio: filtry kategorii (FLIP), karty 3D, okno projektu, „zamów podobny”
import { start, ikona, esc, $, $$, api, karty, odslaniaj, licz, plikUrl, okladka, ruchOk } from './core.js';

const { dane } = await start();
const siatka = $('#pf-siatka');
const filtry = $('#pf-filtry');
const modal = $('#pf-modal');
const okno = $('.pf-modal__okno', modal);
const nazwaKat = (id) => dane.kategorie.find((k) => k.id === id)?.nazwa || id;
const ikonaKat = (id) => dane.kategorie.find((k) => k.id === id)?.ikona || 'grid';
const EASE = 'cubic-bezier(.22,1,.36,1)';

let projekty = [];
let filtr = new URLSearchParams(location.search).get('kat') || '';
let ostatniFokus = null;

const obraz = (p, klasa = '') =>
  p.obrazek ? `<img class="${klasa}" src="${esc(plikUrl(p.obrazek))}" alt="${esc(p.tytul)}" loading="lazy" decoding="async">` : okladka(p);

function karta(p, i) {
  return `
  <button type="button" class="projekt karta tilt odslon ${p.wyrozniony ? 'projekt--duzy' : ''}" style="--d:${(i % 3) * 0.08}s" data-id="${esc(p.id)}" data-kategoria="${esc(p.kategoria)}" aria-label="${esc(p.tytul)} – szczegóły">
    <div class="projekt__obraz odslon-obraz">${obraz(p)}${p.wyrozniony ? `<span class="projekt__wyr">${ikona('star')}Wyróżniony</span>` : ''}</div>
    <div class="projekt__tresc">
      <span class="projekt__kat">${ikona(ikonaKat(p.kategoria))}${esc(nazwaKat(p.kategoria))}</span>
      <h3>${esc(p.tytul)}</h3>
      ${p.opis ? `<p>${esc(p.opis.length > 140 ? `${p.opis.slice(0, 137)}…` : p.opis)}</p>` : ''}
      <div class="projekt__dol">
        ${p.wynik ? `<span class="projekt__wynik">${ikona('trophy')}${esc(p.wynik)}</span>` : '<span></span>'}
        <span class="projekt__strzalka">${ikona('arrow')}</span>
      </div>
    </div>
  </button>`;
}

function pusto(tytul, tekst) {
  siatka.innerHTML = `
    <div class="pf-pusto karta odslon">
      <span class="pf-pusto__ikona">${ikona('grid')}</span>
      <h3>${esc(tytul)}</h3>
      <p>${esc(tekst)}</p>
      <div class="przyciski-rzad">
        <a class="btn btn--bialy" href="${esc(dane.discord)}" target="_blank" rel="noopener">${ikona('chat')}Zobacz na Discordzie</a>
        <a class="btn btn--ghost" href="kreator.html">${ikona('wand')}Zbuduj bota w kreatorze</a>
      </div>
    </div>`;
  odslaniaj(siatka);
}

// ───────── statystyki nad siatką ─────────
function staty() {
  const box = $('#pf-staty');
  const ile = (k) => projekty.filter((p) => p.kategoria === k).length;
  const wiersze = [
    ['Projektów', projekty.length],
    ['Botów', ile('boty')],
    ['Stron', ile('strony')],
    ['Grafik i setupów', ile('grafiki') + ile('serwer')],
  ];
  box.innerHTML = wiersze.map(([t]) => `<div><strong data-licz>0</strong><span>${t}</span></div>`).join('');
  box.hidden = false;
  box.addEventListener('widoczny', () => $$('[data-licz]', box).forEach((el, i) => licz(el, wiersze[i][1], { czas: 1200 })), { once: true });
}

// ───────── filtry z przesuwaną pigułką ─────────
function rysujFiltry() {
  const kat = dane.kategorie.filter((k) => projekty.some((p) => p.kategoria === k.id));
  if (!kat.some((k) => k.id === filtr)) filtr = '';
  filtry.innerHTML = `
    <button type="button" role="tab" data-filtr="" aria-selected="${!filtr}">${ikona('grid')}Wszystkie <small>${projekty.length}</small></button>
    ${kat.map((k) => `<button type="button" role="tab" data-filtr="${k.id}" aria-selected="${filtr === k.id}">${ikona(k.ikona)}${esc(k.nazwa)} <small>${projekty.filter((p) => p.kategoria === k.id).length}</small></button>`).join('')}
    <i class="filtry__tlo"></i>`;
  filtry.hidden = kat.length < 2;
  pigulka();
}

function pigulka() {
  const b = $('[aria-selected="true"]', filtry);
  const tlo = $('.filtry__tlo', filtry);
  if (!b || !tlo) return;
  tlo.style.width = `${b.offsetWidth}px`;
  tlo.style.height = `${b.offsetHeight}px`;
  tlo.style.transform = `translate(${b.offsetLeft}px, ${b.offsetTop}px)`;
}
addEventListener('resize', pigulka);
document.fonts?.ready.then(pigulka);

// FLIP: karty płynnie przesuwają się na nowe miejsca
function filtruj(nowy) {
  filtr = nowy;
  $$('button', filtry).forEach((b) => b.setAttribute('aria-selected', String(b.dataset.filtr === filtr)));
  pigulka();
  const url = new URL(location.href);
  if (filtr) url.searchParams.set('kat', filtr);
  else url.searchParams.delete('kat');
  history.replaceState(null, '', url);

  const wszystkie = $$('.projekt', siatka);
  const przed = new Map(wszystkie.map((k) => [k, k.hidden ? null : k.getBoundingClientRect()]));
  wszystkie.forEach((k) => {
    k.hidden = !!filtr && k.dataset.kategoria !== filtr;
    if (!k.hidden) k.classList.add('widoczny');
    $('.odslon-obraz', k)?.classList.add('widoczny');
  });
  if (!ruchOk) return;
  wszystkie.forEach((k, i) => {
    if (k.hidden) return;
    const a = przed.get(k);
    const b = k.getBoundingClientRect();
    if (!a) {
      k.animate([{ opacity: 0, transform: 'scale(.9) translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 520, delay: i * 30, easing: EASE, fill: 'backwards' });
      return;
    }
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    const sx = a.width / b.width;
    if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || Math.abs(sx - 1) > 0.01) {
      k.animate([{ transformOrigin: 'top left', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${a.height / b.height})` }, { transformOrigin: 'top left', transform: 'none' }], { duration: 620, easing: EASE });
    }
  });
}

filtry.addEventListener('click', (e) => {
  const b = e.target.closest('[data-filtr]');
  if (b && b.dataset.filtr !== filtr) filtruj(b.dataset.filtr);
});

// ───────── okno projektu ─────────
function otworz(id) {
  const p = projekty.find((x) => x.id === id);
  if (!p) return;
  ostatniFokus = document.activeElement;
  const lista = projekty.filter((x) => !filtr || x.kategoria === filtr);
  const i = lista.indexOf(p);
  const link = /^https?:\/\//.test(p.link || '') ? p.link : '';
  okno.innerHTML = `
    <div class="pf-modal__obraz">${obraz(p)}</div>
    <div class="pf-modal__tresc">
      <div class="pf-modal__gora">
        <span class="projekt__kat">${ikona(ikonaKat(p.kategoria))}${esc(nazwaKat(p.kategoria))}</span>
        <button type="button" class="zamknij" data-zamknij aria-label="Zamknij">${ikona('x')}</button>
      </div>
      <h2 id="pf-modal-tytul">${esc(p.tytul)}</h2>
      ${p.wynik ? `<span class="projekt__wynik projekt__wynik--duzy">${ikona('trophy')}${esc(p.wynik)}</span>` : ''}
      ${p.opis ? `<p class="pf-modal__opis">${esc(p.opis)}</p>` : ''}
      ${p.tagi?.length ? `<div class="tagi">${p.tagi.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}
      <div class="przyciski-rzad">
        <a class="btn btn--bialy" href="zamow.html?kat=${encodeURIComponent(p.kategoria)}">${ikona('wand')}Zamów podobny</a>
        ${link ? `<a class="btn btn--ghost" href="${esc(link)}" target="_blank" rel="noopener noreferrer">${ikona('external')}Zobacz na żywo</a>` : ''}
      </div>
      ${
        lista.length > 1
          ? `<div class="pf-modal__nawigacja">
        <button type="button" class="btn btn--ghost" data-idz="${esc(lista[(i - 1 + lista.length) % lista.length].id)}">${ikona('arrow-left')}Poprzedni</button>
        <span class="mono">${String(i + 1).padStart(2, '0')} / ${String(lista.length).padStart(2, '0')}</span>
        <button type="button" class="btn btn--ghost" data-idz="${esc(lista[(i + 1) % lista.length].id)}">Następny${ikona('arrow')}</button>
      </div>`
          : ''
      }
    </div>`;
  modal.classList.add('otwarte');
  modal.setAttribute('aria-hidden', 'false');
  document.documentElement.style.overflow = 'hidden';
  setTimeout(() => $('[data-zamknij]', okno)?.focus(), 60);
}

function zamknij() {
  modal.classList.remove('otwarte');
  modal.setAttribute('aria-hidden', 'true');
  document.documentElement.style.overflow = '';
  ostatniFokus?.focus?.();
}

modal.addEventListener('click', (e) => {
  if (e.target === modal || e.target.closest('[data-zamknij]')) return zamknij();
  const n = e.target.closest('[data-idz]');
  if (n) otworz(n.dataset.idz);
});
addEventListener('keydown', (e) => {
  if (!modal.classList.contains('otwarte')) return;
  if (e.key === 'Escape') zamknij();
  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') $$('[data-idz]', okno)[e.key === 'ArrowRight' ? 1 : 0]?.click();
  if (e.key === 'Tab') {
    const f = $$('a[href], button:not([disabled])', okno);
    if (!f.length) return;
    if (e.shiftKey && document.activeElement === f[0]) {
      e.preventDefault();
      f.at(-1).focus();
    } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
      e.preventDefault();
      f[0].focus();
    }
  }
});
siatka.addEventListener('click', (e) => {
  const k = e.target.closest('.projekt[data-id]');
  if (k) otworz(k.dataset.id);
});

// ───────── start ─────────
try {
  const r = await api('portfolio');
  projekty = r.projekty || [];
  if (!projekty.length) {
    pusto('Portfolio wkrótce', 'Właśnie dodajemy nasze projekty. Zanim tu wylądują – zajrzyj na nasz Discord, tam jest wszystko na bieżąco.');
  } else {
    staty();
    rysujFiltry();
    siatka.innerHTML = projekty.map(karta).join('');
    karty(siatka);
    odslaniaj(siatka);
    odslaniaj($('#pf-staty').parentElement);
    if (filtr) filtruj(filtr);
    const id = new URLSearchParams(location.search).get('projekt');
    if (id) otworz(id);
  }
} catch (e) {
  pusto(
    e.offline ? 'Portfolio chwilowo offline' : 'Nie udało się wczytać portfolio',
    e.offline ? 'Lista projektów działa na serwerze FluxCode. Zajrzyj na Discord – tam znajdziesz nasze realizacje.' : e.message,
  );
}
