// FluxCode – panel admina: logowanie, zamówienia (status, notatki, cena custom), kody rabatowe, statystyki
import { start, ikona, logo, esc, zl, $, $$, api, tost, kopiuj, licz } from './core.js';

const { dane } = await start();
const app = $('#app');
const szuflada = $('#szuflada');
const STATUSY = [...dane.statusy.map((s) => ({ id: s.id, nazwa: s.nazwa })), { id: 'anulowane', nazwa: 'Anulowane' }];
const nazwaStatusu = (id) => STATUSY.find((s) => s.id === id)?.nazwa || id;
const JEZYK = { pl: 'Polski', en: 'Angielski', plen: 'PL + EN' };
const dataKrotka = (d) => new Date(d).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const cenaZam = (c) => (c.doUstalenia ? `Wycena${c.suma ? ` + ${zl(c.suma)}` : ''}` : zl(c.doZaplaty));

const stan = { widok: 'zamowienia', filtr: '', szukaj: '', zamowienia: [], znane: null, otwarte: null };

// ───────── start: zalogowany? ─────────
async function sprawdz() {
  try {
    await api('admin/ja');
    panel();
  } catch (e) {
    if (e.status === 401) return logowanie();
    app.innerHTML = `
      <div class="admin-login"><div class="karta">
        <a class="marka" href="index.html">${logo()}<span><b>FLUX</b>CODE</span></a>
        <h1>Panel offline</h1>
        <p class="szare">Panel działa tylko na serwerze FluxCode (<code>npm start</code>) – na zwykłym hostingu plików go nie ma.</p>
        <a class="btn btn--ghost" href="index.html">${ikona('arrow-left')}Wróć na stronę</a>
      </div></div>`;
  }
}

function logowanie(info = '') {
  app.innerHTML = `
    <div class="admin-login">
      <form class="karta" id="login" novalidate>
        <a class="marka" href="index.html">${logo()}<span><b>FLUX</b>CODE</span></a>
        <div><span class="etykieta">Panel ekipy</span><h1>Zaloguj się</h1></div>
        ${info ? `<p class="szare">${esc(info)}</p>` : ''}
        <label class="pole"><span>Hasło</span><input type="password" name="haslo" autocomplete="current-password" required autofocus></label>
        <button class="btn btn--bialy btn--pelny" type="submit">${ikona('lock')}Wejdź</button>
      </form>
    </div>`;
  $('#login').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('button[type=submit]', e.target);
    const haslo = e.target.haslo.value;
    if (!haslo) return e.target.haslo.focus();
    btn.classList.add('laduje');
    try {
      await api('admin/login', { metoda: 'POST', dane: { haslo } });
      panel();
    } catch (err) {
      tost(err.message, 'alert');
      e.target.haslo.select();
    } finally {
      btn.classList.remove('laduje');
    }
  });
}

// błąd 401 w trakcie pracy = sesja wygasła
async function wywolaj(...arg) {
  try {
    return await api(...arg);
  } catch (e) {
    if (e.status === 401) {
      zamknijSzuflade();
      logowanie('Sesja wygasła – zaloguj się jeszcze raz.');
    }
    throw e;
  }
}

