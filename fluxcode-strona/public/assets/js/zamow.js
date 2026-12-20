// FluxCode – konfigurator zamówienia: 6 kroków, cena na żywo, szkic w pamięci przeglądarki, wysyłka do API
import { start, ikona, esc, zl, $, $$, api, tost, kopiuj, pamiec, licz, karty, ruchOk } from './core.js';
import { wylicz, pakietWystarczy } from './cena.js';
import { wczytajKreator, usunKreator, doWyslania, pakietMin, nazwaBota, modul } from './kreator-wspolne.js';

const { dane } = await start();
const SZKIC = 'flx-szkic';
const MOJE = 'flx-zamowienia';
const KOLORY = ['#ffffff', '#d4d4d8', '#8b5cf6', '#3b82f6', '#22c55e', '#e11d2e', '#f5b700', '#ff7a00'];
const JEZYKI = [
  { id: 'pl', nazwa: 'Polski' },
  { id: 'en', nazwa: 'Angielski' },
  { id: 'plen', nazwa: 'PL + EN' },
];
const KROKI = [
  { id: 'kategoria', nazwa: 'Kategoria' },
  { id: 'pakiet', nazwa: 'Pakiet' },
  { id: 'dodatki', nazwa: 'Dodatki' },
  { id: 'projekt', nazwa: 'Projekt' },
  { id: 'kontakt', nazwa: 'Kontakt' },
  { id: 'wysylka', nazwa: 'Wysyłka' },
];

// ───────── stan (szkic wraca po odświeżeniu) ─────────
const pusty = () => ({ kategoria: '', pakiet: '', dodatki: [], projekt: { nazwa: '', opis: '', kolor: '#ffffff', jezyk: 'pl', link: '' }, kontakt: { discord: '', email: '' }, platnosc: '', kod: '', zgoda: false });
const zapisany = pamiec.get(SZKIC);
const stan = { ...pusty(), ...(zapisany && typeof zapisany === 'object' ? zapisany : {}) };
stan.projekt = { ...pusty().projekt, ...(stan.projekt || {}) };
stan.kontakt = { ...pusty().kontakt, ...(stan.kontakt || {}) };
if (!Array.isArray(stan.dodatki)) stan.dodatki = [];
stan.zgoda = false; // zgodę zawsze zaznacza się świadomie
let rabat = null; // { kod, procent } po sprawdzeniu
let krok = 0;
let wysylam = false;

const zapisz = () => {
  const { zgoda, ...reszta } = stan;
  pamiec.set(SZKIC, reszta);
};
const kat = () => dane.kategorie.find((k) => k.id === stan.kategoria);
const pakietObj = () => kat()?.pakiety.find((p) => p.id === stan.pakiet);
const dostepneDodatki = () => dane.dodatki.filter((d) => d.dla.includes(stan.kategoria));

// link z cennika: zamow.html?kat=boty&pakiet=shop&ekspres=1 (albo z kreatora: &kreator=1)
const parametry = new URLSearchParams(location.search);
const kreator = wczytajKreator();
if (parametry.get('kreator') === '1' && kreator) stan.zKreatora = true;
if (!kreator) stan.zKreatora = false;
// bot z kreatora liczy się tylko w kategorii, dla której kreator jest (boty)
const kreatorAktywny = () => !!(stan.zKreatora && kreator && stan.kategoria === dane.kreator.kategoria);
const pakietZaMaly = (id) => kreatorAktywny() && !pakietWystarczy(dane, id, kreator.moduly);
if (dane.kategorie.some((k) => k.id === parametry.get('kat'))) {
  if (stan.kategoria !== parametry.get('kat')) {
    stan.kategoria = parametry.get('kat');
    stan.pakiet = '';
    stan.dodatki = [];
  }
  krok = 1;
  if (kat().pakiety.some((p) => p.id === parametry.get('pakiet'))) {
    stan.pakiet = parametry.get('pakiet');
    krok = 2;
  }
  if (parametry.get('ekspres') === '1' && !stan.dodatki.includes('ekspres')) stan.dodatki.push('ekspres');
  zapisz();
  history.replaceState(null, '', location.pathname);
}
stan.dodatki = stan.dodatki.filter((id) => dostepneDodatki().some((d) => d.id === id));
// projekt z kreatora: nazwa, kolor i opis wypełniają się same
if (kreatorAktywny()) {
  if (!stan.pakiet || pakietZaMaly(stan.pakiet)) stan.pakiet = pakietMin(dane, kreator);
  if (!stan.projekt.nazwa.trim()) stan.projekt.nazwa = nazwaBota(kreator);
  if (parametry.get('kreator') === '1') stan.projekt.kolor = kreator.kolor;
  if (!stan.projekt.opis.trim()) stan.projekt.opis = `Bot złożony w kreatorze FluxCode. Moduły: ${kreator.moduly.map((id) => modul(dane, id)?.nazwa).filter(Boolean).join(', ')}.${kreator.uwagi.trim() ? `\n\n${kreator.uwagi.trim()}` : ''}`;
  zapisz();
}

