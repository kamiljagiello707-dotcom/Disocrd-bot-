// FluxCode – strona główna: hero 3D, pasek technologii, usługi, cennik z zakładkami, porównanie, kreator, demo, portfolio, proces, FAQ
import { start, ikona, logo, esc, $, $$, karty, odslaniaj, ruchOk, api, plikUrl, okladka } from './core.js';
import { hero3d } from './hero3d.js';
import { demo } from './demo.js';

const EKSPRES = 15;
const TECH = ['discord.js v14', 'Components V2', 'Node.js', 'MongoDB', 'Three.js', 'REST API', 'Webhooki', 'HTML · CSS · JS', 'Panele admina', 'Transkrypty HTML'];
const KOD = `<b>const</b> panel = ui.panel({
  title: <i>'CENNIK'</i>,
  blocks: [zaczepka, menu],
  banner: <i>'produkty'</i>,
});
<b>await</b> kanal.send(panel);
<b>bot</b>.on(<i>'ticket'</i>, otworz);
<b>// restart-safe ✓</b>
<b>await</b> db.zapisz(zamowienie);`;

const { dane, gotowe } = await start();

// numery sekcji (01, 02…) liczone z widocznych sekcji – ukryta sekcja nie robi dziury
function numeruj() {
  $$('section.sekcja').forEach((sek) => {
    const el = $('[data-nr]', sek);
    if (!el) return;
    el.dataset.nazwa ||= el.textContent.trim();
  });
  $$('section.sekcja:not([hidden]) [data-nr]').forEach((el, i) => {
    el.textContent = `${String(i + 1).padStart(2, '0')} — ${el.dataset.nazwa}`;
  });
}
numeruj();

// ───────── hero 3D (startuje po loaderze) ─────────
const scena = hero3d($('#scena3d'));
gotowe.then(() => scena.start());

// ───────── pasek technologii (2× dla pętli) ─────────
$('#pasek').innerHTML = [...TECH, ...TECH].map((t, i) => `<span class="pasek__el" ${i >= TECH.length ? 'aria-hidden="true"' : ''}>${logo()}${esc(t)}</span>`).join('');

// ───────── usługi ─────────
const trescUslugi = (u, i) => `
    ${i === 0 ? `<pre class="usluga__kod" aria-hidden="true">${KOD}</pre>` : ''}
    <span class="usluga__nr">${String(i + 1).padStart(2, '0')}</span>
    <div class="usluga__ikona">${ikona(u.ikona)}</div>
    <h3>${esc(u.nazwa)}${u.link ? '<span class="usluga__nowe">Nowe</span>' : ''}</h3>
    <p>${esc(u.opis)}</p>`;
$('#uslugi-lista').innerHTML = dane.uslugi
  .map((u, i) => {
    const klasy = `karta tilt usluga odslon ${i === 0 ? 'usluga--duza' : ''} ${u.link ? 'usluga--link' : ''}`;
    return u.link
      ? `<a class="${klasy}" style="--d:${(i % 4) * 0.07}s" href="${esc(u.link)}">${trescUslugi(u, i)}</a>`
      : `<article class="${klasy}" style="--d:${(i % 4) * 0.07}s" data-kat="${esc(u.kat)}" tabindex="0" role="link" aria-label="${esc(u.nazwa)} – przejdź do cennika">${trescUslugi(u, i)}</article>`;
  })
  .join('');

// ───────── cennik ─────────
const ZAKLADKI = [...dane.kategorie.map((k) => ({ id: k.id, nazwa: k.nazwa, ikona: k.ikona })), { id: 'dodatki', nazwa: 'Dodatki', ikona: 'plus' }];
let aktywna = 'boty';
const zakladki = $('#cennik-zakladki');
zakladki.innerHTML = `${ZAKLADKI.map((z) => `<button type="button" role="tab" data-tab="${z.id}" aria-selected="false">${ikona(z.ikona)}<span>${esc(z.nazwa)}</span></button>`).join('')}<i class="zakladki__tlo"></i>`;