// ───────── szkielet panelu ─────────
function panel() {
  app.innerHTML = `
    <div class="admin">
      <aside class="admin__boczny">
        <a class="marka" href="index.html">${logo()}<span><b>FLUX</b>CODE</span></a>
        <button type="button" class="pw__link" data-widok="zamowienia">${ikona('package')}Zamówienia <span class="licznik-nowe" id="licznik-nowe" hidden></span></button>
        <button type="button" class="pw__link" data-widok="kody">${ikona('tag')}Kody rabatowe</button>
        <button type="button" class="pw__link" data-widok="statystyki">${ikona('chart')}Statystyki</button>
        <span class="odstep"></span>
        <a class="pw__link" href="index.html">${ikona('globe')}Strona</a>
        <button type="button" class="pw__link" id="wyloguj">${ikona('logout')}Wyloguj</button>
      </aside>
      <main class="admin__glowny">
        <section class="admin-widok" data-panel="zamowienia">
          <div class="admin__gora"><h1>Zamówienia</h1><button type="button" class="btn btn--ghost" data-odswiez>${ikona('refresh')}Odśwież</button></div>
          <div class="admin__staty" id="staty"></div>
          <div class="admin__filtry">
            <input type="search" id="szukaj" placeholder="Szukaj: kod, nick, projekt, pakiet..." autocomplete="off">
            <div class="chipy-wybor" id="filtry">
              <button type="button" data-filtr="" class="zaznaczony">Wszystkie</button>
              ${STATUSY.map((s) => `<button type="button" data-filtr="${s.id}">${esc(s.nazwa)}</button>`).join('')}
            </div>
          </div>
          <div class="zam-lista" id="lista"></div>
        </section>
        <section class="admin-widok" data-panel="kody">
          <div class="admin__gora"><h1>Kody rabatowe</h1></div>
          <form class="karta kod-nowy" id="kod-nowy" novalidate>
            <label class="pole"><span>Kod</span><input name="kod" maxlength="24" placeholder="START10" required spellcheck="false"></label>
            <label class="pole"><span>Rabat %</span><input name="procent" type="number" min="1" max="90" value="10" required></label>
            <label class="pole"><span>Limit użyć <small>0 = bez limitu</small></span><input name="limit" type="number" min="0" value="0"></label>
            <button class="btn btn--bialy" type="submit">${ikona('plus')}Dodaj kod</button>
          </form>
          <div class="kody-lista" id="kody"></div>
        </section>
        <section class="admin-widok" data-panel="statystyki">
          <div class="admin__gora"><h1>Statystyki</h1><button type="button" class="btn btn--ghost" data-odswiez>${ikona('refresh')}Odśwież</button></div>
          <div id="statystyki"></div>
        </section>
      </main>
    </div>`;
  $('#wyloguj').addEventListener('click', async () => {
    await api('admin/wyloguj', { metoda: 'POST' }).catch(() => {});
    logowanie('Wylogowano. Do zobaczenia!');
  });
  $('.admin__boczny').addEventListener('click', (e) => {
    const b = e.target.closest('[data-widok]');
    if (b) pokaz(b.dataset.widok);
  });
  $$('[data-odswiez]').forEach((b) => b.addEventListener('click', () => (stan.widok === 'statystyki' ? statystyki() : zamowienia())));
  let t;
  $('#szukaj').addEventListener('input', (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      stan.szukaj = e.target.value.trim();
      zamowienia();
    }, 250);
  });
  $('#filtry').addEventListener('click', (e) => {
    const b = e.target.closest('[data-filtr]');
    if (!b) return;
    $$('#filtry button').forEach((x) => x.classList.toggle('zaznaczony', x === b));
    stan.filtr = b.dataset.filtr;
    zamowienia();
  });
  $('#lista').addEventListener('click', (e) => {
    const w = e.target.closest('[data-kod]');
    if (w) otworz(w.dataset.kod);
  });
  $('#kod-nowy').addEventListener('submit', dodajKod);
  $('#kody').addEventListener('click', akcjaKodu);
  pokaz('zamowienia');
}

function pokaz(widok) {
  stan.widok = widok;
  $$('.admin__boczny [data-widok]').forEach((b) => b.classList.toggle('aktywny', b.dataset.widok === widok));
  $$('.admin-widok').forEach((s) => s.classList.toggle('aktywny', s.dataset.panel === widok));
  if (widok === 'zamowienia') zamowienia();
  if (widok === 'kody') kody();
  if (widok === 'statystyki') statystyki();
}

