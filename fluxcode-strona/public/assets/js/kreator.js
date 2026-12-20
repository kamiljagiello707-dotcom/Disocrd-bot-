// FluxCode – kreator bota: klient sam składa bota (moduły, wygląd, teksty, cennik, emotki) z podglądem na żywo
import { start, ikona, esc, zl, $, $$, tost, karty, licz, ruchOk } from './core.js';
import { kwadrat } from './obrazy.js';
import { SZABLONY, PACZKI, EMOJI, SEPARATORY, NAGLOWKI, pusty, wczytajKreator, zapiszKreator, usunKreator, nazwaBota, modul, panelModulu, pakietMin } from './kreator-wspolne.js';

const { dane } = await start();
const K = dane.kreator;
const BOTY = dane.kategorie.find((k) => k.id === K.kategoria);
const ROK = new Date().getFullYear();

// ───────── stan ─────────
let stan = wczytajKreator() || pusty(dane);
stan.moduly = stan.moduly.filter((id) => modul(dane, id));
if (!stan.moduly.length) stan.moduly = ['tickety'];
let krok = 0;
let kanal = null; // moduł pokazany w podglądzie
let otwartyPanel = null; // rozwinięty panel w kroku „Teksty”
let efemeryczna = ''; // odpowiedź bota w podglądzie
let potwierdzReset = false;

const KROKI = [
  { id: 'start', nazwa: 'Start', ik: 'rocket' },
  { id: 'wyglad', nazwa: 'Wygląd', ik: 'palette' },
  { id: 'moduly', nazwa: 'Moduły', ik: 'grid' },
  { id: 'teksty', nazwa: 'Teksty', ik: 'type' },
  { id: 'cennik', nazwa: 'Cennik', ik: 'cart' },
  { id: 'emotki', nazwa: 'Emotki', ik: 'smile' },
  { id: 'gotowe', nazwa: 'Gotowe', ik: 'check' },
];

// kanały w podglądzie: kategoria + nazwa kanału dla każdego modułu
const KANALY = {
  weryfikacja: ['Start', 'weryfikacja'],
  regulamin: ['Start', 'regulamin'],
  powitalnia: ['Start', 'witamy'],
  autorole: ['Start', 'pingi'],
  cennik: ['Sklep', 'cennik'],
  tickety: ['Sklep', 'stwórz-ticket'],
  legit: ['Sklep', 'legit-check'],
  opinie: ['Sklep', 'opinie'],
  klient: ['Sklep', 'panel-klienta'],
  statystyki: ['Sklep', 'statystyki'],
  konkursy: ['Społeczność', 'konkursy'],
  zaproszenia: ['Społeczność', 'zaproszenia'],
  kalkulator: ['Wymiana', 'kalkulator'],
  middleman: ['Wymiana', 'middleman'],
  blacklista: ['Wymiana', 'black-lista'],
  logi: ['Zespół', 'logi'],
};

let czekaZapis = 0;
let ostrzegl = false;
function zapisz() {
  clearTimeout(czekaZapis);
  czekaZapis = setTimeout(() => {
    if (!zapiszKreator(stan) && !ostrzegl) {
      ostrzegl = true;
      tost('Obrazki są za duże, żeby zapamiętać szkic – usuń kilka emotek albo zmniejsz GIF-y.', 'alert');
    }
  }, 250);
}

// ───────── pomocnicze ─────────
const pakietObj = (id) => BOTY.pakiety.find((p) => p.id === id);
const sepHtml = () => (stan.separator === '︲' ? '<span class="sep" aria-hidden="true"></span>' : `<span class="sep-t">${esc(stan.separator)}</span>`);
const wlasna = (nazwa) => stan.emotki.find((e) => e.nazwa === nazwa);
function emo(e, klasa = '') {
  if (String(e).startsWith('custom:')) {
    const w = wlasna(e.slice(7));
    return w ? `<img class="em-img ${klasa}" src="${esc(w.dane)}" alt=":${esc(w.nazwa)}:">` : `<span class="em-k ${klasa}">❔</span>`;
  }
  return `<span class="em-k ${klasa}">${esc(e)}</span>`;
}
// mini-markdown jak na Discordzie: **pogrubienie**, __podkreślenie__, `pigułka`, {nazwa}, :emotka:
function md(t) {
  return esc(t)
    .replace(/\{nazwa\}/g, esc(nazwaBota(stan)))
    .replace(/\{nick\}/g, '<span class="wzmianka">@Ty</span>')
    .replace(/\{licznik\}/g, '1337')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/__(.+?)__/g, '<u>$1</u>')
    .replace(/:([a-z0-9_]{2,32}):/g, (m, n) => (wlasna(n) ? emo(`custom:${n}`) : m))
    .replace(/\n/g, '<br>');
}
const monogram = () => esc(nazwaBota(stan).replace(/[^\p{L}\p{N}]/gu, '').slice(0, 2).toUpperCase() || 'FX');
const avatarHtml = (klasa) => (stan.avatar ? `<img class="${klasa}" src="${esc(stan.avatar)}" alt="">` : `<span class="${klasa} ${klasa}--mono" style="--akcent:${esc(stan.kolor)}">${monogram()}</span>`);
const czyPanel = (id) => !!modul(dane, id)?.panel;
const nazwaEmotki = (t) => String(t).toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
function unikalna(n, pomin = -1) {
  let baza = n.length >= 2 ? n : `emotka_${stan.emotki.length + 1}`;
  let wynik = baza;
  for (let i = 2; stan.emotki.some((e, j) => j !== pomin && e.nazwa === wynik); i++) wynik = `${baza.slice(0, 29)}_${i}`;
  return wynik;
}

// ═════════════════════════ PODGLĄD (Discord) ═════════════════════════
function naglowek(p) {
  const tytul = `${esc(nazwaBota(stan).toUpperCase())}™&nbsp; × &nbsp;${esc(p.tytul)}`;
  if (stan.naglowek === 'pogrubiony') return `<div class="v2__h2">${emo(p.emoji)}${sepHtml()}${tytul}</div>`;
  if (stan.naglowek === 'zwykly') return `<div class="v2__h3">${emo(p.emoji)}${sepHtml()}<b>${tytul}</b></div>`;
  return `<div class="v2__h">${emo(p.emoji)}<span>${sepHtml()}${tytul}</span></div>`;
}
const wiersz = (etykieta, wartosc) => `<b>${esc(etykieta)}</b>${sepHtml()}<code>${esc(wartosc)}</code>`;
const przycisk = (e, t) => `<button type="button" class="v2__btn" data-pg="akcja">${emo(e)}<span>${sepHtml()}${esc(t)}</span></button>`;
function select(placeholder, opcje) {
  return `<div class="v2__select" data-pg="select">
    <div class="v2__opcje" role="listbox">${opcje.map((o, i) => `<button type="button" role="option" data-pg="opcja" data-i="${i}">${emo(o.e)}<span>${sepHtml()}${esc(o.t)}</span></button>`).join('')}</div>
    <button type="button" aria-haspopup="listbox">${emo('💡')}<span>${sepHtml()}${esc(placeholder)}</span>${ikona('chevron')}</button>
  </div>`;
}