function przesunTlo(box) {
  const btn = $('button.aktywna', box);
  const tlo = $('.zakladki__tlo', box);
  if (!btn || !tlo) return;
  tlo.style.width = `${btn.offsetWidth}px`;
  tlo.style.transform = `translateX(${btn.offsetLeft}px)`;
}
window.addEventListener('resize', () => $$('.zakladki').forEach(przesunTlo));

// efektywne cechy pakietu („Wszystko z X” = cechy X)
function cechy(kat, pakiet, glebokosc = 0) {
  const wynik = [];
  for (const c of pakiet.cechy) {
    const m = c.match(/^Wszystko z (.+)$/);
    const baza = m && kat.pakiety.find((p) => p.nazwa === m[1]);
    if (baza && glebokosc < 4) wynik.push(...cechy(kat, baza, glebokosc + 1));
    else wynik.push(c);
  }
  return [...new Set(wynik)];
}

function kartaPakietu(kat, p, i, ekspres) {
  const cena = p.cena === null ? null : p.cena + (ekspres ? EKSPRES : 0);
  const link = `zamow.html?kat=${kat.id}&pakiet=${p.id}${ekspres ? '&ekspres=1' : ''}`;
  return `
  <article class="karta tilt pakiet ${p.popularny ? 'pakiet--hit' : ''}" style="--i:${i}">
    ${p.popularny ? '<span class="pakiet__hit">Najczęściej wybierany</span>' : ''}
    <div class="pakiet__ikona">${ikona(p.ikona)}</div>
    <h3>${esc(p.nazwa)}</h3>
    <p class="pakiet__opis">${esc(p.opis)}</p>
    <div class="pakiet__cena">${cena === null ? '<strong class="tekst">Do ustalenia</strong>' : `<strong>${cena}</strong><span>zł${ekspres ? ' · ekspres' : ' · jednorazowo'}</span>`}</div>
    <ul>${p.cechy.map((c) => `<li>${ikona('check')}${esc(c)}</li>`).join('')}</ul>
    <a class="btn ${p.popularny ? 'btn--bialy' : 'btn--ghost'} btn--pelny" href="${link}">${p.cena === null ? 'Wyceń projekt' : 'Zamów'} ${ikona('arrow', 'ico--strzalka')}</a>
  </article>`;
}

function rysujCennik(animuj = true) {
  const ekspres = $('#ekspres').checked;
  const box = $('#cennik-tresc');
  $$('button', zakladki).forEach((b) => {
    const tak = b.dataset.tab === aktywna;
    b.classList.toggle('aktywna', tak);
    b.setAttribute('aria-selected', String(tak));
  });
  przesunTlo(zakladki);
  $('#ekspres-przel').hidden = aktywna === 'dodatki';
  if (aktywna === 'dodatki') {
    box.innerHTML = `<div class="dodatki-siatka ceny ${animuj ? 'zmiana' : ''}">${dane.dodatki
      .map(
        (d, i) => `
      <article class="karta tilt dodatek pakiet" style="--i:${i};min-height:0">
        <div class="pakiet__ikona">${ikona(d.ikona)}</div>
        <h4>${esc(d.nazwa)}</h4>
        <p>${esc(d.opis)}</p>
        <b>+${d.cena} zł${d.okres ? ` <small>/ ${esc(d.okres)}</small>` : ''}</b>
      </article>`,
      )
      .join('')}</div>`;
    $('#porownanie').hidden = true;
  } else {
    const kat = dane.kategorie.find((k) => k.id === aktywna);
    box.innerHTML = `<div class="ceny ${animuj ? 'zmiana' : ''}">${kat.pakiety.map((p, i) => kartaPakietu(kat, p, i, ekspres)).join('')}</div>`;
    // porównanie
    const kol = kat.pakiety;
    const efekt = kol.map((p) => cechy(kat, p));
    const wiersze = [...new Set(efekt.flat())].filter((c) => !/^Wycena/.test(c));
    $('#porownanie-tabela').innerHTML = `<table class="tabela"><thead><tr><th>Funkcja</th>${kol.map((p) => `<th>${esc(p.nazwa)}</th>`).join('')}</tr></thead><tbody>
      <tr><td>Cena</td>${kol.map((p) => `<td><b>${p.cena === null ? 'Wycena' : `${p.cena + (ekspres ? EKSPRES : 0)} zł`}</b></td>`).join('')}</tr>
      ${wiersze.map((w) => `<tr><td>${esc(w)}</td>${kol.map((p, i) => `<td>${p.cena === null || efekt[i].includes(w) ? ikona('check') : `<span class="brak">—</span>`}</td>`).join('')}</tr>`).join('')}
    </tbody></table>`;
    $('#porownanie').hidden = false;
  }
  karty(box);
  odslaniaj(box);
}
zakladki.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-tab]');
  if (!b || b.dataset.tab === aktywna) return;
  aktywna = b.dataset.tab;
  rysujCennik();
});
$('#ekspres').addEventListener('change', () => rysujCennik(false));
rysujCennik(false);
requestAnimationFrame(() => przesunTlo(zakladki));
document.fonts?.ready.then(() => $$('.zakladki').forEach(przesunTlo));