// ───────── walidacja kroków ─────────
const NICK = /^[\p{L}\p{N}._#\- ]{2,40}$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
function bledyKroku(i) {
  const b = {};
  if (i === 0 && !kat()) b.kategoria = 'Wybierz, co budujemy.';
  if (i === 1 && !pakietObj()) b.pakiet = 'Wybierz pakiet.';
  if (i === 3) {
    if (stan.projekt.nazwa.trim().length < 2) b.nazwa = 'Podaj nazwę projektu (min. 2 znaki).';
    if (stan.projekt.opis.trim().length < 15) b.opis = 'Opisz pomysł trochę szerzej (min. 15 znaków).';
    if (stan.projekt.link.trim()) {
      try {
        new URL(/^https?:\/\//i.test(stan.projekt.link.trim()) ? stan.projekt.link.trim() : `https://${stan.projekt.link.trim()}`);
      } catch {
        b.link = 'Ten link wygląda dziwnie – wklej pełny adres.';
      }
    }
  }
  if (i === 4) {
    if (!NICK.test(stan.kontakt.discord.trim())) b.discord = 'Wpisz swój nick z Discorda (np. kuba.dev).';
    if (stan.kontakt.email.trim() && !EMAIL.test(stan.kontakt.email.trim())) b.email = 'Ten e-mail wygląda na niepoprawny.';
    if (!dane.platnosci.some((p) => p.id === stan.platnosc)) b.platnosc = 'Wybierz metodę płatności.';
  }
  if (i === 5 && !stan.zgoda) b.zgoda = 'Zaakceptuj regulamin.';
  return b;
}
const pierwszyNiegotowy = () => KROKI.findIndex((_, i) => i < 5 && Object.keys(bledyKroku(i)).length);

// ───────── kawałki HTML ─────────
const pole = (id, etykieta, html, { pomoc = '', pelne = false } = {}) => `
  <label class="pole ${pelne ? 'pelne' : ''}" data-pole="${id}">
    <span>${etykieta}${pomoc ? `<small>${pomoc}</small>` : ''}</span>
    ${html}
    <span class="pole__blad" role="alert">${ikona('alert')}<b></b></span>
  </label>`;
const blad = (id) => `<div class="pole" data-pole="${id}"><span class="pole__blad" role="alert">${ikona('alert')}<b></b></span></div>`;
const cenaTxt = (c) => (c === null ? 'Wycena' : `${c} zł`);

function htmlKroku(i) {
  const k = kat();
  if (i === 0)
    return `
      <h2>Co budujemy?</h2>
      <p>Bot na Discorda czy strona internetowa? Wszystko robimy od zera pod Twój serwer.</p>
      <div class="wybory" role="radiogroup" aria-label="Kategoria">
        ${dane.kategorie
          .map(
            (x) => `
          <button type="button" class="wybor karta ${stan.kategoria === x.id ? 'zaznaczony' : ''}" role="radio" aria-checked="${stan.kategoria === x.id}" data-kategoria="${x.id}">
            <span class="wybor__znacznik">${ikona('check')}</span>
            <div class="pakiet__ikona">${ikona(x.ikona)}</div>
            <h3>${esc(x.nazwa)}</h3>
            <p>${esc(x.opis || '')}</p>
            <div class="wybor__cena"><small>od</small> ${Math.min(...x.pakiety.filter((p) => p.cena !== null).map((p) => p.cena))} zł</div>
          </button>`,
          )
          .join('')}
      </div>${blad('kategoria')}`;
  if (i === 1)
    return `
      <h2>Wybierz pakiet</h2>
      <p>${esc(k.nazwa)} – każdy pakiet to gotowy, działający projekt. Custom wyceniamy indywidualnie.</p>
      <div class="wybory" role="radiogroup" aria-label="Pakiet">
        ${k.pakiety
          .map(
            (p) => `
          <button type="button" class="wybor karta ${stan.pakiet === p.id ? 'zaznaczony' : ''} ${pakietZaMaly(p.id) ? 'za-maly' : ''}" role="radio" aria-checked="${stan.pakiet === p.id}" data-pakiet="${p.id}" ${pakietZaMaly(p.id) ? 'disabled title="Za mały na bota z kreatora"' : ''}>
            <span class="wybor__znacznik">${ikona('check')}</span>
            ${pakietZaMaly(p.id) ? '<span class="wybor__hit wybor__hit--szary">Za mały na kreator</span>' : p.popularny ? '<span class="wybor__hit">Hit</span>' : ''}
            <div class="pakiet__ikona">${ikona(p.ikona)}</div>
            <h3>${esc(p.nazwa)}</h3>
            <p>${esc(p.opis)}</p>
            <ul class="wybor__cechy">${p.cechy
              .slice(0, 4)
              .map((c) => `<li>${ikona('check')}${esc(c)}</li>`)
              .join('')}</ul>
            <div class="wybor__cena">${cenaTxt(p.cena)}${p.cena !== null ? ' <small>jednorazowo</small>' : ' <small>do ustalenia</small>'}</div>
          </button>`,
          )
          .join('')}
      </div>${blad('pakiet')}`;
  if (i === 2)
    return `
      <h2>Dorzuć dodatki</h2>
      <p>Opcjonalnie – możesz kliknąć <b>Dalej</b> bez żadnego dodatku.</p>
      <div class="wybory wybory--3">
        ${dostepneDodatki()
          .map(
            (d) => `
          <button type="button" class="wybor karta ${stan.dodatki.includes(d.id) ? 'zaznaczony' : ''}" role="checkbox" aria-checked="${stan.dodatki.includes(d.id)}" data-dodatek="${d.id}">
            <span class="wybor__znacznik">${ikona('check')}</span>
            <div class="pakiet__ikona">${ikona(d.ikona)}</div>
            <h3>${esc(d.nazwa)}</h3>
            <p>${esc(d.opis)}</p>
            <div class="wybor__cena">+${d.cena} zł${d.okres ? ` <small>/ ${esc(d.okres)}</small>` : ''}</div>
          </button>`,
          )
          .join('')}
      </div>`;
  if (i === 3)
    return `
      <h2>Opowiedz o projekcie</h2>
      <p>Im więcej konkretów, tym szybciej ruszymy. Nie musisz znać technicznych słów – pisz po ludzku.</p>
      ${kartaKreatora()}
      <div class="pola">
        ${pole('nazwa', 'Nazwa projektu / serwera', `<input name="nazwa" maxlength="60" placeholder="np. NitroLand" value="${esc(stan.projekt.nazwa)}" autocomplete="organization">`)}
        ${pole('link', 'Link do serwera albo strony', `<input name="link" maxlength="200" placeholder="discord.gg/… albo https://…" value="${esc(stan.projekt.link)}" inputmode="url">`, { pomoc: 'opcjonalnie' })}
        ${pole('opis', 'Co ma robić projekt?', `<textarea name="opis" maxlength="3000" placeholder="np. Bot do sklepu z Nitro: tickety z formularzem, cennik z menu, legit check z licznikiem, panel klienta, auto-role po zakupie...">${esc(stan.projekt.opis)}</textarea>`, { pomoc: `<span id="licznik">${stan.projekt.opis.length}</span> / 3000`, pelne: true })}
        <div class="pole">
          <span>Kolor akcentu</span>
          <div class="kolory" role="radiogroup" aria-label="Kolor akcentu">
            ${KOLORY.map((c) => `<button type="button" class="${stan.projekt.kolor === c ? 'zaznaczony' : ''}" style="background:${c}" data-kolor="${c}" role="radio" aria-checked="${stan.projekt.kolor === c}" aria-label="Kolor ${c}"></button>`).join('')}
            <label class="kolor-wlasny ${KOLORY.includes(stan.projekt.kolor) ? '' : 'zaznaczony'}" title="Własny kolor">${ikona('plus')}<input type="color" name="kolor" value="${esc(stan.projekt.kolor)}" aria-label="Własny kolor"></label>
          </div>
        </div>
        <div class="pole">
          <span>Język tekstów</span>
          <div class="chipy-wybor" role="radiogroup" aria-label="Język">
            ${JEZYKI.map((j) => `<button type="button" class="${stan.projekt.jezyk === j.id ? 'zaznaczony' : ''}" data-jezyk="${j.id}" role="radio" aria-checked="${stan.projekt.jezyk === j.id}">${j.nazwa}${j.id === 'plen' && dostepneDodatki().some((x) => x.id === 'jezyki') ? ' <small>+10 zł</small>' : ''}</button>`).join('')}
          </div>
        </div>
      </div>`;
  if (i === 4)
    return `
      <h2>Jak się z Tobą złapać?</h2>
      <p>Odezwiemy się na Discordzie – e-mail jest tylko zapasowy.</p>
      <div class="pola">
        ${pole('discord', 'Nick na Discordzie', `<input name="discord" maxlength="40" placeholder="np. kuba.dev" value="${esc(stan.kontakt.discord)}" autocomplete="username" spellcheck="false">`)}
        ${pole('email', 'E-mail', `<input name="email" type="email" maxlength="120" placeholder="ty@poczta.pl" value="${esc(stan.kontakt.email)}" autocomplete="email">`, { pomoc: 'opcjonalnie' })}
        <div class="pole pelne" data-pole="platnosc">
          <span>Metoda płatności</span>
          <div class="chipy-wybor" role="radiogroup" aria-label="Metoda płatności">
            ${dane.platnosci.map((p) => `<button type="button" class="${stan.platnosc === p.id ? 'zaznaczony' : ''}" data-platnosc="${p.id}" role="radio" aria-checked="${stan.platnosc === p.id}">${esc(p.nazwa)}</button>`).join('')}
          </div>
          <span class="pole__blad" role="alert">${ikona('alert')}<b></b></span>
        </div>
        <div class="pole pelne">
          <span>Kod rabatowy <small>opcjonalnie</small></span>
          <div class="kod-rabat">
            <input name="kod" maxlength="24" placeholder="np. START10" value="${esc(stan.kod)}" spellcheck="false" autocomplete="off">
            <button type="button" class="btn btn--ghost" id="sprawdz-kod">${ikona('tag')}Sprawdź</button>
          </div>
          <div class="kod-info ${rabat ? 'ok' : ''}" id="kod-info" aria-live="polite">${rabat ? `${ikona('check')}Kod ${esc(rabat.kod)} działa: -${rabat.procent}%` : ''}</div>
        </div>
      </div>`;
  // krok 5 – przegląd + zgoda
  const p = pakietObj();
  const w = wynik();
  const jez = JEZYKI.find((j) => j.id === stan.projekt.jezyk)?.nazwa;
  const sekcja = (tytul, cel, wiersze) => `
    <div class="przeglad__sekcja">
      <div class="przeglad__gora"><h3>${tytul}</h3><button type="button" class="link-strzalka" data-idz="${cel}">Zmień${ikona('arrow-up-right')}</button></div>
      <div class="dane-lista">${wiersze
        .filter(Boolean)
        .map(([a, b]) => `<div><span>${a}</span><p>${b}</p></div>`)
        .join('')}</div>
    </div>`;
  return `
    <h2>Sprawdź i wyślij</h2>
    <p>Rzuć okiem, czy wszystko się zgadza. Po wysłaniu dostaniesz kod do śledzenia zamówienia.</p>
    <div class="przeglad">
      ${sekcja('Projekt', 1, [
        ['Pakiet', `${esc(k.nazwa)} · ${esc(p.nazwa)}`],
        ['Dodatki', w.dodatki.length ? w.dodatki.map((d) => esc(d.nazwa)).join(', ') : 'Brak'],
        kreatorAktywny() && ['Kreator', `${esc(nazwaBota(kreator))} · ${kreator.moduly.length} modułów · ${kreator.emotki.length} emotek`],
      ])}
      ${sekcja('Szczegóły', 3, [
        ['Nazwa', esc(stan.projekt.nazwa)],
        ['Opis', esc(stan.projekt.opis)],
        ['Kolor', `<i class="probka" style="background:${esc(stan.projekt.kolor)}"></i>${esc(stan.projekt.kolor)}`],
        ['Język', esc(jez)],
        stan.projekt.link && ['Link', esc(stan.projekt.link)],
      ])}
      ${sekcja('Kontakt', 4, [
        ['Discord', esc(stan.kontakt.discord)],
        stan.kontakt.email && ['E-mail', esc(stan.kontakt.email)],
        ['Płatność', esc(dane.platnosci.find((x) => x.id === stan.platnosc)?.nazwa)],
        rabat && ['Kod rabatowy', `${esc(rabat.kod)} (-${rabat.procent}%)`],
      ])}
    </div>
    <label class="zgoda" data-pole="zgoda">
      <input type="checkbox" name="zgoda" ${stan.zgoda ? 'checked' : ''}>
      <span>Akceptuję <a href="regulamin.html" target="_blank" rel="noopener">regulamin</a> FluxCode. Wiem, że płacę dopiero po ustaleniu szczegółów na Discordzie.</span>
    </label>`;
}

// karta „Projekt z kreatora” – w kroku Projekt i w przeglądzie
function kartaKreatora() {
  if (!kreatorAktywny()) {
    return kreator && stan.kategoria === dane.kreator.kategoria
      ? `<div class="kreator-karta kreator-karta--wylaczona">${ikona('wand')}<div><b>Masz bota w kreatorze</b><small>${esc(nazwaBota(kreator))} · ${kreator.moduly.length} modułów</small></div><button type="button" class="btn btn--ghost" data-kreator="podlacz">${ikona('link')}Dołącz do zamówienia</button></div>`
      : '';
  }
  return `<div class="kreator-karta ramka-obrot">
    ${kreator.avatar ? `<img class="avatar-sredni" src="${esc(kreator.avatar)}" alt="">` : `<span class="avatar-sredni avatar-sredni--mono" style="--akcent:${esc(kreator.kolor)}">${esc(nazwaBota(kreator).slice(0, 2).toUpperCase())}</span>`}
    <div><b>Bot z kreatora: ${esc(nazwaBota(kreator))}</b><small>${kreator.moduly.length} modułów · ${kreator.emotki.length} emotek · ${kreator.moduly.includes('cennik') ? `${kreator.produkty.filter((p) => p.nazwa.trim()).length} produktów` : 'bez cennika'}</small></div>
    <div class="kreator-karta__akcje"><a class="btn btn--ghost" href="kreator.html">${ikona('edit')}Edytuj</a><button type="button" class="btn btn--ghost" data-kreator="odlacz" aria-label="Odłącz bota z kreatora">${ikona('x')}</button></div>
  </div>`;
}

// ───────── podsumowanie z boku ─────────
const wynik = () => (kat() && pakietObj() ? wylicz(dane, { kategoria: stan.kategoria, pakiet: stan.pakiet, dodatki: stan.dodatki }, rabat?.procent || 0) : null);
const formatZl = (v) => Math.round(v).toLocaleString('pl-PL');

function rysujPodsumowanie() {
  const el = $('#podsum');
  const w = wynik();
  const k = kat();
  const wiersze = [];
  if (k) wiersze.push(`<div><span>Kategoria</span><b>${esc(k.nazwa)}</b></div>`);
  if (w) {
    wiersze.push(`<div><span>${esc(w.pakiet.nazwa)}</span><b>${cenaTxt(w.pakiet.cena)}</b></div>`);
    w.dodatki.forEach((d) => wiersze.push(`<div><span>${esc(d.nazwa)}</span><b>+${d.cena} zł${d.okres ? `/${esc(d.okres)}` : ''}</b></div>`));
    if (kreatorAktywny()) wiersze.push(`<div><span>${ikona('wand')}Bot z kreatora</span><b>${kreator.moduly.length} modułów</b></div>`);
    if (w.rabat) wiersze.push(`<div><span>Rabat ${esc(rabat.kod)} (-${w.rabatProcent}%)</span><b>-${zl(w.rabat)}</b></div>`);
  }
  if (!el.dataset.gotowe) {
    el.innerHTML = `
      <h3>Podsumowanie <span class="pigulka" id="podsum-krok"></span></h3>
      <div class="podsum__lista" id="podsum-lista"></div>
      <div class="podsum__suma"><span id="podsum-etykieta">Do zapłaty</span><strong><b id="podsum-kwota">0</b> <small>zł</small></strong></div>
      <div class="podsum__mies" id="podsum-mies"></div>
      <div class="podsum__info">
        <span>${ikona('shield')}Płacisz dopiero po ustaleniu szczegółów</span>
        <span>${ikona('chat')}Kontakt i postęp prac na Discordzie</span>
        <span>${ikona('search')}Kod zamówienia do śledzenia statusu</span>
      </div>`;
    el.dataset.gotowe = '1';
  }
  $('#podsum-krok').textContent = `${Math.min(krok + 1, 6)} / 6`;
  $('#podsum-lista').innerHTML = wiersze.length ? wiersze.join('') : '<p class="pusto">Wybierz kategorię i pakiet – cena pojawi się tutaj.</p>';
  const kwota = $('#podsum-kwota');
  const suma = $('.podsum__suma strong');
  if (w?.doUstalenia) {
    $('#podsum-etykieta').textContent = w.suma ? 'Wycena +' : 'Cena';
    suma.classList.toggle('wycena', !w.suma);
    if (w.suma) licz(kwota, w.doZaplaty, { czas: 700, format: formatZl });
    else {
      kwota.dataset.wartosc = 0;
      kwota.textContent = 'Wycena';
    }
  } else {
    $('#podsum-etykieta').textContent = 'Do zapłaty';
    suma.classList.remove('wycena');
    licz(kwota, w ? w.doZaplaty : 0, { czas: 700, format: formatZl });
  }
  $('#podsum-mies').textContent = w?.miesiecznie ? `+ ${w.miesiecznie} zł / mies. za hosting` : '';
}

// ───────── kroki ─────────
function rysujPostep() {
  const maks = pierwszyNiegotowy() === -1 ? 5 : pierwszyNiegotowy();
  $('#postep').innerHTML = KROKI.map((k, i) => `<button type="button" data-idz="${i}" class="${i < krok ? 'zrobiony' : ''} ${i === krok ? 'aktywny' : ''}" ${i > maks && i > krok ? 'disabled' : ''} aria-current="${i === krok ? 'step' : 'false'}"><i></i><span>${String(i + 1).padStart(2, '0')} ${k.nazwa}</span></button>`).join('');
}

function idz(i, { wstecz = false, przewin = true } = {}) {
  krok = Math.max(0, Math.min(5, i));
  const maks = pierwszyNiegotowy();
  if (maks !== -1 && krok > maks) krok = maks; // nie da się przeskoczyć niewypełnionego kroku
  const box = $('#kroki');
  box.innerHTML = `<section class="krok-konf aktywny ${wstecz ? 'wstecz' : ''}" aria-label="${KROKI[krok].nazwa}">${htmlKroku(krok)}</section>`;
  karty(box);
  $('#wstecz').style.visibility = krok === 0 ? 'hidden' : 'visible';
  const dalej = $('#dalej');
  dalej.innerHTML = krok === 5 ? `${ikona('send')}Wyślij zamówienie` : `Dalej${ikona('arrow', 'ico--strzalka')}`;
  rysujPostep();
  rysujPodsumowanie();
  if (przewin) {
    const gora = $('#konf').getBoundingClientRect().top + scrollY - 110;
    if (scrollY > gora) scrollTo({ top: gora, behavior: ruchOk ? 'smooth' : 'auto' });
  }
}

function pokazBledy(bledy) {
  $$('[data-pole]', $('#kroki')).forEach((p) => {
    const b = bledy[p.dataset.pole];
    p.classList.toggle('blad', !!b);
    const t = $('.pole__blad b', p);
    if (t) t.textContent = b || '';
  });
  const pierwszy = Object.keys(bledy)[0];
  if (pierwszy) {
    const el = $(`[data-pole="${pierwszy}"]`, $('#kroki'));
    $('input, textarea', el)?.focus({ preventScroll: true });
    el?.scrollIntoView({ block: 'center', behavior: ruchOk ? 'smooth' : 'auto' });
  }
  return !pierwszy;
}

// ───────── zdarzenia ─────────
const form = $('#formularz');
form.addEventListener('click', (e) => {
  const kr = e.target.closest('[data-kreator]');
  if (kr) {
    stan.zKreatora = kr.dataset.kreator === 'podlacz';
    if (stan.zKreatora && pakietZaMaly(stan.pakiet)) stan.pakiet = pakietMin(dane, kreator);
    tost(stan.zKreatora ? 'Bot z kreatora dołączony do zamówienia!' : 'Odłączone – kreator czeka na Ciebie w szkicu.', stan.zKreatora ? 'wand' : 'check');
    zapisz();
    rysujPodsumowanie();
    return idz(krok, { przewin: false });
  }
  const b = e.target.closest('button[data-kategoria], button[data-pakiet], button[data-dodatek], button[data-kolor], button[data-jezyk], button[data-platnosc], button[data-idz]');
  if (!b) return;
  const d = b.dataset;
  if (d.idz !== undefined) return idz(Number(d.idz), { wstecz: Number(d.idz) < krok });
  if (d.kategoria) {
    if (stan.kategoria !== d.kategoria) {
      stan.kategoria = d.kategoria;
      stan.pakiet = '';
      stan.dodatki = stan.dodatki.filter((id) => dostepneDodatki().some((x) => x.id === id));
    }
    zapisz();
    zaznacz(b);
    rysujPodsumowanie();
    return setTimeout(() => idz(1), ruchOk ? 260 : 0);
  }
  if (d.pakiet) {
    if (pakietZaMaly(d.pakiet)) return tost('Ten pakiet nie mieści modułów z Twojego kreatora 😉', 'alert');
    stan.pakiet = d.pakiet;
    zapisz();
    zaznacz(b);
    rysujPodsumowanie();
    return setTimeout(() => idz(2), ruchOk ? 260 : 0);
  }
  if (d.dodatek) {
    const on = !stan.dodatki.includes(d.dodatek);
    stan.dodatki = on ? [...stan.dodatki, d.dodatek] : stan.dodatki.filter((x) => x !== d.dodatek);
    if (d.dodatek === 'jezyki') stan.projekt.jezyk = on ? 'plen' : stan.projekt.jezyk === 'plen' ? 'pl' : stan.projekt.jezyk;
    b.classList.toggle('zaznaczony', on);
    b.setAttribute('aria-checked', String(on));
  }
  if (d.kolor) {
    stan.projekt.kolor = d.kolor;
    zaznacz(b);
    $('.kolor-wlasny')?.classList.remove('zaznaczony');
  }
  if (d.jezyk) {
    stan.projekt.jezyk = d.jezyk;
    const maJezyki = stan.dodatki.includes('jezyki');
    if (d.jezyk === 'plen' && !maJezyki && dostepneDodatki().some((x) => x.id === 'jezyki')) {
      stan.dodatki.push('jezyki');
      tost('Dorzuciliśmy dodatek „Wersja PL + EN”', 'translate');
    }
    if (d.jezyk !== 'plen' && maJezyki) stan.dodatki = stan.dodatki.filter((x) => x !== 'jezyki');
    zaznacz(b);
  }
  if (d.platnosc) {
    stan.platnosc = d.platnosc;
    zaznacz(b);
    pokazBledy({});
  }
  zapisz();
  rysujPodsumowanie();
});

function zaznacz(b) {
  $$('.zaznaczony', b.parentElement).forEach((x) => {
    x.classList.remove('zaznaczony');
    x.setAttribute('aria-checked', 'false');
  });
  b.classList.add('zaznaczony');
  b.setAttribute('aria-checked', 'true');
}

form.addEventListener('input', (e) => {
  const t = e.target;
  if (['nazwa', 'opis', 'link'].includes(t.name)) stan.projekt[t.name] = t.value;
  if (t.name === 'kolor') {
    stan.projekt.kolor = t.value;
    $$('.kolory button').forEach((x) => x.classList.remove('zaznaczony'));
    t.parentElement.classList.add('zaznaczony');
  }
  if (['discord', 'email'].includes(t.name)) stan.kontakt[t.name] = t.value;
  if (t.name === 'kod') {
    stan.kod = t.value.toUpperCase().replace(/[^A-Z0-9-]/g, '');
    if (t.value !== stan.kod) t.value = stan.kod;
    if (rabat && rabat.kod !== stan.kod) {
      rabat = null;
      $('#kod-info').className = 'kod-info';
      $('#kod-info').innerHTML = '';
      rysujPodsumowanie();
    }
  }
  if (t.name === 'zgoda') stan.zgoda = t.checked;
  if (t.name === 'opis') $('#licznik').textContent = t.value.length;
  t.closest('.pole, .zgoda')?.classList.remove('blad');
  zapisz();
});
form.addEventListener('change', (e) => {
  if (e.target.name === 'zgoda') {
    stan.zgoda = e.target.checked;
    e.target.closest('.zgoda').classList.remove('blad');
  }
});

// sprawdzanie kodu rabatowego
form.addEventListener('click', async (e) => {
  if (!e.target.closest('#sprawdz-kod')) return;
  const info = $('#kod-info');
  const btn = $('#sprawdz-kod');
  if (!/^[A-Z0-9-]{3,24}$/.test(stan.kod)) {
    info.className = 'kod-info';
    info.innerHTML = `${ikona('alert')}Wpisz kod (3–24 znaki).`;
    return;
  }
  btn.classList.add('laduje');
  try {
    const r = await api(`kod/${encodeURIComponent(stan.kod)}`);
    rabat = { kod: r.kod, procent: r.procent };
    info.className = 'kod-info ok';
    info.innerHTML = `${ikona('check')}Kod ${esc(r.kod)} działa: -${r.procent}%`;
    rysujPodsumowanie();
  } catch (err) {
    rabat = null;
    info.className = 'kod-info';
    info.innerHTML = err.offline ? `${ikona('info')}Nie możemy teraz sprawdzić kodu – dopisz go, uwzględnimy go ręcznie.` : `${ikona('x')}${esc(err.message)}`;
    rysujPodsumowanie();
  } finally {
    btn.classList.remove('laduje');
  }
});
form.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.name === 'kod') {
    e.preventDefault();
    $('#sprawdz-kod').click();
  }
});