// środek i interakcja panelu – zależne od modułu
function akcja(id) {
  switch (id) {
    case 'tickety':
      return { akcja: select('Wybierz kategorię ticketa...', stan.kategorieTicketow.filter((k) => k.nazwa.trim()).map((k) => ({ e: k.emoji, t: k.nazwa }))) };
    case 'cennik':
      return { akcja: select('Wybierz produkt, który Cię interesuje...', stan.produkty.filter((p) => p.nazwa.trim()).map((p) => ({ e: p.emoji, t: `${p.nazwa} — ${zl(Number(p.cena) || 0)}` }))) };
    case 'klient':
      return { akcja: select('Wybierz opcję, którą jesteś zainteresowany...', [{ e: '📊', t: 'Moje Statystyki' }, { e: '📦', t: 'Historia Zamówień' }, { e: '🏆', t: 'Topka Klientów' }]) };
    case 'autorole':
      return { akcja: select('Wybierz pingi...', [{ e: '🔔', t: 'Promocje' }, { e: '📦', t: 'Restock' }, { e: '🎉', t: 'Konkursy' }]) };
    case 'legit':
      return { dane: wiersz('Wzór', `+rep @${nazwaBota(stan)} produkt · kwota`) };
    case 'opinie':
      return { akcja: przycisk('✏️', 'Kliknij, aby wystawić opinię!') };
    case 'weryfikacja':
      return { akcja: przycisk('✅', 'Zweryfikuj się') };
    case 'regulamin':
      return { akcja: przycisk('📜', 'Akceptuję regulamin') };
    case 'zaproszenia':
      return { akcja: przycisk('📨', 'Moje zaproszenia') };
    case 'konkursy':
      return { dane: [wiersz('Nagroda', 'Nitro Boost 1M'), wiersz('Koniec', 'za 3 dni'), wiersz('Uczestnicy', '128')].join('<br>'), akcja: przycisk('🎉', 'Dołącz do konkursu') };
    case 'statystyki':
      return { dane: [wiersz('Legit Checki', '1 337'), wiersz('Opinie', '482'), wiersz('Zamówienia Dziś', '27')].join('<br>') };
    case 'kalkulator':
      return { akcja: przycisk('🧮', 'Oblicz') };
    case 'middleman':
      return { akcja: przycisk('⚖️', 'Otwórz ticket middlemana') };
    case 'blacklista':
      return { akcja: przycisk('🚫', 'Zgłoś oszusta') };
    case 'powitalnia':
      return { miniatura: '<div class="v2__av">TY</div>' };
    default:
      return {};
  }
}

function panelHtml(id) {
  const p = panelModulu(dane, stan, id);
  const a = akcja(id);
  const czesci = [naglowek(p)];
  const tresc = [p.gora && `<blockquote>${emo(p.emoji)}${sepHtml()}${md(p.gora)}</blockquote>`, a.dane && `<blockquote>${a.dane}</blockquote>`, p.dol && `<blockquote class="szary">»${sepHtml()}${md(p.dol)}</blockquote>`].filter(Boolean).join('');
  if (tresc) czesci.push(a.miniatura ? `<div class="v2__sekcja"><div class="v2__tresc">${tresc}</div>${a.miniatura}</div>` : tresc);
  if (a.akcja) czesci.push(a.akcja.startsWith('<button') ? `<div class="v2__przyciski">${a.akcja}</div>` : a.akcja);
  if (stan.banery) czesci.push(`<div class="v2__baner" style="--akcent:${esc(stan.kolor)}">${avatarHtml('baner-av')}<span>${esc(p.tytul)}</span></div>`);
  czesci.push(`<div class="v2__stopka">${stan.stopka.trim() ? md(stan.stopka) : `${esc(nazwaBota(stan))}™${sepHtml()}© ${ROK}`}</div>`);
  return `<div class="v2" style="border-left-color:${esc(stan.kolor)}">${czesci.join('<hr>')}</div>`;
}

function wiadomoscBota(html, { efem = false, animuj = false } = {}) {
  return `<div class="wiad ${efem ? 'wiad--efem' : ''} ${animuj ? '' : 'bez-animacji'}">
    <div class="wiad__av wiad__av--bot">${avatarHtml('av-img')}</div>
    <div class="wiad__body">
      <div class="wiad__kto">${esc(nazwaBota(stan))}<small>APP</small><time>Dzisiaj o 21:37</time></div>
      <div class="wiad__tekst">${html}</div>
      ${efem ? `<div class="efemeryczna">${ikona('eye')}Tylko Ty widzisz tę wiadomość · <button type="button" data-pg="odrzuc">Odrzuć</button></div>` : ''}
    </div>
  </div>`;
}

function logi() {
  const linie = [
    ['📥', '**@nowy_klient** dołączył na serwer', 'Konto: `3 lata`'],
    ['🎫', 'Ticket **zakup-ty** otwarty', 'Kategoria: `Zakup`'],
    ['✅', 'Nowy legit check od **@ty**', 'Licznik: `1337`'],
  ];
  return linie.map(([e, t, d]) => wiadomoscBota(`<div class="v2" style="border-left-color:${esc(stan.kolor)}"><blockquote>${emo(e)}${sepHtml()}${md(t)}</blockquote><blockquote class="szary">»${sepHtml()}${md(d)}</blockquote></div>`)).join('');
}