// kliknięcie w usługę / link w stopce → cennik na właściwej zakładce
function doCennika(kat) {
  if (ZAKLADKI.some((z) => z.id === kat)) {
    aktywna = kat;
    rysujCennik();
  }
  $('#cennik').scrollIntoView({ behavior: ruchOk ? 'smooth' : 'auto' });
}
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-kat]');
  if (!el) return;
  e.preventDefault();
  doCennika(el.dataset.kat);
});
$('#uslugi-lista').addEventListener('keydown', (e) => {
  const el = e.target.closest('[data-kat]');
  if (el && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    doCennika(el.dataset.kat);
  }
});

// ───────── kreator: animowany podgląd (kolor, moduły i nazwa zmieniają się same) ─────────
function zajawkaKreatora() {
  const k = dane.kreator;
  const okno = $('#kt-okno');
  if (!k || !okno) return;
  const lc = $('[data-kt-licz="moduly"]');
  if (lc) lc.textContent = k.moduly.length;
  const zPanelem = k.moduly.filter((m) => m.panel);
  const pokaz = ['cennik', 'tickety', 'opinie', 'legit', 'klient', 'konkursy', 'kalkulator'].map((id) => zPanelem.find((m) => m.id === id)).filter(Boolean);
  const NAZWY = ['NitroLand™', 'VBuckHouse™', 'TwójShop™', 'KaskaMC™'];
  const KANAL = { cennik: 'cennik', tickety: 'tickety', opinie: 'opinie', legit: 'legit-check', klient: 'panel-klienta', konkursy: 'konkursy', kalkulator: 'kalkulator' };
  $('#kt-chipy').innerHTML = pokaz.map((m) => `<span data-m="${m.id}">${ikona(m.ikona)}${esc(m.nazwa)}</span>`).join('');
  $('#kt-kolory').innerHTML = k.kolory.map((c) => `<i style="--c:${c}"></i>`).join('');
  let krok = 0;
  let timer = null;
  const rysuj = () => {
    const m = pokaz[krok % pokaz.length];
    const kolor = k.kolory[(krok + 1) % k.kolory.length];
    const nazwa = NAZWY[Math.floor(krok / 2) % NAZWY.length];
    okno.style.setProperty('--akcent', kolor);
    $$('#kt-kolory i').forEach((el, i) => el.classList.toggle('aktywny', i === (krok + 1) % k.kolory.length));
    $$('#kt-chipy span').forEach((el, i) => el.classList.toggle('wlaczony', i <= krok % pokaz.length));
    $('#kt-kanal').textContent = `# ${KANAL[m.id] || m.id}`;
    $('#kt-emoji').textContent = m.emoji;
    $('#kt-nazwa').textContent = nazwa;
    $('#kt-stopka').textContent = `${nazwa}︲© ${new Date().getFullYear()}`;
    const nag = $('#kt-naglowek');
    nag.textContent = m.panel.tytul;
    if (ruchOk) nag.animate([{ opacity: 0, transform: 'translateY(8px)', filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 500, easing: 'cubic-bezier(.22,1,.36,1)' });
    okno.classList.remove('miga');
    void okno.offsetWidth;
    okno.classList.add('miga');
    krok++;
  };
  rysuj();
  if (!ruchOk) return;
  new IntersectionObserver(([w]) => {
    clearInterval(timer);
    if (w.isIntersecting) timer = setInterval(rysuj, 2300);
  }).observe(okno);
}
zajawkaKreatora();

// ───────── demo ─────────
demo($('#demo-dc'), $('#demo-www'), dane);
const demoTaby = $('#demo-zakladki');
demoTaby.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-demo]');
  if (!b) return;
  $$('button', demoTaby).forEach((x) => {
    x.classList.toggle('aktywna', x === b);
    x.setAttribute('aria-selected', String(x === b));
  });
  przesunTlo(demoTaby);
  const www = b.dataset.demo === 'www';
  $('#demo-dc').hidden = www;
  $('#demo-www').hidden = !www;
  $('#okno-tytul').textContent = www ? 'panel.fluxcode.pl/dashboard' : 'discord.com/channels/fluxcode';
  if (www) $('#demo-www').dispatchEvent(new CustomEvent('pokaz'));
});
requestAnimationFrame(() => przesunTlo(demoTaby));