$('#wstecz').addEventListener('click', () => idz(krok - 1, { wstecz: true }));
$('#postep').addEventListener('click', (e) => {
  const b = e.target.closest('button[data-idz]');
  if (b && !b.disabled) idz(Number(b.dataset.idz), { wstecz: Number(b.dataset.idz) < krok });
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!pokazBledy(bledyKroku(krok))) return;
  if (krok < 5) return idz(krok + 1);
  const brak = pierwszyNiegotowy();
  if (brak !== -1) {
    idz(brak);
    return pokazBledy(bledyKroku(brak));
  }
  wyslij();
});

// ───────── wysyłka ─────────
function tekstZamowienia() {
  const w = wynik();
  return [
    `Zamówienie FluxCode`,
    `Pakiet: ${w.kat.nazwa} · ${w.pakiet.nazwa} (${cenaTxt(w.pakiet.cena)})`,
    `Dodatki: ${w.dodatki.length ? w.dodatki.map((d) => `${d.nazwa} (+${d.cena} zł${d.okres ? `/${d.okres}` : ''})`).join(', ') : 'brak'}`,
    `Do zapłaty: ${w.doUstalenia ? `wycena${w.suma ? ` + ${zl(w.suma)}` : ''}` : zl(w.doZaplaty)}${w.miesiecznie ? ` + ${w.miesiecznie} zł/mies.` : ''}`,
    stan.kod ? `Kod rabatowy: ${stan.kod}` : '',
    `Projekt: ${stan.projekt.nazwa}`,
    stan.projekt.link ? `Link: ${stan.projekt.link}` : '',
    `Kolor: ${stan.projekt.kolor} · Język: ${JEZYKI.find((j) => j.id === stan.projekt.jezyk)?.nazwa}`,
    `Płatność: ${dane.platnosci.find((p) => p.id === stan.platnosc)?.nazwa}`,
    `Discord: ${stan.kontakt.discord}`,
    kreatorAktywny() ? `Kreator: ${nazwaBota(kreator)} – moduły: ${kreator.moduly.join(', ')}; emotki: ${kreator.emotki.length} (wyślemy je osobno)` : '',
    '',
    stan.projekt.opis,
  ]
    .filter((l, i, a) => l !== '' || a[i - 1] !== '')
    .join('\n');
}