function rysujPodglad({ animuj = false } = {}) {
  const box = $('#podglad-dc');
  const widoczne = stan.moduly.filter((id) => KANALY[id]);
  if (!kanal || !widoczne.includes(kanal)) kanal = widoczne.find(czyPanel) || widoczne[0] || null;
  const kategorie = [...new Set(widoczne.map((id) => KANALY[id][0]))];
  const nazwaKanalu = (id) => `${emo(panelModulu(dane, stan, id)?.emoji || modul(dane, id).emoji, 'em-mini')}${sepHtml()}${esc(KANALY[id][1])}`;
  let tresc = '';
  if (!kanal) tresc = `<div class="pg-pusto">${ikona('grid')}<p>Włącz jakiś moduł, a tu pojawi się jego panel.</p></div>`;
  else if (kanal === 'logi') tresc = logi();
  else tresc = wiadomoscBota(panelHtml(kanal), { animuj }) + (efemeryczna ? wiadomoscBota(efemeryczna, { efem: true, animuj: true }) : '');

  box.innerHTML = `
    <div class="dc__serwery"><div class="dc__serwer aktywny">${avatarHtml('serwer-av')}</div><div class="dc__serwer">${ikona('plus')}</div></div>
    <div class="dc__kanaly">
      <div class="dc__nazwa">${esc(nazwaBota(stan))}</div>
      ${kategorie
        .map(
          (kat) => `<div class="dc__kat">${esc(kat)}</div>${widoczne
            .filter((id) => KANALY[id][0] === kat)
            .map((id) => `<button type="button" class="dc__kanal ${id === kanal ? 'aktywny' : ''}" data-pg="kanal" data-id="${id}">${nazwaKanalu(id)}</button>`)
            .join('')}`,
        )
        .join('')}
    </div>
    <div class="dc__czat">
      <div class="dc__gora">${kanal ? `${nazwaKanalu(kanal)}<small>${esc(modul(dane, kanal).nazwa)}</small>` : 'Brak kanałów'}</div>
      <div class="dc__wiad" id="pg-wiad">${tresc}</div>
      <div class="dc__pole">${ikona('plus')}Napisz na kanale…</div>
    </div>`;
  $('#podglad-tytul').textContent = `Podgląd na żywo · ${nazwaBota(stan)}`;
}

// odpowiedzi bota po kliknięciu w podglądzie
function odpowiedz(id, i) {
  const ephem = (e, gora, dol = '') => `<div class="v2" style="border-left-color:${esc(stan.kolor)}"><blockquote>${emo(e)}${sepHtml()}${gora}</blockquote>${dol ? `<blockquote class="szary">»${sepHtml()}${dol}</blockquote>` : ''}</div>`;
  if (id === 'tickety') {
    const k = stan.kategorieTicketow.filter((x) => x.nazwa.trim())[i];
    return ephem('🎫', `<b>Gotowe!</b> Twój ticket <u>${esc(k?.nazwa || 'Ticket')}</u> czeka na Ciebie <span class="kanal-link">#${esc((k?.nazwa || 'ticket').toLowerCase().replace(/\s+/g, '-'))}-ty</span>`, 'Support zwykle odpisuje w <u>kilka minut</u>.');
  }
  if (id === 'cennik') {
    const p = stan.produkty.filter((x) => x.nazwa.trim())[i];
    return p ? ephem(p.emoji, `<b>${esc(p.nazwa)}</b>${sepHtml()}<code>${esc(zl(Number(p.cena) || 0))}</code>`, '<b>Chcesz kupić?</b> Otwórz ticket na <u>stwórz-ticket</u>!') : '';
  }
  return ephem('😎', '<b>To tylko podgląd</b> – po wdrożeniu ta akcja <u>zadziała naprawdę</u>.');
}

$('#podglad-dc').addEventListener('click', (e) => {
  const el = e.target.closest('[data-pg]');
  if (!el) return;
  const typ = el.dataset.pg;
  if (typ === 'kanal') {
    kanal = el.dataset.id;
    efemeryczna = '';
    rysujPodglad({ animuj: true });
  } else if (typ === 'select') {
    if (e.target.closest('[data-pg="opcja"]')) return;
    el.classList.toggle('otwarte');
  } else if (typ === 'opcja') {
    efemeryczna = odpowiedz(kanal, Number(el.dataset.i));
    rysujPodglad();
    przewinCzat();
  } else if (typ === 'akcja') {
    efemeryczna = odpowiedz(kanal);
    rysujPodglad();
    przewinCzat();
  } else if (typ === 'odrzuc') {
    efemeryczna = '';
    rysujPodglad();
  }
});
const przewinCzat = () => {
  const w = $('#pg-wiad');
  if (w) w.scrollTop = w.scrollHeight;
};

// ═════════════════════════ CENA ═════════════════════════
function rysujCene() {
  const p = pakietObj(pakietMin(dane, stan));
  const cena = p?.cena;
  const html = (mobilny) => `
    <div class="kc__info">
      <small>Twój bot mieści się w pakiecie</small>
      <b>${esc(p?.nazwa || 'Custom')}</b>
    </div>
    <div class="kc__kwota">${cena === null || cena === undefined ? '<strong>Wycena</strong>' : `<strong data-kwota-kreatora="${mobilny ? 'm' : 'd'}">${cena}</strong><span>zł</span>`}</div>
    ${mobilny ? `<button type="button" class="btn btn--ghost" data-kr="podglad">${ikona('eye')}<span>Podgląd</span></button>` : `<div class="kc__liczby"><span>${ikona('grid')}${stan.moduly.length} modułów</span><span>${ikona('smile')}${stan.emotki.length} emotek</span></div>`}
    <button type="button" class="btn btn--bialy ${mobilny ? '' : 'btn--pelny'}" data-kr="zamow">${mobilny ? 'Zamów' : 'Zamów tego bota'}${ikona('arrow', 'ico--strzalka')}</button>`;
  $('#kreator-cena').innerHTML = html(false);
  $('#kreator-mobilny').innerHTML = html(true);
  $$('[data-kwota-kreatora]').forEach((el) => {
    el.dataset.wartosc = el.dataset.wartosc || cena;
    licz(el, cena, { czas: 600 });
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-kr]');
  if (!b) return;
  if (b.dataset.kr === 'zamow') zamow();
  if (b.dataset.kr === 'podglad') $('#podglad').scrollIntoView({ behavior: ruchOk ? 'smooth' : 'auto', block: 'start' });
});

// ═════════════════════════ KROKI ═════════════════════════
const pole = (etykieta, html, pomoc = '') => `<label class="pole"><span>${etykieta}${pomoc ? `<small>${pomoc}</small>` : ''}</span>${html}</label>`;
const emojiBtn = (cel, e, etykieta = 'Zmień ikonkę') => `<button type="button" class="emoji-btn" data-akcja="emoji" data-cel="${cel}" aria-label="${etykieta}">${emo(e)}</button>`;

