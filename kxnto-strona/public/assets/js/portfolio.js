// kxnto™ – strona /portfolio: kategorie, szukajka, sortowanie, „tylko 3D”, siatka/lista, „pokaż więcej”.
// Filtry siedzą w adresie (?kategoria=boty&q=ticket&sort=nowe&model=1), więc link do wyników można wysłać dalej.
import { $, $$, esc, akcent, ikona, liczba, api, daneStrony, ustawKolory, ustawStatus, ozyw, start, stopka, odslonStrone, kartaProjektu, ruchOk } from './core.js';

start({ strona: 'portfolio' });
const main = $('#tresc');
const ILE = 12;
const SORTY = [
  ['polecane', 'Polecane'],
  ['nowe', 'Najnowsze'],
  ['popularne', 'Najpopularniejsze'],
  ['rok', 'Rok realizacji'],
  ['az', 'Alfabetycznie'],
];
const odm = (n) => (n === 1 ? 'projekt' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'projekty' : 'projektów');
const pamiec = {
  czytaj: (k) => {
    try {
      return localStorage.getItem(k);
    } catch {
      return null;
    }
  },
  zapisz: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {}
  },
};

const p0 = new URLSearchParams(location.search);
const stan = {
  kategoria: p0.get('kategoria') || '',
  q: (p0.get('q') || '').slice(0, 60),
  sort: SORTY.some(([k]) => k === p0.get('sort')) ? p0.get('sort') : 'polecane',
  model: p0.get('model') === '1',
  widok: pamiec.czytaj('kx-widok') === 'lista' ? 'lista' : 'siatka',
};
let kategorie = [];
let ikonaKat = {};
let razem = 0;
let zaladowane = 0;
let kontroler = null;

function adres() {
  const p = new URLSearchParams();
  if (stan.kategoria) p.set('kategoria', stan.kategoria);
  if (stan.q) p.set('q', stan.q);
  if (stan.sort !== 'polecane') p.set('sort', stan.sort);
  if (stan.model) p.set('model', '1');
  const s = p.toString();
  history.replaceState(null, '', `/portfolio${s ? `?${s}` : ''}`);
}

function opisKategorii() {
  const k = kategorie.find((x) => x.slug === stan.kategoria);
  $('[data-opis]').textContent = k?.opis || 'Strony, sklepy, boty, pluginy, modele 3D i grafika – wszystko, co zrobiłem, w jednym miejscu. Filtruj po kategorii, szukaj po nazwie albo technologii.';
  $('[data-okruch]').innerHTML = k ? `${ikona('chevron-r')}<span>${esc(k.nazwa)}</span>` : '';
  document.title = k ? `${k.nazwa} – Portfolio – kxnto™` : 'Portfolio – kxnto™';
}

function szkielety(n) {
  return Array.from({ length: n }, () => '<div class="karta-p"><div class="szkielet"></div><div class="szkielet" style="aspect-ratio:auto;height:18px;width:70%;border-radius:8px"></div></div>').join('');
}

async function laduj({ dopisz = false } = {}) {
  kontroler?.abort();
  kontroler = new AbortController();
  const siatka = $('.projekty-siatka');
  const wiecej = $('.wiecej');
  if (!dopisz) {
    zaladowane = 0;
    siatka.innerHTML = szkielety(stan.widok === 'lista' ? 4 : 6);
    wiecej.hidden = true;
  } else {
    wiecej.querySelector('button').disabled = true;
  }
  const p = new URLSearchParams({ od: String(zaladowane), ile: String(ILE), sort: stan.sort });
  if (stan.kategoria) p.set('kategoria', stan.kategoria);
  if (stan.q) p.set('q', stan.q);
  if (stan.model) p.set('model', '1');
  let d;
  try {
    d = await api(`projekty?${p}`, { sygnal: kontroler.signal });
  } catch (e) {
    if (e.name === 'AbortError') return;
    siatka.innerHTML = `<div class="pusto" style="grid-column:1/-1">${ikona('x')}<h3>Nie udało się wczytać projektów</h3><p>${esc(e.message)}</p><p style="margin-top:18px"><button class="btn btn-ghost btn-maly" type="button" data-ponow>Spróbuj jeszcze raz ${ikona('refresh')}</button></p></div>`;
    return;
  } finally {
    wiecej.querySelector('button').disabled = false;
  }
  razem = d.razem;
  $('[data-razem]').dataset.licznik = razem;
  $('[data-razem]').textContent = liczba(razem);
  $('[data-razem-opis]').textContent = `${odm(razem)}${stan.q || stan.model || stan.kategoria ? (razem % 10 >= 2 && razem % 10 <= 4 && (razem % 100 < 10 || razem % 100 >= 20) ? ' pasują' : ' pasuje') : ' w portfolio'}`;
  const html = d.lista.map((x, i) => kartaProjektu(x, { ikonaKat, opoz: Math.min(i, 8) * 0.06 })).join('');
  if (!dopisz) {
    siatka.innerHTML = html || pusto();
  } else siatka.insertAdjacentHTML('beforeend', html);
  zaladowane += d.lista.length;
  wiecej.hidden = zaladowane >= razem;
  wiecej.querySelector('[data-zostalo]').textContent = liczba(razem - zaladowane);
  ozyw(siatka);
}