async function wyslij() {
  if (wysylam) return;
  wysylam = true;
  const btn = $('#dalej');
  btn.classList.add('laduje');
  btn.innerHTML = `${ikona('refresh')}Wysyłam...`;
  try {
    const r = await api('zamowienia', {
      metoda: 'POST',
      dane: {
        kategoria: stan.kategoria,
        pakiet: stan.pakiet,
        dodatki: stan.dodatki,
        projekt: stan.projekt,
        kontakt: stan.kontakt,
        platnosc: stan.platnosc,
        kod: rabat ? rabat.kod : stan.kod,
        zgoda: stan.zgoda,
        website: form.website.value,
        kreator: kreatorAktywny() ? doWyslania(dane, kreator) : undefined,
      },
    });
    const moje = pamiec.get(MOJE, []);
    pamiec.set(MOJE, [r.kod, ...(Array.isArray(moje) ? moje.filter((k) => k !== r.kod) : [])].slice(0, 6));
    pamiec.del(SZKIC);
    if (kreatorAktywny()) usunKreator();
    sukces(r);
  } catch (err) {
    if (err.offline || err.status === 503 || err.status === 404) return offline(err);
    tost(err.message, 'alert');
    btn.classList.remove('laduje');
    btn.innerHTML = `${ikona('send')}Wyślij zamówienie`;
  } finally {
    wysylam = false;
  }
}

