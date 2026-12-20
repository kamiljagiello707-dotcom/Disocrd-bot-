// FluxCode – interaktywne demo: okno Discorda z panelami bota (Components V2) i panel WWW
import { ikona, logo, esc, $, $$, licz, ruchOk } from './core.js';

const MARKA = 'FLUXCODE™';
const godzina = () => new Date().toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' });
const czekaj = (ms) => new Promise((r) => setTimeout(r, ruchOk ? ms : 0));
const losowyId = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');

// ikonka „w ramce” jak emotka na Discordzie
const em = (n) => `<span class="em">${ikona(n)}</span>`;
const pig = (t) => `<code>${esc(t)}</code>`;
const wz = (t) => `<span class="wzmianka">@${esc(t)}</span>`;
// ︲ rysujemy jako cienką kreskę (w zwykłych fontach ten znak jest malutki)
const sep = (html) => html.replaceAll('︲', '<span class="sep" aria-hidden="true"></span>');

// ───────── budowanie panelu V2 ─────────
function panel({ tytul, ik = 'logo', gora = '', dane = '', dol = '', akcja = '', baner = '', stopka = '', miniatura = '' }) {
  const czesci = [`<div class="v2__h">${ik === 'logo' ? logo('v2__logo') : ikona(ik)}<span>︲${MARKA}&nbsp; × &nbsp;${esc(tytul)}</span></div>`];
  const tresc = [gora && `<blockquote>${gora}</blockquote>`, dane && `<blockquote>${dane}</blockquote>`, dol && `<blockquote class="szary">${dol}</blockquote>`].filter(Boolean).join('');
  if (tresc) czesci.push(miniatura ? `<div class="v2__sekcja"><div class="v2__tresc">${tresc}</div>${miniatura}</div>` : tresc);
  if (akcja) czesci.push(akcja);
  if (baner) czesci.push(`<div class="v2__baner">${logo()}<span>${esc(baner)}</span></div>`);
  czesci.push(`<div class="v2__stopka">${MARKA}︲© ${new Date().getFullYear()}${stopka ? ` × ${esc(stopka)}` : ''}</div>`);
  return `<div class="v2">${czesci.join('<hr>')}</div>`;
}
const select = (id, placeholder, opcje) => `
  <div class="v2__select" data-select="${id}">
    <div class="v2__opcje" role="listbox">${opcje.map((o) => `<button type="button" role="option" data-opcja="${esc(o.id)}">${ikona(o.ik)}<span>︲${esc(o.nazwa)}</span></button>`).join('')}</div>
    <button type="button" aria-haspopup="listbox" data-kursor>${ikona('search')}<span>${esc(placeholder)}</span>${ikona('chevron')}</button>
  </div>`;
const przycisk = (akcja, ik, tekst, styl = '') => `<button type="button" class="v2__btn ${styl}" data-akcja="${akcja}">${ikona(ik)}<span>︲${esc(tekst)}</span></button>`;
const przyciski = (html, kolumna = false) => `<div class="v2__przyciski ${kolumna ? 'v2__przyciski--kolumna' : ''}">${html}</div>`;

// ───────── wiadomości ─────────
const BOT = { nazwa: 'FluxBot', bot: true };
const TY = { nazwa: 'Ty', av: 'TY' };
const SUPPORT = { nazwa: 'Support', av: 'S', rola: true };

function wiadomosc(autor, tresc, { efemeryczna = false, id = '', reakcja = '' } = {}) {
  const av = autor.bot ? `<div class="wiad__av">${logo()}</div>` : `<div class="wiad__av wiad__av--user">${esc(autor.av)}</div>`;
  return `<div class="wiad ${efemeryczna ? 'wiad--efem' : ''}" ${id ? `id="${id}"` : ''}>
    ${av}
    <div class="wiad__body">
      <div class="wiad__kto">${esc(autor.nazwa)}${autor.bot ? '<small>APP</small>' : ''}${autor.rola ? '<small class="ciemna">ZESPÓŁ</small>' : ''}<time>Dzisiaj o ${godzina()}</time></div>
      <div class="wiad__tekst">${sep(tresc)}</div>
      ${reakcja}
      ${efemeryczna ? `<div class="efemeryczna">${ikona('eye')}Tylko Ty widzisz tę wiadomość · <button type="button" data-akcja="odrzuc">Odrzuć</button></div>` : ''}
    </div>
  </div>`;
}

export function demo(dcRoot, wwwRoot, dane) {
  discord(dcRoot, dane);
  panelWww(wwwRoot);
}

