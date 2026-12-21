// kxnto™ – strona główna: preloader, hero 3D, usługi z makietami, proces (poziomy scroll), wybrane projekty
// (karuzele per kategoria), showroom 3D, cennik, opinie, o mnie, FAQ, formularz kontaktowy, pas CTA.
import {
  $, $$, esc, akcent, ikona, obrazek, zaslepka, gwiazdki, inicjaly, nr, liczba, plikUrl, api, daneStrony, ustawKolory,
  ustawStatus, kopiuj, przewinDo, ozyw, magnesy, start, stopka, socialeHtml, odslonStrone, marquee, ruchOk,
} from './core.js';
import { makieta } from './makiety.js';

start({ strona: 'start' });
const main = $('#tresc');
const pre = $('.preloader');
const odm = (n, a, b, c) => (n === 1 ? a : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? b : c);
const dwa = (n) => String(n).padStart(2, '0');
const czekaj = (ms) => new Promise((r) => setTimeout(r, ms));

// ───────── preloader (pełny tylko przy pierwszym wejściu w sesji) ─────────
let pierwszy = false;
try {
  pierwszy = !sessionStorage.getItem('kx-intro');
  sessionStorage.setItem('kx-intro', '1');
} catch {}
const preloader = pierwszy && ruchOk ? uruchomPreloader() : null;
if (!preloader) pre.classList.add('szybko');

// Akcent na końcu tytułu (np. „…*zostają w głowie*.”) zawsze w nowej linii – równe łamanie na każdym ekranie.
function tytulHero(t = '') {
  const html = akcent(t);
  return /\*[^*]+\*[.!?…]?\s*$/.test(t) ? html.replace('<em>', '<br><em>') : html;
}

function uruchomPreloader() {
  const licz = $('[data-pre]', pre);
  const slowa = $$('.slowa span', pre);
  const t0 = performance.now();
  const MIN = 1600;
  let cel = 0.1;
  let teraz = 0;
  let poprz = t0;
  let koniec;
  const gotowe = new Promise((r) => (koniec = r));
  // wygładzanie liczone od czasu (nie od klatek), więc na słabym sprzęcie nie stoi na 98%
  const krok = (t) => {
    const docel = Math.min(cel, (t - t0) / MIN);
    teraz += (docel - teraz) * (1 - Math.pow(0.86, Math.min(240, t - poprz) / 16.7));
    poprz = t;
    if (docel >= 1 && teraz > 0.985) teraz = 1;
    licz.textContent = String(Math.round(teraz * 100)).padStart(3, '0');
    pre.style.setProperty('--p', teraz.toFixed(3));
    slowa.forEach((s, i) => s.classList.toggle('on', teraz >= i / slowa.length));
    if (teraz < 1) requestAnimationFrame(krok);
    else setTimeout(koniec, 180);
  };
  requestAnimationFrame(krok);
  return { postep: (x) => (cel = Math.max(cel, x)), gotowe };
}

// ───────── sekcje ─────────
const glowa = (n, nazwa, tytul, opis = '', prawo = '') =>
  `<div class="sekcja-glowa"><div class="etykieta mono" data-odslon-linia><b>${n}</b>${esc(nazwa)}</div><h2 data-podziel>${akcent(tytul)}</h2><div data-odslon style="--opoz:.15s">${opis ? `<p>${esc(opis)}</p>` : ''}${prawo}</div></div>`;
const etykieta = (n, nazwa) => `<div class="etykieta-m mono" data-odslon><b>${n}</b>${esc(nazwa)}</div>`;

function hero(d) {
  const t = d.tresci;
  const h = t.hero;
  const staty = t.statystyki.filter((s) => s.etykieta);
  const liczby = staty
    .map((s) => {
      const v = s.auto ? d.liczby[s.auto] || 0 : s.liczba;
      return `<div><strong data-licznik="${v}" data-sufiks="${esc(s.sufiks)}">0${esc(s.sufiks)}</strong><span>${esc(s.etykieta)}</span></div>`;
    })
    .join('');
  return `<section class="hero" id="start">
    <div class="hero-scena" aria-hidden="true"></div>
    <div class="kontener hero-tresc">
      ${h.nad ? `<span class="chip hero-nad" data-odslon>${ikona('sparkles')}${esc(h.nad)}</span>` : ''}
      <h1 data-podziel>${tytulHero(h.tytul)}</h1>
      <div class="hero-dol">
        <div>
          <p class="hero-opis" data-odslon style="--opoz:.3s">${esc(h.opis)}</p>
          <div class="hero-przyciski" data-odslon style="--opoz:.4s"><a class="btn" href="#portfolio" data-magnes="0.25">${esc(h.przycisk)} ${ikona('arrow')}</a><a class="btn btn-ghost" href="#kontakt" data-magnes="0.25">${esc(h.przycisk2)}</a></div>
        </div>
        ${liczby ? `<div class="hero-liczby" data-odslon style="--opoz:.5s;--n:${staty.length}">${liczby}</div>` : ''}
      </div>
    </div>
  </section>
  ${t.technologie.length ? `<div class="tech-pas" aria-label="Technologie, z którymi pracuję">${marquee(t.technologie.map((x) => `<span>${esc(x)}</span>`).join(''), { czas: Math.max(28, t.technologie.length * 3.4) })}</div>` : ''}`;
}