function pokazEkran(html) {
  $('#konf').hidden = true;
  $('#gora').hidden = true;
  const s = $('#sukces');
  s.innerHTML = html;
  s.hidden = false;
  scrollTo({ top: 0, behavior: 'auto' });
}

function sukces(r) {
  const c = r.ceny || {};
  pokazEkran(`
    <div class="sukces">
      <div class="sukces__znak">${ikona('check')}</div>
      <span class="etykieta">Zamówienie przyjęte</span>
      <h2>Lecimy z tym!</h2>
      <p>Zapisz swój kod – po nim sprawdzisz status. Odezwiemy się na Discordzie do <b>${esc(stan.kontakt.discord)}</b>, żeby dogadać szczegóły.</p>
      <div class="kod-zam"><span>${esc(r.kod)}</span><button type="button" data-kopiuj="${esc(r.kod)}" aria-label="Kopiuj kod">${ikona('copy')}</button></div>
      ${c.doZaplaty !== undefined ? `<p>Do zapłaty: <b>${c.doUstalenia ? `wycena${c.suma ? ` + ${zl(c.suma)}` : ''}` : zl(c.doZaplaty)}</b>${c.miesiecznie ? ` + ${c.miesiecznie} zł / mies.` : ''}</p>` : ''}
      <div class="sukces__akcje">
        <a class="btn btn--bialy btn--duzy" href="status.html?kod=${encodeURIComponent(r.kod)}">${ikona('search')}Śledź zamówienie</a>
        <a class="btn btn--ghost btn--duzy" href="${esc(dane.discord)}" target="_blank" rel="noopener">${ikona('chat')}Wbijaj na Discorda</a>
      </div>
    </div>`);
}