// ───────── zamówienia ─────────
async function zamowienia({ cicho = false } = {}) {
  const lista = $('#lista');
  if (!lista) return;
  if (!cicho && !stan.zamowienia.length) lista.innerHTML = `<div class="pusty-stan">${ikona('refresh', 'kreci')}<p>Ładuję...</p></div>`;
  try {
    const q = new URLSearchParams();
    if (stan.filtr) q.set('status', stan.filtr);
    if (stan.szukaj) q.set('q', stan.szukaj);
    const [r, s] = await Promise.all([wywolaj(`admin/zamowienia?${q}`), wywolaj('admin/statystyki')]);
    // nowe zamówienia od ostatniego odświeżenia
    const kody = new Set(r.zamowienia.map((z) => z.kod));
    if (stan.znane && !stan.filtr && !stan.szukaj) {
      const nowe = [...kody].filter((k) => !stan.znane.has(k));
      if (nowe.length) tost(nowe.length === 1 ? `Nowe zamówienie: ${nowe[0]}` : `Wpadło ${nowe.length} nowych zamówień`, 'package');
    }
    if (!stan.filtr && !stan.szukaj) stan.znane = kody;
    stan.zamowienia = r.zamowienia;
    rysujStaty(s);
    rysujListe();
  } catch (e) {
    if (e.status !== 401) lista.innerHTML = `<div class="pusty-stan">${ikona('alert')}<p>${esc(e.message)}</p></div>`;
  }
}

function rysujStaty(s) {
  const el = $('#staty');
  if (!el.children.length) {
    el.innerHTML = [
      ['package', 'Wszystkie', 'wszystkie'],
      ['sparkles', 'Nowe', 'nowe'],
      ['code', 'W toku', 'wToku'],
      ['chart', 'Obrót (opłacone)', 'obrot'],
    ]
      .map(([ik, n, k]) => `<div class="pw__stat"><span>${ikona(ik)}${n}</span><strong data-stat="${k}">0</strong></div>`)
      .join('');
  }
  $$('[data-stat]', el).forEach((x) => licz(x, s[x.dataset.stat] || 0, { format: x.dataset.stat === 'obrot' ? (v) => zl(Math.round(v)) : (v) => Math.round(v) }));
  const n = $('#licznik-nowe');
  n.hidden = !s.nowe;
  n.textContent = s.nowe;
}

function rysujListe() {
  const lista = $('#lista');
  if (!stan.zamowienia.length) {
    lista.innerHTML = `<div class="pusty-stan">${ikona('package')}<p>${stan.filtr || stan.szukaj ? 'Nic nie pasuje do filtra.' : 'Na razie pusto – pierwsze zamówienie wpadnie tutaj.'}</p></div>`;
    return;
  }
  lista.innerHTML = stan.zamowienia
    .map(
      (z) => `
    <button type="button" class="zam-wiersz" data-kod="${esc(z.kod)}">
      <div><code>${esc(z.kod)}</code><small>${dataKrotka(z.utworzono)}</small></div>
      <div>${esc(z.projekt)}<small>${esc(z.kontakt.discord)}</small></div>
      <div>${esc(z.pakiet)}<small>${esc(z.kategoria)}</small></div>
      <div><b>${cenaZam(z.ceny)}</b></div>
      <div><span class="pigulka ${z.status === 'nowe' ? 'pigulka--biala' : ''}">${esc(nazwaStatusu(z.status))}</span></div>
      ${ikona('chevron', 'obrot-90')}
    </button>`,
    )
    .join('');
}