function uslugi(d) {
  const t = d.tresci;
  if (!t.uslugi.length) return '';
  const kat = Object.fromEntries(d.kategorie.map((k) => [k.slug, k]));
  const karty = t.uslugi
    .map((u, i) => {
      const k = kat[u.kategoria];
      return `<article class="usluga" data-odslon style="--opoz:${((i % 4) * 0.08).toFixed(2)}s">
        <div class="makieta" aria-hidden="true">${makieta(u.makieta)}</div>
        <div class="tresc"><span class="nr">${nr(i)}</span><h3>${esc(u.tytul)}</h3><p>${esc(u.opis)}</p>
          ${u.tagi.length ? `<div class="tagi">${u.tagi.map((x) => `<span class="tag">${esc(x)}</span>`).join('')}</div>` : ''}
          <div class="linki">${k?.ile ? `<a class="link-strz" href="/portfolio?kategoria=${encodeURIComponent(k.slug)}"><span>Realizacje</span><small class="mono">${dwa(k.ile)}</small></a>` : ''}<a class="link-strz" href="#kontakt" data-usluga="${esc(k?.nazwa || '')}"><span>Zapytaj</span>${ikona('arrow')}</a></div>
        </div></article>`;
    })
    .join('');
  return `<section class="sekcja" id="uslugi"><div class="kontener">${glowa('01', 'Usługi', 'Wszystko, czego potrzebuje *Twój projekt*.', 'Strona, sklep, bot, plugin, model 3D czy grafika – robię to sam, od pierwszego szkicu po wdrożenie. Bez pośredników i bez zgadywania.')}<div class="uslugi-siatka">${karty}</div></div></section>`;
}

function proces(t) {
  if (!t.proces.length) return '';
  const etapy = t.proces
    .map(
      (p, i) =>
        `<article class="etap${i === 0 ? ' aktywny' : ''}"><div class="gora"><span class="mono">Etap ${nr(i)}</span>${p.czas ? `<span class="chip">${ikona('clock')}${esc(p.czas)}</span>` : ''}</div><div class="numer" aria-hidden="true">${nr(i)}</div><h3>${esc(p.tytul)}</h3><p>${esc(p.opis)}</p>${p.punkty.length ? `<ul>${p.punkty.map((x) => `<li>${ikona('check')}${esc(x)}</li>`).join('')}</ul>` : ''}</article>`,
    )
    .join('');
  return `<section class="proces" id="proces"><div class="proces-przypiety">
    <div class="kontener">${glowa('02', 'Proces', 'Jak *pracujemy* razem?', `${t.proces.length} ${odm(t.proces.length, 'krok', 'kroki', 'kroków')} od pomysłu do gotowego projektu. Zawsze wiesz, na jakim etapie jesteśmy i ile to jeszcze potrwa.`)}</div>
    <div class="proces-tor">${etapy}</div>
    <div class="kontener"><div class="proces-pasek" style="--n:${t.proces.length}"><div class="linia"><i></i></div><ol>${t.proces.map((p, i) => `<li${i === 0 ? ' class="on"' : ''}>${nr(i)} · ${esc(p.tytul)}</li>`).join('')}</ol></div></div>
  </div></section>`;
}

function wybrane(d) {
  const naglowek = glowa('03', 'Portfolio', 'Wybrane *projekty*.', 'Po kilka realizacji z każdej kategorii. Przełącz kategorię, przeciągnij karuzelę albo wejdź w case study, żeby zobaczyć szczegóły.');
  if (!d.wybrane.length)
    return `<section class="sekcja" id="portfolio"><div class="kontener">${naglowek}<div class="pusto" data-odslon>${ikona('folder')}<h3>Portfolio właśnie się układa</h3><p>Pierwsze projekty pojawią się tu lada moment. Masz pomysł? Twój projekt może być pierwszy w galerii!</p><p style="margin-top:22px"><a class="btn" href="#kontakt">Napisz do mnie ${ikona('arrow')}</a></p></div></div></section>`;
  const zakladki = d.wybrane
    .map((g, i) => `<button type="button" class="zakladka${i === 0 ? ' aktywna' : ''}" data-grupa="${i}" role="tab" aria-selected="${i === 0}">${ikona(g.ikona || 'layers')}${esc(g.nazwa)}<small>${dwa(g.projekty.length)}</small></button>`)
    .join('');
  const ileKat = d.kategorie.filter((k) => k.ile).length;
  return `<section class="sekcja" id="portfolio"><div class="kontener">${naglowek}
    <div class="zakladki" role="tablist" aria-label="Kategorie projektów" data-odslon>${zakladki}</div>
    <div class="wybrane-uklad" data-odslon="skala"><div class="karuzela" data-kursor="Przeciągnij" aria-roledescription="karuzela" aria-label="Wybrane projekty"></div><div class="wybrane-karta" aria-live="polite"></div></div>
    <div class="wybrane-stopka" data-odslon><span class="mono" style="color:var(--ciemny)">${liczba(d.liczby.projekty)} ${odm(d.liczby.projekty, 'projekt', 'projekty', 'projektów')} · ${ileKat} ${odm(ileKat, 'kategoria', 'kategorie', 'kategorii')}</span><a class="btn" href="/portfolio" data-magnes="0.25">Zobacz całe portfolio ${ikona('arrow')}</a></div>
  </div></section>`;
}

