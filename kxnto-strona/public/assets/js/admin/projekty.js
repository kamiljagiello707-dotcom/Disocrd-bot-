// kxnto™ panel – projekty: lista (filtry, przeciąganie, szybkie przełączniki) i edytor
// (case study, galeria z podpisami, okładka, model .glb z podglądem 3D na żywo)
import { $, $$, esc, ikona, plikUrl, zaslepka, toast } from '../core.js';
import { A, ma, zap, kategorie, naglowek, ladowanie, pusto, potwierdz, temu, rozmiar, nr, odm, liczbaPL, uchwyt, sortowanie, pole, podepnij, obrazPole, wgrajObraz, wyslijPlik, strefaPlikow, zrobSlug, trwaWgrywanie, przyciskLaduje, odbij } from './narzedzia.js';

export function widokProjekty(w, [id]) {
  if (id === 'nowy') return edytor(w, null);
  if (id) return edytor(w, id);
  return lista(w);
}

const katMapa = (kat) => Object.fromEntries(kat.map((k) => [k.slug, k]));

// ───────── lista ─────────
async function lista(w) {
  w.innerHTML =
    naglowek({
      okr: ['Portfolio'],
      tytul: 'Projekty',
      opis: 'Dodawaj, edytuj i układaj projekty. Kolejność z tej listy to kolejność na stronie.',
      akcje: `<a class="btn btn-maly btn-akc" href="#/projekty/nowy">${ikona('plus')}Dodaj projekt</a>`,
    }) + ladowanie(5);
  const [{ lista: wszystkie }, kat] = await Promise.all([zap('admin/projekty'), kategorie()]);
  let projekty = wszystkie;
  const km = katMapa(kat);
  const f = { q: '', kat: '', stan: '' };

  w.innerHTML = `${$('.a-naglowek', w).outerHTML}
    <div data-demo></div>
    <div class="a-narzedzia">
      <label class="a-szukaj">${ikona('search')}<span class="ukryte">Szukaj projektu</span><input class="wejscie" type="search" placeholder="Szukaj: tytuł, klient, tag…" data-f="q"></label>
      <select class="wejscie" data-f="kat" aria-label="Kategoria"><option value="">Wszystkie kategorie</option>${kat.map((k) => `<option value="${esc(k.slug)}">${esc(k.nazwa)}</option>`).join('')}</select>
      <select class="wejscie" data-f="stan" aria-label="Status"><option value="">Każdy status</option><option value="widoczne">Widoczne</option><option value="ukryte">Ukryte</option><option value="wyroznione">Wyróżnione</option><option value="3d">Z modelem 3D</option></select>
      <span class="wypelniacz"></span><span class="a-info-sort" data-info></span>
    </div>
    <div class="a-lista" data-lista></div>`;
  const el = $('[data-lista]', w);

  const pasuje = (p) => {
    if (f.kat && p.kategoria !== f.kat) return false;
    if (f.stan === 'widoczne' && !p.widoczny) return false;
    if (f.stan === 'ukryte' && p.widoczny) return false;
    if (f.stan === 'wyroznione' && !p.wyrozniony) return false;
    if (f.stan === '3d' && !p.model) return false;
    if (f.q) {
      const t = `${p.tytul} ${p.slug} ${p.klient} ${p.lead} ${(p.tagi || []).join(' ')} ${(p.technologie || []).join(' ')}`.toLowerCase();
      if (!f.q.split(/\s+/).every((s) => t.includes(s))) return false;
    }
    return true;
  };
  const wiersz = (p) => {
    const k = km[p.kategoria] || {};
    return `<div class="a-wiersz${p.widoczny ? '' : ' ukryty'}" data-id="${p.id}">
      ${uchwyt()}
      <a class="miniatura" href="#/projekty/${p.id}" tabindex="-1" aria-hidden="true">${p.okladka ? `<img src="${plikUrl(p.okladka)}" alt="" loading="lazy">` : zaslepka(k.ikona || 'layers', '', p.kolor || k.kolor)}</a>
      <div class="tytul-w"><a class="t" href="#/projekty/${p.id}">${esc(p.tytul)}</a>
        <div class="meta-w"><span>${ikona(k.ikona || 'layers')}${esc(k.nazwa || p.kategoria)}</span><span title="Wyświetlenia">${ikona('eye')}${liczbaPL(p.wyswietlenia)}</span>${p.model ? `<span class="znacznik akc">${ikona('cube')}3D</span>` : ''}${p.galeria?.length ? `<span title="Zdjęcia w galerii">${ikona('image')}${p.galeria.length}</span>` : ''}${p.wyrozniony ? `<span class="znacznik zolty">${ikona('star')}Wyróżniony</span>` : ''}${p.widoczny ? '' : `<span class="znacznik szary">${ikona('eye-off')}Ukryty</span>`}${p.autor === 'demo' ? '<span class="znacznik">Przykład</span>' : ''}<span title="Ostatnia zmiana">${ikona('clock')}${temu(p.zmieniono)}</span></div>
      </div>
      <div class="akcje-w">
        <button type="button" class="ikbtn${p.widoczny ? ' on' : ''}" data-a="widoczny" title="${p.widoczny ? 'Widoczny – kliknij, żeby ukryć' : 'Ukryty – kliknij, żeby pokazać'}" aria-label="${p.widoczny ? 'Ukryj projekt' : 'Pokaż projekt'}">${ikona(p.widoczny ? 'eye' : 'eye-off')}</button>
        <button type="button" class="ikbtn zolty${p.wyrozniony ? ' on' : ''}" data-a="wyrozniony" title="${p.wyrozniony ? 'Wyróżniony na stronie głównej – kliknij, żeby zdjąć' : 'Wyróżnij na stronie głównej'}" aria-label="Wyróżnienie">${ikona(p.wyrozniony ? 'star' : 'star-o')}</button>
        ${p.widoczny ? `<a class="ikbtn" href="/projekt/${esc(p.slug)}" target="_blank" rel="noopener" title="Zobacz na stronie" aria-label="Zobacz na stronie">${ikona('arrow-ur')}</a>` : `<span class="ikbtn" style="opacity:.3" title="Ukryty projekt nie ma publicznej strony">${ikona('arrow-ur')}</span>`}
        <button type="button" class="ikbtn" data-a="duplikuj" title="Duplikuj (bez plików)" aria-label="Duplikuj">${ikona('copy')}</button>
        <a class="ikbtn" href="#/projekty/${p.id}" title="Edytuj" aria-label="Edytuj">${ikona('edit')}</a>
        ${ma('usuwanie') ? `<button type="button" class="ikbtn zle" data-a="usun" title="Usuń" aria-label="Usuń">${ikona('trash')}</button>` : ''}
      </div></div>`;
  };
  const rysuj = () => {
    const filtr = f.q || f.kat || f.stan;
    const wyn = projekty.filter(pasuje);
    el.classList.toggle('bez-sortu', !!filtr);
    $('[data-info]', w).innerHTML = projekty.length ? (filtr ? `${wyn.length} z ${projekty.length} · wyczyść filtry, żeby przeciągać` : `${ikona('sliders')}Przeciągnij za kropki, żeby zmienić kolejność`) : '';
    el.innerHTML = wyn.length
      ? wyn.map(wiersz).join('')
      : projekty.length
        ? pusto('search', 'Nic tu nie pasuje', 'Zmień filtry albo wpisz coś innego.')
        : pusto('grid', 'Portfolio czeka na pierwszy projekt', 'Dodaj tytuł, okładkę, opis case study, galerię i model 3D – projekt od razu pojawi się na stronie.', `<a class="btn btn-maly btn-akc" href="#/projekty/nowy">${ikona('plus')}Dodaj pierwszy projekt</a>`);
    const demo = projekty.filter((p) => p.autor === 'demo');
    $('[data-demo]', w).innerHTML =
      demo.length && ma('usuwanie')
        ? `<div class="a-notka info" style="margin-bottom:16px">${ikona('sparkles')}<span>Na liście ${odm(demo.length, 'jest', 'są', 'jest')} <b>${demo.length} ${odm(demo.length, 'przykładowy projekt', 'przykładowe projekty', 'przykładowych projektów')}</b>. Kiedy dodasz swoje, usuń je jednym kliknięciem.</span><button type="button" class="btn btn-maly btn-ghost" data-a="usun-demo">${ikona('trash')}Usuń przykładowe</button></div>`
        : '';
  };
  rysuj();

  const zmienFiltr = (e) => {
    const k = e.target.dataset.f;
    if (!k) return;
    f[k] = k === 'q' ? e.target.value.trim().toLowerCase() : e.target.value;
    rysuj();
  };
  $('[data-f="q"]', w).addEventListener('input', odbij(zmienFiltr, 180));
  $$('select[data-f]', w).forEach((s) => s.addEventListener('change', zmienFiltr));

  sortowanie(el, {
    element: '.a-wiersz',
    naZmiane: async (ids) => {
      const poprzednie = projekty;
      projekty = ids.map((id) => projekty.find((p) => p.id === id)).filter(Boolean);
      try {
        await zap('admin/projekty/kolejnosc', { metoda: 'POST', dane: { ids } });
        toast('Kolejność zapisana – strona już ją pokazuje');
      } catch (e) {
        projekty = poprzednie;
        rysuj();
        toast(e.message, 'zle');
      }
    },
  });

  w.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    if (b.dataset.a === 'usun-demo') {
      const demo = projekty.filter((p) => p.autor === 'demo');
      if (!(await potwierdz(`Usunąć ${demo.length} ${odm(demo.length, 'przykładowy projekt', 'przykładowe projekty', 'przykładowych projektów')} razem z ich plikami? Twoich projektów to nie dotyczy.`, { tak: 'Usuń przykładowe' }))) return;
      przyciskLaduje(b, true);
      let ok = 0;
      for (const p of demo) {
        try {
          await zap(`admin/projekty/${p.id}`, { metoda: 'DELETE' });
          projekty = projekty.filter((x) => x.id !== p.id);
          ok++;
        } catch (err) {
          toast(err.message, 'zle');
          break;
        }
      }
      rysuj();
      return toast(`Usunięto ${ok} ${odm(ok, 'przykładowy projekt', 'przykładowe projekty', 'przykładowych projektów')} 🧹`);
    }
    const wrs = b.closest('.a-wiersz');
    if (!wrs) return;
    const p = projekty.find((x) => x.id === wrs.dataset.id);
    try {
      if (b.dataset.a === 'widoczny' || b.dataset.a === 'wyrozniony') {
        const k = b.dataset.a;
        b.disabled = true;
        const { projekt } = await zap(`admin/projekty/${p.id}`, { metoda: 'PATCH', dane: { [k]: !p[k] } });
        projekty = projekty.map((x) => (x.id === p.id ? projekt : x));
        rysuj();
        toast(k === 'widoczny' ? (projekt.widoczny ? `„${projekt.tytul}” jest znowu na stronie 👀` : `„${projekt.tytul}” schowany ze strony`) : projekt.wyrozniony ? 'Wyróżniony – pokaże się na stronie głównej ⭐' : 'Zdjęto wyróżnienie');
      } else if (b.dataset.a === 'duplikuj') {
        przyciskLaduje(b, true);
        const { projekt } = await zap(`admin/projekty/${p.id}/duplikuj`, { metoda: 'POST' });
        toast('Kopia gotowa (ukryta, bez plików) – uzupełnij ją');
        location.hash = `#/projekty/${projekt.id}`;
      } else if (b.dataset.a === 'usun') {
        if (!(await potwierdz(`Usunąć projekt <b>${esc(p.tytul)}</b> razem z okładką, galerią i modelem 3D? Tego nie da się cofnąć.`))) return;
        await zap(`admin/projekty/${p.id}`, { metoda: 'DELETE' });
        projekty = projekty.filter((x) => x.id !== p.id);
        rysuj();
        toast('Projekt usunięty');
      }
    } catch (err) {
      toast(err.message, 'zle');
      rysuj();
    }
  });
}

