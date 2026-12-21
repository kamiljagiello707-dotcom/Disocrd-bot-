// kxnto™ – strona projektu /projekt/<slug>: case study (kontekst, zakres, funkcje, efekt), model 3D, galeria z lightboxem,
// spis treści z postępem czytania, poprzedni/następny i podobne projekty.
import { $, $$, esc, md, akcent, ikona, obrazek, zaslepka, plikUrl, nr, api, daneStrony, ustawKolory, ustawStatus, kopiuj, ozyw, start, stopka, odslonStrone, kartaProjektu, ruchOk, dotyk } from './core.js';

start({ strona: 'portfolio' });
const main = $('#tresc');
const slug = decodeURIComponent(location.pathname.split('/').filter(Boolean)[1] || '');
const rozmiar = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

function blok(id, n, tytul, html) {
  return `<section class="blok-projektu" id="${id}" data-odslon><h2><small>${n}</small>${esc(tytul)}</h2>${html}</section>`;
}

function render(d, dane) {
  const p = d.projekt;
  const bloki = [];
  let i = 0;
  const dodaj = (id, tytul, html) => bloki.push({ id, tytul, html: blok(id, nr(i++), tytul, html) });
  if (p.kontekst) dodaj('kontekst', 'Kontekst', `<div class="md">${md(p.kontekst)}</div>`);
  if (p.zakres) dodaj('zakres', 'Zakres prac', `<div class="md">${md(p.zakres)}</div>`);
  if (p.funkcje?.length) dodaj('funkcje', 'Kluczowe funkcje', `<ul class="funkcje-lista">${p.funkcje.map((f, j) => `<li><b>${nr(j)}</b><span>${esc(f)}</span></li>`).join('')}</ul>`);
  if (p.model)
    dodaj(
      'model',
      'Model 3D',
      `<div class="podglad3d" data-3d style="min-height:520px"><div class="siatka-tla"></div></div><div class="tagi" style="margin-top:14px"><span class="tag">${ikona('cube')}&nbsp;${esc(p.model.nazwa || 'model.glb')}</span>${p.model.rozmiar ? `<span class="tag">${rozmiar(p.model.rozmiar)}</span>` : ''}${p.model.animacje ? `<span class="tag">${ikona('play')}&nbsp;${p.model.animacje} ${p.model.animacje === 1 ? 'animacja' : 'animacje'}</span>` : ''}<span class="tag">${dotyk ? 'Obracaj dwoma palcami' : 'Przeciągnij, aby obrócić'}</span></div>`,
    );
  if (p.galeria?.length)
    dodaj(
      'galeria',
      `Galeria`,
      `<div class="galeria">${p.galeria.map((g, j) => `<figure data-lb="${j}" tabindex="0" role="button" aria-label="Powiększ zdjęcie ${j + 1}" data-kursor="Powiększ">${obrazek(g.plik, g.podpis || `${p.tytul} – zdjęcie ${j + 1}`, { wh: g.wh })}${g.podpis ? `<figcaption>${esc(g.podpis)}</figcaption>` : ''}</figure>`).join('')}</div>`,
    );
  if (p.efekt) dodaj('efekt', 'Efekt', `<div class="md">${md(p.efekt)}</div>`);
  if (p.technologie?.length || p.tagi?.length)
    dodaj('technologie', 'Technologie', `${p.technologie?.length ? `<div class="tech-siatka">${p.technologie.map((t) => `<span>${esc(t)}</span>`).join('')}</div>` : ''}${p.tagi?.length ? `<div class="tagi" style="margin-top:18px">${p.tagi.map((t) => `<span class="tag">#${esc(t)}</span>`).join('')}</div>` : ''}`);

  const meta = [
    ['Kategoria', p.kategoriaNazwa],
    ['Klient', p.klient || 'Projekt własny'],
    ['Rok', p.rok],
    ['Czas realizacji', p.czas],
    ['Rola', p.rola],
  ].filter(([, v]) => v);
  const sasiad = (s, kier) =>
    s
      ? `<a class="sasiad" href="/projekt/${encodeURIComponent(s.slug)}"><span class="tlo">${s.okladka ? obrazek(s.okladka, '') : ''}</span><small>${kier === 'p' ? `${ikona('arrow-l')}Poprzedni projekt` : `Następny projekt${ikona('arrow')}`}</small><strong>${esc(s.tytul)}</strong><small>${esc(s.kategoriaNazwa)}</small></a>`
      : '<span></span>';
  const ikonaKat = Object.fromEntries((dane?.kategorie || []).map((k) => [k.slug, k.ikona]));
  ikonaKat[p.kategoria] = p.kategoriaIkona;

  main.innerHTML = `
  <header class="projekt-glowa kontener">
    <nav class="okruszki" aria-label="Okruszki" data-odslon><a href="/">Start</a>${ikona('chevron-r')}<a href="/portfolio">Portfolio</a>${ikona('chevron-r')}<a href="/portfolio?kategoria=${encodeURIComponent(p.kategoria)}">${esc(p.kategoriaNazwa)}</a></nav>
    <div class="tagi" style="margin-bottom:22px" data-odslon><span class="chip">${ikona(p.kategoriaIkona || 'layers')}${esc(p.kategoriaNazwa)}</span>${p.wyrozniony ? `<span class="chip">${ikona('star')}Wyróżniony</span>` : ''}${p.model ? `<span class="chip">${ikona('cube')}Model 3D</span>` : ''}</div>
    <h1 data-podziel>${esc(p.tytul)}</h1>
    ${p.lead ? `<p class="lead" data-odslon style="--opoz:.25s">${esc(p.lead)}</p>` : ''}
    <div class="projekt-meta" data-odslon style="--opoz:.35s">${meta.map(([k, v]) => `<div><small>${k}</small><strong>${esc(v)}</strong></div>`).join('')}</div>
    <div class="projekt-akcje" data-odslon style="--opoz:.45s">
      ${p.link ? `<a class="btn btn-ur" href="${esc(p.link)}" target="_blank" rel="noopener noreferrer" data-magnes="0.2">${esc(p.linkNazwa || 'Zobacz na żywo')} ${ikona('arrow-ur')}</a>` : ''}
      ${p.model ? `<a class="btn btn-ghost" href="#model">${ikona('cube')} Obróć model 3D</a>` : ''}
      ${p.galeria?.length ? `<a class="btn btn-ghost" href="#galeria">${ikona('image')} Galeria (${p.galeria.length})</a>` : ''}
      <button class="btn btn-ghost" type="button" data-udostepnij>${ikona('link')} Kopiuj link</button>
    </div>
  </header>
  <div class="kontener" data-odslon="skala"><div class="projekt-okladka">${p.okladka ? obrazek(p.okladka, p.tytul, { wh: p.okladkaWH, ladowanie: 'eager' }).replace('<img ', '<img data-parallax="0.12" ') : zaslepka(p.kategoriaIkona, '', p.kolor)}</div></div>
  ${
    bloki.length
      ? `<div class="kontener projekt-cialo">
    <aside class="spis" aria-label="Spis treści">${bloki.map((b) => `<a href="#${b.id}" data-spis="${b.id}">${esc(b.tytul)}</a>`).join('')}<div class="postep-czyt"><i></i></div></aside>
    <div>${bloki.map((b) => b.html).join('')}</div>
  </div>`
      : '<div style="height:clamp(60px,8vw,110px)"></div>'
  }
  <section class="cta-pas" style="padding:clamp(50px,7vw,90px) 0"><div class="kontener srodek" style="margin:0" data-odslon><h2 style="margin:0;font:600 clamp(1.8rem,4.4vw,3.4rem)/1.05 var(--f-display);letter-spacing:-.05em;text-align:center">${akcent('Chcesz *podobny projekt*?')}</h2><p>Napisz, czego potrzebujesz – dostaniesz konkretną wycenę i termin w 24 h.</p><a class="btn" href="/#kontakt" data-magnes="0.3">Napisz do mnie ${ikona('arrow-ur')}</a></div></section>
  <nav class="sasiedzi" aria-label="Inne projekty">${sasiad(d.poprzedni, 'p')}${sasiad(d.nastepny, 'n')}</nav>
  ${d.podobne.length ? `<section class="sekcja kontener" style="padding-top:clamp(70px,9vw,120px)"><div class="sekcja-glowa" style="margin-bottom:36px"><div class="etykieta mono" data-odslon-linia><b>→</b>Zobacz też</div><h2 data-podziel>${akcent('Podobne *projekty*.')}</h2><div data-odslon><a class="link-strz" href="/portfolio"><span>Całe portfolio</span>${ikona('arrow')}</a></div></div><div class="projekty-siatka">${d.podobne.map((x, j) => kartaProjektu(x, { ikonaKat, opoz: j * 0.08 })).join('')}</div></section>` : ''}`;
  return bloki;
}

