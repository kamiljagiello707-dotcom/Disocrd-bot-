// FluxCode – status zamówienia po kodzie FLX-XXXX-XXXX
import { start, ikona, esc, zl, $, api, pamiec, kopiuj } from './core.js';

const { dane } = await start();
const MOJE = 'flx-zamowienia';
const KOD = /^FLX-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const IKONY = { nowe: 'package', wycena: 'chat', oplacone: 'card', realizacja: 'code', testy: 'shield', gotowe: 'rocket' };
const data = (d) => new Date(d).toLocaleString('pl-PL', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

const input = $('#kod');
const wynik = $('#wynik');

// wpisywanie: same duże litery/cyfry i myślniki w dobrych miejscach
function normalizuj(v) {
  let t = v.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (t.startsWith('FLX')) t = t.slice(3);
  t = t.slice(0, 8);
  return t ? `FLX-${t.slice(0, 4)}${t.length > 4 ? `-${t.slice(4)}` : ''}` : '';
}
input.addEventListener('input', () => {
  const poz = input.value.length;
  input.value = normalizuj(input.value);
  if (poz < input.value.length) input.setSelectionRange(input.value.length, input.value.length);
});

function rysujOstatnie() {
  const moje = pamiec.get(MOJE, []);
  const el = $('#ostatnie');
  if (!Array.isArray(moje) || !moje.length) {
    el.hidden = true;
    return;
  }
  el.hidden = false;
  el.innerHTML = `<span>Twoje zamówienia:</span>${moje.filter((k) => KOD.test(k)).map((k) => `<button type="button" data-kod="${esc(k)}">${esc(k)}</button>`).join('')}`;
}
$('#ostatnie').addEventListener('click', (e) => {
  const b = e.target.closest('[data-kod]');
  if (!b) return;
  input.value = b.dataset.kod;
  szukaj(b.dataset.kod);
});

const pusty = (ik, tytul, tekst, akcja = '') => `<div class="pusty-stan karta">${ikona(ik)}<h3>${tytul}</h3><p>${tekst}</p>${akcja}</div>`;

async function szukaj(kod) {
  if (!KOD.test(kod)) {
    wynik.innerHTML = pusty('alert', 'Coś nie tak z kodem', 'Kod wygląda tak: <b>FLX-XXXX-XXXX</b> – znajdziesz go na ekranie po zamówieniu.');
    return;
  }
  history.replaceState(null, '', `?kod=${kod}`);
  wynik.innerHTML = `<div class="pusty-stan">${ikona('refresh', 'kreci')}<p>Szukam zamówienia...</p></div>`;
  try {
    const z = await api(`zamowienia/${encodeURIComponent(kod)}`);
    const moje = pamiec.get(MOJE, []);
    pamiec.set(MOJE, [z.kod, ...(Array.isArray(moje) ? moje.filter((k) => k !== z.kod) : [])].slice(0, 6));
    rysujOstatnie();
    rysuj(z);
  } catch (e) {
    if (e.offline) wynik.innerHTML = pusty('chat', 'Status chwilowo niedostępny', 'Serwer zamówień nie odpowiada. Zapytaj o status na Discordzie – podaj swój kod.', `<a class="btn btn--ghost" href="${esc(dane.discord)}" target="_blank" rel="noopener">${ikona('chat')}Discord</a>`);
    else wynik.innerHTML = pusty(e.status === 404 ? 'search' : 'alert', e.status === 404 ? 'Nie znaleźliśmy tego kodu' : 'Ups', esc(e.message));
  }
}

function rysuj(z) {
  const etapy = dane.statusy;
  const anulowane = z.status === 'anulowane';
  const teraz = etapy.findIndex((s) => s.id === z.status);
  const st = etapy[teraz];
  const c = z.ceny || {};
  const cena = c.doUstalenia ? `Wycena${c.suma ? ` + ${zl(c.suma)}` : ''}` : zl(c.doZaplaty);
  const kiedy = (id) => z.historia.filter((h) => h.status === id).at(-1)?.data;
  wynik.innerHTML = `
    <article class="karta status-karta">
      <div class="status-karta__gora">
        <div>
          <span class="etykieta">Zamówienie <button type="button" class="kod-maly" data-kopiuj="${esc(z.kod)}" title="Kopiuj kod">${esc(z.kod)}${ikona('copy')}</button></span>
          <h2>${anulowane ? 'Zamówienie anulowane' : esc(st?.nazwa || z.status)}</h2>
          <p class="szare">${anulowane ? 'To zamówienie zostało anulowane. Masz pytania? Napisz do nas na Discordzie.' : esc(st?.opis || '')}</p>
        </div>
        <span class="pigulka ${z.status === 'gotowe' ? 'pigulka--biala' : ''}">${anulowane ? 'Anulowane' : `Etap ${teraz + 1} / ${etapy.length}`}</span>
      </div>
      ${
        anulowane
          ? ''
          : `<div class="os-czasu" style="--etapy:${etapy.length}">
        <i class="os-czasu__pasek"></i>
        ${etapy
          .map((e, i) => {
            const d = kiedy(e.id);
            return `<div class="etap ${i <= teraz ? 'zrobiony' : ''} ${i === teraz && e.id !== 'gotowe' ? 'teraz' : ''}" style="--i:${i}"><i>${ikona(i < teraz ? 'check' : IKONY[e.id] || 'clock')}</i><div><b>${esc(e.nazwa)}</b>${d ? `<small>${data(d)}</small>` : ''}</div></div>`;
          })
          .join('')}
      </div>`
      }
      <div class="status-karta__dane">
        <div><span>Projekt</span><strong>${esc(z.projekt)}</strong></div>
        <div><span>Pakiet</span><strong>${esc(z.kategoria)} · ${esc(z.pakiet)}</strong></div>
        ${z.kreator ? `<div><span>Kreator</span><strong>${esc(z.kreator.nazwa)} <small>· ${z.kreator.moduly} modułów · ${z.kreator.emotki} emotek</small></strong></div>` : ''}
        <div><span>Do zapłaty</span><strong>${cena}${c.miesiecznie ? ` <small>+ ${c.miesiecznie} zł/mies.</small>` : ''}</strong></div>
        <div><span>Złożone</span><strong>${data(z.utworzono)}</strong></div>
      </div>
      ${z.dodatki.length ? `<div class="chipy">${z.dodatki.map((d) => `<span>${ikona('plus')}${esc(d)}</span>`).join('')}</div>` : ''}
      ${z.notatka ? `<div class="notatka"><span>Wiadomość od FluxCode</span><p>${esc(z.notatka)}</p></div>` : ''}
      <div class="status-karta__dol">
        <span class="szare">Ostatnia zmiana: ${data(z.zaktualizowano)}</span>
        <a class="btn btn--ghost" href="${esc(dane.discord)}" target="_blank" rel="noopener">${ikona('chat')}Pytanie? Discord</a>
      </div>
    </article>`;
  // pasek osi czasu rośnie po narysowaniu
  const pasek = $('.os-czasu__pasek', wynik);
  if (pasek) requestAnimationFrame(() => requestAnimationFrame(() => (pasek.style.width = `${(Math.max(0, teraz) / (etapy.length - 1)) * 84}%`)));
}

wynik.addEventListener('click', (e) => {
  const b = e.target.closest('[data-kopiuj]');
  if (b) kopiuj(b.dataset.kopiuj);
});
$('#szukaj').addEventListener('submit', (e) => {
  e.preventDefault();
  input.value = normalizuj(input.value);
  szukaj(input.value);
});

rysujOstatnie();
const zUrl = normalizuj(new URLSearchParams(location.search).get('kod') || '');
if (zUrl) {
  input.value = zUrl;
  szukaj(zUrl);
}