function krokStart() {
  return `
    <h2>Od czego zaczynamy?</h2>
    <p>Wybierz szablon – moduły ustawią się same, a potem zmienisz, co tylko chcesz.</p>
    <div class="wybory wybory--2">
      ${SZABLONY.map(
        (s) => `<button type="button" class="wybor karta ${stan.szablon === s.id ? 'zaznaczony' : ''}" data-akcja="szablon" data-id="${s.id}" aria-pressed="${stan.szablon === s.id}">
          <span class="wybor__znacznik">${ikona('check')}</span>
          <div class="pakiet__ikona">${ikona(s.ikona)}</div>
          <h3>${esc(s.nazwa)}</h3>
          <p>${esc(s.opis)}</p>
          <div class="wybor__cena"><small>${s.moduly(dane).length} ${s.moduly(dane).length === 1 ? 'moduł' : 'modułów'}</small></div>
        </button>`,
      ).join('')}
    </div>
    <div class="pola">
      ${pole('Nazwa bota / sklepu', `<input data-pole="nazwa" maxlength="32" placeholder="np. NitroLand" value="${esc(stan.nazwa)}" autocomplete="off">`, 'pojawi się w nagłówkach i stopce')}
    </div>`;
}

function krokWyglad() {
  return `
    <h2>Wygląd bota</h2>
    <p>Jeden kolor akcentu, logo i styl nagłówków – tak jak w botach premium.</p>
    <div class="pola">
      <div class="pole pelne">
        <span>Kolor akcentu<small>pasek z lewej i banery</small></span>
        <div class="kolory" role="radiogroup" aria-label="Kolor akcentu">
          ${K.kolory.map((c) => `<button type="button" class="${stan.kolor === c ? 'zaznaczony' : ''}" style="background:${c}" data-akcja="kolor" data-kolor="${c}" role="radio" aria-checked="${stan.kolor === c}" aria-label="Kolor ${c}"></button>`).join('')}
          <label class="kolor-wlasny ${K.kolory.includes(stan.kolor) ? '' : 'zaznaczony'}" title="Własny kolor">${ikona('plus')}<input type="color" data-pole="kolor" value="${esc(stan.kolor)}" aria-label="Własny kolor"></label>
        </div>
      </div>
      <div class="pole pelne">
        <span>Logo bota<small>PNG/JPG, przytniemy do kwadratu</small></span>
        <div class="avatar-wgraj">
          ${avatarHtml('avatar-duzy')}
          <label class="btn btn--ghost">${ikona('upload')}<span>${stan.avatar ? 'Zmień logo' : 'Wgraj logo'}</span><input type="file" accept="image/png,image/jpeg,image/webp,image/gif" data-plik="avatar" hidden></label>
          ${stan.avatar ? `<button type="button" class="btn btn--ghost" data-akcja="avatar-usun">${ikona('trash')}<span>Usuń</span></button>` : ''}
        </div>
      </div>
      <div class="pole pelne">
        <span>Styl nagłówka</span>
        <div class="opcje-styl">
          ${NAGLOWKI.map((n) => `<button type="button" class="opcja-styl ${stan.naglowek === n.id ? 'zaznaczony' : ''}" data-akcja="naglowek" data-id="${n.id}" aria-pressed="${stan.naglowek === n.id}"><b>${esc(n.nazwa)}</b><code>${esc(n.opis)}</code></button>`).join('')}
        </div>
      </div>
      <div class="pole pelne">
        <span>Separator po emotce</span>
        <div class="chipy-wybor">
          ${SEPARATORY.map((s) => `<button type="button" class="chip ${stan.separator === s ? 'zaznaczony' : ''}" data-akcja="separator" data-id="${esc(s)}" aria-pressed="${stan.separator === s}">🛒 ${esc(s)} Tekst</button>`).join('')}
        </div>
      </div>
      ${pole('Stopka paneli', `<input data-pole="stopka" maxlength="60" placeholder="${esc(nazwaBota(stan))}™︲© ${ROK}" value="${esc(stan.stopka)}">`, 'puste = domyślna')}
      <div class="pole">
        <span>Banery sekcji</span>
        <label class="przelacznik"><input type="checkbox" data-pole="banery" ${stan.banery ? 'checked' : ''}><i></i>Pokazuj banery w panelach</label>
      </div>
    </div>`;
}

function krokModuly() {
  const grupy = K.kolejnosc.map((tier) => ({ tier, p: pakietObj(tier), moduly: K.moduly.filter((m) => m.od === tier) })).filter((g) => g.moduly.length);
  return `
    <h2>Co ma umieć Twój bot?</h2>
    <p>Klikaj moduły – pakiet i cena dobierają się same. Wszystko z niższego pakietu masz w cenie.</p>
    <div class="moduly-licznik"><b>${stan.moduly.length}</b> wybranych · pakiet <b>${esc(pakietObj(pakietMin(dane, stan))?.nazwa || '')}</b></div>
    ${grupy
      .map(
        (g) => `<div class="modul-grupa">
          <div class="modul-grupa__gora"><h3>${esc(g.p?.nazwa || g.tier)}</h3><span class="mono">${g.p?.cena === null ? 'wycena' : `od ${g.p?.cena} zł`}</span><button type="button" class="link-btn" data-akcja="tier" data-id="${g.tier}">${g.moduly.every((m) => stan.moduly.includes(m.id)) ? 'Odznacz' : 'Zaznacz'} wszystkie</button></div>
          <div class="moduly">${g.moduly
            .map(
              (m) => `<button type="button" class="modul karta ${stan.moduly.includes(m.id) ? 'zaznaczony' : ''}" data-akcja="modul" data-id="${m.id}" aria-pressed="${stan.moduly.includes(m.id)}">
                <span class="modul__ik">${ikona(m.ikona)}</span>
                <span class="modul__txt"><b>${esc(m.nazwa)}</b><small>${esc(m.opis)}</small></span>
                <span class="modul__check">${ikona('check')}</span>
              </button>`,
            )
            .join('')}</div>
        </div>`,
      )
      .join('')}`;
}