function spis(bloki) {
  const linki = $$('[data-spis]');
  if (!linki.length) return;
  const cialo = $('.projekt-cialo');
  const pasek = $('.postep-czyt i');
  const ustaw = (id) => linki.forEach((a) => a.classList.toggle('aktywny', a.dataset.spis === id));
  const io = new IntersectionObserver((w) => w.forEach((x) => x.isIntersecting && ustaw(x.target.id)), { rootMargin: '-35% 0px -60% 0px' });
  bloki.forEach((b) => io.observe(document.getElementById(b.id)));
  ustaw(bloki[0].id);
  const postep = () => {
    const r = cialo.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / Math.max(1, r.height)));
    pasek.style.setProperty('--p', p.toFixed(4));
  };
  addEventListener('scroll', postep, { passive: true });
  postep();
}

function model3d(p) {
  const el = $('[data-3d]');
  if (!el) return;
  const io = new IntersectionObserver(
    async ([w]) => {
      if (!w.isIntersecting) return;
      io.disconnect();
      try {
        const { ramka3d } = await import('./podglad3d.js');
        const ui = ramka3d(el, { autoObrot: p.model.autoObrot });
        ui?.model(plikUrl(p.model.plik), { tytul: p.tytul, kat: p.model.animacje ? 'Model 3D · z animacją' : 'Model 3D', autoObrot: p.model.autoObrot, tlo: p.model.tlo });
      } catch {
        el.insertAdjacentHTML('beforeend', '<p class="pusto" style="position:absolute;inset:auto 20px 40%;box-shadow:none">Nie udało się wczytać podglądu 3D – odśwież stronę.</p>');
      }
    },
    { rootMargin: '500px 0px' },
  );
  io.observe(el);
}

