// kxnto™ panel – treści strony: kolory, hero, usługi, proces, cennik, o mnie, FAQ, kontakt i SEO
import { $, esc, ikona, toast, ustawKolory } from '../core.js';
import { A, ma, zap, kategorie, naglowek, ladowanie, pola, podepnij, trwaWgrywanie, przyciskLaduje } from './narzedzia.js';

const AKC = 'Słowa w <code>*gwiazdkach*</code> dostaną kursywę w gradiencie.';
const NAZWY_MAKIET = { strona: 'Strona WWW', sklep: 'Sklep', bot: 'Bot Discord', plugin: 'Plugin', model: 'Model 3D', grafika: 'Grafika / UI', branding: 'Branding', motion: 'Animacja', wydajnosc: 'Wydajność' };

function sekcje(makiety, kat) {
  const opcjeKat = kat ? kat.map((k) => [k.slug, k.nazwa]) : null;
  return [
    {
      id: 'ogolne',
      nazwa: 'Ogólne',
      ikona: 'sliders',
      opis: 'Kolory całej strony, status dostępności i to, co widać w Google.',
      pola: [
        { k: 'kolor', typ: 'kolor', l: 'Kolor główny', pol: 1, pom: 'Przyciski, gradienty, podświetlenia, model 3D.' },
        { k: 'kolor2', typ: 'kolor', l: 'Drugi kolor gradientu', pol: 1 },
        { k: 'dostepny', typ: 'bool', l: 'Przyjmuję nowe zlecenia', pol: 1, pom: 'Zielona albo pomarańczowa kropka w menu i w sekcji „O mnie”.' },
        { k: 'dostepnyTekst', l: 'Tekst statusu', max: 60, pol: 1, ph: 'Przyjmuję nowe zlecenia' },
        { k: 'seo.tytul', l: 'Tytuł w Google', max: 70, ph: 'kxnto™ – strony, boty Discord, pluginy i modele 3D' },
        { k: 'seo.opis', typ: 'dlugi', l: 'Opis w Google i w podglądzie linku', max: 170, wiersze: 2 },
        { k: 'stopka.tekst', l: 'Tekst w stopce', max: 80, opc: 1 },
      ],
    },
    {
      id: 'hero',
      nazwa: 'Hero',
      ikona: 'sparkles',
      opis: 'Pierwszy ekran strony głównej – nagłówek, opis, przyciski i liczby.',
      pola: [
        { k: 'hero.nad', l: 'Mały napis nad nagłówkiem', max: 120 },
        { k: 'hero.tytul', l: 'Nagłówek', max: 140, pom: `${AKC} Akcent na końcu przejdzie do nowej linii.` },
        { k: 'hero.opis', typ: 'dlugi', l: 'Opis pod nagłówkiem', max: 400, wiersze: 3 },
        { k: 'hero.przycisk', l: 'Główny przycisk', max: 30, pol: 1 },
        { k: 'hero.przycisk2', l: 'Drugi przycisk', max: 30, pol: 1 },
        {
          k: 'statystyki',
          typ: 'lista',
          l: 'Liczby pod hero (max 4)',
          ile: 4,
          dodaj: 'Dodaj liczbę',
          tytulZ: 'etykieta',
          pola: [
            { k: 'auto', typ: 'select', l: 'Skąd liczba', pol: 1, opcje: [['', 'Wpiszę sam'], ['projekty', 'Liczba projektów (sama się liczy)'], ['kategorie', 'Liczba kategorii'], ['opinie', 'Liczba opinii']] },
            { k: 'liczba', typ: 'liczba', l: 'Liczba', pol: 1, min: 0, pom: 'Używana, gdy „Wpiszę sam”.' },
            { k: 'sufiks', l: 'Dopisek', max: 4, pol: 1, ph: 'np. + albo h' },
            { k: 'etykieta', l: 'Opis', max: 40, pol: 1, ph: 'np. Lata doświadczenia' },
          ],
        },
        { k: 'technologie', typ: 'chipy', l: 'Pasek technologii pod hero', ile: 30, dl: 30, pom: 'Przewija się w pętli · max 30' },
      ],
    },
    {
      id: 'uslugi',
      nazwa: 'Usługi',
      ikona: 'layers',
      opis: 'Karty usług z animowanymi makietami (sekcja 01 na stronie głównej).',
      pola: [
        {
          k: 'uslugi',
          typ: 'lista',
          ile: 12,
          dodaj: 'Dodaj usługę',
          tytulZ: 'tytul',
          nowy: { tytul: 'Nowa usługa', opis: '', tagi: [], makieta: 'strona', kategoria: '' },
          pola: [
            { k: 'tytul', l: 'Nazwa usługi', max: 40, pol: 1 },
            { k: 'makieta', typ: 'select', l: 'Animowana makieta', pol: 1, opcje: makiety.map((m) => [m, NAZWY_MAKIET[m] || m]) },
            { k: 'opis', typ: 'dlugi', l: 'Opis', max: 220, wiersze: 3 },
            { k: 'tagi', typ: 'chipy', l: 'Tagi', ile: 6, dl: 24, pol: 1, pom: 'max 6' },
            opcjeKat ? { k: 'kategoria', typ: 'select', l: 'Kategoria portfolio', pol: 1, opcje: opcjeKat, pusta: '— brak —', pom: 'Link „Realizacje” i licznik projektów.' } : { k: 'kategoria', l: 'Kategoria portfolio (adres)', max: 60, pol: 1, mono: 1 },
          ],
        },
      ],
    },
    {
      id: 'proces',
      nazwa: 'Proces',
      ikona: 'zap',
      opis: 'Etapy współpracy – poziomy scroll w sekcji 02.',
      pola: [
        {
          k: 'proces',
          typ: 'lista',
          ile: 8,
          dodaj: 'Dodaj etap',
          tytulZ: 'tytul',
          pola: [
            { k: 'tytul', l: 'Nazwa etapu', max: 40, pol: 1 },
            { k: 'czas', l: 'Ile trwa', max: 20, pol: 1, ph: 'np. 1–2 dni' },
            { k: 'opis', typ: 'dlugi', l: 'Opis', max: 260, wiersze: 3 },
            { k: 'punkty', typ: 'chipy', l: 'Punkty', ile: 5, dl: 24, pom: 'Krótkie hasła · max 5' },
          ],
        },
      ],
    },
    {
      id: 'cennik',
      nazwa: 'Cennik',
      ikona: 'tag',
      opis: 'Pakiety z cenami. Puste pole ceny = „Wycena indywidualna”.',
      pola: [
        { k: 'cennik.tytul', l: 'Tytuł sekcji', max: 60, pol: 1 },
        { k: 'cennik.opis', l: 'Opis sekcji', max: 300, pol: 1 },
        {
          k: 'cennik.pozycje',
          typ: 'lista',
          ile: 9,
          dodaj: 'Dodaj pakiet',
          tytulZ: 'nazwa',
          nowy: { nazwa: 'Nowy pakiet', cena: null, od: true, opis: '', punkty: [], wyrozniona: false },
          pola: [
            { k: 'nazwa', l: 'Nazwa pakietu', max: 40, pol: 1 },
            { k: 'cena', typ: 'liczba', l: 'Cena (zł)', pol: 1, min: 0, ph: 'puste = wycena indywidualna' },
            { k: 'opis', l: 'Krótki opis', max: 160 },
            { k: 'punkty', typ: 'chipy', l: 'Co zawiera', ile: 6, dl: 40, pom: 'max 6' },
            { k: 'od', typ: 'bool', l: 'Pokaż „od” przed ceną', pol: 1 },
            { k: 'wyrozniona', typ: 'bool', l: 'Wyróżniony („Najczęściej wybierany”)', pol: 1 },
          ],
        },
      ],
    },
    {
      id: 'omnie',
      nazwa: 'O mnie',
      ikona: 'user',
      opis: 'Sekcja o Tobie: zdjęcie, tekst i paski umiejętności.',
      pola: [
        { k: 'oMnie.avatar', typ: 'obraz', l: 'Zdjęcie / avatar', kwadrat: 1, rozm: 640, opc: 1, pom: 'Kwadrat, min. 600×600 px. Bez zdjęcia pokażę logo.' },
        { k: 'oMnie.nad', l: 'Mały napis nad tytułem', max: 80, pol: 1 },
        { k: 'oMnie.lokalizacja', l: 'Lokalizacja', max: 60, pol: 1, ph: 'np. Polska · zdalnie' },
        { k: 'oMnie.tytul', l: 'Tytuł', max: 120, pom: AKC },
        { k: 'oMnie.tekst', typ: 'dlugi', duzy: 1, l: 'Tekst', max: 1500, pom: 'Pusta linia = nowy akapit. Pierwszy akapit jest większy.' },
        {
          k: 'oMnie.umiejetnosci',
          typ: 'lista',
          l: 'Umiejętności (paski)',
          ile: 10,
          dodaj: 'Dodaj umiejętność',
          tytulZ: 'nazwa',
          nowy: { nazwa: '', opis: '', poziom: 80 },
          pola: [
            { k: 'nazwa', l: 'Nazwa', max: 40, pol: 1 },
            { k: 'opis', l: 'Dopisek', max: 60, pol: 1, ph: 'np. Node.js, Discord.js' },
            { k: 'poziom', typ: 'zakres', l: 'Poziom', min: 0, maks: 100, jedn: '%' },
          ],
        },
      ],
    },
    {
      id: 'faq',
      nazwa: 'FAQ',
      ikona: 'message',
      opis: 'Pytania i odpowiedzi – rozwijana lista na stronie głównej.',
      pola: [{ k: 'faq', typ: 'lista', ile: 20, dodaj: 'Dodaj pytanie', tytulZ: 'pytanie', pola: [{ k: 'pytanie', l: 'Pytanie', max: 120 }, { k: 'odpowiedz', typ: 'dlugi', l: 'Odpowiedź', max: 800, wiersze: 4 }] }],
    },
    {
      id: 'kontakt',
      nazwa: 'Kontakt',
      ikona: 'mail',
      opis: 'Dane kontaktowe, sociale, opcje formularza i pas CTA.',
      pola: [
        { k: 'kontakt.email', l: 'E-mail', max: 120, pol: 1, tryb: 'email', ph: 'kontakt@twojadomena.pl' },
        { k: 'kontakt.discord', l: 'Nick na Discordzie', max: 40, pol: 1 },
        { k: 'kontakt.discordLink', l: 'Link do serwera Discord', max: 300, mono: 1, tryb: 'url', ph: 'https://discord.gg/…' },
        { k: 'kontakt.instagram', l: 'Instagram', max: 300, pol: 1, opc: 1, mono: 1, tryb: 'url' },
        { k: 'kontakt.tiktok', l: 'TikTok', max: 300, pol: 1, opc: 1, mono: 1, tryb: 'url' },
        { k: 'kontakt.youtube', l: 'YouTube', max: 300, pol: 1, opc: 1, mono: 1, tryb: 'url' },
        { k: 'kontakt.github', l: 'GitHub', max: 300, pol: 1, opc: 1, mono: 1, tryb: 'url' },
        { k: 'kontakt.behance', l: 'Behance', max: 300, pol: 1, opc: 1, mono: 1, tryb: 'url' },
        { k: 'kontakt.dribbble', l: 'Dribbble', max: 300, pol: 1, opc: 1, mono: 1, tryb: 'url' },
        { k: 'kontakt.x', l: 'X / Twitter', max: 300, pol: 1, opc: 1, mono: 1, tryb: 'url' },
        { k: 'formularz.budzety', typ: 'chipy', l: 'Budżety do wyboru w formularzu', ile: 8, dl: 30, pol: 1 },
        { k: 'formularz.terminy', typ: 'chipy', l: 'Terminy do wyboru w formularzu', ile: 8, dl: 30, pol: 1 },
        { k: 'cta.tytul', l: 'Pas CTA – tytuł', max: 120, pom: AKC },
        { k: 'cta.opis', l: 'Pas CTA – opis', max: 240 },
      ],
    },
  ];
}