function krokTeksty() {
  const z = stan.moduly.filter(czyPanel);
  if (!z.length) return `<h2>Teksty paneli</h2><p>Żaden z wybranych modułów nie ma publicznego panelu. Wróć do <button type="button" class="link-btn" data-akcja="idz" data-krok="2">modułów</button>.</p>`;
  if (!otwartyPanel || !z.includes(otwartyPanel)) otwartyPanel = z.includes(kanal) ? kanal : z[0];
  return `
    <h2>Teksty paneli</h2>
    <p>Pisz jak do ziomka – podgląd zmienia się przy każdej literce.</p>
    <div class="formatowanie"><span><code>**tekst**</code> pogrubienie</span><span><code>__tekst__</code> podkreślenie</span><span><code>\`tekst\`</code> pigułka</span><span><code>{nazwa}</code> nazwa bota</span>${stan.emotki.length ? '<span><code>:nazwa:</code> Twoja emotka</span>' : ''}</div>
    <div class="panele-edycja">
      ${z
        .map((id) => {
          const p = panelModulu(dane, stan, id);
          const otw = id === otwartyPanel;
          return `<div class="pe ${otw ? 'otwarty' : ''}">
            <button type="button" class="pe__gora" data-akcja="panel" data-id="${id}" aria-expanded="${otw}">${emo(p.emoji)}<b>${esc(modul(dane, id).nazwa)}</b><small>${esc(p.tytul)}</small>${ikona('chevron')}</button>
            ${
              otw
                ? `<div class="pe__tresc">
                <div class="pe__rzad">${emojiBtn(`panel:${id}`, p.emoji)}${pole('Tytuł', `<input data-pole="panel-tytul" data-id="${id}" maxlength="40" value="${esc(p.tytul)}">`)}</div>
                ${pole('Zaczepka (góra panelu)', `<textarea data-pole="panel-gora" data-id="${id}" maxlength="400" rows="3">${esc(p.gora)}</textarea>`)}
                ${pole('Wezwanie (szary dół)', `<input data-pole="panel-dol" data-id="${id}" maxlength="200" value="${esc(p.dol)}">`)}
                ${stan.panele[id] ? `<button type="button" class="link-btn" data-akcja="panel-reset" data-id="${id}">${ikona('refresh')}Przywróć domyślny tekst</button>` : ''}
              </div>`
                : ''
            }
          </div>`;
        })
        .join('')}
    </div>`;
}

function krokCennik() {
  const c = stan.moduly.includes('cennik');
  const t = stan.moduly.includes('tickety');
  if (!c && !t)
    return `<h2>Cennik i tickety</h2><p>Ten krok jest dla modułów <b>Cennik</b> i <b>Tickety</b>.</p>
      <div class="przyciski-rzad"><button type="button" class="btn btn--ghost" data-akcja="wlacz" data-id="cennik">${ikona('cart')}<span>Włącz Cennik</span></button><button type="button" class="btn btn--ghost" data-akcja="wlacz" data-id="tickety">${ikona('ticket')}<span>Włącz Tickety</span></button></div>`;
  return `
    <h2>Cennik i tickety</h2>
    <p>Wpisz swoje produkty i kategorie ticketów – pojawią się w menu bota.</p>
    ${
      c
        ? `<div class="lista-edycja">
        <div class="lista-edycja__gora"><h3>Produkty</h3><span class="mono">${stan.produkty.length} / 25</span></div>
        ${stan.produkty
          .map(
            (p, i) => `<div class="le-wiersz">
            ${emojiBtn(`produkt:${i}`, p.emoji)}
            <input data-pole="produkt-nazwa" data-i="${i}" maxlength="60" placeholder="Nazwa produktu" value="${esc(p.nazwa)}" aria-label="Nazwa produktu ${i + 1}">
            <label class="le-cena"><input data-pole="produkt-cena" data-i="${i}" type="number" min="0" max="100000" step="0.01" inputmode="decimal" value="${esc(p.cena)}" aria-label="Cena produktu ${i + 1}"><span>zł</span></label>
            <div class="le-akcje">
              <button type="button" data-akcja="produkt-gora" data-i="${i}" aria-label="Wyżej" ${i ? '' : 'disabled'}>${ikona('arrow-up')}</button>
              <button type="button" data-akcja="produkt-dol" data-i="${i}" aria-label="Niżej" ${i < stan.produkty.length - 1 ? '' : 'disabled'}>${ikona('arrow-down')}</button>
              <button type="button" data-akcja="produkt-usun" data-i="${i}" aria-label="Usuń">${ikona('trash')}</button>
            </div>
          </div>`,
          )
          .join('')}
        ${stan.produkty.length < 25 ? `<button type="button" class="dodaj-btn" data-akcja="produkt-dodaj">${ikona('plus')}Dodaj produkt</button>` : ''}
      </div>`
        : ''
    }
    ${
      t
        ? `<div class="lista-edycja">
        <div class="lista-edycja__gora"><h3>Kategorie ticketów</h3><span class="mono">${stan.kategorieTicketow.length} / 10</span></div>
        ${stan.kategorieTicketow
          .map(
            (k, i) => `<div class="le-wiersz le-wiersz--krotki">
            ${emojiBtn(`kat:${i}`, k.emoji)}
            <input data-pole="kat-nazwa" data-i="${i}" maxlength="40" placeholder="np. Zakup" value="${esc(k.nazwa)}" aria-label="Kategoria ticketa ${i + 1}">
            <div class="le-akcje"><button type="button" data-akcja="kat-usun" data-i="${i}" aria-label="Usuń">${ikona('trash')}</button></div>
          </div>`,
          )
          .join('')}
        ${stan.kategorieTicketow.length < 10 ? `<button type="button" class="dodaj-btn" data-akcja="kat-dodaj">${ikona('plus')}Dodaj kategorię</button>` : ''}
      </div>`
        : ''
    }`;
}

function krokEmotki() {
  return `
    <h2>Emotki</h2>
    <p>Jednym kliknięciem podmień ikonki wszystkich paneli albo wgraj własne emotki – użyjemy ich w bocie.</p>
    <h3 class="maly-tytul">Paczki emotek</h3>
    <div class="paczki">
      ${PACZKI.map((p) => `<button type="button" class="paczka karta" data-akcja="paczka" data-id="${p.id}"><span class="paczka__emoji">${Object.values(p.emoji).slice(0, 6).map((e) => emo(e)).join('')}</span><b>${esc(p.nazwa)}</b></button>`).join('')}
    </div>
    <h3 class="maly-tytul">Twoje emotki <span class="mono">${stan.emotki.length} / 12</span></h3>
    ${
      stan.emotki.length < 12
        ? `<label class="upusc" data-upusc>
        ${ikona('upload')}
        <b>Przeciągnij tu PNG, GIF albo WebP</b>
        <small>albo kliknij · zmniejszymy do 128×128 · animowany GIF do 160 KB</small>
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" multiple data-plik="emotki" hidden>
      </label>`
        : ''
    }
    <div class="emotki-siatka">
      ${stan.emotki
        .map(
          (e, i) => `<div class="emotka karta">
          <img src="${esc(e.dane)}" alt=":${esc(e.nazwa)}:">
          <label class="emotka__nazwa"><span>:</span><input data-pole="emotka-nazwa" data-i="${i}" maxlength="32" value="${esc(e.nazwa)}" aria-label="Nazwa emotki ${i + 1}"><span>:</span></label>
          <button type="button" class="emotka__usun" data-akcja="emotka-usun" data-i="${i}" aria-label="Usuń emotkę">${ikona('x')}</button>
        </div>`,
        )
        .join('')}
    </div>
    ${stan.emotki.length ? '<p class="szare maly">Wybierz je jako ikonkę panelu (krok Teksty) albo wpisz <code>:nazwa:</code> w tekście.</p>' : ''}`;
}