// ───────── edytor ─────────
const PUSTY = { tytul: '', slug: '', kategoria: '', lead: '', klient: '', rok: new Date().getFullYear(), czas: '', rola: '', kontekst: '', zakres: '', funkcje: [], efekt: '', technologie: [], tagi: [], link: '', linkNazwa: '', okladka: '', galeria: [], model: null, kolor: '', wyrozniony: false, widoczny: true };
const MD = 'Możesz używać: <code>**pogrubienie**</code> <code>*kursywa*</code> <code>- lista</code> <code>[link](https://…)</code>, pusta linia = nowy akapit.';

async function edytor(w, id) {
  w.innerHTML = naglowek({ okr: [['Projekty', '#/projekty']], tytul: id ? 'Edytuj projekt' : 'Nowy projekt' }) + ladowanie(3);
  const [kat, dane] = await Promise.all([kategorie(), id ? zap(`admin/projekty/${id}`) : null]);
  const stan = structuredClone({ ...PUSTY, ...(dane?.projekt || {}) });
  for (const k of ['funkcje', 'technologie', 'tagi', 'galeria']) stan[k] ||= [];
  let slugRecznie = !!id;
  let zapisuje = false;
  let podglad3d = null;

  const brudny = (v = true) => {
    A.brudny = v;
    const s = $('[data-stan-zapisu]', w);
    if (s) {
      s.classList.toggle('brudny', v);
      $('span', s).textContent = v ? 'Niezapisane zmiany' : id ? 'Wszystko zapisane' : 'Nowy projekt – jeszcze nie zapisany';
    }
    const m = $('[data-zapisz-mob]', w);
    if (m) m.hidden = !v;
  };

  const katOpcje = kat.map((k) => [k.slug, k.nazwa]);
  w.innerHTML = `
    ${naglowek({ okr: [['Projekty', '#/projekty'], id ? 'Edycja' : 'Nowy'], tytul: id ? esc(stan.tytul) : 'Nowy <em>projekt</em>.', opis: id ? '' : 'Uzupełnij, ile chcesz – minimum to tytuł i kategoria. Resztę dopiszesz kiedy indziej.' })}
    <div class="a-blad-box" data-blad hidden style="margin-bottom:18px"></div>
    <div class="a-edytor" data-ed>
      <div class="glowny-ed">
        <section class="a-karta"><header><h2><span class="sekcja-nr">01</span>Podstawy</h2></header>
          <div class="siatka-pol">
            ${pole({ k: 'tytul', l: 'Tytuł projektu', max: 80, ph: 'np. Sklep serwera OverPlay' }, stan)}
            <div class="pole"><label for="p-slug">Adres strony projektu</label><div class="pole-prefiks"><span>/projekt/</span><input class="wejscie" id="p-slug" data-p="slug" data-t="tekst" maxlength="60" spellcheck="false" autocomplete="off" value="${esc(stan.slug)}" placeholder="zrobię z tytułu"></div><div class="pom">Same małe litery, cyfry i myślniki. Zmiana adresu = stary link przestanie działać.</div></div>
            ${pole({ k: 'lead', typ: 'dlugi', l: 'Krótki opis (lead)', max: 240, wiersze: 3, ph: 'Jedno–dwa zdania: co to jest i co dało klientowi.', pom: 'Widać go na karcie projektu, w wyszukiwarce i w podglądzie linku.' }, stan)}
            ${pole({ k: 'klient', l: 'Klient', max: 60, pol: 1, opc: 1, ph: 'np. OverPlay.pl' }, stan)}
            ${pole({ k: 'rok', typ: 'liczba', l: 'Rok', pol: 1, min: 1990, maks: 2100 }, stan)}
            ${pole({ k: 'czas', l: 'Czas realizacji', max: 40, pol: 1, opc: 1, ph: 'np. 3 tygodnie' }, stan)}
            ${pole({ k: 'rola', l: 'Moja rola', max: 60, pol: 1, opc: 1, ph: 'np. Projekt + frontend + backend' }, stan)}
          </div></section>

        <section class="a-karta"><header><div><h2><span class="sekcja-nr">02</span>Case study</h2><p>Opisz projekt jak historię: z czym przyszedł klient, co zrobiłeś i co z tego wyszło.</p></div></header>
          <div class="siatka-pol">
            ${pole({ k: 'kontekst', typ: 'dlugi', duzy: 1, l: 'Kontekst – z czym przyszedł klient', max: 4000, opc: 1, pom: MD }, stan)}
            ${pole({ k: 'zakres', typ: 'dlugi', duzy: 1, l: 'Zakres prac – co zrobiłem', max: 4000, opc: 1, pom: MD }, stan)}
            ${pole({ k: 'funkcje', typ: 'linie', l: 'Kluczowe funkcje', opc: 1, wiersze: 6, ph: 'Panel admina z podglądem na żywo\nPłatności BLIK i PayPal\nStatus serwera w czasie rzeczywistym', pom: 'Jedna funkcja = jedna linia (max 24, do 160 znaków).' }, stan)}
            ${pole({ k: 'efekt', typ: 'dlugi', duzy: 1, l: 'Efekt – co to dało', max: 4000, opc: 1, pom: `${MD} Liczby działają najlepiej (np. „+40% sprzedaży”).` }, stan)}
          </div></section>

        <section class="a-karta"><header><div><h2><span class="sekcja-nr">03</span>Galeria</h2><p>Przeciągaj za kropki, żeby zmienić kolejność. Obrazki zmniejszam i zapisuję jako WebP – strona ładuje się szybko.</p></div><span class="znacznik" data-licz-g></span></header>
          <div class="galeria-ed" data-galeria></div>
          <label class="strefa" data-strefa-g>${ikona('image')}<b>Wrzuć zdjęcia albo kliknij</b><span>Możesz wybrać kilka naraz</span><small>PNG, JPG, WebP, GIF · max 8 MB · do 40 sztuk</small><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple data-plik-g></label>
        </section>

        <section class="a-karta"><header><div><h2><span class="sekcja-nr">04</span>Model 3D</h2><p>Model pokaże się na stronie projektu z obracaniem i zoomem – a jeśli projekt jest widoczny, także w showroomie 3D na stronie głównej.</p></div></header>
          <div class="model-ed" data-model></div>
        </section>

        <section class="a-karta"><header><h2><span class="sekcja-nr">05</span>Technologie, tagi i link</h2></header>
          <div class="siatka-pol">
            ${pole({ k: 'technologie', typ: 'chipy', l: 'Technologie', ile: 20, dl: 30, ph: 'np. Node.js, Three.js…', opc: 1 }, stan)}
            ${pole({ k: 'tagi', typ: 'chipy', l: 'Tagi', ile: 12, dl: 30, ph: 'np. sklep, minecraft…', opc: 1, pom: 'Po tagach działa wyszukiwarka w portfolio · max 12' }, stan)}
            ${pole({ k: 'link', l: 'Link do projektu na żywo', max: 300, opc: 1, tryb: 'url', mono: 1, ph: 'https://…' }, stan)}
            ${pole({ k: 'linkNazwa', l: 'Tekst przycisku linku', max: 30, opc: 1, ph: 'Zobacz na żywo' }, stan)}
          </div></section>
      </div>

      <aside class="bok-ed">
        <section class="a-karta publikuj-k"><div class="publikuj">
          <h2 style="margin:0;font:600 1.02rem var(--f-display);letter-spacing:-.03em">Publikacja</h2>
          ${pole({ k: 'widoczny', typ: 'bool', l: 'Widoczny na stronie' }, stan)}
          ${pole({ k: 'wyrozniony', typ: 'bool', l: 'Wyróżniony na głównej' }, stan)}
          <button type="button" class="btn btn-akc" data-zapisz>${ikona('save')}${id ? 'Zapisz zmiany' : 'Dodaj projekt'}</button>
          <div class="stan-zapisu" data-stan-zapisu><i></i><span>${id ? 'Wszystko zapisane' : 'Nowy projekt – jeszcze nie zapisany'}</span><span style="margin-left:auto" class="mono">Ctrl+S</span></div>
          <div class="linki-p" data-linki>${linki()}</div>
        </div></section>
        <section class="a-karta"><div class="siatka-pol">
          ${pole({ k: 'kategoria', typ: 'select', l: 'Kategoria', opcje: katOpcje, pusta: id ? '' : '— wybierz kategorię —' }, stan)}
          ${pole({ k: 'kolor', typ: 'kolor', l: 'Kolor karty', pusty: 1, pom: 'Puste = kolor kategorii.' }, stan)}
        </div></section>
        <section class="a-karta"><div class="siatka-pol">
          ${pole({ k: 'okladka', typ: 'obraz', l: 'Okładka', ar: '16 / 10', maks: 2400, pom: 'Najlepiej 1600×1000 px. Bez okładki pokażę ikonę kategorii.' }, stan)}
        </div></section>
      </aside>
    </div>
    <button type="button" class="btn btn-akc zapis-mob" data-zapisz-mob hidden>${ikona('save')}Zapisz</button>`;

  function linki() {
    if (!id) return '<span style="color:var(--ciemny)">Po zapisaniu pojawi się link do strony projektu.</span>';
    return `${stan.widoczny ? `<a href="/projekt/${esc(stan.slug)}" target="_blank" rel="noopener">${ikona('arrow-ur')}Zobacz na stronie</a>` : `<span style="color:var(--ciemny);display:inline-flex;gap:6px;align-items:center">${ikona('eye-off')}Ukryty</span>`}${ma('usuwanie') ? `<button type="button" class="zle" data-usun>${ikona('trash')}Usuń</button>` : ''}`;
  }

  const ed = $('[data-ed]', w);
  const bladBox = $('[data-blad]', w);
  const blad = (msg) => {
    bladBox.innerHTML = `${ikona('x')}<span>${esc(msg)}</span>`;
    bladBox.hidden = !msg;
    if (msg) bladBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  podepnij(ed, stan, {
    naZmiane: (p) => {
      if (p === 'tytul' && !slugRecznie) {
        stan.slug = zrobSlug(stan.tytul);
        $('#p-slug', w).value = stan.slug;
      }
      if (p === 'slug') slugRecznie = !!stan.slug;
      if (p === 'okladka') rysujGalerie();
      if (p === 'model.tlo') podglad3d?.ustawTlo(stan.model?.tlo || '');
      if (p === 'model.autoObrot') podglad3d?.podglad.autoObrot(!!stan.model?.autoObrot);
      if (bladBox.hidden === false) bladBox.hidden = true;
      brudny();
    },
  });
  $('#p-slug', w).addEventListener('blur', (e) => {
    const s = zrobSlug(e.target.value);
    e.target.value = s;
    stan.slug = s;
    slugRecznie = !!s;
    if (!s && stan.tytul && !id) stan.slug = zrobSlug(stan.tytul);
  });

  // ── galeria ──
  const siatka = $('[data-galeria]', w);
  const ileG = () => stan.galeria.length + $$('.g-el.wgrywa', siatka).length;
  function rysujGalerie() {
    const czeka = $$('.g-el.wgrywa', siatka);
    siatka.innerHTML = stan.galeria
      .map(
        (g, i) => `<div class="g-el${stan.okladka === g.plik ? ' okladka-g' : ''}" data-id="${g.plik}"><div class="obr"><img src="${plikUrl(g.plik)}" alt="" loading="lazy"><div class="gora-g">${uchwyt()}<div class="prawo"><button type="button" class="ikbtn" data-g="okladka" title="${stan.okladka === g.plik ? 'To jest okładka' : 'Ustaw jako okładkę'}" aria-label="Ustaw jako okładkę">${ikona(stan.okladka === g.plik ? 'check' : 'image')}</button><button type="button" class="ikbtn zle" data-g="usun" title="Usuń z galerii" aria-label="Usuń z galerii">${ikona('trash')}</button></div></div></div><span class="nr-g">${nr(i + 1)}${stan.okladka === g.plik ? ' · okładka' : ''}</span><input data-podpis maxlength="140" placeholder="Podpis (opcjonalnie)" aria-label="Podpis zdjęcia ${i + 1}" value="${esc(g.podpis)}"></div>`,
      )
      .join('');
    czeka.forEach((x) => siatka.append(x));
    $('[data-licz-g]', w).textContent = `${stan.galeria.length} / 40`;
  }
  rysujGalerie();
  sortowanie(siatka, {
    element: '.g-el:not(.wgrywa)',
    siatka: true,
    naZmiane: (ids) => {
      stan.galeria = ids.map((x) => stan.galeria.find((g) => g.plik === x)).filter(Boolean);
      rysujGalerie();
      brudny();
    },
  });
  siatka.addEventListener('input', (e) => {
    const inp = e.target.closest('[data-podpis]');
    if (!inp) return;
    const g = stan.galeria.find((x) => x.plik === inp.closest('.g-el').dataset.id);
    if (g) g.podpis = inp.value;
    brudny();
  });
  siatka.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    const plik = b.closest('.g-el').dataset.id;
    if (b.dataset.g === 'okladka') {
      stan.okladka = plik;
      const op = $('[data-obraz="okladka"]', w);
      const tmp = document.createElement('div');
      tmp.innerHTML = obrazPole('okladka', plik, { ar: '16 / 10', maks: 2400 });
      op.replaceWith(tmp.firstElementChild);
      toast('Ustawiono jako okładkę');
    } else {
      stan.galeria = stan.galeria.filter((g) => g.plik !== plik);
    }
    rysujGalerie();
    brudny();
  });
  const wgrajGalerie = async (pliki) => {
    const wolne = 40 - ileG();
    if (wolne <= 0) return toast('Galeria ma już 40 zdjęć – to maksimum.', 'zle');
    if (pliki.length > wolne) toast(`Dodam tylko ${wolne} – galeria mieści max 40 zdjęć.`, 'zle');
    const kolejka = pliki.slice(0, wolne).map((plik) => {
      const el = document.createElement('div');
      el.className = 'g-el wgrywa';
      el.innerHTML = `<div class="obr"><span>${esc(plik.name.slice(0, 28))}</span><div class="postep"><i></i></div></div><input disabled placeholder="Wgrywam…">`;
      siatka.append(el);
      return { plik, el };
    });
    // po dwa naraz – szybciej, a nie zapycha łącza
    const praca = async () => {
      for (let z = kolejka.shift(); z; z = kolejka.shift()) {
        try {
          const wynik = await wgrajObraz(z.plik, { maks: 2000 }, (x) => $('.postep', z.el).style.setProperty('--p', `${Math.round(x * 100)}%`));
          z.el.remove();
          stan.galeria.push({ plik: wynik.id, podpis: '' });
          rysujGalerie();
          brudny();
        } catch (err) {
          z.el.remove();
          toast(err.message, 'zle');
        }
      }
    };
    await Promise.all([praca(), praca()]);
  };
  $('[data-plik-g]', w).addEventListener('change', (e) => {
    wgrajGalerie([...e.target.files]);
    e.target.value = '';
  });
  strefaPlikow($('[data-strefa-g]', w), wgrajGalerie);

  // ── model 3D ──
  const modelBox = $('[data-model]', w);
  const maxMB = A.ja.maxModelMB || 25;
  const strefaModelu = () => `<label class="strefa" data-strefa-m>${ikona('cube')}<b>Wrzuć model .glb albo kliknij</b><span>Podgląd zobaczysz od razu, jeszcze przed wysłaniem</span><small>glTF Binary (.glb) · max ${maxMB} MB · tekstury w środku pliku · bez kompresji Draco/Meshopt</small><input type="file" accept=".glb,model/gltf-binary" data-plik-m></label>`;
  const zniszczPodglad = () => {
    podglad3d?.zniszcz();
    podglad3d = null;
  };
  A.sprzatanie(() => {
    zniszczPodglad();
    document.removeEventListener('keydown', skrot);
  });
  async function utworzPodglad(el) {
    const { ramka3d } = await import('../podglad3d.js');
    if (!el.isConnected) return null;
    const ui = ramka3d(el, { autoObrot: stan.model?.autoObrot !== false });
    if (!ui) el.innerHTML = '<p class="a-pusto" style="min-height:100%">Ta przeglądarka nie obsługuje WebGL – podgląd 3D niedostępny, ale model i tak się zapisze.</p>';
    return ui;
  }
  function infoModelu() {
    const m = stan.model;
    return `<div class="model-info"><span>${ikona('cube')}<b>${esc(m.nazwa || 'model.glb')}</b></span>${m.rozmiar ? `<span>${rozmiar(m.rozmiar)}</span>` : ''}${m.animacje ? `<span>${ikona('play')}${m.animacje} ${odm(m.animacje, 'animacja', 'animacje', 'animacji')}</span>` : ''}<span class="wypelniacz"></span><button type="button" class="btn btn-maly btn-ghost" data-m="zmien">${ikona('upload')}Zmień plik</button><button type="button" class="btn btn-maly btn-zle" data-m="usun">${ikona('trash')}Usuń model</button></div>
      <div class="siatka-pol">${pole({ k: 'model.autoObrot', typ: 'bool', l: 'Auto-obrót na starcie', pol: 1 }, stan)}${pole({ k: 'model.tlo', typ: 'kolor', l: 'Kolor tła podglądu', pol: 1, pusty: 1, domyslny: '#0b0b12' }, stan)}</div>`;
  }
  async function rysujModel() {
    zniszczPodglad();
    if (!stan.model) {
      modelBox.innerHTML = strefaModelu();
      strefaPlikow($('[data-strefa-m]', modelBox), (p) => wybranyModel(p[0]));
      return;
    }
    modelBox.innerHTML = `<div data-podglad-m></div><div data-info-m>${infoModelu()}</div>`;
    const ui = await utworzPodglad($('[data-podglad-m]', modelBox));
    if (!ui) return;
    podglad3d = ui;
    ui.model(plikUrl(stan.model.plik), { tytul: stan.model.nazwa || 'Model 3D', kat: 'Podgląd', autoObrot: stan.model.autoObrot, tlo: stan.model.tlo });
  }
  async function wybranyModel(plik) {
    if (!plik) return;
    if (!/\.glb$/i.test(plik.name)) return toast('To nie jest plik .glb – wyeksportuj model jako „glTF Binary (.glb)”.', 'zle');
    if (plik.size > maxMB * 1048576) return toast(`Model ma ${rozmiar(plik.size)} – limit to ${maxMB} MB. Zmniejsz tekstury albo liczbę wielokątów.`, 'zle');
    const poprzedni = stan.model;
    zniszczPodglad();
    modelBox.dataset.modelWgrywa = '1';
    modelBox.innerHTML = `<div data-podglad-m></div><div class="model-info"><span>${ikona('cube')}<b>${esc(plik.name)}</b></span><span>${rozmiar(plik.size)}</span><span class="wypelniacz"></span><span data-stan-m>Sprawdzam model…</span></div><div class="postep" style="position:relative;border-radius:9px"><i></i></div>`;
    const wroc = (msg) => {
      delete modelBox.dataset.modelWgrywa;
      stan.model = poprzedni;
      if (msg) toast(msg, 'zle');
      rysujModel();
    };
    try {
      const buf = await plik.arrayBuffer();
      const ui = await utworzPodglad($('[data-podglad-m]', modelBox));
      if (ui) {
        podglad3d = ui;
        try {
          await ui.bufor(buf.slice(0), { tytul: plik.name, kat: 'Podgląd przed wysłaniem' });
        } catch {
          return setTimeout(() => wroc('Ten model nie wczytuje się w przeglądarce – nie wysyłam go. Sprawdź eksport (.glb, bez Draco/Meshopt).'), 2200);
        }
      }
      $('[data-stan-m]', modelBox).textContent = 'Wysyłam…';
      const pasek = $('.postep', modelBox);
      const wynik = await wyslijPlik(`admin/pliki?rodzaj=model&nazwa=${encodeURIComponent(plik.name)}`, new Blob([buf], { type: 'model/gltf-binary' }), (x) => pasek.style.setProperty('--p', `${Math.round(x * 100)}%`));
      stan.model = { plik: wynik.id, nazwa: wynik.nazwa, rozmiar: wynik.rozmiar, animacje: wynik.info?.animacje || 0, autoObrot: poprzedni?.autoObrot ?? true, tlo: poprzedni?.tlo || '' };
      delete modelBox.dataset.modelWgrywa;
      pasek.remove();
      $('.model-info', modelBox).outerHTML = `<div data-info-m>${infoModelu()}</div>`;
      brudny();
      toast('Model wgrany – zapisz projekt, żeby pojawił się na stronie 🧊');
    } catch (err) {
      wroc(err.message);
    }
  }
  modelBox.addEventListener('change', (e) => {
    if (e.target.matches('[data-plik-m]')) wybranyModel(e.target.files[0]);
  });
  modelBox.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    if (b.dataset.m === 'zmien') {
      const inp = document.createElement('input');
      inp.type = 'file';
      inp.accept = '.glb,model/gltf-binary';
      inp.onchange = () => wybranyModel(inp.files[0]);
      inp.click();
    } else if (await potwierdz('Usunąć model 3D z projektu? Plik zniknie po zapisaniu.', { tak: 'Usuń model' })) {
      stan.model = null;
      rysujModel();
      brudny();
    }
  });
  rysujModel();

  // ── zapis ──
  async function zapisz() {
    if (zapisuje) return;
    if (!stan.tytul || stan.tytul.trim().length < 2) {
      blad('Wpisz tytuł projektu (min. 2 znaki).');
      return $('[data-p="tytul"]', w).focus();
    }
    if (!stan.kategoria) {
      blad('Wybierz kategorię projektu.');
      return $('[data-p="kategoria"]', w).focus();
    }
    if (trwaWgrywanie(w)) return blad('Poczekaj chwilę – pliki jeszcze się wgrywają.');
    const dane = {};
    for (const k of Object.keys(PUSTY)) dane[k] = stan[k];
    dane.galeria = stan.galeria.map((g) => ({ plik: g.plik, podpis: g.podpis || '' }));
    dane.model = stan.model ? { plik: stan.model.plik, autoObrot: stan.model.autoObrot !== false, tlo: stan.model.tlo || '' } : null;
    if (!id && !slugRecznie) delete dane.slug;
    zapisuje = true;
    const btn = $('[data-zapisz]', w);
    przyciskLaduje(btn, true);
    blad('');
    try {
      const { projekt } = id ? await zap(`admin/projekty/${id}`, { metoda: 'PATCH', dane }) : await zap('admin/projekty', { metoda: 'POST', dane });
      const nowy = !id;
      id = projekt.id;
      Object.assign(stan, { slug: projekt.slug, model: projekt.model ? { ...stan.model, ...projekt.model } : null });
      slugRecznie = true;
      $('#p-slug', w).value = stan.slug;
      A.brudny = false;
      if (nowy) A.ustawHash(`#/projekty/${id}`);
      $('[data-tytul-widoku]', w).textContent = stan.tytul;
      $('[data-linki]', w).innerHTML = linki();
      przyciskLaduje(btn, false);
      btn.innerHTML = `${ikona('save')}Zapisz zmiany`;
      brudny(false);
      toast(nowy ? (stan.widoczny ? 'Projekt dodany – już jest na stronie 🔥' : 'Projekt dodany (ukryty)') : 'Zapisane – zmiany są już na stronie 🔥');
    } catch (err) {
      przyciskLaduje(btn, false);
      blad(err.message);
    }
    zapisuje = false;
  }
  $('[data-zapisz]', w).addEventListener('click', zapisz);
  $('[data-zapisz-mob]', w)?.addEventListener('click', zapisz);
  const skrot = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      zapisz();
    }
  };
  document.addEventListener('keydown', skrot);
  w.addEventListener('click', async (e) => {
    if (!e.target.closest('[data-usun]')) return;
    if (!(await potwierdz(`Usunąć projekt <b>${esc(stan.tytul)}</b> razem z okładką, galerią i modelem 3D? Tego nie da się cofnąć.`))) return;
    try {
      await zap(`admin/projekty/${id}`, { metoda: 'DELETE' });
      A.brudny = false;
      toast('Projekt usunięty');
      location.hash = '#/projekty';
    } catch (err) {
      toast(err.message, 'zle');
    }
  });
  if (!id) setTimeout(() => $('[data-p="tytul"]', w)?.focus(), 80);
}