function offline(err) {
  const tekst = tekstZamowienia();
  pokazEkran(`
    <div class="sukces">
      <div class="sukces__znak sukces__znak--info">${ikona('chat')}</div>
      <span class="etykieta">Plan B</span>
      <h2>Wyślij nam to na Discordzie</h2>
      <p>${esc(err.status === 503 ? err.message : 'Serwer zamówień chwilowo nie odpowiada.')} Nic straconego – skopiuj podsumowanie i wrzuć je na ticket, ogarniemy resztę.</p>
      <pre class="kopiuj-tekst">${esc(tekst)}</pre>
      <div class="sukces__akcje">
        <button type="button" class="btn btn--bialy btn--duzy" data-kopiuj-tekst>${ikona('copy')}Kopiuj podsumowanie</button>
        <a class="btn btn--ghost btn--duzy" href="${esc(dane.discord)}" target="_blank" rel="noopener">${ikona('chat')}Otwórz Discorda</a>
      </div>
      <button type="button" class="link-strzalka" data-wroc>Wróć do formularza${ikona('arrow-left')}</button>
    </div>`);
  $('[data-kopiuj-tekst]').addEventListener('click', () => kopiuj(tekst));
  $('[data-wroc]').addEventListener('click', () => {
    $('#sukces').hidden = true;
    $('#konf').hidden = false;
    $('#gora').hidden = false;
    idz(5, { przewin: false });
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-kopiuj]');
  if (b) kopiuj(b.dataset.kopiuj);
});

// start: wracamy tam, gdzie klient skończył (ale nie dalej niż pierwszy niegotowy krok)
if (krok === 0 && kat()) krok = pakietObj() ? 2 : 1;
idz(krok, { przewin: false });