// ───────── szuflada ze szczegółami ─────────
function otworz(kod) {
  const z = stan.zamowienia.find((x) => x.kod === kod);
  if (!z) return;
  stan.otwarte = kod;
  const pak = dane.kategorie.find((k) => k.id === z.kategoriaId)?.pakiety.find((p) => p.id === z.pakietId);
  const custom = pak ? pak.cena === null : z.ceny.cenaPakietu === null || z.ceny.doUstalenia;
  const link = /^https?:\/\//.test(z.link || '') ? `<a href="${esc(z.link)}" target="_blank" rel="noopener noreferrer">${esc(z.link)}</a>` : '—';
  const panelEl = $('.szuflada__panel', szuflada);
  panelEl.innerHTML = `
    <div class="szuflada__gora"><h2>${esc(z.kod)}</h2><button type="button" class="zamknij" data-zamknij aria-label="Zamknij">${ikona('x')}</button></div>
    <div class="pole">
      <span>Status</span>
      <div class="chipy-wybor" id="statusy">${STATUSY.map((s) => `<button type="button" data-status="${s.id}" class="${z.status === s.id ? 'zaznaczony' : ''}">${esc(s.nazwa)}</button>`).join('')}</div>
    </div>
    <div class="dane-lista">
      <div><span>Pakiet</span><p>${esc(z.kategoria)} · ${esc(z.pakiet)}</p></div>
      <div><span>Dodatki</span><p>${z.dodatki.length ? z.dodatki.map(esc).join(', ') : 'Brak'}</p></div>
      <div><span>Do zapłaty</span><p><b>${cenaZam(z.ceny)}</b>${z.ceny.rabat ? ` (rabat -${zl(z.ceny.rabat)}${z.kodRabatowy ? `, kod ${esc(z.kodRabatowy)}` : ''})` : ''}${z.ceny.miesiecznie ? ` + ${z.ceny.miesiecznie} zł/mies.` : ''}</p></div>
      <div><span>Płatność</span><p>${esc(z.platnosc)}</p></div>
      <div><span>Discord</span><p><button type="button" class="kod-maly" data-kopiuj="${esc(z.kontakt.discord)}">${esc(z.kontakt.discord)}${ikona('copy')}</button></p></div>
      <div><span>E-mail</span><p>${z.kontakt.email ? `<a href="mailto:${esc(z.kontakt.email)}">${esc(z.kontakt.email)}</a>` : '—'}</p></div>
      <div><span>Projekt</span><p>${esc(z.projekt)}</p></div>
      <div><span>Link</span><p>${link}</p></div>
      <div><span>Kolor / język</span><p><i class="probka" style="background:${/^#[0-9a-f]{6}$/i.test(z.kolor || '') ? z.kolor : 'transparent'}"></i>${esc(z.kolor || '—')} · ${esc(JEZYK[z.jezyk] || z.jezyk)}</p></div>
      <div><span>Opis</span><p>${esc(z.opis)}</p></div>
    </div>
    ${
      custom
        ? `<form class="pole" id="cena-form"><span>Cena pakietu Custom (zł)</span><div class="kod-rabat"><input name="cena" type="number" min="0" step="1" value="${z.ceny.cenaPakietu ?? ''}" placeholder="np. 120"><button class="btn btn--ghost" type="submit">${ikona('card')}Ustaw</button></div></form>`
        : ''
    }
    <label class="pole"><span>Wiadomość dla klienta <small>widać ją na stronie statusu</small></span><textarea name="pub" rows="3" maxlength="1000">${esc(z.notatkaPubliczna || '')}</textarea></label>
    <label class="pole"><span>Notatka ekipy <small>tylko dla Was</small></span><textarea name="wew" rows="3" maxlength="3000">${esc(z.notatkaWewnetrzna || '')}</textarea></label>
    <div class="szuflada__akcje">
      <button type="button" class="btn btn--bialy" data-zapisz>${ikona('check')}Zapisz notatki</button>
      <a class="btn btn--ghost" href="status.html?kod=${encodeURIComponent(z.kod)}" target="_blank" rel="noopener">${ikona('eye')}Widok klienta</a>
      <button type="button" class="btn btn--ghost btn--usun" data-usun>${ikona('trash')}Usuń</button>
    </div>
    <div class="pole"><span>Historia</span><div class="historia">${z.historia
      .slice()
      .reverse()
      .map((h) => `<div><span>${esc(nazwaStatusu(h.status))} <small>· ${esc(h.kto || '')}</small></span><span>${dataKrotka(h.data)}</span></div>`)
      .join('')}</div></div>`;
  szuflada.classList.add('otwarte');
  szuflada.setAttribute('aria-hidden', 'false');
  document.documentElement.style.overflow = 'hidden';
  setTimeout(() => $('[data-zamknij]', panelEl)?.focus(), 50);
}

function zamknijSzuflade() {
  szuflada.classList.remove('otwarte');
  szuflada.setAttribute('aria-hidden', 'true');
  document.documentElement.style.overflow = '';
  stan.otwarte = null;
}