// ═════════════════════════ DISCORD ═════════════════════════
function discord(root, dane) {
  const boty = dane.kategorie.find((k) => k.id === 'boty');
  const strony = dane.kategorie.find((k) => k.id === 'strony');
  const cena = (p) => (p.cena === null ? 'Wycena' : `${p.cena} zł`);
  const stan = { kanal: 'cennik', ticket: null, legit: 142, opinie: 87, wydane: 0, zamowienia: [], przejety: false };

  const KANALY = {
    cennik: { nazwa: 'cennik', ik: 'tag', opis: 'Wszystkie pakiety i ceny' },
    ticket: { nazwa: 'stwórz-ticket', ik: 'ticket', opis: 'Zamówienia i pomoc' },
    klient: { nazwa: 'panel-klienta', ik: 'user', opis: 'Twoje zamówienia i statystyki' },
    legit: { nazwa: () => `legit-check→${stan.legit}`, ik: 'shield', opis: 'Wzór: +rep @FluxCode produkt · kwota' },
    opinie: { nazwa: () => `opinie→${stan.opinie}`, ik: 'star', opis: 'Co mówią klienci' },
  };
  const nazwaKanalu = (id) => (id === 'tk' ? `zakup-ty` : typeof KANALY[id].nazwa === 'function' ? KANALY[id].nazwa() : KANALY[id].nazwa);

  // treść startowa każdego kanału (stały panel bota)
  const PANELE = {
    cennik: () =>
      panel({
        tytul: 'CENNIK',
        ik: 'cart',
        gora: `${em('cart')}︲<b>Szukasz bota</b> pod swój shop albo <u>stronę</u>, która <b>robi wrażenie</b>? Mamy <b><u>gotowe pakiety</u></b> od ${pig('20 zł')}!`,
        dol: `${em('arrow')}︲<b>Wybierz</b> kategorię, która Cię <b><u>interesuje</u></b>, poniżej!`,
        akcja: select('cennik', 'Wybierz kategorię, która Cię interesuje...', [
          { id: 'boty', nazwa: 'Boty Discord', ik: 'bot' },
          { id: 'strony', nazwa: 'Strony WWW', ik: 'globe' },
          { id: 'dodatki', nazwa: 'Dodatki', ik: 'plus' },
        ]),
        baner: 'CENNIK',
        stopka: 'Cennik',
      }),
    ticket: () =>
      panel({
        tytul: 'TICKETY',
        ik: 'ticket',
        gora: `${em('ticket')}︲<b>Chcesz zamówić</b> bota albo stronę? A może <b>potrzebujesz pomocy</b> od <u>naszego zespołu</u>?`,
        dol: `${em('arrow')}︲<b>Wybierz</b> kategorię ticketa <b><u>poniżej</u></b>, a my ogarniemy resztę!`,
        akcja: select('ticket', 'Wybierz kategorię ticketa...', [
          { id: 'bot', nazwa: 'Zakup Bota', ik: 'bot' },
          { id: 'www', nazwa: 'Zakup Strony', ik: 'globe' },
          { id: 'pomoc', nazwa: 'Pomoc', ik: 'headset' },
          { id: 'wspolpraca', nazwa: 'Współpraca', ik: 'users' },
        ]),
        baner: 'STWÓRZ TICKET',
        stopka: 'Tickety',
      }),
    klient: () =>
      panel({
        tytul: 'PANEL KLIENTA',
        ik: 'user',
        gora: `${em('user')}︲<b>Ciekawi Cię</b>, ile wydałeś <b>u nas</b> swojej <u>kaski</u>? Albo <b><u>interesuje Cię</u></b> topka <b>naszych</b> klientów?`,
        dol: `${em('arrow')}︲<b>Wybierz</b> opcję, którą <b><u>jesteś zainteresowany</u></b>, poniżej!`,
        akcja: select('klient', 'Wybierz opcję, którą jesteś zainteresowany...', [
          { id: 'staty', nazwa: 'Moje Statystyki', ik: 'chart' },
          { id: 'historia', nazwa: 'Historia Zamówień', ik: 'package' },
          { id: 'topka', nazwa: 'Topka Klientów', ik: 'star' },
        ]),
        baner: 'PANEL KLIENTA',
        stopka: 'Panel Klienta',
      }),
    legit: () =>
      panel({
        tytul: 'LEGIT CHECK',
        ik: 'shield',
        gora: `${em('check')}︲Uważasz, że <b>jesteśmy <u>LEGIT</u></b>? Zostaw <b>+rep</b> <u>pod</u> tym panelem!`,
        dane: `<b>Wzór</b>︲${pig('+rep @FluxCode Bot Shop · 30 zł')}`,
        dol: `${em('alert')}︲<b>Wiadomość</b> niezgodna ze wzorem <b><u>zniknie</u></b> automatycznie.`,
        akcja: przyciski(przycisk('rep', 'send', 'Wyślij +rep (demo)', 'v2__btn--b')),
        stopka: 'Legit Check',
      }),
    opinie: () =>
      panel({
        tytul: 'OPINIE',
        ik: 'star',
        gora: `${em('star')}︲<b>Wystawiając</b> nam <u>opinię</u> dajesz <b>innym</b> znać, co Cię u nas <b><u>zadowoliło</u></b>.`,
        dol: `${em('arrow')}︲<b>Kliknij</b> przycisk <b><u>poniżej</u></b>, żeby napisać opinię!`,
        akcja: przyciski(przycisk('opinia', 'smile', 'Kliknij, aby wystawić opinię!')),
        stopka: 'Opinie',
      }),
  };

  // historia wiadomości w każdym kanale (tylko w pamięci strony – to demo)
  const historia = {};
  for (const k of Object.keys(PANELE)) historia[k] = [wiadomosc(BOT, PANELE[k]())];

  root.innerHTML = `
    <div class="dc">
      <div class="dc__serwery">
        <div class="dc__serwer aktywny" title="FluxCode">${logo()}</div>
        <div class="dc__serwer">${ikona('cart')}</div>
        <div class="dc__serwer">${ikona('exchange')}</div>
        <div class="dc__serwer">${ikona('plus')}</div>
      </div>
      <nav class="dc__kanaly" aria-label="Kanały"></nav>
      <div class="dc__czat">
        <div class="dc__gora"></div>
        <div class="dc__wiad" aria-live="polite"></div>
        <div class="pisze" aria-hidden="true"></div>
        <div class="dc__pole">${ikona('plus')}<span class="pole-tekst"></span></div>
      </div>
    </div>
    <div class="modal-dc" role="dialog" aria-modal="true" aria-label="Formularz"><form class="modal-dc__okno" novalidate></form></div>`;

  const kanalyEl = $('.dc__kanaly', root);
  const goraEl = $('.dc__gora', root);
  const wiadEl = $('.dc__wiad', root);
  const piszeEl = $('.pisze', root);
  const modal = $('.modal-dc', root);
  const form = $('form', modal);

  function rysujKanaly(nowy = '') {
    const pozycja = (id, ik) => `<button type="button" class="dc__kanal ${stan.kanal === id ? 'aktywny' : ''} ${nowy === id ? 'nowy' : ''}" data-kanal="${id}">${ikona(ik)}<span>${esc(nazwaKanalu(id))}</span></button>`;
    kanalyEl.innerHTML = `
      <div class="dc__nazwa">${logo()}FluxCode</div>
      <div class="dc__kat">Sklep</div>
      ${['cennik', 'ticket', 'klient'].map((id) => pozycja(id, KANALY[id].ik)).join('')}
      <div class="dc__kat">Zaufanie</div>
      ${['legit', 'opinie'].map((id) => pozycja(id, KANALY[id].ik)).join('')}
      ${stan.ticket ? `<div class="dc__kat">Tickety</div>${pozycja('tk', 'lock')}` : ''}`;
  }

  function rysujCzat() {
    const id = stan.kanal;
    goraEl.innerHTML = `${ikona('hash')}<span>${esc(nazwaKanalu(id))}</span><small>${esc(id === 'tk' ? 'Ticket · widzisz go tylko Ty i zespół' : KANALY[id].opis)}</small>`;
    wiadEl.innerHTML = historia[id].join('');
    $('.pole-tekst', root).textContent = id === 'tk' ? 'Napisz na #zakup-ty' : `Tylko bot może pisać na #${nazwaKanalu(id)}`;
    wiadEl.scrollTop = wiadEl.scrollHeight;
  }

  function przelacz(id) {
    if (!historia[id]) return;
    stan.kanal = id;
    zamknijSelecty();
    rysujKanaly();
    rysujCzat();
  }

  function dodaj(kanal, html) {
    historia[kanal].push(html);
    if (stan.kanal === kanal) {
      wiadEl.insertAdjacentHTML('beforeend', html);
      wiadEl.scrollTo({ top: wiadEl.scrollHeight, behavior: ruchOk ? 'smooth' : 'auto' });
    }
  }

  let piszeLicznik = 0;
  async function botPisze(kanal, html, ms = 750, autor = BOT) {
    piszeLicznik++;
    if (stan.kanal === kanal) piszeEl.innerHTML = `<i></i><i></i><i></i><span><b>${esc(autor.nazwa)}</b> pisze...</span>`;
    await czekaj(ms);
    if (--piszeLicznik === 0) piszeEl.innerHTML = '';
    dodaj(kanal, typeof html === 'function' ? html() : html);
  }

  function zamknijSelecty(poza) {
    $$('.v2__select.otwarte', root).forEach((s) => s !== poza && s.classList.remove('otwarte'));
  }

  // ───────── modal ─────────
  let poWyslaniu = null;
  function otworzModal(tytul, pola, cb) {
    form.innerHTML = `<h4>${sep(esc(tytul))}</h4>${pola}<div class="modal-dc__akcje"><button type="button" class="v2__btn" data-akcja="anuluj">Anuluj</button><button type="submit" class="v2__btn v2__btn--b">Wyślij</button></div>`;
    poWyslaniu = cb;
    modal.classList.add('otwarte');
    setTimeout(() => $('input, select, textarea', form)?.focus(), 60);
  }
  const zamknijModal = () => modal.classList.remove('otwarte');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const dane = Object.fromEntries(new FormData(form));
    const blad = $$('[required]', form).find((p) => !String(p.value).trim());
    if (blad) {
      blad.classList.add('blad');
      blad.focus();
      return;
    }
    zamknijModal();
    poWyslaniu?.(dane);
  });
  modal.addEventListener('click', (e) => {
    if (e.target === modal || e.target.closest('[data-akcja="anuluj"]')) zamknijModal();
  });
  modal.addEventListener('keydown', (e) => e.key === 'Escape' && zamknijModal());
  form.addEventListener('input', (e) => e.target.classList.remove('blad'));

  // ───────── akcje z menu ─────────
  const KATEGORIE_TICKETA = { bot: 'Zakup Bota', www: 'Zakup Strony', pomoc: 'Pomoc', wspolpraca: 'Współpraca' };

  function wybor(select, opcja) {
    const kanal = stan.kanal;
    if (select === 'cennik') {
      const lista = opcja === 'dodatki' ? dane.dodatki.map((d) => ({ nazwa: d.nazwa, cena: `+${d.cena} zł${d.okres ? ` / ${d.okres}` : ''}` })) : (opcja === 'boty' ? boty : strony).pakiety.map((p) => ({ nazwa: p.nazwa, cena: cena(p) }));
      const tytul = opcja === 'boty' ? 'BOTY DISCORD' : opcja === 'strony' ? 'STRONY WWW' : 'DODATKI';
      botPisze(kanal, wiadomosc(BOT, panel({ tytul, ik: opcja === 'boty' ? 'bot' : opcja === 'strony' ? 'globe' : 'plus', dane: lista.map((p) => `<b>${esc(p.nazwa)}</b>︲${pig(p.cena)}`).join('<br>'), dol: `${em('arrow')}︲<b>Chcesz zamówić?</b> Otwórz ticket na <u>#stwórz-ticket</u>!`, stopka: 'Cennik' }), { efemeryczna: true }));
    } else if (select === 'ticket') {
      if (stan.ticket) {
        botPisze(kanal, wiadomosc(BOT, `${em('info')}︲Spokojnie, <b>już masz</b> otwarty ticket 👉 <button type="button" class="kanal-link" data-kanal="tk">#zakup-ty</button>`, { efemeryczna: true }), 400);
        return;
      }
      formularzTicketa(opcja);
    } else if (select === 'klient') {
      if (opcja === 'staty') {
        botPisze(kanal, wiadomosc(BOT, panel({ tytul: 'MOJE STATYSTYKI', ik: 'chart', dane: `<b>Zamówiłeś u nas za</b>︲${pig(`${stan.wydane.toFixed(2)} zł`)}<br><b>Zrealizowane zamówienia</b>︲${pig(String(stan.zamowienia.length))}<br><b>Ranga</b>︲${pig(stan.wydane ? 'Klient' : 'Brak')}`, stopka: 'Panel Klienta' }), { efemeryczna: true }));
      } else if (opcja === 'historia') {
        const t = stan.zamowienia.length ? stan.zamowienia.map((z) => `<b>${esc(z.nazwa)}</b>︲${pig(`${z.cena} zł`)} <span class="szare">${esc(z.id)}</span>`).join('<br>') : `${em('package')}︲Pusto tu jeszcze 👀 <b>Zamów coś</b> na <u>#stwórz-ticket</u> i wróć!`;
        botPisze(kanal, wiadomosc(BOT, panel({ tytul: 'HISTORIA ZAMÓWIEŃ', ik: 'package', dane: t, stopka: 'Panel Klienta' }), { efemeryczna: true }));
      } else {
        const top = [
          ['serwer_mc', 640],
          ['nitro.shop', 410],
          ['robux_house', 260],
          ['Ty', stan.wydane],
        ].sort((a, b) => b[1] - a[1]);
        botPisze(kanal, wiadomosc(BOT, panel({ tytul: 'TOPKA KLIENTÓW', ik: 'star', dane: top.map(([n, v], i) => `<b>#${i + 1}</b>︲${n === 'Ty' ? wz('Ty') : esc(n)} ${pig(`${v.toFixed(2)} zł`)}`).join('<br>'), dol: 'Dane przykładowe – tak to wygląda u Ciebie na serwerze.', stopka: 'Panel Klienta' }), { efemeryczna: true }));
      }
    } else if (select === 'ustawienia') {
      ustawieniaTicketa(opcja);
    }
  }

  function formularzTicketa(kat) {
    const pakiety = kat === 'bot' ? boty.pakiety : kat === 'www' ? strony.pakiety : null;
    const pola = pakiety
      ? `<label>Jaki pakiet Cię interesuje?<select name="pakiet">${pakiety.map((p) => `<option value="${p.id}" ${p.popularny ? 'selected' : ''}>${esc(p.nazwa)} — ${cena(p)}</option>`).join('')}</select></label>
         <label>Nazwa Twojego serwera / projektu<input name="projekt" maxlength="40" placeholder="np. NitroLand" required></label>`
      : `<label>${kat === 'pomoc' ? 'Opisz, w czym pomóc' : 'Co proponujesz?'}<input name="opis" maxlength="80" placeholder="Krótko i konkretnie" required></label>`;
    otworzModal(`Ticket︲${KATEGORIE_TICKETA[kat]}`, pola, (d) => utworzTicket(kat, d, pakiety));
  }

  async function utworzTicket(kat, d, pakiety) {
    const p = pakiety?.find((x) => x.id === d.pakiet);
    stan.ticket = { id: losowyId(), kat, pakiet: p || null, projekt: d.projekt || '', opis: d.opis || '', zrealizowany: false };
    stan.przejety = false;
    historia.tk = [];
    rysujKanaly('tk');
    botPisze('ticket', wiadomosc(BOT, `${em('check')}︲<b>Gotowe!</b> Twój ticket czeka tutaj 👉 <button type="button" class="kanal-link" data-kanal="tk">#zakup-ty</button>`, { efemeryczna: true }), 500);
    historia.tk.push(wiadomosc(BOT, `${wz('Ty')} ${wz('Support')}`));
    historia.tk.push(wiadomosc(BOT, podsumowanieTicketa(), { id: 'tk-podsum' }));
    await czekaj(2600);
    if (!stan.ticket) return;
    botPisze('tk', wiadomosc(SUPPORT, `Siema! 👋 Już ogarniam Twój ticket – ${p ? `<b>${esc(p.nazwa)}</b> to dobry wybór` : 'zaraz pomożemy'}. Kliknij <b>Ustawienia Ticketa</b>, żeby zobaczyć, co może zespół.`), 1200, SUPPORT);
  }

  function podsumowanieTicketa() {
    const t = stan.ticket;
    const wiersze = [`<b>ID Ticketa</b>︲${pig(t.id)}`, `<b>Kategoria Ticketa</b>︲${pig(KATEGORIE_TICKETA[t.kat])}`];
    if (t.pakiet) wiersze.push(`<b>Jaki pakiet Cię interesuje?</b>︲${pig(t.pakiet.nazwa)}`, `<b>Nazwa Twojego serwera / projektu</b>︲${pig(t.projekt)}`, `<b>Do zapłaty</b>︲${pig(cena(t.pakiet))}`);
    else wiersze.push(`<b>Opis</b>︲${pig(t.opis)}`);
    return panel({
      tytul: 'TICKET',
      ik: 'ticket',
      gora: `${em('user')}︲<b>Informacje O Użytkowniku:</b><br>» <b>Ping</b>︲${wz('Ty')}<br>» <b>TAG</b>︲${pig('ty_demo')}<br>» <b>ID Użytkownika</b>︲${pig('104857600000000000')}`,
      dane: `${em('info')}︲<b>Informacje O Zamówieniu:</b><br>${wiersze.map((w) => `» ${w}`).join('<br>')}`,
      miniatura: `<div class="v2__av">TY</div>`,
      akcja: przyciski(
        przycisk('zamknij', 'x', 'Zamknij Ticketa') + przycisk('ustawienia', 'gear', 'Ustawienia Ticketa') + przycisk('przejmij', 'lock', stan.przejety ? 'Odprzejmij Ticketa' : 'Przejmij Ticketa'),
        true,
      ),
      baner: 'TICKET',
      stopka: 'Ticket',
    });
  }
  const odswiezPodsumowanie = () => {
    historia.tk[1] = wiadomosc(BOT, podsumowanieTicketa(), { id: 'tk-podsum' });
    const el = $('#tk-podsum', root);
    if (el) el.outerHTML = historia.tk[1].replace('class="wiad ', 'class="wiad bez-animacji ');
  };

  function ustawieniaTicketa(opcja) {
    const t = stan.ticket;
    if (!t) return;
    if (opcja === 'cena') {
      otworzModal('Ustaw cenę', `<label>Kwota w zł<input name="kwota" inputmode="decimal" maxlength="6" placeholder="np. 35" required></label>`, (d) => {
        const k = Math.max(0, Math.min(9999, Number(String(d.kwota).replace(',', '.')) || 0));
        t.pakiet = { ...(t.pakiet || { nazwa: KATEGORIE_TICKETA[t.kat] }), cena: k };
        odswiezPodsumowanie();
        botPisze('tk', wiadomosc(BOT, `${em('card')}︲<b>Cena ustawiona</b>︲${pig(`${k.toFixed(2)} zł`)} – podsumowanie <u>zaktualizowane</u>.`), 500);
      });
    } else if (opcja === 'wezwij') {
      botPisze('tk', wiadomosc(BOT, `${em('alert')}︲${wz('Ty')} <b>zespół czeka</b> na Twoją odpowiedź <u>w tickecie</u>! (+ wiadomość na PV)`), 500);
    } else if (opcja === 'zrealizowano') {
      if (t.zrealizowany) return botPisze('tk', wiadomosc(BOT, `${em('info')}︲To zamówienie <b>już jest</b> zrealizowane 😉`, { efemeryczna: true }), 300);
      t.zrealizowany = true;
      const kwota = t.pakiet?.cena ?? 0;
      stan.wydane += kwota;
      stan.zamowienia.push({ id: t.id, nazwa: t.pakiet?.nazwa || KATEGORIE_TICKETA[t.kat], cena: kwota });
      botPisze('tk', wiadomosc(BOT, panel({ tytul: 'ZREALIZOWANO', ik: 'check', gora: `${em('check')}︲<b>Zamówienie zrealizowane!</b> Dzięki za <u>zakup</u> 🖤 Rola <b>Klient</b> nadana automatycznie.`, dane: `<b>Wzór legit checka</b>︲${pig(`+rep @FluxCode ${t.pakiet?.nazwa || 'Usługa'} · ${kwota} zł`)}`, dol: `${em('arrow')}︲<b>Wrzuć</b> legit checka na <u>#legit-check</u> – ticket zamknie się sam!`, stopka: 'Ticket' })), 700);
    }
  }

  async function zamknijTicket() {
    if (!stan.ticket) return;
    const t = stan.ticket;
    stan.ticket = null;
    await botPisze('tk', wiadomosc(BOT, `${em('clock')}︲<b>Zamykamy</b> ticket za ${pig('3 s')}. Dzięki, że <u>wpadłeś</u>! 👋`), 400);
    await czekaj(3000);
    delete historia.tk;
    if (stan.kanal === 'tk') stan.kanal = 'ticket';
    rysujKanaly();
    rysujCzat();
    botPisze('ticket', wiadomosc(BOT, `${em('mail')}︲Ticket ${pig(t.id)} <b>zamknięty</b> – transkrypt HTML poleciał Ci na <u>PV</u> 📄`, { efemeryczna: true }), 500);
  }

  // ───────── kliknięcia ─────────
  root.addEventListener('click', (e) => {
    const kanalBtn = e.target.closest('[data-kanal]');
    if (kanalBtn) return przelacz(kanalBtn.dataset.kanal);

    const sel = e.target.closest('.v2__select');
    const opcja = e.target.closest('[data-opcja]');
    if (opcja && sel) {
      sel.classList.remove('otwarte');
      return wybor(sel.dataset.select, opcja.dataset.opcja);
    }
    if (sel && e.target.closest('.v2__select > button')) {
      zamknijSelecty(sel);
      sel.classList.toggle('otwarte');
      return;
    }
    zamknijSelecty();

    const akcja = e.target.closest('[data-akcja]')?.dataset.akcja;
    if (!akcja) return;
    const kanal = stan.kanal;
    if (akcja === 'odrzuc') {
      const w = e.target.closest('.wiad');
      const i = [...wiadEl.children].indexOf(w);
      if (i > -1) historia[kanal].splice(i, 1);
      w.remove();
    } else if (akcja === 'rep') {
      const t = stan.zamowienia.at(-1);
      dodaj('legit', wiadomosc(TY, `+rep ${wz('FluxCode')} ${esc(t ? `${t.nazwa} · ${t.cena} zł` : 'Bot Shop · 30 zł')}`, { id: `rep-${Date.now()}` }));
      setTimeout(() => {
        const w = wiadEl.lastElementChild;
        if (stan.kanal === 'legit' && w) $('.wiad__body', w).insertAdjacentHTML('beforeend', `<div class="reakcja">${ikona('check')}1</div>`);
        historia.legit[historia.legit.length - 1] = w?.outerHTML.replace('class="wiad ', 'class="wiad bez-animacji ') ?? historia.legit.at(-1);
        stan.legit++;
        rysujKanaly();
        if (stan.kanal === 'legit') goraEl.querySelector('span').textContent = nazwaKanalu('legit');
        if (stan.ticket?.zrealizowany) {
          botPisze('tk', wiadomosc(BOT, `${em('check')}︲<b>Legit check</b> wpadł – dzięki! Ticket <u>zamyka się sam</u>.`), 400).then(zamknijTicket);
        }
      }, ruchOk ? 650 : 0);
    } else if (akcja === 'opinia') {
      otworzModal(
        'Wystaw opinię',
        `<label>Ocena<select name="ocena">${[5, 4, 3, 2, 1].map((n) => `<option value="${n}">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</option>`).join('')}</select></label>
         <label>Treść opinii<textarea name="tresc" rows="3" maxlength="200" placeholder="Jak poszła współpraca?" required></textarea></label>`,
        (d) => {
          const n = Math.max(1, Math.min(5, Number(d.ocena) || 5));
          stan.opinie++;
          rysujKanaly();
          botPisze(
            'opinie',
            wiadomosc(
              BOT,
              panel({
                tytul: 'OPINIA',
                ik: 'star',
                gora: `<b>Twórca Opinii</b>︲${wz('Ty')}<br><b>Treść</b>︲${pig(d.tresc)}`,
                dane: `<b>Ocena</b>︲${pig('★'.repeat(n) + '☆'.repeat(5 - n))}`,
                miniatura: `<div class="v2__av">TY</div>`,
                stopka: 'Opinie Klientów',
              }),
            ),
            600,
          ).then(() => stan.kanal === 'opinie' && (goraEl.querySelector('span').textContent = nazwaKanalu('opinie')));
          if (stan.kanal === 'opinie') goraEl.querySelector('span').textContent = nazwaKanalu('opinie');
        },
      );
    } else if (akcja === 'zamknij') {
      if (!stan.ticket) return;
      zamknijTicket();
    } else if (akcja === 'ustawienia') {
      if (!stan.ticket) return;
      botPisze(
        'tk',
        wiadomosc(
          BOT,
          panel({
            tytul: 'USTAWIENIA',
            ik: 'gear',
            gora: `${em('gear')}︲<b>Co chcesz</b> zrobić z tym <u>ticketem</u>?`,
            akcja: select('ustawienia', 'Wybierz akcję...', [
              { id: 'cena', nazwa: 'Ustaw Cenę', ik: 'card' },
              { id: 'wezwij', nazwa: 'Wezwij Klienta', ik: 'alert' },
              { id: 'zrealizowano', nazwa: 'Zrealizowano', ik: 'check' },
            ]),
            stopka: 'Ticket',
          }),
          { efemeryczna: true },
        ),
        400,
      );
    } else if (akcja === 'przejmij') {
      if (!stan.ticket) return;
      stan.przejety = !stan.przejety;
      odswiezPodsumowanie();
      botPisze('tk', wiadomosc(BOT, stan.przejety ? `${em('lock')}︲${wz('Support')} <b>przejął</b> Twój ticket – od teraz <u>on się Tobą zajmie</u> 😎` : `${em('lock')}︲${wz('Support')} <b>oddał</b> ticket – zaraz ktoś <u>przejmie</u>.`), 450);
    }
  });
  document.addEventListener('click', (e) => !root.contains(e.target) && zamknijSelecty());

  rysujKanaly();
  rysujCzat();
}