export async function widokTresci(w, [start]) {
  w.innerHTML =
    naglowek({
      okr: ['Strona'],
      tytul: 'Treści strony',
      opis: 'Wszystkie teksty, kolory i sekcje strony głównej. Zmiany widać na stronie od razu po zapisaniu.',
      akcje: `<a class="btn btn-maly btn-ghost" href="/" target="_blank" rel="noopener">${ikona('arrow-ur')}Podgląd strony</a>`,
    }) + ladowanie(4);
  const [{ tresci, makiety }, kat] = await Promise.all([zap('admin/tresci'), ma('portfolio') || ma('kategorie') ? kategorie().catch(() => null) : null]);
  let zapisane = structuredClone(tresci);
  const stan = structuredClone(tresci); // ten sam obiekt przez cały czas – formularz trzyma do niego referencję
  const podmien = (nowe) => {
    for (const k of Object.keys(stan)) delete stan[k];
    Object.assign(stan, structuredClone(nowe));
  };
  const SEK = sekcje(makiety, kat);
  let akt = SEK.find((s) => s.id === start)?.id || 'ogolne';

  w.innerHTML = `${$('.a-naglowek', w).outerHTML}
    <div class="a-zakladki" role="tablist" data-zakl>${SEK.map((s) => `<button type="button" role="tab" data-sek="${s.id}">${ikona(s.ikona)}${s.nazwa}</button>`).join('')}</div>
    <div class="a-blad-box" data-blad hidden style="margin-bottom:16px"></div>
    <section class="a-karta" data-forma></section>
    <div class="pasek-zapisu" data-pasek role="region" aria-label="Zapisywanie"><p><i></i><span>Masz niezapisane zmiany<em> – zapisz, żeby pojawiły się na stronie</em></span></p><button type="button" class="btn btn-maly btn-ghost" data-cofnij>Cofnij</button><button type="button" class="btn btn-maly btn-akc" data-zapisz>${ikona('save')}Zapisz</button></div>`;
  const forma = $('[data-forma]', w);
  const pasek = $('[data-pasek]', w);
  const bladBox = $('[data-blad]', w);

  const brudny = (v) => {
    A.brudny = v;
    pasek.classList.toggle('widac', v);
  };
  const rysuj = () => {
    const s = SEK.find((x) => x.id === akt);
    for (const b of w.querySelectorAll('[data-sek]')) {
      b.classList.toggle('on', b.dataset.sek === akt);
      b.setAttribute('aria-selected', String(b.dataset.sek === akt));
    }
    forma.innerHTML = `<header><div><h2>${s.nazwa}</h2><p>${s.opis}</p></div></header><div class="siatka-pol">${pola(s.pola, stan)}</div>`;
  };
  podepnij(forma, stan, {
    naZmiane: (p) => {
      brudny(true);
      bladBox.hidden = true;
      if (p === 'kolor' || p === 'kolor2') ustawKolory(stan); // podgląd koloru na żywo w panelu
    },
  });
  rysuj();

  $('[data-zakl]', w).addEventListener('click', (e) => {
    const b = e.target.closest('[data-sek]');
    if (!b || b.dataset.sek === akt) return;
    akt = b.dataset.sek;
    A.ustawHash(`#/tresci/${akt}`);
    rysuj();
  });
  const zapisz = async () => {
    if (trwaWgrywanie(forma)) return toast('Poczekaj, aż obrazek się wgra.', 'zle');
    const btn = $('[data-zapisz]', w);
    przyciskLaduje(btn, true);
    try {
      const { tresci: nowe } = await zap('admin/tresci', { metoda: 'PUT', dane: stan });
      zapisane = structuredClone(nowe);
      podmien(nowe);
      rysuj();
      brudny(false);
      toast('Zapisane – strona już pokazuje nowe treści 🔥');
    } catch (err) {
      bladBox.innerHTML = `${ikona('x')}<span>${esc(err.message)}</span>`;
      bladBox.hidden = false;
      bladBox.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    przyciskLaduje(btn, false);
  };
  $('[data-zapisz]', w).addEventListener('click', zapisz);
  $('[data-cofnij]', w).addEventListener('click', () => {
    podmien(zapisane);
    rysuj();
    ustawKolory(stan);
    brudny(false);
    bladBox.hidden = true;
    toast('Cofnięto niezapisane zmiany');
  });
  const skrot = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      if (A.brudny) zapisz();
    }
  };
  document.addEventListener('keydown', skrot);
  A.sprzatanie(() => {
    document.removeEventListener('keydown', skrot);
    ustawKolory(zapisane);
  });
}