// ───────── portfolio: karuzela wyróżnionych projektów ─────────
async function realizacje() {
  const sekcja = $('#realizacje');
  const tor = $('#karuzela');
  let projekty = [];
  try {
    projekty = (await api('portfolio')).projekty || [];
  } catch {
    return; // brak serwera (statyczny hosting) – sekcja zostaje ukryta
  }
  const wyr = projekty.filter((p) => p.wyrozniony);
  const lista = (wyr.length >= 3 ? wyr : [...wyr, ...projekty.filter((p) => !p.wyrozniony)]).slice(0, 8);
  if (!lista.length) return;
  const nazwaKat = (id) => dane.kategorie.find((k) => k.id === id)?.nazwa || id;
  const ikonaKat = (id) => dane.kategorie.find((k) => k.id === id)?.ikona || 'grid';
  tor.innerHTML = lista
    .map(
      (p, i) => `
    <a class="projekt karta tilt odslon" style="--d:${Math.min(i, 3) * 0.08}s" href="portfolio.html?projekt=${encodeURIComponent(p.id)}" draggable="false">
      <div class="projekt__obraz odslon-obraz">${p.obrazek ? `<img src="${esc(plikUrl(p.obrazek))}" alt="${esc(p.tytul)}" loading="lazy" draggable="false">` : okladka(p)}</div>
      <div class="projekt__tresc">
        <span class="projekt__kat">${ikona(ikonaKat(p.kategoria))}${esc(nazwaKat(p.kategoria))}</span>
        <h3>${esc(p.tytul)}</h3>
        <div class="projekt__dol">${p.wynik ? `<span class="projekt__wynik">${ikona('trophy')}${esc(p.wynik)}</span>` : '<span></span>'}<span class="projekt__strzalka">${ikona('arrow')}</span></div>
      </div>
    </a>`,
    )
    .join('');
  sekcja.hidden = false;
  numeruj();
  karty(tor);
  odslaniaj(sekcja);
  const postep = $('#karuzela-postep');
  const nav = $$('[data-kar]', sekcja);
  const odswiez = () => {
    const max = tor.scrollWidth - tor.clientWidth;
    const p = max > 0 ? tor.scrollLeft / max : 1;
    postep.style.width = `${Math.max(tor.clientWidth / tor.scrollWidth, 0.08) * 100}%`;
    postep.style.transform = `translateX(${p * (postep.parentElement.offsetWidth / postep.offsetWidth - 1) * 100}%)`;
    nav[0].disabled = tor.scrollLeft < 4;
    nav[1].disabled = tor.scrollLeft > max - 4;
    $('.karuzela__nawigacja', sekcja).classList.toggle('bez-strzalek', max <= 0);
  };
  tor.addEventListener('scroll', odswiez, { passive: true });
  addEventListener('resize', odswiez);
  odswiez();
  const krokKaruzeli = () => ($('.projekt', tor)?.offsetWidth || 320) + 18;
  nav.forEach((b) => b.addEventListener('click', () => tor.scrollBy({ left: Number(b.dataset.kar) * krokKaruzeli(), behavior: ruchOk ? 'smooth' : 'auto' })));
  tor.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    tor.scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * krokKaruzeli(), behavior: ruchOk ? 'smooth' : 'auto' });
  });
  // przeciąganie myszą (na telefonie działa zwykły swipe)
  let start = null;
  let blokujKlik = false;
  tor.addEventListener(
    'click',
    (e) => {
      if (!blokujKlik) return;
      e.preventDefault();
      blokujKlik = false;
    },
    { capture: true },
  );
  tor.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    start = { x: e.clientX, left: tor.scrollLeft, ruszyl: false };
  });
  addEventListener('pointermove', (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) > 5 && !start.ruszyl) {
      start.ruszyl = true;
      tor.classList.add('ciagnie');
    }
    if (start.ruszyl) tor.scrollLeft = start.left - dx;
  });
  addEventListener('pointerup', () => {
    if (!start) return;
    const ruszyl = start.ruszyl;
    start = null;
    tor.classList.remove('ciagnie');
    if (ruszyl) {
      blokujKlik = true;
      setTimeout(() => (blokujKlik = false), 0);
    }
  });
}
realizacje();