function krokGotowe() {
  const p = pakietObj(pakietMin(dane, stan));
  const niestandard = stan.moduly.some((id) => modul(dane, id).od === 'custom');
  return `
    <h2>Gotowe? Sprawdź i zamów.</h2>
    <p>Wszystko się zgadza? Kliknij <b>Zamów tego bota</b> – w następnym kroku podasz kontakt i płatność.</p>
    <div class="podsum-kr karta">
      <div class="podsum-kr__gora">${avatarHtml('avatar-sredni')}<div><b>${esc(nazwaBota(stan))}</b><small><i class="kropka" style="background:${esc(stan.kolor)}"></i>${esc(stan.kolor)} · ${esc(NAGLOWKI.find((n) => n.id === stan.naglowek)?.nazwa || '')}</small></div></div>
      <dl class="dane-lista">
        <div><dt>Pakiet</dt><dd>${esc(p?.nazwa || 'Custom')} · ${p?.cena === null ? 'wycena' : `${p?.cena} zł`}</dd></div>
        <div><dt>Moduły</dt><dd>${stan.moduly.length}</dd></div>
        <div><dt>Produkty w cenniku</dt><dd>${stan.moduly.includes('cennik') ? stan.produkty.filter((x) => x.nazwa.trim()).length : '—'}</dd></div>
        <div><dt>Własne emotki</dt><dd>${stan.emotki.length}</dd></div>
      </dl>
      <div class="chipy">${stan.moduly.map((id) => `<span>${esc(modul(dane, id).nazwa)}</span>`).join('')}</div>
    </div>
    <div class="pola">
      ${pole('Uwagi do bota', `<textarea data-pole="uwagi" maxlength="1000" rows="4" placeholder="${niestandard ? 'Opisz własny system albo integrację – co ma robić, z jakim API…' : 'Coś jeszcze? np. konkretne role, kanały, teksty…'}">${esc(stan.uwagi)}</textarea>`, niestandard ? 'opisz własny system' : 'opcjonalnie')}
    </div>
    <div class="przyciski-rzad">
      <button type="button" class="btn btn--bialy btn--duzy ramka-obrot" data-kr="zamow">Zamów tego bota${ikona('arrow', 'ico--strzalka')}</button>
      <button type="button" class="btn btn--ghost btn--duzy ${potwierdzReset ? 'potwierdz' : ''}" data-akcja="od-nowa">${ikona('refresh')}<span>${potwierdzReset ? 'Na pewno? Kliknij jeszcze raz' : 'Zacznij od nowa'}</span></button>
    </div>`;
}

const RYSUJ = [krokStart, krokWyglad, krokModuly, krokTeksty, krokCennik, krokEmotki, krokGotowe];

function rysujKroki() {
  $('#kroki-kreatora').innerHTML =
    KROKI.map((k, i) => `<button type="button" role="tab" class="${i === krok ? 'aktywny' : ''} ${i < krok ? 'zrobiony' : ''}" aria-selected="${i === krok}" data-krok="${i}">${ikona(k.ik)}<span>${esc(k.nazwa)}</span></button>`).join('') + `<i class="kroki-kr__tlo" style="--i:${krok};--n:${KROKI.length}"></i>`;
  $('#kr-wstecz').disabled = krok === 0;
  const dalej = $('#kr-dalej');
  dalej.innerHTML = krok === KROKI.length - 1 ? `Zamów tego bota${ikona('arrow', 'ico--strzalka')}` : `${krok === KROKI.length - 2 ? 'Podsumowanie' : 'Dalej'}${ikona('arrow', 'ico--strzalka')}`;
}

function rysujKrok({ animuj = true } = {}) {
  const box = $('#krok-kreatora');
  box.innerHTML = `<div class="krok-kr ${animuj && ruchOk ? 'wjezdza' : ''}">${RYSUJ[krok]()}</div>`;
  karty(box);
  rysujKroki();
}

function idz(i) {
  krok = Math.max(0, Math.min(KROKI.length - 1, i));
  potwierdzReset = false;
  rysujKrok();
  // podgląd pokazuje to, co edytujesz
  if (KROKI[krok].id === 'cennik' && stan.moduly.includes('cennik')) kanal = 'cennik';
  rysujPodglad({ animuj: true });
  const gora = $('#kreator').getBoundingClientRect().top;
  if (gora < 0) window.scrollTo({ top: scrollY + gora - 100, behavior: ruchOk ? 'smooth' : 'auto' });
}

function odswiez({ krokTez = false } = {}) {
  zapisz();
  if (krokTez) rysujKrok({ animuj: false });
  rysujPodglad();
  rysujCene();
}

// ───────── kliknięcia w krokach ─────────
$('#kroki-kreatora').addEventListener('click', (e) => {
  const b = e.target.closest('[data-krok]');
  if (b) idz(Number(b.dataset.krok));
});
$('#kr-wstecz').addEventListener('click', () => idz(krok - 1));
$('#kr-dalej').addEventListener('click', () => (krok === KROKI.length - 1 ? zamow() : idz(krok + 1)));