const showroom = () =>
  `<section class="sekcja" id="modele"><div class="kontener">${glowa('04', 'Showroom 3D', 'Modele, które *możesz obrócić*.', 'Złap myszką, obróć, przybliż. Tak wyglądają modele, które robię pod gry, sklepy i rendery – prosto w przeglądarce, bez instalowania czegokolwiek.')}
    <div class="showroom-uklad" data-odslon="skala"><div class="podglad3d" data-3d><div class="siatka-tla"></div></div><div class="modele-lista" role="listbox" aria-label="Modele 3D"></div></div>
  </div></section>`;

function cennik(t) {
  const c = t.cennik;
  if (!c.pozycje.length) return '';
  const karty = c.pozycje
    .map(
      (p, i) => `<article class="pakiet${p.wyrozniona ? ' wyr' : ''}" data-odslon style="--opoz:${((i % 3) * 0.08).toFixed(2)}s">
      ${p.wyrozniona ? '<span class="odznaka">Najczęściej wybierane</span>' : ''}
      <h3>${esc(p.nazwa)}</h3>${p.opis ? `<p>${esc(p.opis)}</p>` : '<p></p>'}
      ${p.cena == null ? '<div class="cena ind">Wycena<br>indywidualna</div>' : `<div class="cena">${p.od ? '<small>od </small>' : ''}${liczba(p.cena)} <small>zł</small></div>`}
      <ul>${p.punkty.map((x) => `<li>${ikona('check')}${esc(x)}</li>`).join('')}</ul>
      <a class="btn${p.wyrozniona ? '' : ' btn-ghost'}" href="#kontakt" data-pakiet="${esc(p.nazwa)}">Zapytaj o wycenę ${ikona('arrow')}</a></article>`,
    )
    .join('');
  return `<section class="sekcja" id="cennik"><div class="kontener">${glowa('05', 'Cennik', c.tytul || 'Cennik', c.opis)}<div class="cennik-siatka">${karty}</div></div></section>`;
}

function opinie(d) {
  const lista = d.opinie;
  const prawo = d.ocena
    ? `<div class="ocena-duza"><strong>${d.ocena.toFixed(1).replace('.', ',')}</strong><div>${gwiazdki(Math.round(d.ocena))}<div style="color:var(--szary);font-size:.9rem;margin-top:6px">${lista.length} ${odm(lista.length, 'opinia', 'opinie', 'opinii')} od klientów</div></div></div>`
    : '';
  const naglowek = glowa('06', 'Opinie', 'Co mówią *klienci*?', lista.length ? 'Prawdziwe opinie ludzi, dla których robiłem strony, boty, pluginy i grafiki.' : '', prawo);
  if (!lista.length) return `<section class="sekcja" id="opinie"><div class="kontener">${naglowek}<div class="pusto" data-odslon>${ikona('message')}<h3>Pierwsze opinie są w drodze</h3><p>Tu pojawią się opinie klientów po zakończonych projektach.</p></div></div></section>`;
  const karta = (o) =>
    `<article class="opinia"><div class="gora">${gwiazdki(o.ocena || 5)}${ikona('quote', 'ik-cyt')}</div>${o.tytul ? `<h4>${esc(o.tytul)}</h4>` : ''}<p>${esc(o.tresc)}</p><div class="autor">${o.avatar ? `<img src="${plikUrl(o.avatar)}" alt="" width="40" height="40" loading="lazy" decoding="async">` : `<span class="mono-av" aria-hidden="true">${esc(inicjaly(o.autor))}</span>`}<div><strong>${esc(o.autor)}</strong><small>${esc(o.rola || 'Klient')}${o.projekt?.slug ? ` · <a href="/projekt/${esc(o.projekt.slug)}">${esc(o.projekt.tytul)}</a>` : ''}</small></div></div></article>`;
  const rzedy = lista.length >= 6 ? [lista.filter((_, i) => i % 2 === 0), lista.filter((_, i) => i % 2 === 1)] : [lista];
  const wypelnij = (r) => {
    let w = [...r];
    while (w.length < 6) w = w.concat(r);
    return w;
  };
  return `<section class="sekcja" id="opinie"><div class="kontener">${naglowek}</div><div class="opinie-rzedy" data-odslon>${rzedy.map((r, i) => marquee(wypelnij(r).map(karta).join(''), { czas: wypelnij(r).length * 9, wstecz: i === 1, odstep: 14 })).join('')}</div></section>`;
}