// ───────── proces: linia rośnie przy scrollu ─────────
const proces = $('#proces-lista');
const linia = $('.proces__linia i', proces);
const kroki = $$('.krok', proces);
const naScroll = () => {
  const r = proces.getBoundingClientRect();
  const srodek = window.innerHeight * 0.55;
  const p = Math.max(0, Math.min(1, (srodek - r.top) / r.height));
  linia.style.setProperty('--p', `${p * 100}%`);
  kroki.forEach((k) => {
    const kr = k.getBoundingClientRect();
    k.classList.toggle('aktywny', kr.top + 32 < srodek);
  });
};
window.addEventListener('scroll', naScroll, { passive: true });
naScroll();

// ───────── FAQ ─────────
$('#faq-lista').addEventListener('click', (e) => {
  const b = e.target.closest('.pyt > button');
  if (!b) return;
  const pyt = b.parentElement;
  const otw = !pyt.classList.contains('otwarte');
  $$('.pyt', $('#faq-lista')).forEach((p) => {
    p.classList.remove('otwarte');
    $('button', p).setAttribute('aria-expanded', 'false');
  });
  pyt.classList.toggle('otwarte', otw);
  b.setAttribute('aria-expanded', String(otw));
});

// ───────── CTA ─────────
$('#cta-discord').href = dane.discord;

// wejście z kotwicą (np. index.html#cennik) – po narysowaniu treści
// (drugi raz po wczytaniu fontów – wtedy zmieniają się wysokości sekcji; nie ruszamy, jeśli klient już sam przewinął)
if (location.hash) {
  let auto = -1;
  const doKotwicy = () => {
    if (auto !== -1 && Math.abs(scrollY - auto) > 4) return;
    $(location.hash)?.scrollIntoView();
    auto = scrollY;
  };
  setTimeout(doKotwicy, 50);
  document.fonts?.ready.then(() => setTimeout(doKotwicy, 60));
}
