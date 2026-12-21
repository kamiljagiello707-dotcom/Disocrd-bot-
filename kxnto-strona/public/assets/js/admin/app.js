// kxnto™ panel – logowanie, układ (menu boczne), router (#/sekcja/...), pulpit, admini, dziennik, konto
import { $, $$, esc, ikona, logoSvg, plikUrl, api, toast, kopiuj, zaslepka } from '../core.js';
import { A, ma, owner, zap, naglowek, ladowanie, pusto, bladWidoku, okno, potwierdz, temu, data, godzina, liczbaPL, rozmiar, inicjalyZ, generujHaslo, odbij, przyciskLaduje, odm } from './narzedzia.js';
import { widokProjekty } from './projekty.js';
import { widokKategorie, widokOpinie, widokWiadomosci } from './zbiory.js';
import { widokTresci } from './tresci.js';

const panel = $('#panel');
if (matchMedia('(hover: none), (pointer: coarse)').matches) document.documentElement.classList.add('dotyk');

// upuszczony plik poza strefą nie może otworzyć się w karcie (i wyrzucić z panelu)
for (const ev of ['dragover', 'drop']) addEventListener(ev, (e) => e.dataTransfer?.types?.includes('Files') && e.preventDefault());
addEventListener('beforeunload', (e) => {
  if (A.brudny) {
    e.preventDefault();
    e.returnValue = '';
  }
});

const logoPanel = () => `<a class="logo" href="#/pulpit" aria-label="kxnto – pulpit">${logoSvg()}<span>k<b>x</b>nto</span><sup>™</sup></a>`;

// ───────── logowanie ─────────
function ekranLogowania(info = '') {
  A.ja = null;
  A.brudny = false;
  sprzatnij();
  document.title = 'Logowanie – kxnto™';
  panel.innerHTML = `<div class="a-login"><form novalidate>
    <div class="logo-duze">${logoSvg()}<span>k<b class="grad-tekst">x</b>nto<sup style="font-size:.5em;color:var(--ciemny)">™</sup></span></div>
    <div><h1>Panel <em>ownera</em>.</h1></div>
    <p>Wejście tylko dla ownera i adminów. Projekty, kategorie, opinie i treści strony – wszystko w jednym miejscu.</p>
    ${info ? `<div class="a-notka info">${ikona('lock')}<span>${esc(info)}</span></div>` : ''}
    <div class="pole"><label for="l-login">Login</label><input class="wejscie" id="l-login" name="login" autocomplete="username" autocapitalize="off" spellcheck="false" required></div>
    <div class="pole"><label for="l-haslo">Hasło</label><div class="haslo-pole"><input class="wejscie" id="l-haslo" name="haslo" type="password" autocomplete="current-password" required><button type="button" class="ikbtn" data-pokaz aria-label="Pokaż hasło" title="Pokaż hasło">${ikona('eye')}</button></div></div>
    <p class="a-blad" role="alert"></p>
    <button class="btn" type="submit">Zaloguj się ${ikona('arrow')}</button>
    <a href="/" class="link-strz" style="justify-self:center;font-size:.86rem;color:var(--szary)">${ikona('arrow-l')}<span>Wróć na stronę</span></a>
  </form></div>`;
  const f = $('form', panel);
  const blad = $('.a-blad', f);
  $('[data-pokaz]', f).addEventListener('click', (e) => {
    const h = $('#l-haslo');
    const pokaz = h.type === 'password';
    h.type = pokaz ? 'text' : 'password';
    e.currentTarget.innerHTML = ikona(pokaz ? 'eye-off' : 'eye');
    e.currentTarget.setAttribute('aria-label', pokaz ? 'Ukryj hasło' : 'Pokaż hasło');
  });
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const login = f.login.value.trim();
    const haslo = f.haslo.value;
    if (!login || !haslo) {
      blad.textContent = 'Wpisz login i hasło.';
      (login ? f.haslo : f.login).focus();
      return;
    }
    const btn = $('button[type=submit]', f);
    przyciskLaduje(btn, true);
    blad.textContent = '';
    try {
      await api('admin/login', { metoda: 'POST', dane: { login, haslo } });
      await uruchom();
    } catch (err) {
      blad.textContent = err.message;
      f.haslo.select();
      przyciskLaduje(btn, false);
    }
  });
  setTimeout(() => f.login.focus(), 60);
}

A.naWygasniecie = () => {
  if (!A.ja) return;
  ekranLogowania('Sesja wygasła albo zmieniły się Twoje uprawnienia – zaloguj się jeszcze raz.');
};