const przesun = (lista, i, o) => {
  const j = i + o;
  if (j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
};
function ustawPanel(id, pole_, wartosc) {
  const dom = modul(dane, id).panel;
  const domyslne = { emoji: modul(dane, id).emoji, ...dom };
  const p = { ...(stan.panele[id] || {}) };
  if (wartosc === domyslne[pole_]) delete p[pole_];
  else p[pole_] = wartosc;
  if (Object.keys(p).length) stan.panele[id] = p;
  else delete stan.panele[id];
}

$('#krok-kreatora').addEventListener('click', (e) => {
  const b = e.target.closest('[data-akcja]');
  if (!b) return;
  const id = b.dataset.id;
  const i = Number(b.dataset.i);
  switch (b.dataset.akcja) {
    case 'szablon': {
      const s = SZABLONY.find((x) => x.id === id);
      stan.szablon = id;
      stan.moduly = s.moduly(dane);
      tost(`Szablon ${s.nazwa} – moduły ustawione!`, 'check');
      return odswiez({ krokTez: true });
    }
    case 'kolor':
      stan.kolor = b.dataset.kolor;
      return odswiez({ krokTez: true });
    case 'naglowek':
      stan.naglowek = id;
      return odswiez({ krokTez: true });
    case 'separator':
      stan.separator = id;
      return odswiez({ krokTez: true });
    case 'avatar-usun':
      stan.avatar = '';
      return odswiez({ krokTez: true });
    case 'modul': {
      const jest = stan.moduly.includes(id);
      if (jest && stan.moduly.length === 1) return tost('Bot musi mieć co najmniej jeden moduł 😉', 'alert');
      const przed = pakietMin(dane, stan);
      stan.moduly = jest ? stan.moduly.filter((x) => x !== id) : K.moduly.map((m) => m.id).filter((x) => x === id || stan.moduly.includes(x));
      if (!jest && KANALY[id]) {
        kanal = id;
        efemeryczna = '';
      }
      const po = pakietMin(dane, stan);
      if (przed !== po) tost(`Pakiet zmienił się na ${pakietObj(po)?.nazwa}`, 'sparkles');
      return odswiez({ krokTez: true });
    }
    case 'tier': {
      const ids = K.moduly.filter((m) => m.od === id).map((m) => m.id);
      const wszystkie = ids.every((x) => stan.moduly.includes(x));
      const nowe = wszystkie ? stan.moduly.filter((x) => !ids.includes(x)) : K.moduly.map((m) => m.id).filter((x) => ids.includes(x) || stan.moduly.includes(x));
      if (!nowe.length) return tost('Bot musi mieć co najmniej jeden moduł 😉', 'alert');
      stan.moduly = nowe;
      return odswiez({ krokTez: true });
    }
    case 'wlacz':
      stan.moduly = K.moduly.map((m) => m.id).filter((x) => x === id || stan.moduly.includes(x));
      kanal = id;
      return odswiez({ krokTez: true });
    case 'idz':
      return idz(Number(b.dataset.krok));
    case 'panel':
      otwartyPanel = otwartyPanel === id ? null : id;
      kanal = id;
      efemeryczna = '';
      rysujKrok({ animuj: false });
      return rysujPodglad({ animuj: true });
    case 'panel-reset':
      delete stan.panele[id];
      return odswiez({ krokTez: true });
    case 'emoji':
      return wybierzEmoji(b, b.dataset.cel);
    case 'produkt-dodaj':
      stan.produkty.push({ nazwa: '', cena: 0, emoji: '🛒' });
      odswiez({ krokTez: true });
      return $$('[data-pole="produkt-nazwa"]').at(-1)?.focus();
    case 'produkt-usun':
      stan.produkty.splice(i, 1);
      return odswiez({ krokTez: true });
    case 'produkt-gora':
      przesun(stan.produkty, i, -1);
      return odswiez({ krokTez: true });
    case 'produkt-dol':
      przesun(stan.produkty, i, 1);
      return odswiez({ krokTez: true });
    case 'kat-dodaj':
      stan.kategorieTicketow.push({ nazwa: '', emoji: '🎫' });
      odswiez({ krokTez: true });
      return $$('[data-pole="kat-nazwa"]').at(-1)?.focus();
    case 'kat-usun':
      stan.kategorieTicketow.splice(i, 1);
      return odswiez({ krokTez: true });
    case 'paczka': {
      const p = PACZKI.find((x) => x.id === id);
      for (const m of stan.moduly) if (p.emoji[m] && czyPanel(m)) ustawPanel(m, 'emoji', p.emoji[m]);
      tost(`Paczka ${p.nazwa} – ikonki podmienione!`, 'sparkles');
      return odswiez();
    }
    case 'emotka-usun': {
      const n = stan.emotki[i]?.nazwa;
      stan.emotki.splice(i, 1);
      // panele i produkty z tą emotką wracają do zwykłej
      for (const [mid, p] of Object.entries(stan.panele)) if (p.emoji === `custom:${n}`) ustawPanel(mid, 'emoji', modul(dane, mid).emoji);
      stan.produkty.forEach((p) => p.emoji === `custom:${n}` && (p.emoji = '🛒'));
      stan.kategorieTicketow.forEach((p) => p.emoji === `custom:${n}` && (p.emoji = '🎫'));
      return odswiez({ krokTez: true });
    }
    case 'od-nowa':
      if (!potwierdzReset) {
        potwierdzReset = true;
        rysujKrok({ animuj: false });
        return;
      }
      usunKreator();
      stan = pusty(dane);
      kanal = null;
      efemeryczna = '';
      tost('Czysta kartka – lecimy od nowa!', 'refresh');
      odswiez();
      return idz(0);
    default:
  }
});

// ───────── pisanie w polach ─────────
$('#krok-kreatora').addEventListener('input', (e) => {
  const el = e.target;
  const p = el.dataset.pole;
  if (!p) return;
  const i = Number(el.dataset.i);
  const v = el.value;
  if (p === 'nazwa') stan.nazwa = v;
  else if (p === 'stopka') stan.stopka = v;
  else if (p === 'uwagi') stan.uwagi = v;
  else if (p === 'kolor') {
    stan.kolor = v;
    $$('.kolory > button').forEach((b) => b.classList.remove('zaznaczony'));
    $('.kolor-wlasny')?.classList.add('zaznaczony');
  } else if (p.startsWith('panel-')) ustawPanel(el.dataset.id, p.slice(6), v);
  else if (p === 'produkt-nazwa') stan.produkty[i].nazwa = v;
  else if (p === 'produkt-cena') stan.produkty[i].cena = Math.max(0, Math.min(100000, Math.round((Number(v) || 0) * 100) / 100));
  else if (p === 'kat-nazwa') stan.kategorieTicketow[i].nazwa = v;
  else if (p === 'emotka-nazwa') return;
  else return;
  if (p.startsWith('panel-')) {
    kanal = el.dataset.id;
    const g = el.closest('.pe')?.querySelector('.pe__gora small');
    if (g && p === 'panel-tytul') g.textContent = v;
  }
  odswiez();
});
$('#krok-kreatora').addEventListener('change', async (e) => {
  const el = e.target;
  if (el.dataset.pole === 'banery') {
    stan.banery = el.checked;
    return odswiez();
  }
  if (el.dataset.pole === 'emotka-nazwa') {
    const i = Number(el.dataset.i);
    const stara = stan.emotki[i].nazwa;
    const nowa = unikalna(nazwaEmotki(el.value), i);
    stan.emotki[i].nazwa = nowa;
    el.value = nowa;
    for (const [mid, pp] of Object.entries(stan.panele)) if (pp.emoji === `custom:${stara}`) ustawPanel(mid, 'emoji', `custom:${nowa}`);
    stan.produkty.forEach((pp) => pp.emoji === `custom:${stara}` && (pp.emoji = `custom:${nowa}`));
    stan.kategorieTicketow.forEach((pp) => pp.emoji === `custom:${stara}` && (pp.emoji = `custom:${nowa}`));
    return odswiez();
  }
  if (el.dataset.plik) await wgraj(el.dataset.plik, [...el.files]);
});

// ───────── wgrywanie obrazków ─────────
async function wgraj(typ, pliki) {
  if (!pliki.length) return;
  if (typ === 'avatar') {
    try {
      stan.avatar = await kwadrat(pliki[0], { rozmiar: 256, maxKB: 320, wypelnij: true });
      tost('Logo wgrane!', 'check');
    } catch (err) {
      tost(err.message, 'alert');
    }
    return odswiez({ krokTez: true });
  }
  const miejsce = 12 - stan.emotki.length;
  if (pliki.length > miejsce) tost(`Zmieszczę jeszcze ${miejsce} – resztę pomijam.`, 'alert');
  let ok = 0;
  for (const plik of pliki.slice(0, miejsce)) {
    try {
      const dane_ = await kwadrat(plik, { rozmiar: 128, maxKB: 160 });
      stan.emotki.push({ nazwa: unikalna(nazwaEmotki(plik.name)), dane: dane_ });
      ok++;
    } catch (err) {
      tost(`${plik.name}: ${err.message}`, 'alert');
    }
  }
  if (ok) tost(ok === 1 ? 'Emotka wgrana!' : `Wgrane emotki: ${ok}`, 'check');
  odswiez({ krokTez: true });
}
// przeciągnij i upuść
$('#krok-kreatora').addEventListener('dragover', (e) => {
  const s = e.target.closest('[data-upusc]');
  if (!s) return;
  e.preventDefault();
  s.classList.add('nad');
});
$('#krok-kreatora').addEventListener('dragleave', (e) => e.target.closest('[data-upusc]')?.classList.remove('nad'));
$('#krok-kreatora').addEventListener('drop', (e) => {
  const s = e.target.closest('[data-upusc]');
  if (!s) return;
  e.preventDefault();
  s.classList.remove('nad');
  wgraj('emotki', [...e.dataTransfer.files]);
});

// ───────── wybieracz emotek ─────────
const wyb = document.createElement('div');
wyb.className = 'wybieracz';
wyb.hidden = true;
wyb.setAttribute('role', 'dialog');
wyb.setAttribute('aria-label', 'Wybierz emotkę');
document.body.append(wyb);
let celWyboru = null;
let przyciskWyboru = null;
function wybierzEmoji(btn, cel) {
  if (!wyb.hidden && przyciskWyboru === btn) return zamknijWybieracz();
  celWyboru = cel;
  przyciskWyboru = btn;
  wyb.innerHTML = `
    ${stan.emotki.length ? `<div class="wybieracz__tytul">Twoje emotki</div><div class="wybieracz__siatka">${stan.emotki.map((e) => `<button type="button" data-emoji="custom:${esc(e.nazwa)}" title=":${esc(e.nazwa)}:">${emo(`custom:${e.nazwa}`)}</button>`).join('')}</div>` : ''}
    <div class="wybieracz__tytul">Emoji</div>
    <div class="wybieracz__siatka">${EMOJI.map((e) => `<button type="button" data-emoji="${esc(e)}">${esc(e)}</button>`).join('')}</div>`;
  wyb.hidden = false;
  const r = btn.getBoundingClientRect();
  const w = wyb.offsetWidth;
  const h = wyb.offsetHeight;
  if (innerWidth > 600) {
    wyb.style.left = `${Math.max(12, Math.min(innerWidth - w - 12, r.left))}px`;
    wyb.style.top = `${r.bottom + h + 12 < innerHeight ? r.bottom + 8 : Math.max(12, r.top - h - 8)}px`;
  } else {
    wyb.style.left = '';
    wyb.style.top = '';
  }
  wyb.querySelector('button')?.focus();
}
function zamknijWybieracz() {
  wyb.hidden = true;
  przyciskWyboru?.focus();
  przyciskWyboru = null;
}
wyb.addEventListener('click', (e) => {
  const b = e.target.closest('[data-emoji]');
  if (!b) return;
  const v = b.dataset.emoji;
  const [typ, id] = celWyboru.split(':');
  if (typ === 'panel') {
    ustawPanel(id, 'emoji', v);
    kanal = id;
  } else if (typ === 'produkt') stan.produkty[Number(id)].emoji = v;
  else if (typ === 'kat') stan.kategorieTicketow[Number(id)].emoji = v;
  zamknijWybieracz();
  odswiez({ krokTez: true });
});
document.addEventListener('pointerdown', (e) => {
  if (!wyb.hidden && !wyb.contains(e.target) && !e.target.closest('[data-akcja="emoji"]')) zamknijWybieracz();
});
document.addEventListener('keydown', (e) => e.key === 'Escape' && !wyb.hidden && zamknijWybieracz());
addEventListener('scroll', () => !wyb.hidden && innerWidth > 600 && zamknijWybieracz(), { passive: true });

// ═════════════════════════ ZAMÓWIENIE ═════════════════════════
function zamow() {
  if (nazwaBota(stan) === 'TwójShop' || stan.nazwa.trim().length < 2) {
    idz(0);
    tost('Najpierw nazwij swojego bota (min. 2 znaki) 😉', 'alert');
    setTimeout(() => $('[data-pole="nazwa"]')?.focus(), 350);
    return;
  }
  clearTimeout(czekaZapis);
  if (!zapiszKreator(stan)) return tost('Za duże obrazki, żeby przenieść bota do zamówienia – usuń kilka emotek albo zmniejsz GIF-y.', 'alert');
  location.href = `zamow.html?kat=${encodeURIComponent(K.kategoria)}&pakiet=${encodeURIComponent(pakietMin(dane, stan))}&kreator=1`;
}

// ───────── start ─────────
rysujKrok({ animuj: false });
rysujPodglad();
rysujCene();