// ═════════════════════════ PANEL WWW ═════════════════════════
function panelWww(root) {
  const zl = (n) => `${Math.round(n).toLocaleString('pl-PL')} zł`;
  const DNI = ['Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'Sb', 'Nd'];
  let wykres = [38, 52, 44, 70, 61, 88, 76];
  const moduly = [
    { id: 'tickety', nazwa: 'Tickety + transkrypty', ik: 'ticket', on: true },
    { id: 'legit', nazwa: 'Legit check + licznik', ik: 'shield', on: true },
    { id: 'role', nazwa: 'Auto-role za zakupy', ik: 'users', on: true },
    { id: 'logi', nazwa: 'Logi serwera', ik: 'database', on: true },
    { id: 'konkursy', nazwa: 'Konkursy', ik: 'sparkles', on: false },
  ];
  const zamowienia = [
    { kod: 'FLX-8KQ2-M4TD', co: 'Bot Shop', st: 'Kodowanie' },
    { kod: 'FLX-2HNW-77PA', co: 'Strona Serwera', st: 'Testy' },
    { kod: 'FLX-Q9RC-3VXE', co: 'Bot Exchange', st: 'Gotowe' },
    { kod: 'FLX-T4LM-ZK8B', co: 'Bot Community', st: 'Przyjęte' },
    { kod: 'FLX-6YEP-H2SJ', co: 'Sklep / Panel', st: 'Opłacone' },
  ];
  const ZDARZENIA = [
    ['ticket', 'Nowy ticket #zakup-kuba'],
    ['shield', '+rep od @nitro.shop'],
    ['users', 'Nadano rolę Klient → @maja'],
    ['package', 'Restock: Nitro Gift 1M'],
    ['star', 'Nowa opinia ★★★★★'],
    ['user', 'Dołączył @nowy_gracz'],
    ['card', 'Płatność BLIK potwierdzona'],
  ];
  const logi = [];
  let widok = 'przeglad';
  let licznikLogow = 0;

  root.innerHTML = `
    <div class="panel-www">
      <aside class="pw__boczny">
        <div class="marka">${logo()}<span><b>Flux</b>Panel</span></div>
        ${[
          ['przeglad', 'dashboard', 'Przegląd'],
          ['zamowienia', 'package', 'Zamówienia'],
          ['moduly', 'layers', 'Moduły'],
          ['logi', 'database', 'Logi na żywo'],
        ]
          .map(([id, ik, n]) => `<button type="button" class="pw__link ${id === widok ? 'aktywny' : ''}" data-widok="${id}">${ikona(ik)}${n}</button>`)
          .join('')}
      </aside>
      <div class="pw__glowny"></div>
    </div>`;
  const glowny = $('.pw__glowny', root);

  const listaZam = (ile) => `<div class="lista-zam">${zamowienia
    .slice(0, ile)
    .map((z) => `<div><span>${esc(z.co)} <code>${esc(z.kod)}</code></span><span class="pigulka ${z.st === 'Gotowe' ? 'pigulka--biala' : ''}">${esc(z.st)}</span></div>`)
    .join('')}</div>`;
  const listaModulow = () => `<div class="moduly">${moduly
    .map((m) => `<div class="modul"><span>${ikona(m.ik)}${esc(m.nazwa)}</span><label class="przelacznik"><input type="checkbox" data-modul="${m.id}" ${m.on ? 'checked' : ''} aria-label="${esc(m.nazwa)}"><i></i></label></div>`)
    .join('')}</div>`;
  const listaLogow = () => (logi.length ? `<div class="pw__logi">${logi.map((l) => `<div>${ikona(l.ik)}<span>${esc(l.t)}</span><time>${l.h}</time></div>`).join('')}</div>` : `<p class="szare">Czekam na zdarzenia z serwera...</p>`);

  function rysuj(animuj = true) {
    $$('.pw__link', root).forEach((b) => b.classList.toggle('aktywny', b.dataset.widok === widok));
    if (widok === 'przeglad') {
      glowny.innerHTML = `
        <div class="pw__gora"><h4>Przegląd</h4><span>dane przykładowe · ostatnie 7 dni</span></div>
        <div class="pw__staty">
          ${[
            ['chart', 'Obrót', 12480, '+18%', zl],
            ['package', 'Zamówienia', 214, '+9%'],
            ['ticket', 'Tickety', 356, '+12%'],
            ['shield', 'Legit checki', 1420, '+31%'],
          ]
            .map(([ik, n, v, d, f]) => `<div class="pw__stat"><span>${ikona(ik)}${n}</span><strong data-licz="${v}" data-zl="${f ? 1 : 0}">0</strong><em>${d} vs poprzedni tydzień</em></div>`)
            .join('')}
        </div>
        <div class="pw__dol">
          <div class="pw__box"><h5>Obrót dzienny <button type="button" class="pw__odswiez" data-akcja="losuj" aria-label="Odśwież wykres">${ikona('refresh')}</button></h5>
            <div class="wykres">${wykres.map((v, i) => `<div><i style="--i:${i}" data-h="${v}" title="${zl(v * 30)}"></i><span>${DNI[i]}</span></div>`).join('')}</div>
          </div>
          <div class="pw__box"><h5>Moduły bota</h5>${listaModulow()}</div>
        </div>
        <div class="pw__box"><h5>Ostatnie zamówienia <span class="mono">${zamowienia.length}</span></h5>${listaZam(3)}</div>`;
      $$('[data-licz]', glowny).forEach((el) => {
        const v = Number(el.dataset.licz);
        const f = el.dataset.zl === '1' ? zl : (x) => Math.round(x).toLocaleString('pl-PL');
        if (animuj) licz(el, v, { czas: 1400, format: f });
        else el.textContent = f(v);
      });
      requestAnimationFrame(() => requestAnimationFrame(() => $$('.wykres i', glowny).forEach((i) => (i.style.height = `${i.dataset.h}%`))));
    } else if (widok === 'zamowienia') {
      glowny.innerHTML = `<div class="pw__gora"><h4>Zamówienia</h4><span>${zamowienia.length} aktywnych</span></div><div class="pw__box">${listaZam(zamowienia.length)}</div>`;
    } else if (widok === 'moduly') {
      glowny.innerHTML = `<div class="pw__gora"><h4>Moduły</h4><span>włącz / wyłącz bez restartu bota</span></div><div class="pw__box">${listaModulow()}</div>`;
    } else {
      glowny.innerHTML = `<div class="pw__gora"><h4>Logi na żywo</h4><span class="na-zywo"><i></i>LIVE</span></div><div class="pw__box">${listaLogow()}</div>`;
    }
  }

  root.addEventListener('click', (e) => {
    const w = e.target.closest('[data-widok]');
    if (w) {
      widok = w.dataset.widok;
      rysuj();
      return;
    }
    if (e.target.closest('[data-akcja="losuj"]')) {
      wykres = wykres.map(() => 25 + Math.round(Math.random() * 70));
      $$('.wykres i', glowny).forEach((i, n) => {
        i.dataset.h = wykres[n];
        i.title = zl(wykres[n] * 30);
        i.style.height = `${wykres[n]}%`;
      });
    }
  });
  root.addEventListener('change', (e) => {
    const m = moduly.find((x) => x.id === e.target.dataset.modul);
    if (!m) return;
    m.on = e.target.checked;
    nowyLog(m.on ? 'check' : 'x', `Moduł „${m.nazwa}” ${m.on ? 'włączony' : 'wyłączony'}`);
  });

  function nowyLog(ik, t) {
    logi.unshift({ ik, t, h: godzina() });
    logi.length = Math.min(logi.length, 9);
    if (widok === 'logi') {
      const box = $('.pw__box', glowny);
      if (box) box.innerHTML = listaLogow();
    }
  }

  // zdarzenia „na żywo” lecą tylko, gdy panel jest widoczny
  let timer = null;
  const widoczny = () => !root.hidden && !document.hidden && root.getBoundingClientRect().top < innerHeight && root.getBoundingClientRect().bottom > 0;
  const tik = () => {
    if (widoczny()) {
      const [ik, t] = ZDARZENIA[licznikLogow++ % ZDARZENIA.length];
      nowyLog(ik, t);
    }
  };
  root.addEventListener('pokaz', () => {
    rysuj();
    if (!timer) timer = setInterval(tik, 2600);
  });
  rysuj(false);
  for (let i = 0; i < 3; i++) nowyLog(...ZDARZENIA[licznikLogow++ % ZDARZENIA.length]);
}
