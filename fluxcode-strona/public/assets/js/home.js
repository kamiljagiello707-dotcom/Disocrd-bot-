// FluxCode – strona główna: hero 3D, pasek technologii, usługi, cennik z zakładkami, porównanie, demo, proces, FAQ
import { start, ikona, logo, esc, $, $$, karty, odslaniaj, ruchOk } from './core.js';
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

// ───────── hero 3D (startuje po loaderze) ─────────
const scena = hero3d($('#scena3d'));
gotowe.then(() => scena.start());

// ───────── pasek technologii (2× dla pętli) ─────────
$('#pasek').innerHTML = [...TECH, ...TECH].map((t, i) => `<span class="pasek__el" ${i >= TECH.length ? 'aria-hidden="true"' : ''}>${logo()}${esc(t)}</span>`).join('');

// ───────── usługi ─────────
$('#uslugi-lista').innerHTML = dane.uslugi
  .map(
    (u, i) => `
  <article class="karta tilt usluga odslon ${i === 0 ? 'usluga--duza' : ''}" style="--d:${(i % 4) * 0.07}s" data-kat="${esc(u.kat)}" tabindex="0" role="link" aria-label="${esc(u.nazwa)} – przejdź do cennika">
    ${i === 0 ? `<pre class="usluga__kod" aria-hidden="true">${KOD}</pre>` : ''}
    <span class="usluga__nr">${String(i + 1).padStart(2, '0')}</span>
    <div class="usluga__ikona">${ikona(u.ikona)}</div>
    <h3>${esc(u.nazwa)}</h3>
    <p>${esc(u.opis)}</p>
  </article>`,
  )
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