function oMnie(d) {
  const t = d.tresci;
  const o = t.oMnie;
  const k = t.kontakt;
  const soc = socialeHtml(k);
  return `<section class="sekcja" id="o-mnie"><div class="kontener omnie-uklad">
    <aside class="omnie-karta" data-odslon="lewo">
      <div class="omnie-foto">${o.avatar ? `<img src="${plikUrl(o.avatar)}" alt="kxnto" loading="lazy" decoding="async">` : '<div class="mono-duzy"><span class="grad-tekst">kx</span></div>'}<span class="status chip"><i class="kropka-live${t.dostepny ? '' : ' off'}"></i><span data-status></span></span></div>
      <div class="omnie-info">${o.lokalizacja ? `<div>${ikona('pin')}${esc(o.lokalizacja)}</div>` : ''}<div>${ikona('clock')}Odpowiedź zwykle w kilka godzin</div>${k.email ? `<div>${ikona('mail')}${esc(k.email)}</div>` : ''}${k.discord ? `<div>${ikona('discord')}${esc(k.discord)}</div>` : ''}</div>
      ${soc ? `<div class="sociale">${soc}</div>` : ''}
    </aside>
    <div class="omnie-tekst">${etykieta('07', o.nad || 'O mnie')}<h2 data-podziel>${akcent(o.tytul)}</h2>
      <div class="lead" data-odslon>${o.tekst
        .split(/\n{2,}/)
        .map((x) => `<p>${esc(x).replace(/\n/g, '<br>')}</p>`)
        .join('')}</div>
      ${o.umiejetnosci.length ? `<div class="umiejetnosci">${o.umiejetnosci.map((u, i) => `<div class="umiejetnosc" style="--w:${u.poziom / 100};--opoz:${(i * 0.08).toFixed(2)}s"><div><strong>${esc(u.nazwa)}</strong>${u.opis ? `<small>${esc(u.opis)}</small>` : ''}</div><span class="proc">${u.poziom}%</span><div class="pasek"><i></i></div></div>`).join('')}</div>` : ''}
    </div>
  </div></section>`;
}

function faq(t) {
  if (!t.faq.length) return '';
  return `<section class="sekcja" id="faq"><div class="kontener faq-uklad">
    <div class="faq-lewo">${etykieta('08', 'FAQ')}<h2 data-podziel>${akcent('Częste *pytania*.')}</h2><p data-odslon>Nie ma tu Twojego pytania? Napisz śmiało – odpowiem konkretnie i bez lania wody.</p><a class="btn btn-ghost" href="#kontakt" data-odslon data-magnes="0.25">Zadaj pytanie ${ikona('arrow')}</a></div>
    <div class="faq-lista" data-odslon>${t.faq
      .map(
        (q, i) =>
          `<div class="faq-poz${i === 0 ? ' otwarte' : ''}"><button type="button" aria-expanded="${i === 0}" aria-controls="faq-${i}" id="faq-p-${i}"><span><span class="nr">${nr(i)}</span>${esc(q.pytanie)}</span><span class="plus" aria-hidden="true"></span></button><div class="faq-odp" id="faq-${i}" role="region" aria-labelledby="faq-p-${i}"><div><p>${esc(q.odpowiedz).replace(/\n/g, '<br>')}</p></div></div></div>`,
      )
      .join('')}</div>
  </div></section>`;
}

