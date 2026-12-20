// FluxCode – panel admina: logowanie, zamówienia (status, notatki, cena custom, bot z kreatora), kody rabatowe, portfolio, statystyki
import { start, ikona, logo, esc, zl, $, $$, api, tost, kopiuj, licz, plikUrl, okladka } from './core.js';
import { okladkaPliku, base64 } from './obrazy.js';
import { configBota } from './kreator-wspolne.js';

const { dane } = await start();
const app = $('#app');
const szuflada = $('#szuflada');
const szufladaPf = $('#szuflada-pf');
const STATUSY = [...dane.statusy.map((s) => ({ id: s.id, nazwa: s.nazwa })), { id: 'anulowane', nazwa: 'Anulowane' }];
const nazwaStatusu = (id) => STATUSY.find((s) => s.id === id)?.nazwa || id;
const JEZYK = { pl: 'Polski', en: 'Angielski', plen: 'PL + EN' };
const dataKrotka = (d) => new Date(d).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const cenaZam = (c) => (c.doUstalenia ? `Wycena${c.suma ? ` + ${zl(c.suma)}` : ''}` : zl(c.doZaplaty));

const stan = { widok: 'zamowienia', filtr: '', szukaj: '', zamowienia: [], znane: null, otwarte: null, projekty: [], projekt: null, okladkaNowa: null, usunOkladke: false };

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
      zamknijPf();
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
        <button type="button" class="pw__link" data-widok="portfolio">${ikona('grid')}Portfolio</button>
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
        <section class="admin-widok" data-panel="portfolio">
          <div class="admin__gora"><h1>Portfolio</h1><button type="button" class="btn btn--bialy" id="pf-dodaj">${ikona('plus')}Dodaj projekt</button></div>
          <p class="szare pf-admin__info">Kolejność z tej listy = kolejność na stronie. Wyróżnione projekty są większe i lecą na stronę główną.</p>
          <div class="pf-admin" id="pf-lista"></div>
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
  $('#pf-dodaj').addEventListener('click', () => edytujProjekt(null));
  $('#pf-lista').addEventListener('click', akcjaProjektu);
  pokaz('zamowienia');
}