// ───────── układ i nawigacja ─────────
const SEKCJE = [
  { id: 'pulpit', nazwa: 'Pulpit', ikona: 'home', grupa: 'Ogólne', widok: widokPulpit },
  { id: 'projekty', nazwa: 'Projekty', ikona: 'grid', grupa: 'Portfolio', upr: 'portfolio', widok: widokProjekty },
  { id: 'kategorie', nazwa: 'Kategorie', ikona: 'folder', grupa: 'Portfolio', upr: 'kategorie', widok: widokKategorie },
  { id: 'opinie', nazwa: 'Opinie', ikona: 'quote', grupa: 'Portfolio', upr: 'opinie', widok: widokOpinie },
  { id: 'wiadomosci', nazwa: 'Wiadomości', ikona: 'inbox', grupa: 'Klienci', upr: 'wiadomosci', widok: widokWiadomosci },
  { id: 'tresci', nazwa: 'Treści strony', ikona: 'sliders', grupa: 'Strona', upr: 'tresci', widok: widokTresci },
  { id: 'admini', nazwa: 'Admini', ikona: 'users', grupa: 'Owner', tylkoOwner: true, widok: widokAdmini },
  { id: 'dziennik', nazwa: 'Dziennik zmian', ikona: 'history', grupa: 'Owner', tylkoOwner: true, widok: widokDziennik },
  { id: 'konto', nazwa: 'Moje konto', ikona: 'user', ukryta: true, widok: widokKonto },
];
const dostepna = (s) => (s.tylkoOwner ? owner() : !s.upr || ma(s.upr));

function uklad() {
  const grupy = [];
  for (const s of SEKCJE.filter((x) => !x.ukryta && dostepna(x))) {
    if (!grupy.length || grupy.at(-1).nazwa !== s.grupa) grupy.push({ nazwa: s.grupa, el: [] });
    grupy.at(-1).el.push(s);
  }
  const nav = grupy
    .map(
      (g) =>
        `<div class="grupa">${esc(g.nazwa)}</div><nav class="a-nav">${g.el.map((s) => `<a href="#/${s.id}" data-sekcja="${s.id}">${ikona(s.ikona)}<span>${s.nazwa}</span>${s.id === 'wiadomosci' ? '<span class="plakietka" data-plakietka hidden></span>' : ''}</a>`).join('')}${
          g.nazwa === 'Strona' || (g === grupy.at(-1) && !grupy.some((x) => x.nazwa === 'Strona')) ? `<a href="/" target="_blank" rel="noopener">${ikona('arrow-ur')}<span>Zobacz stronę</span></a>` : ''
        }</nav>`,
    )
    .join('');
  panel.innerHTML = `<div class="a-app">
    <aside class="a-bok" id="a-bok" aria-label="Menu panelu">${logoPanel()}${nav}
      <div class="a-ja"><a class="av" href="#/konto" title="Moje konto">${esc(inicjalyZ(A.ja.nazwa || A.ja.login))}</a><div><b>${esc(A.ja.nazwa || A.ja.login)}</b><small>${A.ja.rola === 'owner' ? 'Owner' : 'Admin'}</small></div><button type="button" class="ikbtn" data-wyloguj title="Wyloguj się" aria-label="Wyloguj się">${ikona('logout')}</button></div>
    </aside>
    <div class="a-zaslona" data-menu-zamknij></div>
    <div class="a-prawo">
      <header class="a-gora-mob">${logoPanel()}<button type="button" class="ikbtn" data-menu aria-label="Otwórz menu" aria-controls="a-bok" aria-expanded="false">${ikona('menu')}</button></header>
      ${A.ja.baza ? '' : `<div class="a-glowna" style="padding-bottom:0"><div class="a-notka">${ikona('alert')}<span><b>Brak połączenia z bazą danych.</b> Sprawdź <code>MONGODB_URI</code> w pliku .env i czy MongoDB działa – bez bazy panel nie zapisze zmian.</span></div></div>`}
      <main class="a-glowna" id="a-glowna" tabindex="-1"></main>
    </div>
  </div>`;
  const app = $('.a-app', panel);
  const menu = (otworz) => {
    app.classList.toggle('menu', otworz);
    $('[data-menu]', app).setAttribute('aria-expanded', String(otworz));
  };
  app.addEventListener('click', async (e) => {
    if (e.target.closest('[data-menu]')) return menu(!app.classList.contains('menu'));
    if (e.target.closest('[data-menu-zamknij]') || e.target.closest('.a-nav a')) menu(false);
    if (e.target.closest('[data-wyloguj]')) {
      if (A.brudny && !(await potwierdz('Masz niezapisane zmiany. Wylogować bez zapisywania?', { tak: 'Wyloguj', tytul: 'Niezapisane zmiany' }))) return;
      try {
        await api('admin/wyloguj', { metoda: 'POST' });
      } catch {}
      A.brudny = false;
      history.replaceState(null, '', '#/');
      ekranLogowania();
      toast('Wylogowano. Do zobaczenia! 👋');
    }
  });
  addEventListener('keydown', (e) => e.key === 'Escape' && app.classList.contains('menu') && menu(false));
  addEventListener('hashchange', () => app.classList.contains('menu') && menu(false));
}