function kontakt(d) {
  const t = d.tresci;
  const k = t.kontakt;
  const kanaly = [];
  if (k.email) kanaly.push(`<div class="kanal"><span class="ikona">${ikona('mail')}</span><div><small>E-mail</small><strong><a href="mailto:${esc(k.email)}">${esc(k.email)}</a></strong></div><button type="button" class="kopiuj" data-kopiuj="${esc(k.email)}" aria-label="Skopiuj e-mail">${ikona('copy')}</button></div>`);
  if (k.discord) kanaly.push(`<div class="kanal"><span class="ikona">${ikona('discord')}</span><div><small>Discord</small><strong>${k.discordLink ? `<a href="${esc(k.discordLink)}" target="_blank" rel="noopener noreferrer">${esc(k.discord)}</a>` : esc(k.discord)}</strong></div><button type="button" class="kopiuj" data-kopiuj="${esc(k.discord)}" aria-label="Skopiuj nick">${ikona('copy')}</button></div>`);
  if (!kanaly.length) kanaly.push(`<div class="kanal"><span class="ikona">${ikona('message')}</span><div><small>Najszybciej</small><strong>Formularz obok – odpisuję na e-mail lub Discord</strong></div></div>`);
  const wybory = (nazwa, lista) => `<div class="wybory" role="radiogroup">${lista.map((x) => `<label class="wybor"><input type="radio" name="${nazwa}" value="${esc(x)}"><span>${esc(x)}</span></label>`).join('')}</div>`;
  return `<section class="sekcja" id="kontakt"><div class="kontener kontakt-uklad">
    <div class="kontakt-lewo">${etykieta('09', 'Kontakt')}<h2 data-podziel>${akcent('Napisz *do mnie*.')}</h2><p data-odslon>Opisz w kilku zdaniach, czego potrzebujesz. Odezwę się z pytaniami albo od razu z wyceną i terminem.</p>
      <div class="kanaly" data-odslon>${kanaly.join('')}</div>
      <div class="czas-odp" data-odslon><i class="kropka-live${t.dostepny ? '' : ' off'}"></i><span><span data-status></span> · zwykle odpisuję w kilka godzin</span></div>
    </div>
    <form class="formularz" novalidate data-odslon="skala" aria-label="Formularz kontaktowy">
      <div class="dwa"><div class="pole"><label for="f-imie">Imię lub nick</label><input class="wejscie" id="f-imie" name="imie" autocomplete="name" maxlength="60" placeholder="np. Kuba"></div><div class="pole"><label for="f-email">E-mail <small>(albo Discord niżej)</small></label><input class="wejscie" id="f-email" name="email" type="email" autocomplete="email" maxlength="120" placeholder="kuba@mail.pl"></div></div>
      <div class="pole"><label for="f-discord">Nick na Discordzie <small>(opcjonalnie)</small></label><input class="wejscie" id="f-discord" name="discord" maxlength="40" autocomplete="off" placeholder="np. kuba.dev"></div>
      <div class="pole"><span class="etyk">Czego potrzebujesz?</span>${wybory('usluga', [...d.kategorie.map((x) => x.nazwa), 'Inne'])}</div>
      <div class="pole"><span class="etyk">Budżet <small>(orientacyjnie)</small></span>${wybory('budzet', t.formularz.budzety)}</div>
      <div class="pole"><span class="etyk">Termin</span>${wybory('termin', t.formularz.terminy)}</div>
      <div class="pole"><label for="f-tresc">Wiadomość</label><textarea class="wejscie" id="f-tresc" name="tresc" maxlength="3000" placeholder="Opisz projekt: co ma robić, dla kogo, czy masz przykłady, które Ci się podobają…"></textarea><div class="licznik-znakow"><span data-znaki>0</span> / 3000</div></div>
      <input class="miodek" type="text" name="strona" tabindex="-1" autocomplete="off" aria-hidden="true">
      <label class="zgoda"><input type="checkbox" name="zgoda"><span>Zgadzam się na kontakt w sprawie mojej wiadomości. Szczegóły w <a href="/polityka-prywatnosci">polityce prywatności</a>.</span></label>
      <div class="formularz-stopka"><p class="formularz-blad" role="alert"></p><button class="btn" type="submit">Wyślij wiadomość ${ikona('arrow')}</button></div>
      <div class="formularz-sukces" aria-live="polite"><div class="ptaszek">${ikona('check')}</div><h3>Wiadomość poleciała!</h3><p>Dzięki! Odezwę się najszybciej, jak się da – zwykle w ciągu kilku godzin.</p><button type="button" class="btn btn-ghost btn-maly" data-nowa>Napisz kolejną</button></div>
    </form>
  </div></section>`;
}

function cta(t) {
  const tytul = t.cta.tytul || 'Zróbmy coś *razem*.';
  const kawalek = `<span>${akcent(tytul)}<svg class="ik" viewBox="0 0 24 24" aria-hidden="true" style="width:.5em;height:.5em;stroke:var(--akcent)"><path d="M12 2v20M2 12h20M5 5l14 14M19 5L5 19"/></svg></span>`;
  return `<section class="cta-pas" aria-label="Zaproszenie do kontaktu">${marquee(kawalek.repeat(2), { czas: 46 })}<div class="kontener srodek" data-odslon>${t.cta.opis ? `<p>${esc(t.cta.opis)}</p>` : ''}<a class="btn" href="#kontakt" data-magnes="0.3">Zaczynamy ${ikona('arrow-ur')}</a></div></section>`;
}

// ───────── interakcje ─────────
function podlaczProces() {
  const sek = $('#proces');
  if (!sek) return;
  const tor = $('.proces-tor', sek);
  const etapy = $$('.etap', sek);
  const li = $$('.proces-pasek li', sek);
  const linia = $('.proces-pasek .linia i', sek);
  const mq = matchMedia('(min-width: 981px)');
  let dyst = 0;
  const ruch = () => {
    if (!mq.matches) return;
    const r = sek.getBoundingClientRect();
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, sek.offsetHeight - innerHeight)));
    tor.style.transform = `translate3d(${(-p * dyst).toFixed(1)}px,0,0)`;
    linia.style.setProperty('--p', p.toFixed(4));
    const a = Math.round(p * (etapy.length - 1));
    etapy.forEach((e, i) => e.classList.toggle('aktywny', i === a));
    li.forEach((l, i) => l.classList.toggle('on', i <= a));
  };
  const wymiar = () => {
    if (!mq.matches) {
      sek.style.height = '';
      tor.style.transform = '';
      return;
    }
    const ost = etapy[etapy.length - 1];
    const pad = parseFloat(getComputedStyle(tor).paddingLeft) || 0;
    dyst = Math.max(0, ost.offsetLeft + ost.offsetWidth - (document.documentElement.clientWidth - pad));
    sek.style.height = `${Math.round(innerHeight + dyst * 1.15)}px`;
    ruch();
  };
  wymiar();
  addEventListener('resize', wymiar);
  mq.addEventListener?.('change', wymiar);
  addEventListener('scroll', ruch, { passive: true });
  // na telefonie: etap podświetla się, gdy jest na środku ekranu
  const io = new IntersectionObserver((w) => w.forEach((x) => !mq.matches && x.target.classList.toggle('aktywny', x.isIntersecting)), { rootMargin: '-40% 0px -40% 0px' });
  etapy.forEach((e) => io.observe(e));
}