function pusto() {
  const filtry = stan.q || stan.model || stan.kategoria;
  return `<div class="pusto" style="grid-column:1/-1">${ikona(filtry ? 'search' : 'folder')}<h3>${filtry ? 'Nic tu nie znalazłem' : 'Portfolio właśnie się układa'}</h3><p>${filtry ? 'Spróbuj innej frazy albo wyczyść filtry – może projekt siedzi w innej kategorii.' : 'Pierwsze projekty pojawią się tu lada moment.'}</p>${filtry ? `<p style="margin-top:18px"><button class="btn btn-ghost btn-maly" type="button" data-wyczysc>Wyczyść filtry ${ikona('x')}</button></p>` : ''}</div>`;
}

function render(d) {
  kategorie = d.kategorie;
  ikonaKat = Object.fromEntries(kategorie.map((k) => [k.slug, k.ikona]));
  if (stan.kategoria && !kategorie.some((k) => k.slug === stan.kategoria)) stan.kategoria = '';
  const widoczne = kategorie.filter((k) => k.ile || k.slug === stan.kategoria);
  const wszystkie = kategorie.reduce((a, k) => a + k.ile, 0);
  main.innerHTML = `
  <header class="strona-glowa kontener">
    <nav class="okruszki" aria-label="Okruszki" data-odslon><a href="/">Start</a>${ikona('chevron-r')}<a href="/portfolio">Portfolio</a><span data-okruch style="display:contents"></span></nav>
    <h1 data-podziel>${akcent('Wszystkie *projekty*.')}</h1>
    <div class="rzad"><p data-opis data-odslon style="--opoz:.2s"></p><div class="licznik-duzy" data-odslon style="--opoz:.3s"><span data-razem data-licznik="0">0</span><small data-razem-opis>projektów</small></div></div>
  </header>
  <div class="filtry">
    <div class="kontener">
      <div class="zakladki" role="tablist" aria-label="Kategorie">
        <button type="button" class="zakladka${stan.kategoria ? '' : ' aktywna'}" data-kat="" role="tab" aria-selected="${!stan.kategoria}">${ikona('grid')}Wszystkie<small>${String(wszystkie).padStart(2, '0')}</small></button>
        ${widoczne.map((k) => `<button type="button" class="zakladka${stan.kategoria === k.slug ? ' aktywna' : ''}" data-kat="${esc(k.slug)}" role="tab" aria-selected="${stan.kategoria === k.slug}">${ikona(k.ikona || 'layers')}${esc(k.nazwa)}<small>${String(k.ile).padStart(2, '0')}</small></button>`).join('')}
      </div>
      <div class="rzad narz">
        <label class="szukaj">${ikona('search')}<span class="ukryte">Szukaj projektu</span><input class="wejscie" type="search" name="q" value="${esc(stan.q)}" maxlength="60" placeholder="Szukaj: nazwa, klient, technologia…" autocomplete="off"></label>
        <label class="sortuj"><span class="ukryte">Sortowanie</span><select class="select" name="sort">${SORTY.map(([k, n]) => `<option value="${k}"${stan.sort === k ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        <label class="przelacznik-tekst" title="Pokaż tylko projekty z modelem 3D"><input type="checkbox" name="model"${stan.model ? ' checked' : ''}><span><i>Tylko </i>3D</span></label>
        <div class="przelacznik" role="group" aria-label="Widok"><button type="button" data-widok="siatka" aria-label="Siatka"${stan.widok === 'siatka' ? ' class="on"' : ''}>${ikona('grid')}</button><button type="button" data-widok="lista" aria-label="Lista"${stan.widok === 'lista' ? ' class="on"' : ''}>${ikona('list')}</button></div>
      </div>
    </div>
  </div>
  <section class="kontener" style="padding-bottom:clamp(80px,10vw,140px)" aria-live="polite">
    <div class="projekty-siatka${stan.widok === 'lista' ? ' lista-widok' : ''}"></div>
    <div class="wiecej" hidden><button class="btn btn-ghost" type="button" data-magnes="0.2">Pokaż więcej <small class="mono" style="color:var(--ciemny)">(<span data-zostalo>0</span>)</small></button></div>
  </section>`;
  main.after(stopka(d));
  opisKategorii();
  podlacz();
}

function podlacz() {
  const filtry = $('.filtry');
  filtry.addEventListener('click', (e) => {
    const z = e.target.closest('[data-kat]');
    if (z) {
      stan.kategoria = z.dataset.kat;
      $$('.zakladka', filtry).forEach((x) => {
        x.classList.toggle('aktywna', x === z);
        x.setAttribute('aria-selected', String(x === z));
      });
      z.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: ruchOk ? 'smooth' : 'auto' });
      zmiana();
      return;
    }
    const w = e.target.closest('[data-widok]');
    if (w) {
      stan.widok = w.dataset.widok;
      pamiec.zapisz('kx-widok', stan.widok);
      $$('[data-widok]', filtry).forEach((x) => x.classList.toggle('on', x === w));
      $('.projekty-siatka').classList.toggle('lista-widok', stan.widok === 'lista');
    }
  });
  let t;
  const q = $('input[name="q"]', filtry);
  q.addEventListener('input', () => {
    clearTimeout(t);
    t = setTimeout(() => {
      stan.q = q.value.trim().slice(0, 60);
      zmiana(false);
    }, 320);
  });
  q.addEventListener('keydown', (e) => e.key === 'Enter' && e.preventDefault());
  $('select[name="sort"]', filtry).addEventListener('change', (e) => {
    stan.sort = e.target.value;
    zmiana(false);
  });
  $('input[name="model"]', filtry).addEventListener('change', (e) => {
    stan.model = e.target.checked;
    zmiana(false);
  });
  main.addEventListener('click', (e) => {
    if (e.target.closest('.wiecej button')) laduj({ dopisz: true });
    if (e.target.closest('[data-ponow]')) laduj();
    if (e.target.closest('[data-wyczysc]')) {
      Object.assign(stan, { kategoria: '', q: '', model: false });
      q.value = '';
      $('input[name="model"]', filtry).checked = false;
      $$('.zakladka', filtry).forEach((x) => x.classList.toggle('aktywna', !x.dataset.kat));
      zmiana();
    }
  });
}

function zmiana(przewin = true) {
  adres();
  opisKategorii();
  laduj();
  const f = $('.filtry');
  if (przewin && f.getBoundingClientRect().top < 0) scrollTo({ top: f.offsetTop - 76, behavior: ruchOk ? 'smooth' : 'auto' });
}

async function init() {
  let d;
  try {
    d = await daneStrony();
  } catch (e) {
    main.innerHTML = `<section class="e404"><div><div class="kod" style="font-size:clamp(4rem,16vw,10rem)">Ups</div><h1>Portfolio chwilowo nie odpowiada</h1><p>${esc(e.message)}</p><a class="btn" href="/portfolio" data-bez-przejscia>Odśwież ${ikona('refresh')}</a></div></section>`;
    odslonStrone();
    return;
  }
  ustawKolory(d.tresci);
  render(d);
  ustawStatus(d.tresci);
  odslonStrone();
  await laduj();
  setTimeout(() => ozyw(), 120);
}
init();