function pokaz(widok) {
  stan.widok = widok;
  $$('.admin__boczny [data-widok]').forEach((b) => b.classList.toggle('aktywny', b.dataset.widok === widok));
  $$('.admin-widok').forEach((s) => s.classList.toggle('aktywny', s.dataset.panel === widok));
  if (widok === 'zamowienia') zamowienia();
  if (widok === 'kody') kody();
  if (widok === 'statystyki') statystyki();
  if (widok === 'portfolio') portfolio();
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
    ${sekcjaKreatora(z.kreatorPelny)}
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
  const cfg = e.target.closest('[data-config]');
  if (cfg) {
    const z = stan.zamowienia.find((x) => x.kod === kod);
    if (!z?.kreatorPelny) return;
    const tekst = JSON.stringify(configBota(z.kreatorPelny), null, 2);
    if (cfg.dataset.config === 'kopiuj') return kopiuj(tekst);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([tekst], { type: 'application/json' }));
    a.download = `config-${z.kod}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    return tost('Pobrano config.json', 'download');
  }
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
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (szufladaPf.classList.contains('otwarte')) return zamknijPf();
  if (stan.otwarte) zamknijSzuflade();
});

// ───────── bot z kreatora (w szczegółach zamówienia) ─────────
const nazwaModulu = (id) => dane.kreator?.moduly.find((m) => m.id === id)?.nazwa || id;
const NAGLOWEK = { kod: 'Ramka kodu', pogrubiony: 'Duży nagłówek', zwykly: 'Pogrubiona linia' };
function emotkaKr(k, e) {
  const m = /^custom:([a-z0-9_]+)$/.exec(e || '');
  if (!m) return esc(e || '');
  const em = k.emotki.find((x) => x.nazwa === m[1]);
  return em ? `<img class="em-mini" src="${esc(plikUrl(em.plik))}" alt=":${esc(em.nazwa)}:">` : `:${esc(m[1])}:`;
}
function sekcjaKreatora(k) {
  if (!k) return '';
  const kolor = /^#[0-9a-f]{6}$/i.test(k.kolor || '') ? k.kolor : '#ffffff';
  const pakiet = dane.kategorie.find((x) => x.id === dane.kreator?.kategoria)?.pakiety.find((p) => p.id === k.pakietMin)?.nazwa || k.pakietMin;
  return `
    <div class="pole kr-admin">
      <span>Bot z kreatora <small>${k.moduly.length} modułów · ${k.emotki.length} emotek</small></span>
      <div class="kr-admin__karta ramka-obrot" style="--akcent:${kolor}">
        ${k.avatar ? `<img class="avatar-sredni" src="${esc(plikUrl(k.avatar))}" alt="">` : `<span class="avatar-sredni avatar-sredni--mono">${esc((k.nazwa || '?').slice(0, 2).toUpperCase())}</span>`}
        <div><b>${esc(k.nazwa)}</b><small><i class="probka" style="background:${kolor}"></i>${esc(kolor)} · ${esc(NAGLOWEK[k.naglowek] || k.naglowek)} · separator <b class="mono">${esc(k.separator)}</b> · min. ${esc(pakiet)}${k.banery ? ' · banery' : ''}</small></div>
      </div>
      <div class="tagi">${k.moduly.map((id) => `<span>${esc(nazwaModulu(id))}</span>`).join('')}</div>
      ${k.emotki.length ? `<div class="kr-admin__emotki">${k.emotki.map((e) => `<a href="${esc(plikUrl(e.plik))}" download="${esc(e.nazwa)}" title="Pobierz :${esc(e.nazwa)}:"><img src="${esc(plikUrl(e.plik))}" alt="" loading="lazy"><small>:${esc(e.nazwa)}:</small></a>`).join('')}</div>` : ''}
      ${k.produkty.length ? `<div class="dane-lista">${k.produkty.map((p) => `<div><span>${emotkaKr(k, p.emoji)} ${esc(p.nazwa)}</span><p>${p.cena.toFixed(2)} PLN</p></div>`).join('')}</div>` : ''}
      ${k.kategorieTicketow.length ? `<div class="tagi">${k.kategorieTicketow.map((t) => `<span>${emotkaKr(k, t.emoji)} ${esc(t.nazwa)}</span>`).join('')}</div>` : ''}
      ${
        k.panele.length
          ? `<details class="kr-admin__panele"><summary>${ikona('type')}Teksty paneli (${k.panele.length})${ikona('chevron')}</summary>${k.panele
              .map((p) => `<div><b>${emotkaKr(k, p.emoji)} ${esc(p.tytul || nazwaModulu(p.modul))}</b>${p.gora ? `<p>${esc(p.gora)}</p>` : ''}${p.dol ? `<p class="szare">${esc(p.dol)}</p>` : ''}</div>`)
              .join('')}</details>`
          : ''
      }
      ${k.stopka ? `<p class="szare">Stopka: <span class="mono">${esc(k.stopka)}</span></p>` : ''}
      ${k.uwagi ? `<p class="kr-admin__uwagi">${esc(k.uwagi)}</p>` : ''}
      <div class="kr-admin__akcje">
        <button type="button" class="btn btn--ghost" data-config="pobierz">${ikona('download')}Pobierz config.json</button>
        <button type="button" class="btn btn--ghost" data-config="kopiuj">${ikona('copy')}Kopiuj config</button>
      </div>
    </div>`;
}

// ───────── portfolio ─────────
const nazwaKat = (id) => dane.kategorie.find((k) => k.id === id)?.nazwa || id;
const miniatura = (p) => (p.obrazek ? `<img src="${esc(plikUrl(p.obrazek))}" alt="" loading="lazy">` : okladka(p));

async function portfolio() {
  const el = $('#pf-lista');
  try {
    const r = await wywolaj('admin/portfolio');
    stan.projekty = r.projekty;
    rysujPortfolio();
  } catch (e) {
    if (e.status !== 401) el.innerHTML = `<div class="pusty-stan">${ikona('alert')}<p>${esc(e.message)}</p></div>`;
  }
}

function rysujPortfolio() {
  const el = $('#pf-lista');
  if (!stan.projekty.length) {
    el.innerHTML = `<div class="pusty-stan">${ikona('grid')}<p>Portfolio jest puste. Dodaj pierwszy projekt – od razu pojawi się na stronie.</p></div>`;
    return;
  }
  el.innerHTML = stan.projekty
    .map(
      (p, i) => `
    <div class="pf-wiersz ${p.widoczny ? '' : 'ukryty'}" data-id="${esc(p.id)}">
      <div class="pf-wiersz__min">${miniatura(p)}</div>
      <div class="pf-wiersz__tytul"><b>${esc(p.tytul)}</b><small>${esc(nazwaKat(p.kategoria))}${p.wynik ? ` · ${esc(p.wynik)}` : ''}</small></div>
      <div class="pf-wiersz__akcje">
        <button type="button" class="ikona-btn" data-akcja="gora" aria-label="W górę" ${i === 0 ? 'disabled' : ''}>${ikona('arrow-up')}</button>
        <button type="button" class="ikona-btn" data-akcja="dol" aria-label="W dół" ${i === stan.projekty.length - 1 ? 'disabled' : ''}>${ikona('arrow-down')}</button>
        <button type="button" class="ikona-btn ${p.wyrozniony ? 'wlaczony' : ''}" data-akcja="wyroznij" aria-pressed="${p.wyrozniony}" aria-label="Wyróżnij" title="Wyróżniony">${ikona('star')}</button>
        <button type="button" class="ikona-btn ${p.widoczny ? 'wlaczony' : ''}" data-akcja="widocznosc" aria-pressed="${p.widoczny}" aria-label="Widoczny na stronie" title="${p.widoczny ? 'Widoczny' : 'Ukryty'}">${ikona(p.widoczny ? 'eye' : 'eye-off')}</button>
        <button type="button" class="btn btn--ghost" data-akcja="edytuj">${ikona('edit')}Edytuj</button>
      </div>
    </div>`,
    )
    .join('');
}

async function akcjaProjektu(e) {
  const b = e.target.closest('[data-akcja]');
  if (!b) return;
  const id = b.closest('[data-id]').dataset.id;
  const i = stan.projekty.findIndex((p) => p.id === id);
  const p = stan.projekty[i];
  if (!p) return;
  const a = b.dataset.akcja;
  if (a === 'edytuj') return edytujProjekt(p);
  try {
    if (a === 'gora' || a === 'dol') {
      const j = a === 'gora' ? i - 1 : i + 1;
      if (j < 0 || j >= stan.projekty.length) return;
      [stan.projekty[i], stan.projekty[j]] = [stan.projekty[j], stan.projekty[i]];
      rysujPortfolio();
      $(`[data-id="${CSS.escape(id)}"]`, $('#pf-lista'))?.animate([{ background: 'rgba(255,255,255,.12)' }, { background: 'transparent' }], { duration: 700 });
      await wywolaj('admin/portfolio/kolejnosc', { metoda: 'POST', dane: { ids: stan.projekty.map((x) => x.id) } });
      return;
    }
    const zmiana = a === 'wyroznij' ? { wyrozniony: !p.wyrozniony } : { widoczny: !p.widoczny };
    const r = await wywolaj(`admin/portfolio/${encodeURIComponent(id)}`, { metoda: 'PATCH', dane: zmiana });
    stan.projekty[i] = r.projekt;
    rysujPortfolio();
    tost(a === 'wyroznij' ? (r.projekt.wyrozniony ? 'Projekt wyróżniony' : 'Wyróżnienie zdjęte') : r.projekt.widoczny ? 'Projekt widać na stronie' : 'Projekt ukryty', a === 'wyroznij' ? 'star' : 'eye');
  } catch (err) {
    if (err.status !== 401) {
      tost(err.message, 'alert');
      portfolio();
    }
  }
}

function edytujProjekt(p) {
  stan.projekt = p;
  stan.okladkaNowa = null;
  stan.usunOkladke = false;
  const panelEl = $('.szuflada__panel', szufladaPf);
  panelEl.innerHTML = `
    <div class="szuflada__gora"><h2>${p ? 'Edytuj projekt' : 'Nowy projekt'}</h2><button type="button" class="zamknij" data-zamknij aria-label="Zamknij">${ikona('x')}</button></div>
    <form class="pf-form" id="pf-form" novalidate>
      <div class="pole">
        <span>Okładka <small>JPG/PNG/WebP – zmniejszymy ją sami</small></span>
        <label class="upusc pf-okladka" id="pf-okladka">
          <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden>
          <div class="pf-okladka__podglad">${p ? miniatura(p) : okladka({ tytul: 'Nowy projekt', kategoria: 'boty' })}</div>
          <span>${ikona('upload')}Kliknij albo upuść obrazek</span>
        </label>
        <button type="button" class="link-btn" data-usun-okladke ${p?.obrazek ? '' : 'hidden'}>${ikona('trash')}Usuń okładkę (zostanie generowana)</button>
      </div>
      <label class="pole"><span>Tytuł</span><input name="tytul" maxlength="80" required value="${esc(p?.tytul || '')}" placeholder="np. NitroLand™ – bot sklepu"></label>
      <div class="pole"><span>Kategoria</span><div class="chipy-wybor" id="pf-kat">${dane.kategorie.map((k, i) => `<button type="button" data-kat="${k.id}" class="${(p ? p.kategoria === k.id : i === 0) ? 'zaznaczony' : ''}">${esc(k.nazwa)}</button>`).join('')}</div></div>
      <label class="pole"><span>Opis <small>max 2000 znaków</small></span><textarea name="opis" rows="5" maxlength="2000" placeholder="Co zrobiliśmy, jakie moduły, co było najtrudniejsze...">${esc(p?.opis || '')}</textarea></label>
      <div class="pf-form__dwa">
        <label class="pole"><span>Wynik <small>opcjonalnie</small></span><input name="wynik" maxlength="60" value="${esc(p?.wynik || '')}" placeholder="np. 1200+ ticketów"></label>
        <label class="pole"><span>Link <small>opcjonalnie</small></span><input name="link" maxlength="300" value="${esc(p?.link || '')}" placeholder="https://..."></label>
      </div>
      <label class="pole"><span>Tagi <small>po przecinku, max 8</small></span><input name="tagi" maxlength="220" value="${esc((p?.tagi || []).join(', '))}" placeholder="Components V2, MongoDB, Tickety"></label>
      <div class="pf-form__przel">
        <label class="przelacznik"><input type="checkbox" name="wyrozniony" ${p?.wyrozniony ? 'checked' : ''}><i></i>Wyróżniony</label>
        <label class="przelacznik"><input type="checkbox" name="widoczny" ${!p || p.widoczny ? 'checked' : ''}><i></i>Widoczny na stronie</label>
      </div>
      <div class="szuflada__akcje">
        <button type="submit" class="btn btn--bialy">${ikona('check')}${p ? 'Zapisz zmiany' : 'Dodaj projekt'}</button>
        ${p ? `<a class="btn btn--ghost" href="portfolio.html?projekt=${encodeURIComponent(p.id)}" target="_blank" rel="noopener">${ikona('eye')}Na stronie</a><button type="button" class="btn btn--ghost btn--usun" data-usun-pf>${ikona('trash')}Usuń</button>` : ''}
      </div>
    </form>`;
  szufladaPf.classList.add('otwarte');
  szufladaPf.setAttribute('aria-hidden', 'false');
  document.documentElement.style.overflow = 'hidden';
  const strefa = $('#pf-okladka', panelEl);
  const wejscie = $('input[type=file]', strefa);
  const wczytaj = async (plik) => {
    if (!plik) return;
    strefa.classList.add('laduje');
    try {
      stan.okladkaNowa = await okladkaPliku(plik);
      stan.usunOkladke = false;
      $('.pf-okladka__podglad', strefa).innerHTML = `<img src="${stan.okladkaNowa}" alt="">`;
      $('[data-usun-okladke]', panelEl).hidden = false;
    } catch (err) {
      tost(err.message, 'alert');
    } finally {
      strefa.classList.remove('laduje');
      wejscie.value = '';
    }
  };
  wejscie.addEventListener('change', () => wczytaj(wejscie.files[0]));
  strefa.addEventListener('dragover', (e) => {
    e.preventDefault();
    strefa.classList.add('nad');
  });
  strefa.addEventListener('dragleave', () => strefa.classList.remove('nad'));
  strefa.addEventListener('drop', (e) => {
    e.preventDefault();
    strefa.classList.remove('nad');
    wczytaj(e.dataTransfer.files[0]);
  });
  setTimeout(() => $('[name=tytul]', panelEl)?.focus(), 80);
}

function zamknijPf() {
  if (!szufladaPf.classList.contains('otwarte')) return;
  szufladaPf.classList.remove('otwarte');
  szufladaPf.setAttribute('aria-hidden', 'true');
  document.documentElement.style.overflow = '';
  stan.projekt = null;
  stan.okladkaNowa = null;
}

szufladaPf.addEventListener('click', async (e) => {
  if (e.target === szufladaPf || e.target.closest('[data-zamknij]')) return zamknijPf();
  const panelEl = $('.szuflada__panel', szufladaPf);
  const k = e.target.closest('#pf-kat [data-kat]');
  if (k) {
    $$('#pf-kat button', panelEl).forEach((x) => x.classList.toggle('zaznaczony', x === k));
    if (!stan.okladkaNowa && (!stan.projekt?.obrazek || stan.usunOkladke)) $('.pf-okladka__podglad', panelEl).innerHTML = okladka({ tytul: $('[name=tytul]', panelEl).value || 'Nowy projekt', kategoria: k.dataset.kat });
    return;
  }
  const uo = e.target.closest('[data-usun-okladke]');
  if (uo) {
    stan.okladkaNowa = null;
    stan.usunOkladke = !!stan.projekt?.obrazek;
    uo.hidden = true;
    $('.pf-okladka__podglad', panelEl).innerHTML = okladka({ tytul: $('[name=tytul]', panelEl).value || 'Nowy projekt', kategoria: $('#pf-kat .zaznaczony', panelEl)?.dataset.kat });
    return;
  }
  const u = e.target.closest('[data-usun-pf]');
  if (u && stan.projekt) {
    if (!u.classList.contains('potwierdz')) {
      u.classList.add('potwierdz');
      u.innerHTML = `${ikona('alert')}Na pewno?`;
      setTimeout(() => {
        if (u.isConnected) {
          u.classList.remove('potwierdz');
          u.innerHTML = `${ikona('trash')}Usuń`;
        }
      }, 4000);
      return;
    }
    try {
      await wywolaj(`admin/portfolio/${encodeURIComponent(stan.projekt.id)}`, { metoda: 'DELETE' });
      stan.projekty = stan.projekty.filter((x) => x.id !== stan.projekt.id);
      zamknijPf();
      rysujPortfolio();
      tost('Projekt usunięty', 'trash');
    } catch (err) {
      if (err.status !== 401) tost(err.message, 'alert');
    }
  }
});

szufladaPf.addEventListener('submit', async (e) => {
  if (e.target.id !== 'pf-form') return;
  e.preventDefault();
  const f = e.target;
  const btn = $('button[type=submit]', f);
  const tytul = f.tytul.value.trim();
  if (tytul.length < 2) {
    f.tytul.closest('.pole').classList.add('blad');
    f.tytul.focus();
    return tost('Tytuł musi mieć co najmniej 2 znaki.', 'alert');
  }
  f.tytul.closest('.pole').classList.remove('blad');
  const daneP = {
    tytul,
    kategoria: $('#pf-kat .zaznaczony', f)?.dataset.kat,
    opis: f.opis.value.trim(),
    wynik: f.wynik.value.trim(),
    link: f.link.value.trim(),
    tagi: f.tagi.value.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 8),
    wyrozniony: f.wyrozniony.checked,
    widoczny: f.widoczny.checked,
  };
  if (stan.okladkaNowa) daneP.obrazek = base64(stan.okladkaNowa);
  else if (stan.usunOkladke) daneP.usunObrazek = true;
  btn.classList.add('laduje');
  try {
    const p = stan.projekt;
    const r = p ? await wywolaj(`admin/portfolio/${encodeURIComponent(p.id)}`, { metoda: 'PATCH', dane: daneP }) : await wywolaj('admin/portfolio', { metoda: 'POST', dane: daneP });
    if (p) stan.projekty = stan.projekty.map((x) => (x.id === p.id ? r.projekt : x));
    else stan.projekty.unshift(r.projekt);
    zamknijPf();
    rysujPortfolio();
    tost(p ? 'Zapisano projekt' : 'Projekt dodany – już jest na stronie', 'check');
  } catch (err) {
    if (err.status !== 401) tost(err.message, 'alert');
  } finally {
    btn.classList.remove('laduje');
  }
});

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