function kartaProjektu(p, i, n, g) {
  const tech = (p.technologie || []).join(' · ');
  return `<div class="zmiana">
    <div class="kat"><span style="display:inline-flex;align-items:center;gap:8px">${ikona(g.ikona || 'layers')}${esc(p.kategoriaNazwa || g.nazwa)}</span><span class="mono">${nr(i)} / ${dwa(n)}</span></div>
    <h3>${esc(p.tytul)}</h3>${p.lead ? `<p>${esc(p.lead)}</p>` : ''}
    <div class="meta"><div><small>Klient</small>${esc(p.klient || 'Projekt własny')}</div><div><small>Rok</small>${esc(p.rok || '—')}</div>${tech ? `<div style="grid-column:1/-1"><small>Technologie</small>${esc(tech)}</div>` : ''}</div>
    <div class="przyciski"><a class="btn" href="/projekt/${encodeURIComponent(p.slug)}" data-magnes="0.2">Zobacz case study ${ikona('arrow')}</a>${p.model ? `<span class="chip">${ikona('cube')}Model 3D</span>` : ''}${p.ileZdjec ? `<span class="chip">${ikona('image')}${p.ileZdjec}</span>` : ''}</div>
  </div>`;
}

function podlaczWybrane(d) {
  const sek = $('#portfolio');
  const kar = $('.karuzela', sek);
  if (!kar) return;
  const kartaEl = $('.wybrane-karta', sek);
  let grupa;
  let i = 0;
  let n = 0;
  let tor;
  let slajdy = [];
  let pasek = [];
  let licznik;
  let hover = false;
  let widac = false;
  const pauza = () => kar.classList.toggle('pauza', hover || !widac || document.hidden);

  const ustaw = (nowy) => {
    i = (nowy + n) % n;
    tor.style.transform = `translate3d(${-i * 100}%,0,0)`;
    slajdy.forEach((s, j) => s.classList.toggle('aktywny', j === i));
    pasek.forEach((p, j) => {
      p.classList.toggle('byl', j < i);
      p.classList.remove('teraz');
    });
    if (n > 1 && ruchOk) {
      void pasek[i].offsetWidth;
      pasek[i].classList.add('teraz');
    }
    licznik.textContent = `${nr(i)} / ${dwa(n)}`;
    kartaEl.innerHTML = kartaProjektu(grupa.projekty[i], i, n, grupa);
    magnesy(kartaEl);
  };
  const pokazGrupe = (gi) => {
    grupa = d.wybrane[gi];
    n = grupa.projekty.length;
    kar.innerHTML = `<div class="karuzela-postep" style="--czas:6.5s"${n > 1 ? '' : ' hidden'}>${grupa.projekty.map(() => '<i></i>').join('')}</div>
      <div class="karuzela-tor">${grupa.projekty.map((p) => `<a class="slajd" href="/projekt/${encodeURIComponent(p.slug)}" draggable="false" tabindex="-1" aria-label="${esc(p.tytul)}">${p.okladka ? obrazek(p.okladka, p.tytul, { wh: p.okladkaWH }) : zaslepka(grupa.ikona, '', p.kolor)}</a>`).join('')}</div>
      <div class="karuzela-licznik"><span class="mono" data-licz></span></div>
      ${n > 1 ? `<div class="strzalki"><button type="button" class="strzalka" data-krok="-1" aria-label="Poprzedni projekt">${ikona('arrow-l')}</button><button type="button" class="strzalka" data-krok="1" aria-label="Następny projekt">${ikona('arrow')}</button></div>` : ''}`;
    tor = $('.karuzela-tor', kar);
    slajdy = $$('.slajd', kar);
    pasek = $$('.karuzela-postep i', kar);
    licznik = $('[data-licz]', kar);
    pasek.forEach((p, j) => p.addEventListener('animationend', () => j === i && n > 1 && ustaw(i + 1)));
    ustaw(0);
  };
  pokazGrupe(0);

  $('.zakladki', sek).addEventListener('click', (e) => {
    const b = e.target.closest('[data-grupa]');
    if (!b || b.classList.contains('aktywna')) return;
    $$('.zakladka', sek).forEach((z) => {
      z.classList.toggle('aktywna', z === b);
      z.setAttribute('aria-selected', String(z === b));
    });
    b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: ruchOk ? 'smooth' : 'auto' });
    kar.style.opacity = '0';
    setTimeout(() => {
      pokazGrupe(+b.dataset.grupa);
      kar.style.opacity = '';
    }, ruchOk ? 280 : 0);
  });
  kar.addEventListener('click', (e) => {
    const s = e.target.closest('[data-krok]');
    if (s) ustaw(i + Number(s.dataset.krok));
  });
  kar.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && ((hover = true), pauza()));
  kar.addEventListener('pointerleave', () => ((hover = false), pauza()));
  new IntersectionObserver(([w]) => ((widac = w.isIntersecting), pauza()), { threshold: 0.3 }).observe(kar);
  document.addEventListener('visibilitychange', pauza);

  // przeciąganie (mysz i palec)
  let x0 = null;
  let y0 = 0;
  let dx = 0;
  let ciagnie = false;
  kar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('.strzalki') || n < 2) return;
    x0 = e.clientX;
    y0 = e.clientY;
    dx = 0;
    ciagnie = false;
  });
  kar.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    if (!ciagnie && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(e.clientY - y0)) {
      ciagnie = true;
      kar.classList.add('ciagnie');
      kar.setPointerCapture?.(e.pointerId);
    }
    if (ciagnie) tor.style.transform = `translate3d(calc(${-i * 100}% + ${dx}px),0,0)`;
  });
  const puszczone = () => {
    if (x0 === null) return;
    x0 = null;
    if (!ciagnie) return;
    kar.classList.remove('ciagnie');
    const prog = kar.clientWidth * 0.14;
    ustaw(dx < -prog ? i + 1 : dx > prog ? i - 1 : i);
  };
  kar.addEventListener('pointerup', puszczone);
  kar.addEventListener('pointercancel', puszczone);
  kar.addEventListener(
    'click',
    (e) => {
      if (ciagnie) {
        e.preventDefault();
        e.stopPropagation();
        ciagnie = false;
      }
    },
    true,
  );
  kar.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') ustaw(i + 1);
    if (e.key === 'ArrowLeft') ustaw(i - 1);
  });
}