function lightbox(p) {
  const zdjecia = p.galeria || [];
  if (!zdjecia.length) return;
  const lb = document.createElement('div');
  lb.className = 'lightbox';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.setAttribute('aria-label', 'Galeria zdjęć');
  lb.innerHTML = `<div class="gora"><span class="mono" data-lb-licz></span><button type="button" class="zamknij" aria-label="Zamknij galerię">${ikona('x')}</button></div>
    <div class="scena"><img alt="">${zdjecia.length > 1 ? `<button type="button" class="strzalka l" aria-label="Poprzednie zdjęcie">${ikona('arrow-l')}</button><button type="button" class="strzalka p" aria-label="Następne zdjęcie">${ikona('arrow')}</button>` : ''}</div>
    <div class="dol" data-lb-podpis></div>`;
  document.body.append(lb);
  const img = $('img', lb);
  let i = 0;
  let powrot = null;
  const pokaz = (n, kier = 0) => {
    i = (n + zdjecia.length) % zdjecia.length;
    const z = zdjecia[i];
    if (ruchOk && kier) {
      img.style.transition = 'none';
      img.style.opacity = '0';
      img.style.transform = `translateX(${kier * 40}px)`;
    }
    img.onload = () => {
      img.style.transition = '';
      img.style.opacity = '1';
      img.style.transform = '';
    };
    img.src = plikUrl(z.plik);
    img.alt = z.podpis || `${p.tytul} – zdjęcie ${i + 1}`;
    $('[data-lb-licz]', lb).textContent = `${nr(i)} / ${String(zdjecia.length).padStart(2, '0')}`;
    $('[data-lb-podpis]', lb).textContent = z.podpis || '';
  };
  const otworz = (n) => {
    powrot = document.activeElement;
    pokaz(n);
    lb.classList.add('otwarty');
    document.documentElement.classList.add('zablokuj');
    $('.zamknij', lb).focus();
  };
  const zamknij = () => {
    lb.classList.remove('otwarty');
    document.documentElement.classList.remove('zablokuj');
    powrot?.focus?.({ preventScroll: true });
  };
  main.addEventListener('click', (e) => {
    const f = e.target.closest('[data-lb]');
    if (f) otworz(+f.dataset.lb);
  });
  main.addEventListener('keydown', (e) => {
    const f = e.target.closest?.('[data-lb]');
    if (f && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      otworz(+f.dataset.lb);
    }
  });
  lb.addEventListener('click', (e) => {
    if (e.target.closest('.zamknij') || e.target === lb || e.target.classList.contains('scena')) zamknij();
    else if (e.target.closest('.strzalka.l')) pokaz(i - 1, -1);
    else if (e.target.closest('.strzalka.p')) pokaz(i + 1, 1);
  });
  addEventListener('keydown', (e) => {
    if (!lb.classList.contains('otwarty')) return;
    if (e.key === 'Escape') zamknij();
    if (e.key === 'ArrowLeft') pokaz(i - 1, -1);
    if (e.key === 'ArrowRight') pokaz(i + 1, 1);
    if (e.key === 'Tab') {
      const f = $$('button', lb);
      const idx = f.indexOf(document.activeElement);
      e.preventDefault();
      f[(idx + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
    }
  });
  // przesuwanie palcem
  let x0 = null;
  const scena = $('.scena', lb);
  scena.addEventListener('pointerdown', (e) => (x0 = e.clientX));
  scena.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    x0 = null;
    if (Math.abs(dx) > 50 && zdjecia.length > 1) pokaz(i + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
  });
}

function nieMa(tekst) {
  document.title = 'Nie ma takiego projektu – kxnto™';
  main.innerHTML = `<section class="e404"><div><div class="kod">404</div><h1>Nie ma takiego projektu</h1><p>${esc(tekst)}</p><div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><a class="btn" href="/portfolio">Całe portfolio ${ikona('arrow')}</a><a class="btn btn-ghost" href="/">Strona główna</a></div></div></section>`;
}

async function init() {
  const [wynik, dane] = await Promise.allSettled([api(`projekty/${encodeURIComponent(slug)}`), daneStrony()]);
  const d = dane.status === 'fulfilled' ? dane.value : null;
  if (d) {
    ustawKolory(d.tresci);
    ustawStatus(d.tresci);
  }
  if (wynik.status === 'rejected') {
    nieMa(wynik.reason?.status === 404 ? wynik.reason.message : `Nie udało się wczytać projektu: ${wynik.reason?.message || 'spróbuj za chwilę'}.`);
    if (d) main.after(stopka(d));
    odslonStrone();
    return;
  }
  const p = wynik.value.projekt;
  document.title = `${p.tytul} – kxnto™`;
  const bloki = render(wynik.value, d);
  if (d) main.after(stopka(d));
  if (d) ustawStatus(d.tresci);
  $('[data-udostepnij]')?.addEventListener('click', () => kopiuj(location.href, 'Link skopiowany'));
  spis(bloki);
  model3d(p);
  lightbox(p);
  odslonStrone();
  setTimeout(() => ozyw(), 140);
  setTimeout(() => api(`projekty/${encodeURIComponent(slug)}/wyswietlenie`, { metoda: 'POST', dane: {} }).catch(() => {}), 2500);
  if (location.hash.length > 1) {
    const cel = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (cel) setTimeout(() => cel.scrollIntoView({ behavior: ruchOk ? 'smooth' : 'auto' }), 500);
  }
}
init();