async function zmien(kod, dane_, komunikat) {
  try {
    const r = await wywolaj(`admin/zamowienia/${encodeURIComponent(kod)}`, { metoda: 'PATCH', dane: dane_ });
    const i = stan.zamowienia.findIndex((z) => z.kod === kod);
    if (i > -1) stan.zamowienia[i] = r.zamowienie;
    rysujListe();
    if (stan.otwarte === kod) otworz(kod);
    tost(komunikat);
    zamowienia({ cicho: true });
  } catch (e) {
    if (e.status !== 401) tost(e.message, 'alert');
  }
}

szuflada.addEventListener('click', async (e) => {
  if (e.target === szuflada || e.target.closest('[data-zamknij]')) return zamknijSzuflade();
  const kod = stan.otwarte;
  if (!kod) return;
  const s = e.target.closest('[data-status]');
  if (s && !s.classList.contains('zaznaczony')) return zmien(kod, { status: s.dataset.status }, `Status: ${nazwaStatusu(s.dataset.status)}`);
  if (e.target.closest('[data-zapisz]')) {
    const p = $('.szuflada__panel', szuflada);
    return zmien(kod, { notatkaPubliczna: p.querySelector('[name=pub]').value, notatkaWewnetrzna: p.querySelector('[name=wew]').value }, 'Notatki zapisane');
  }
  const k = e.target.closest('[data-kopiuj]');
  if (k) return kopiuj(k.dataset.kopiuj);
  const u = e.target.closest('[data-usun]');
  if (u) {
    if (!u.classList.contains('potwierdz')) {
      u.classList.add('potwierdz');
      u.innerHTML = `${ikona('alert')}Na pewno usunąć?`;
      setTimeout(() => {
        if (u.isConnected) {
          u.classList.remove('potwierdz');
          u.innerHTML = `${ikona('trash')}Usuń`;
        }
      }, 4000);
      return;
    }
    try {
      await wywolaj(`admin/zamowienia/${encodeURIComponent(kod)}`, { metoda: 'DELETE' });
      zamknijSzuflade();
      stan.zamowienia = stan.zamowienia.filter((z) => z.kod !== kod);
      rysujListe();
      tost(`Usunięto ${kod}`, 'trash');
      zamowienia({ cicho: true });
    } catch (err) {
      if (err.status !== 401) tost(err.message, 'alert');
    }
  }
});
szuflada.addEventListener('submit', (e) => {
  if (e.target.id !== 'cena-form') return;
  e.preventDefault();
  const v = e.target.cena.value.trim();
  zmien(stan.otwarte, { cenaUstalona: v === '' ? null : Number(v) }, v === '' ? 'Cena wyczyszczona' : `Cena ustawiona: ${v} zł`);
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && stan.otwarte && zamknijSzuflade());

// ───────── kody rabatowe ─────────
async function kody() {
  const el = $('#kody');
  try {
    const r = await wywolaj('admin/kody');
    el.innerHTML = r.kody.length
      ? r.kody
          .map(
            (k) => `
      <div class="kod-wiersz ${k.aktywny ? '' : 'wylaczony'}">
        <code>${esc(k.kod)}</code>
        <b>-${k.procent}%</b>
        <span class="szare">${k.uzycia}${k.limit ? ` / ${k.limit}` : ''} użyć</span>
        <div class="kod-wiersz__akcje">
          <label class="przelacznik" title="${k.aktywny ? 'Wyłącz' : 'Włącz'}"><input type="checkbox" data-przelacz="${esc(k.kod)}" ${k.aktywny ? 'checked' : ''} aria-label="Aktywny"><i></i></label>
          <button type="button" class="ikona-btn" data-usun-kod="${esc(k.kod)}" aria-label="Usuń kod">${ikona('trash')}</button>
        </div>
      </div>`,
          )
          .join('')
      : `<div class="pusty-stan">${ikona('tag')}<p>Brak kodów – dodaj pierwszy, np. <b>START10</b>.</p></div>`;
  } catch (e) {
    if (e.status !== 401) el.innerHTML = `<div class="pusty-stan">${ikona('alert')}<p>${esc(e.message)}</p></div>`;
  }
}

async function dodajKod(e) {
  e.preventDefault();
  const f = e.target;
  const btn = $('button[type=submit]', f);
  btn.classList.add('laduje');
  try {
    await wywolaj('admin/kody', { metoda: 'POST', dane: { kod: f.kod.value.trim().toUpperCase(), procent: Number(f.procent.value), limit: Number(f.limit.value) } });
    tost(`Kod ${f.kod.value.trim().toUpperCase()} dodany`, 'tag');
    f.kod.value = '';
    kody();
  } catch (err) {
    if (err.status !== 401) tost(err.message, 'alert');
  } finally {
    btn.classList.remove('laduje');
  }
}

async function akcjaKodu(e) {
  const p = e.target.closest('[data-przelacz]');
  const u = e.target.closest('[data-usun-kod]');
  try {
    if (p) {
      await wywolaj(`admin/kody/${encodeURIComponent(p.dataset.przelacz)}`, { metoda: 'PATCH', dane: { aktywny: p.checked } });
      tost(p.checked ? 'Kod włączony' : 'Kod wyłączony', 'tag');
      kody();
    }
    if (u) {
      if (!u.classList.contains('potwierdz')) {
        u.classList.add('potwierdz');
        tost('Kliknij kosz jeszcze raz, żeby usunąć', 'alert');
        setTimeout(() => u.classList.remove('potwierdz'), 3000);
        return;
      }
      await wywolaj(`admin/kody/${encodeURIComponent(u.dataset.usunKod)}`, { metoda: 'DELETE' });
      tost('Kod usunięty', 'trash');
      kody();
    }
  } catch (err) {
    if (err.status !== 401) tost(err.message, 'alert');
  }
}

// ───────── statystyki ─────────
async function statystyki() {
  const el = $('#statystyki');
  try {
    const s = await wywolaj('admin/statystyki');
    const maks = Math.max(1, ...s.dni.map((d) => d.ile));
    const sumaKwot = s.dni.reduce((a, d) => a + d.kwota, 0);
    const maksP = Math.max(1, ...s.pakiety.map((p) => p.ile));
    el.innerHTML = `
      <div class="admin__staty">
        ${[
          ['package', 'Wszystkie', s.wszystkie],
          ['sparkles', 'Nowe', s.nowe],
          ['rocket', 'Gotowe', s.gotowe],
          ['chart', 'Obrót (opłacone)', zl(s.obrot)],
        ]
          .map(([ik, n, v]) => `<div class="pw__stat"><span>${ikona(ik)}${n}</span><strong>${v}</strong></div>`)
          .join('')}
      </div>
      <div class="pw__dol">
        <div class="pw__box"><h5>Zamówienia – ostatnie 14 dni <span>${zl(sumaKwot)}</span></h5>
          <div class="wykres-admin">${s.dni
            .map((d) => `<div title="${d.dzien}: ${d.ile} zam. · ${zl(d.kwota)}"><i data-h="${(d.ile / maks) * 100}"></i><span>${d.dzien.slice(8)}</span></div>`)
            .join('')}</div>
        </div>
        <div class="pw__box"><h5>Najczęściej zamawiane</h5>
          ${
            s.pakiety.length
              ? `<div class="paski">${s.pakiety.map((p) => `<div><span>${esc(p.nazwa)}</span><b>${p.ile}</b><i style="--w:${(p.ile / maksP) * 100}%"></i></div>`).join('')}</div>`
              : '<p class="szare">Jeszcze brak danych.</p>'
          }
        </div>
      </div>
      <div class="pw__box"><h5>Według statusu</h5><div class="chipy">${STATUSY.map((x) => `<span>${esc(x.nazwa)} <b>${s.statusy[x.id] || 0}</b></span>`).join('')}</div></div>`;
    requestAnimationFrame(() => requestAnimationFrame(() => $$('.wykres-admin i', el).forEach((i) => (i.style.height = `${i.dataset.h}%`))));
  } catch (e) {
    if (e.status !== 401) el.innerHTML = `<div class="pusty-stan">${ikona('alert')}<p>${esc(e.message)}</p></div>`;
  }
}

// odświeżanie listy co 30 s (gdy karta jest widoczna i nic nie jest otwarte)
setInterval(() => {
  if (!document.hidden && stan.widok === 'zamowienia' && !stan.otwarte && $('#lista')) zamowienia({ cicho: true });
}, 30_000);

sprawdz();