function podlaczShowroom(d) {
  const el = $('[data-3d]');
  if (!el) return;
  const lista = $('.modele-lista');
  const uruchom = async () => {
    let m;
    try {
      m = await import('./podglad3d.js');
    } catch {
      el.insertAdjacentHTML('beforeend', '<p class="pusto" style="position:absolute;inset:auto 20px 40%;box-shadow:none">Nie udało się wczytać podglądu 3D – odśwież stronę.</p>');
      return;
    }
    const prawdziwe = d.modele.length > 0;
    const elementy = prawdziwe
      ? d.modele.map((x) => ({ tytul: x.tytul, opis: x.kategoriaNazwa || 'Model 3D', slug: x.slug, model: x.model }))
      : m.modeleDemo(d.tresci.kolor, d.tresci.kolor2).map((x) => ({ tytul: x.tytul, opis: x.opis, demo: x }));
    lista.innerHTML =
      elementy.map((x, j) => `<button type="button" class="model-poz${j === 0 ? ' aktywny' : ''}" data-i="${j}" role="option" aria-selected="${j === 0}"><span class="ikona">${ikona('cube')}</span><span><strong>${esc(x.tytul)}</strong><small>${esc(x.opis)}</small></span></button>`).join('') +
      (prawdziwe ? `<a class="link-strz model-link" data-link-3d href="/projekt/${encodeURIComponent(elementy[0].slug)}"><span>Zobacz cały projekt</span>${ikona('arrow')}</a>` : '<p class="mono model-link" style="color:var(--ciemny)">Modele demo · renderowane na żywo</p>');
    const ui = m.ramka3d(el);
    if (!ui) return;
    const pokaz = (j) => {
      const x = elementy[j];
      $$('.model-poz', lista).forEach((b, k) => {
        b.classList.toggle('aktywny', k === j);
        b.setAttribute('aria-selected', String(k === j));
      });
      if (x.demo) ui.demo(x.demo);
      else {
        ui.model(plikUrl(x.model.plik), { tytul: x.tytul, kat: x.opis, autoObrot: x.model.autoObrot, tlo: x.model.tlo });
        $('[data-link-3d]', lista).href = `/projekt/${encodeURIComponent(x.slug)}`;
      }
    };
    lista.addEventListener('click', (e) => {
      const b = e.target.closest('.model-poz');
      if (b) pokaz(+b.dataset.i);
    });
    pokaz(0);
  };
  const io = new IntersectionObserver(
    ([w]) => {
      if (!w.isIntersecting) return;
      io.disconnect();
      uruchom();
    },
    { rootMargin: '400px 0px' },
  );
  io.observe(el);
}

function podlaczFaq() {
  $$('.faq-poz > button').forEach((b) =>
    b.addEventListener('click', () => {
      const otw = !b.parentElement.classList.contains('otwarte');
      b.parentElement.classList.toggle('otwarte', otw);
      b.setAttribute('aria-expanded', String(otw));
    }),
  );
}