// ───────── router ─────────
let sprzatanie = null;
let obecnyHash = location.hash;
function sprzatnij() {
  try {
    sprzatanie?.();
  } catch {}
  sprzatanie = null;
}
A.ustawHash = (h) => {
  history.replaceState(null, '', h);
  obecnyHash = location.hash;
  podswietl();
};
A.sprzatanie = (fn) => (sprzatanie = fn);

const trasa = () => {
  const [s = 'pulpit', ...cz] = location.hash
    .replace(/^#\/?/, '')
    .split('/')
    .filter(Boolean)
    .map((x) => {
      try {
        return decodeURIComponent(x);
      } catch {
        return '';
      }
    });
  return { s, cz };
};
function podswietl() {
  const { s } = trasa();
  $$('.a-nav a[data-sekcja]').forEach((a) => {
    const on = a.dataset.sekcja === s;
    a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

async function pokaz() {
  if (!A.ja) return;
  const { s, cz } = trasa();
  const sekcja = SEKCJE.find((x) => x.id === s && dostepna(x)) || SEKCJE[0];
  if (sekcja.id !== s) {
    history.replaceState(null, '', `#/${sekcja.id}`);
    obecnyHash = location.hash;
  }
  sprzatnij();
  A.brudny = false;
  podswietl();
  document.title = `${sekcja.nazwa} – panel kxnto™`;
  const gl = $('#a-glowna');
  gl.innerHTML = '';
  const widok = document.createElement('div');
  widok.className = 'a-widok';
  gl.append(widok);
  scrollTo(0, 0);
  try {
    await sekcja.widok(widok, cz);
  } catch (e) {
    if (e.status === 401 || !widok.isConnected) return;
    widok.innerHTML = bladWidoku(e);
    $('[data-ponow]', widok)?.addEventListener('click', pokaz);
  }
}

addEventListener('hashchange', async () => {
  if (!A.ja) return;
  if (A.brudny) {
    const cel = location.hash;
    history.replaceState(null, '', obecnyHash);
    if (!(await potwierdz('Masz niezapisane zmiany. Wyjść bez zapisywania?', { tak: 'Wyjdź bez zapisu', tytul: 'Niezapisane zmiany' }))) return;
    A.brudny = false;
    history.replaceState(null, '', cel);
  }
  obecnyHash = location.hash;
  pokaz();
});

// plakietka nowych wiadomości (co 90 s, tylko gdy karta jest widoczna)
let timerPlakietki = null;
export async function odswiezPlakietke(ile) {
  const el = $('[data-plakietka]');
  if (!el) return;
  try {
    if (ile === undefined) ile = (await zap('admin/wiadomosci?status=nowa')).ile?.nowa || 0;
    el.textContent = ile > 99 ? '99+' : String(ile);
    el.hidden = !ile;
  } catch {}
}
A.odswiezPlakietke = odswiezPlakietke;

async function uruchom() {
  try {
    const ja = await api('admin/ja');
    if (ja.zalogowany === false) return ekranLogowania();
    A.ja = ja;
  } catch (e) {
    if (e.status === 401) return ekranLogowania();
    panel.innerHTML = `<div class="a-login"><div class="a-karta" style="position:relative;z-index:1;max-width:440px">${pusto('x', 'Panel chwilowo nie odpowiada', esc(e.message), `<button class="btn btn-maly" type="button" data-ponow>${ikona('refresh')}Spróbuj ponownie</button>`)}</div></div>`;
    $('[data-ponow]', panel).addEventListener('click', uruchom);
    return;
  }
  A.kategorie = null;
  uklad();
  obecnyHash = location.hash;
  await pokaz();
  if (ma('wiadomosci') && A.ja.baza) {
    odswiezPlakietke();
    clearInterval(timerPlakietki);
    timerPlakietki = setInterval(() => document.visibilityState === 'visible' && A.ja && odswiezPlakietke(), 90_000);
  }
}

// ───────── pulpit ─────────
async function widokPulpit(w) {
  const powitanie = (() => {
    const h = new Date().getHours();
    return h < 5 ? 'Nocna zmiana' : h < 12 ? 'Dzień dobry' : h < 18 ? 'Cześć' : 'Dobry wieczór';
  })();
  w.innerHTML = naglowek({
    tytul: `${powitanie}, <em>${esc(A.ja.nazwa || A.ja.login)}</em>.`,
    opis: 'Szybki rzut oka na portfolio: co się ogląda, co czeka na odpowiedź i co dodałeś ostatnio.',
    akcje: `${ma('portfolio') ? `<a class="btn btn-maly btn-akc" href="#/projekty/nowy">${ikona('plus')}Dodaj projekt</a>` : ''}<a class="btn btn-maly btn-ghost" href="/" target="_blank" rel="noopener">${ikona('arrow-ur')}Zobacz stronę</a>`,
  }) + ladowanie(3);
  const d = await zap('admin/pulpit');
  const stat = (ik, etyk, wart, pod = '', href = '', akc = false) =>
    `<${href ? `a href="${href}"` : 'div'} class="a-stat${akc ? ' akc' : ''}">${ikona(ik)}<small>${etyk}</small><b>${wart}</b><span>${pod}</span></${href ? 'a' : 'div'}>`;
  const maxTop = Math.max(1, ...d.top.map((p) => p.wyswietlenia));
  const maxKat = Math.max(1, ...d.kategorie.map((k) => k.ile));
  const miejsce = Object.values(d.miejsce || {}).reduce((a, x) => a + x.bajty, 0);
  const pliki = Object.values(d.miejsce || {}).reduce((a, x) => a + x.ile, 0);
  w.innerHTML = `${$('.a-naglowek', w).outerHTML}
    ${d.ostrzezenia.length ? `<div class="a-notki">${d.ostrzezenia.map((o) => `<div class="a-notka">${ikona('alert')}<span>${esc(o)}</span></div>`).join('')}</div>` : ''}
    <div class="a-staty">
      ${stat('grid', 'Projekty', liczbaPL(d.projekty.razem), `${d.projekty.widoczne} ${odm(d.projekty.widoczne, 'widoczny', 'widoczne', 'widocznych')} · ${d.projekty.ukryte} ${odm(d.projekty.ukryte, 'ukryty', 'ukryte', 'ukrytych')}`, ma('portfolio') ? '#/projekty' : '', true)}
      ${stat('eye', 'Wyświetlenia projektów', liczbaPL(d.wyswietlenia), 'łącznie, od początku')}
      ${stat('cube', 'Modele 3D', d.projekty.z3d, `${d.projekty.wyroznione} ${odm(d.projekty.wyroznione, 'wyróżniony projekt', 'wyróżnione projekty', 'wyróżnionych projektów')}`)}
      ${stat('star', 'Opinie', d.opinie.ile, d.opinie.srednia ? `średnio ${String(d.opinie.srednia).replace('.', ',')} / 5` : 'brak ocen', ma('opinie') ? '#/opinie' : '')}
      ${d.wiadomosci ? stat('inbox', 'Nowe wiadomości', d.wiadomosci.nowe, `${d.wiadomosci.razem} w skrzynce`, '#/wiadomosci', d.wiadomosci.nowe > 0) : ''}
      ${stat('server', 'Pliki w bazie', rozmiar(miejsce), `${pliki} ${odm(pliki, 'plik', 'pliki', 'plików')}`)}
    </div>
    <div class="a-siatka dwie">
      <section class="a-karta"><header><div><h2>Najczęściej oglądane</h2><p>Licznik wejść na stronę projektu.</p></div></header>
        ${d.top.length && d.top.some((p) => p.wyswietlenia) ? `<div class="a-paski">${d.top.map((p) => `<div class="a-pasek"><a class="nazwa" href="${ma('portfolio') ? `#/projekty/${p.id}` : `/projekt/${p.slug}`}">${esc(p.tytul)}${p.widoczny ? '' : ' <span class="znacznik szary">ukryty</span>'}</a><span class="ile">${liczbaPL(p.wyswietlenia)}</span><div class="tlo"><i style="--w:${Math.max(2, (p.wyswietlenia / maxTop) * 100)}%"></i></div></div>`).join('')}</div>` : pusto('eye', 'Jeszcze nikt nie oglądał', 'Gdy ktoś otworzy projekt na stronie, zobaczysz to tutaj.')}
      </section>
      <section class="a-karta"><header><div><h2>Projekty w kategoriach</h2><p>${d.kategorie.length} ${odm(d.kategorie.length, 'kategoria', 'kategorie', 'kategorii')}</p></div>${ma('kategorie') ? `<a class="btn btn-maly btn-ghost" href="#/kategorie">Zarządzaj</a>` : ''}</header>
        <div class="a-paski">${d.kategorie.map((k) => `<div class="a-pasek"><span class="nazwa">${ikona(k.ikona || 'layers')}${esc(k.nazwa)}</span><span class="ile">${k.ile}</span><div class="tlo"><i style="--w:${k.ile ? Math.max(2, (k.ile / maxKat) * 100) : 0}%"></i></div></div>`).join('')}</div>
      </section>
      ${
        d.wiadomosci
          ? `<section class="a-karta"><header><div><h2>Ostatnie wiadomości</h2><p>Z formularza kontaktowego.</p></div><a class="btn btn-maly btn-ghost" href="#/wiadomosci">Skrzynka</a></header>
        ${d.wiadomosci.ostatnie.length ? `<div class="a-lista">${d.wiadomosci.ostatnie.map((m) => `<a class="w-el" href="#/wiadomosci/${m.id}"><div class="g">${m.status === 'nowa' ? '<i class="kropka"></i>' : ''}<b>${esc(m.imie)}</b><time>${temu(m.utworzono)}</time></div><div class="u">${esc(m.usluga || 'Inne')}${m.budzet ? ` · ${esc(m.budzet)}` : ''}</div><p>${esc(m.tresc)}</p></a>`).join('')}</div>` : pusto('inbox', 'Skrzynka pusta', 'Nowe zapytania z formularza pojawią się tutaj (i na Discordzie, jeśli ustawisz webhook).')}
      </section>`
          : ''
      }
      <section class="a-karta"><header><div><h2>Ostatnio dodane</h2><p>Najnowsze projekty w portfolio.</p></div></header>
        ${d.ostatnieProjekty.length ? `<div class="a-lista">${d.ostatnieProjekty.map((p) => `<div class="a-wiersz${p.widoczny ? '' : ' ukryty'}" style="grid-template-columns:72px minmax(0,1fr)"><a class="miniatura" href="${ma('portfolio') ? `#/projekty/${p.id}` : `/projekt/${p.slug}`}" tabindex="-1">${p.okladka ? `<img src="${plikUrl(p.okladka)}" alt="" loading="lazy">` : zaslepka('layers')}</a><div class="tytul-w"><a class="t" href="${ma('portfolio') ? `#/projekty/${p.id}` : `/projekt/${p.slug}`}">${esc(p.tytul)}</a><div class="meta-w"><span>${temu(p.utworzono)}</span>${p.autor ? `<span>${ikona('user')}${esc(p.autor)}</span>` : ''}</div></div></div>`).join('')}</div>` : pusto('grid', 'Portfolio czeka na pierwszy projekt', 'Dodaj projekt z okładką, galerią i modelem 3D – pojawi się na stronie od razu.', ma('portfolio') ? `<a class="btn btn-maly btn-akc" href="#/projekty/nowy">${ikona('plus')}Dodaj projekt</a>` : '')}
      </section>
    </div>`;
}

// ───────── admini (tylko owner) ─────────
async function widokAdmini(w) {
  w.innerHTML = naglowek({ okr: ['Owner'], tytul: 'Admini', opis: 'Dodawaj konta adminów i decyduj, co każdy może robić. Zmiana uprawnień albo hasła wylogowuje tę osobę.', akcje: `<button class="btn btn-maly btn-akc" type="button" data-dodaj>${ikona('plus')}Dodaj admina</button>` }) + ladowanie(2);
  let { lista, uprawnienia } = await zap('admin/admini');
  const rysuj = () => {
    const kont = $('[data-admini]', w);
    kont.innerHTML = lista.length
      ? lista
          .map(
            (a) => `<section class="a-karta ad-karta${a.aktywny ? '' : ' wylaczony'}" data-id="${a.id}">
      <div class="g"><span class="av">${esc(inicjalyZ(a.nazwa || a.login))}</span><div><b>${esc(a.nazwa)}</b><small>@${esc(a.login)}</small></div>${a.aktywny ? '<span class="znacznik ok">Aktywny</span>' : '<span class="znacznik szary">Wyłączony</span>'}</div>
      <div class="uprawnienia">${Object.entries(uprawnienia)
        .map(([k, opis]) => `<label class="uprawnienie"><span>${esc(opis)}</span><input type="checkbox" data-upr="${k}"${a.uprawnienia.includes(k) ? ' checked' : ''}></label>`)
        .join('')}</div>
      <small style="color:var(--ciemny)">${a.ostatnio ? `Ostatnio zalogowany ${temu(a.ostatnio)}` : 'Jeszcze się nie logował'} · konto od ${data(a.utworzono, false)}</small>
      <div class="dol-ad"><button class="btn btn-maly btn-ghost" type="button" data-a="nazwa">${ikona('edit')}Nazwa</button><button class="btn btn-maly btn-ghost" type="button" data-a="haslo">${ikona('key')}Nowe hasło</button><button class="btn btn-maly btn-ghost" type="button" data-a="aktywny">${ikona(a.aktywny ? 'lock' : 'check')}${a.aktywny ? 'Wyłącz' : 'Włącz'}</button><button class="btn btn-maly btn-zle" type="button" data-a="usun">${ikona('trash')}Usuń</button></div>
    </section>`,
          )
          .join('')
      : pusto('users', 'Na razie działasz sam', 'Dodaj admina, jeśli ktoś ma Ci pomagać przy portfolio, opiniach albo wiadomościach. Ty decydujesz, co może.', `<button class="btn btn-maly btn-akc" type="button" data-dodaj>${ikona('plus')}Dodaj admina</button>`);
  };
  w.innerHTML = `${$('.a-naglowek', w).outerHTML}<div class="a-notka info" style="margin-bottom:18px">${ikona('key')}<span>Twoje konto ownera (<b>${esc(A.ja.login)}</b>) i hasło ustawiasz w pliku <code>.env</code> – tutaj zarządzasz tylko adminami.</span></div><div class="admini" data-admini></div>`;
  rysuj();
  const zmien = async (id, dane, tekst) => {
    const { admin } = await zap(`admin/admini/${id}`, { metoda: 'PATCH', dane });
    lista = lista.map((x) => (x.id === id ? admin : x));
    rysuj();
    toast(tekst);
  };
  const polaHasla = (podpis) => `<div class="pole"><label for="h-nowe">${podpis}</label><div class="haslo-gen"><div class="haslo-pole"><input class="wejscie" id="h-nowe" type="text" autocomplete="new-password" spellcheck="false" minlength="10"></div><button type="button" class="btn btn-maly btn-ghost" data-generuj>${ikona('refresh')}Generuj</button></div><div class="pom">Min. 10 znaków, litery i cyfry.</div></div>`;
  const podpnijGenerator = (el) => $('[data-generuj]', el).addEventListener('click', () => ($('#h-nowe', el).value = generujHaslo()));
  const pokazDane = (login, haslo) =>
    okno({
      tytul: 'Dane do logowania',
      tresc: `<p style="margin-bottom:14px">Przekaż je adminowi bezpiecznie (np. w prywatnej wiadomości). <b>Hasła nie zobaczysz ponownie.</b></p><div class="w-dane"><div><small>Login</small><span>${esc(login)}</span></div><div><small>Hasło</small><span style="font-family:var(--f-mono)">${esc(haslo)}</span></div><div><small>Panel</small><span>${esc(location.origin)}/admin</span></div></div>`,
      przyciski: [{ tekst: `${ikona('copy')}Kopiuj wszystko`, akcja: async () => (await kopiuj(`Panel: ${location.origin}/admin\nLogin: ${login}\nHasło: ${haslo}`, 'Skopiowano dane logowania'), false) }, { tekst: 'Gotowe', klasa: 'btn-akc', glowny: true }],
    });

  w.addEventListener('click', async (e) => {
    if (e.target.closest('[data-dodaj]')) {
      const wynik = await okno({
        tytul: 'Nowy admin',
        szeroki: true,
        tresc: `<div class="siatka-pol"><div class="pole pol"><label for="n-login">Login</label><input class="wejscie" id="n-login" autocapitalize="off" spellcheck="false" maxlength="24" placeholder="np. kuba"><div class="pom">3–24 znaki: małe litery, cyfry, . _ -</div></div><div class="pole pol"><label for="n-nazwa">Wyświetlana nazwa <small>(opcjonalnie)</small></label><input class="wejscie" id="n-nazwa" maxlength="40" placeholder="np. Kuba"></div>${polaHasla('Hasło')}<div class="pole"><span class="etyk">Uprawnienia</span><div class="uprawnienia">${Object.entries(uprawnienia)
          .map(([k, opis]) => `<label class="uprawnienie"><span>${esc(opis)}</span><input type="checkbox" data-nowe-upr="${k}"${['portfolio', 'kategorie', 'opinie'].includes(k) ? ' checked' : ''}></label>`)
          .join('')}</div></div></div>`,
        naStart: (el) => {
          podpnijGenerator(el);
          $('#h-nowe', el).value = generujHaslo();
        },
        przyciski: [
          { tekst: 'Anuluj' },
          {
            tekst: `${ikona('plus')}Dodaj admina`,
            klasa: 'btn-akc',
            glowny: true,
            akcja: async (el) => {
              const dane = { login: $('#n-login', el).value.trim().toLowerCase(), nazwa: $('#n-nazwa', el).value.trim(), haslo: $('#h-nowe', el).value, uprawnienia: $$('[data-nowe-upr]:checked', el).map((x) => x.dataset.noweUpr) };
              const { admin } = await zap('admin/admini', { metoda: 'POST', dane });
              lista.push(admin);
              rysuj();
              return { login: admin.login, haslo: dane.haslo };
            },
          },
        ],
      });
      if (wynik?.login) pokazDane(wynik.login, wynik.haslo);
      return;
    }
    const karta = e.target.closest('.ad-karta');
    const b = e.target.closest('[data-a]');
    if (!karta || !b) return;
    const a = lista.find((x) => x.id === karta.dataset.id);
    try {
      if (b.dataset.a === 'usun') {
        if (!(await potwierdz(`Usunąć konto <b>${esc(a.login)}</b>? Ta osoba od razu straci dostęp do panelu.`))) return;
        await zap(`admin/admini/${a.id}`, { metoda: 'DELETE' });
        lista = lista.filter((x) => x.id !== a.id);
        rysuj();
        toast(`Usunięto konto ${a.login}`);
      } else if (b.dataset.a === 'aktywny') {
        await zmien(a.id, { aktywny: !a.aktywny }, a.aktywny ? `${a.login} nie zaloguje się, dopóki nie włączysz konta` : `Konto ${a.login} znowu działa`);
      } else if (b.dataset.a === 'nazwa') {
        await okno({
          tytul: 'Zmień nazwę',
          tresc: `<div class="pole"><label for="z-nazwa">Wyświetlana nazwa</label><input class="wejscie" id="z-nazwa" maxlength="40" value="${esc(a.nazwa)}"></div>`,
          przyciski: [{ tekst: 'Anuluj' }, { tekst: 'Zapisz', klasa: 'btn-akc', glowny: true, akcja: (el) => zmien(a.id, { nazwa: $('#z-nazwa', el).value.trim() }, 'Nazwa zmieniona') }],
        });
      } else if (b.dataset.a === 'haslo') {
        const w2 = await okno({
          tytul: `Nowe hasło dla ${esc(a.login)}`,
          tresc: `${polaHasla('Nowe hasło')}<p style="margin-top:12px;font-size:.86rem">Po zmianie ${esc(a.login)} zostanie wylogowany ze wszystkich urządzeń.</p>`,
          naStart: (el) => {
            podpnijGenerator(el);
            $('#h-nowe', el).value = generujHaslo();
          },
          przyciski: [
            { tekst: 'Anuluj' },
            {
              tekst: 'Ustaw hasło',
              klasa: 'btn-akc',
              glowny: true,
              akcja: async (el) => {
                const haslo = $('#h-nowe', el).value;
                await zmien(a.id, { haslo }, 'Hasło zmienione');
                return { login: a.login, haslo };
              },
            },
          ],
        });
        if (w2?.login) pokazDane(w2.login, w2.haslo);
      }
    } catch (err) {
      toast(err.message, 'zle');
    }
  });
  w.addEventListener('change', async (e) => {
    const cb = e.target.closest('[data-upr]');
    if (!cb) return;
    const karta = cb.closest('.ad-karta');
    const a = lista.find((x) => x.id === karta.dataset.id);
    const nowe = $$('[data-upr]:checked', karta).map((x) => x.dataset.upr);
    $$('[data-upr]', karta).forEach((x) => (x.disabled = true));
    try {
      await zmien(a.id, { uprawnienia: nowe }, `Uprawnienia ${a.login} zapisane – zaloguje się ponownie`);
    } catch (err) {
      toast(err.message, 'zle');
      rysuj();
    }
  });
}

// ───────── dziennik (tylko owner) ─────────
async function widokDziennik(w) {
  w.innerHTML = naglowek({ okr: ['Owner'], tytul: 'Dziennik zmian', opis: 'Kto, co i kiedy zmienił w panelu – ostatnie 300 wpisów.' }) + ladowanie(4);
  const { lista } = await zap('admin/dziennik');
  w.innerHTML = `${$('.a-naglowek', w).outerHTML}<div class="a-narzedzia"><label class="a-szukaj">${ikona('search')}<span class="ukryte">Szukaj w dzienniku</span><input class="wejscie" type="search" placeholder="Szukaj: osoba, akcja, projekt…" data-q></label><span class="a-info-sort" data-ile></span></div><div data-dz></div>`;
  const dzis = new Date().toDateString();
  const wczoraj = new Date(Date.now() - 86400000).toDateString();
  const rysuj = (q = '') => {
    const f = q.toLowerCase();
    const wyn = lista.filter((x) => !f || `${x.kto} ${x.akcja} ${x.cel}`.toLowerCase().includes(f));
    $('[data-ile]', w).textContent = `${wyn.length} ${odm(wyn.length, 'wpis', 'wpisy', 'wpisów')}`;
    if (!wyn.length) return ($('[data-dz]', w).innerHTML = pusto('history', q ? 'Nic nie znalazłem' : 'Dziennik jest pusty', q ? 'Spróbuj innego słowa.' : 'Każda zmiana w panelu zapisze się tutaj.'));
    const dni = new Map();
    for (const x of wyn) {
      const k = new Date(x.data).toDateString();
      if (!dni.has(k)) dni.set(k, []);
      dni.get(k).push(x);
    }
    $('[data-dz]', w).innerHTML = `<div class="dziennik a-karta">${[...dni]
      .map(([k, el]) => `<div class="dz-dzien"><h3>${k === dzis ? 'Dzisiaj' : k === wczoraj ? 'Wczoraj' : data(el[0].data, false)}</h3>${el.map((x) => `<div class="dz-wpis"><time>${godzina(x.data)}</time><b>${esc(x.kto)}</b><span>${esc(x.akcja)}${x.cel ? ` <em>· ${esc(x.cel)}</em>` : ''}</span></div>`).join('')}</div>`)
      .join('')}</div>`;
  };
  rysuj();
  $('[data-q]', w).addEventListener('input', odbij((e) => rysuj(e.target.value.trim()), 200));
}

// ───────── moje konto ─────────
async function widokKonto(w) {
  const opisy = A.ja.opisy || {};
  const lista = A.ja.rola === 'owner' ? ['Wszystko – jesteś ownerem 👑'] : A.ja.uprawnienia.map((u) => opisy[u] || u);
  w.innerHTML = `${naglowek({ tytul: 'Moje konto', opis: 'Twoje dane i dostęp do panelu.' })}
  <div class="a-siatka dwie">
    <section class="a-karta"><header><h2>Profil</h2></header>
      <div class="w-szczegoly" style="position:static"><div class="naglowek-w"><span class="av">${esc(inicjalyZ(A.ja.nazwa || A.ja.login))}</span><div><h2>${esc(A.ja.nazwa || A.ja.login)}</h2><small>@${esc(A.ja.login)} · ${A.ja.rola === 'owner' ? 'Owner' : 'Admin'}</small></div></div></div>
      <div class="pole"><span class="etyk">Co możesz robić</span><div class="wybory">${lista.map((x) => `<span class="chip">${ikona('check')}${esc(x)}</span>`).join('') || '<span class="chip">Brak uprawnień – poproś ownera</span>'}</div></div>
    </section>
    <section class="a-karta"><header><h2>Hasło</h2></header>
      ${
        A.ja.rola === 'owner'
          ? `<div class="a-notka info">${ikona('key')}<span>Hasło ownera ustawiasz w pliku <code>.env</code> (<code>OWNER_PASSWORD</code>, min. 10 znaków). Po zmianie zrestartuj serwer – wszystkie stare sesje ownera wygasną.</span></div>`
          : `<form class="a-form" data-haslo novalidate>
        <div class="pole"><label for="k-stare">Obecne hasło</label><input class="wejscie" id="k-stare" type="password" autocomplete="current-password"></div>
        <div class="pole"><label for="k-nowe">Nowe hasło</label><input class="wejscie" id="k-nowe" type="password" autocomplete="new-password"><div class="pom">Min. 10 znaków, litery i cyfry.</div></div>
        <div class="pole"><label for="k-nowe2">Powtórz nowe hasło</label><input class="wejscie" id="k-nowe2" type="password" autocomplete="new-password"></div>
        <p class="a-blad" role="alert"></p>
        <button class="btn btn-maly btn-akc" type="submit" style="justify-self:start">${ikona('key')}Zmień hasło</button></form>`
      }
    </section>
  </div>`;
  const f = $('[data-haslo]', w);
  f?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const blad = $('.a-blad', f);
    const [stare, nowe, nowe2] = ['#k-stare', '#k-nowe', '#k-nowe2'].map((s) => $(s, f).value);
    if (nowe !== nowe2) return (blad.textContent = 'Nowe hasła nie są takie same.');
    const btn = $('button[type=submit]', f);
    przyciskLaduje(btn, true);
    blad.textContent = '';
    try {
      await zap('admin/konto/haslo', { metoda: 'POST', dane: { stare, nowe } });
      f.reset();
      toast('Hasło zmienione – inne urządzenia zostały wylogowane 🔒');
    } catch (err) {
      blad.textContent = err.message;
    }
    przyciskLaduje(btn, false);
  });
}

uruchom();