function podlaczKontakt() {
  const form = $('.formularz');
  if (!form) return;
  const bladEl = $('.formularz-blad', form);
  const btn = $('button[type="submit"]', form);
  const tekstBtn = btn.innerHTML;
  const znaki = $('[data-znaki]', form);
  const tresc = form.elements.tresc;
  tresc.addEventListener('input', () => (znaki.textContent = liczba(tresc.value.length)));
  form.addEventListener('input', (e) => e.target.classList?.remove('zle'));

  // „Zapytaj” w usługach i cenniku → zaznacz usługę / wpisz początek wiadomości
  main.addEventListener('click', (e) => {
    const u = e.target.closest('[data-usluga]');
    if (u) {
      const r = [...form.elements.usluga].find((x) => x.value === u.dataset.usluga);
      if (r) r.checked = true;
    }
    const p = e.target.closest('[data-pakiet]');
    if (p && !tresc.value.trim()) {
      tresc.value = `Cześć! Interesuje mnie: ${p.dataset.pakiet}. `;
      znaki.textContent = liczba(tresc.value.length);
    }
    const k = e.target.closest('[data-kopiuj]');
    if (k) kopiuj(k.dataset.kopiuj);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const g = (k) => String(f.get(k) || '').trim();
    const dane = { imie: g('imie'), email: g('email'), discord: g('discord'), usluga: g('usluga') || 'Inne', budzet: g('budzet'), termin: g('termin'), tresc: g('tresc'), strona: g('strona'), zgoda: f.get('zgoda') === 'on' };
    $$('.zle', form).forEach((x) => x.classList.remove('zle'));
    const blad = (tekst, pole) => {
      bladEl.textContent = tekst;
      if (pole) {
        form.elements[pole].classList.add('zle');
        form.elements[pole].focus({ preventScroll: true });
      }
    };
    if (dane.imie.length < 2) return blad('Wpisz imię albo nick (min. 2 znaki).', 'imie');
    if (!dane.email && !dane.discord) return blad('Zostaw e-mail albo nick na Discordzie – inaczej nie będę miał jak odpisać 😅', 'email');
    if (dane.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(dane.email)) return blad('Ten e-mail wygląda na niepoprawny – sprawdź literówki.', 'email');
    if (dane.tresc.length < 10) return blad('Napisz chociaż jedno zdanie o projekcie (min. 10 znaków).', 'tresc');
    if (!dane.zgoda) return blad('Zaznacz zgodę na kontakt, żebym mógł odpisać.');
    bladEl.textContent = '';
    btn.disabled = true;
    btn.innerHTML = '<span class="ladowanie"></span>Wysyłam…';
    try {
      await api('kontakt', { metoda: 'POST', dane });
      form.classList.add('wyslany');
      form.reset();
      znaki.textContent = '0';
    } catch (err) {
      blad(err.message);
    } finally {
      btn.disabled = false;
      btn.innerHTML = tekstBtn;
    }
  });
  $('[data-nowa]', form).addEventListener('click', () => form.classList.remove('wyslany'));
}

function bladStrony(e) {
  main.innerHTML = `<section class="e404"><div><div class="kod" style="font-size:clamp(4rem,16vw,10rem)">Ups</div><h1>Strona chwilowo nie odpowiada</h1><p>${esc(e.message || 'Spróbuj odświeżyć za chwilę.')}</p><a class="btn" href="/" data-bez-przejscia>Odśwież ${ikona('refresh')}</a></div></section>`;
  pre.classList.add('koniec');
  odslonStrone();
}

// ───────── start ─────────
async function init() {
  let d;
  try {
    d = await daneStrony();
  } catch (e) {
    return bladStrony(e);
  }
  preloader?.postep(0.45);
  const t = d.tresci;
  ustawKolory(t);
  main.innerHTML = [hero(d), uslugi(d), proces(t), wybrane(d), showroom(), cennik(t), opinie(d), oMnie(d), faq(t), kontakt(d), cta(t)].join('');
  main.after(stopka(d));
  ustawStatus(t);
  podlaczProces();
  podlaczWybrane(d);
  podlaczShowroom(d);
  podlaczFaq();
  podlaczKontakt();
  preloader?.postep(0.7);

  await Promise.race([document.fonts?.ready, czekaj(1200)]);
  try {
    const { hero3d } = await import('./scena3d.js');
    hero3d($('.hero-scena'), { kolor1: t.kolor, kolor2: t.kolor2 });
  } catch {
    $('.hero-scena').innerHTML = '<div class="orb-zapas"></div>';
  }
  preloader?.postep(1);
  if (preloader) await preloader.gotowe;
  pre.classList.add('koniec');
  odslonStrone();
  setTimeout(() => ozyw(), preloader ? 380 : 140);
  if (location.hash.length > 1) {
    const cel = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (cel) setTimeout(() => przewinDo(cel), 500);
  }
}
init();
