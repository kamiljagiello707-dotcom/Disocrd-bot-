// Treści strony (hero, usługi, proces, cennik, o mnie, FAQ, kontakt…) – domyślne + czyszczenie + pamięć podręczna.
// Owner/admin zmienia je w panelu → zapis w kolekcji „ustawienia” (dokument „strona”).
import { BladHttp } from './http.js';
import { Ustawienia, Kategoria, bazaGotowa, poPolaczeniu } from './db.js';

export const ICONY = ['globe', 'cart', 'bot', 'puzzle', 'cube', 'palette', 'pen', 'image', 'film', 'brush', 'server', 'sparkles', 'code', 'layers', 'zap', 'music', 'gamepad', 'shield', 'camera', 'box'];
export const MAKIETY = ['strona', 'sklep', 'bot', 'plugin', 'model', 'grafika', 'branding', 'motion', 'wydajnosc'];

export const DOMYSLNE_KATEGORIE = [
  { slug: 'strony', nazwa: 'Strony WWW', ikona: 'globe', opis: 'Strony, landingi i portfolio z animacjami.' },
  { slug: 'sklepy', nazwa: 'Sklepy serwerów', ikona: 'cart', opis: 'Sklepy z rangami, itemami i statusem serwera.' },
  { slug: 'boty', nazwa: 'Boty Discord', ikona: 'bot', opis: 'Tickety, weryfikacja, panele i automatyzacje.' },
  { slug: 'pluginy', nazwa: 'Pluginy Minecraft', ikona: 'puzzle', opis: 'Własne mechaniki, GUI i eventy.' },
  { slug: 'modele-3d', nazwa: 'Modele 3D', ikona: 'cube', opis: 'Itemy, skrzynki, postacie i dekoracje.' },
  { slug: 'grafika', nazwa: 'Grafika i UI/UX', ikona: 'palette', opis: 'Interfejsy, panele i grafiki serwerowe.' },
  { slug: 'branding', nazwa: 'Logo i branding', ikona: 'pen', opis: 'Logo, identyfikacja i komplety grafik.' },
  { slug: 'banery', nazwa: 'Banery i social media', ikona: 'image', opis: 'Banery, miniaturki i posty.' },
  { slug: 'motion', nazwa: 'Animacje i motion', ikona: 'film', opis: 'Intra, animowane logo i trailery.' },
  { slug: 'tekstury', nazwa: 'Skiny i tekstury', ikona: 'brush', opis: 'Skiny, paczki tekstur i ikonki.' },
  { slug: 'konfiguracje', nazwa: 'Konfiguracje serwerów', ikona: 'server', opis: 'Setupy serwerów MC i Discord od zera.' },
  { slug: 'inne', nazwa: 'Inne realizacje', ikona: 'sparkles', opis: 'Wszystko, co nie mieści się w szufladkach.' },
];

export const DOMYSLNE = {
  kolor: '#7b61ff',
  kolor2: '#22d3ee',
  dostepny: true,
  dostepnyTekst: 'Przyjmuję nowe zlecenia',
  hero: {
    nad: 'Strony · Boty Discord · Pluginy MC · Modele 3D · Grafika',
    tytul: 'Projektuję i koduję rzeczy, które *zostają w głowie*.',
    opis: 'Od pomysłu, przez projekt, po kod i wdrożenie – wszystko w jednym miejscu. Robię strony, boty, pluginy i modele 3D dla serwerów, społeczności i marek, które chcą wyglądać lepiej niż konkurencja.',
    przycisk: 'Zobacz portfolio',
    przycisk2: 'Napisz do mnie',
  },
  statystyki: [
    { auto: 'projekty', liczba: 0, sufiks: '', etykieta: 'Projektów w portfolio' },
    { auto: '', liczba: 3, sufiks: '+', etykieta: 'Lata doświadczenia' },
    { auto: 'kategorie', liczba: 0, sufiks: '', etykieta: 'Kategorii usług' },
    { auto: '', liczba: 24, sufiks: 'h', etykieta: 'Max na odpowiedź' },
  ],
  technologie: ['Next.js', 'React', 'Node.js', 'Discord.js', 'Java', 'Paper', 'Blockbench', 'Blender', 'Three.js', 'Figma', 'Photoshop', 'After Effects', 'MongoDB', 'TypeScript'],
  uslugi: [
    { tytul: 'Strony WWW', opis: 'Szybkie, dopracowane strony i landingi z animacjami, które robią wrażenie od pierwszego scrolla.', tagi: ['Next.js', 'Animacje', 'SEO', 'Panel CMS'], makieta: 'strona', kategoria: 'strony' },
    { tytul: 'Sklepy serwerów', opis: 'Rangi, itemy, vouchery i status serwera na żywo – sklep spięty z Twoim serwerem i płatnościami.', tagi: ['Rangi i itemy', 'Status serwera', 'Vouchery', 'Płatności'], makieta: 'sklep', kategoria: 'sklepy' },
    { tytul: 'Boty Discord', opis: 'Tickety, weryfikacja, legit checki, konkursy i panele – bot, który robi robotę za Ciebie.', tagi: ['Discord.js', 'Tickety', 'Weryfikacja', 'Panele'], makieta: 'bot', kategoria: 'boty' },
    { tytul: 'Pluginy Minecraft', opis: 'Własne mechaniki, GUI, ulepszenia i eventy – pisane pod Twój tryb, a nie kopiuj-wklej.', tagi: ['Java', 'Paper', 'GUI', 'Konfigi'], makieta: 'plugin', kategoria: 'pluginy' },
    { tytul: 'Modele 3D', opis: 'Itemy, skrzynki, postacie i dekoracje – gotowe do gry, do renderów i do podglądu na stronie.', tagi: ['Blockbench', 'Blender', 'Animacje', 'Rendery'], makieta: 'model', kategoria: 'modele-3d' },
    { tytul: 'Grafika i UI/UX', opis: 'Interfejsy, panele, banery i grafiki serwerowe zaprojektowane tak, żeby wszystko grało razem.', tagi: ['Figma', 'Design system', 'Banery', 'Mockupy'], makieta: 'grafika', kategoria: 'grafika' },
    { tytul: 'Logo i branding', opis: 'Logo, kolory, typografia i komplet grafik – spójna marka, którą ludzie poznają z daleka.', tagi: ['Logo', 'Identyfikacja', 'Emotki', 'Social media'], makieta: 'branding', kategoria: 'branding' },
    { tytul: 'Animacje i motion', opis: 'Intra, animowane logo, trailery i mikroanimacje, które dodają projektowi życia.', tagi: ['After Effects', 'Intro', 'Trailer', 'Lottie'], makieta: 'motion', kategoria: 'motion' },
  ],
  proces: [
    { tytul: 'Rozmowa', czas: '1–2 dni', opis: 'Gadamy o tym, czego potrzebujesz: cel, zakres, budżet i termin. Konkretnie i bez lania wody.', punkty: ['Cele', 'Zakres', 'Budżet'] },
    { tytul: 'Plan', czas: '2–4 dni', opis: 'Rozpisuję strukturę, funkcje i harmonogram. Dostajesz jasną wycenę podzieloną na etapy.', punkty: ['Struktura', 'Funkcje', 'Harmonogram'] },
    { tytul: 'Projekt', czas: '1–2 tyg.', opis: 'Projekt graficzny na komputer i telefon. Poprawiamy, aż będzie dokładnie tak, jak chcesz.', punkty: ['Figma', 'Desktop', 'Mobile'] },
    { tytul: 'Realizacja', czas: '1–4 tyg.', opis: 'Kod, animacje, integracje i testy. Na bieżąco widzisz postępy na wersji testowej.', punkty: ['Kod', 'Animacje', 'Integracje'] },
    { tytul: 'Wdrożenie i opieka', czas: 'stale', opis: 'Publikacja, krótkie szkolenie z panelu i wsparcie po starcie. Nie znikam po oddaniu projektu.', punkty: ['Testy', 'Publikacja', 'Wsparcie'] },
  ],
  cennik: {
    tytul: 'Na zamówienie',
    opis: 'Każdy projekt jest inny, więc wyceniam go indywidualnie. Napisz, czego potrzebujesz – konkretną kwotę dostaniesz w 24 h.',
    pozycje: [
      { nazwa: 'Strona / landing', cena: null, od: true, opis: 'Wizytówka, landing albo portfolio.', punkty: ['Projekt + kod', 'Animacje', 'SEO i szybkość'], wyrozniona: false },
      { nazwa: 'Sklep serwera', cena: null, od: true, opis: 'Sklep z rangami, itemami i płatnościami.', punkty: ['Integracja z serwerem', 'Panel admina', 'Vouchery'], wyrozniona: true },
      { nazwa: 'Bot Discord', cena: null, od: true, opis: 'Bot szyty pod Twój serwer.', punkty: ['Tickety i panele', 'Baza danych', 'Hosting na start'], wyrozniona: false },
      { nazwa: 'Plugin Minecraft', cena: null, od: true, opis: 'Mechanika, GUI albo cały system.', punkty: ['Java / Paper', 'Konfiguracja', 'Wsparcie'], wyrozniona: false },
      { nazwa: 'Model 3D', cena: null, od: true, opis: 'Item, skrzynka, postać albo dekoracja.', punkty: ['Tekstury', 'Animacja', 'Render'], wyrozniona: false },
      { nazwa: 'Grafika / branding', cena: null, od: true, opis: 'Logo, banery, komplet grafik.', punkty: ['Kilka propozycji', 'Poprawki', 'Pliki źródłowe'], wyrozniona: false },
    ],
  },
  oMnie: {
    nad: 'kxnto · developer · designer · 3D',
    tytul: 'Kod, design i 3D *w jednym miejscu*.',
    tekst: 'Cześć, tu kxnto! Robię projekty dla serwerów Minecraft, społeczności na Discordzie i marek, które chcą się wyróżnić. Łączę programowanie z designem i 3D, więc nie musisz szukać pięciu osób do jednego projektu.\n\nStawiam na szybki kontakt, jasne zasady i dopracowane detale – od pierwszej makiety po ostatni piksel.',
    lokalizacja: 'Polska · Zdalnie',
    avatar: '',
    umiejetnosci: [
      { nazwa: 'Next.js i React', opis: 'Strony, sklepy i panele', poziom: 92 },
      { nazwa: 'Discord.js', opis: 'Boty i automatyzacje', poziom: 95 },
      { nazwa: 'Java i Paper', opis: 'Pluginy Minecraft', poziom: 85 },
      { nazwa: 'Blockbench i Blender', opis: 'Modele 3D i rendery', poziom: 88 },
      { nazwa: 'Figma', opis: 'UI/UX i grafika', poziom: 90 },
    ],
  },
  faq: [
    { pytanie: 'Ile trwa realizacja?', odpowiedz: 'Prosty landing to zwykle 1–2 tygodnie, większa strona 3–5 tygodni, a sklep albo rozbudowany bot – od 4 tygodni. Dokładny termin dostajesz razem z wyceną.' },
    { pytanie: 'Ile to kosztuje?', odpowiedz: 'Każdy projekt wyceniam osobno – zależy od zakresu, liczby funkcji i terminu. Napisz, czego potrzebujesz, a w 24 h dostaniesz konkretną kwotę.' },
    { pytanie: 'Jak wygląda płatność?', odpowiedz: 'Zwykle 40% zaliczki na start i 60% po odbiorze. Przy większych projektach dzielimy płatność na etapy.' },
    { pytanie: 'Czy sam zmienię treści na stronie?', odpowiedz: 'Tak – przy większych stronach dostajesz panel, w którym sam podmienisz teksty, zdjęcia i produkty.' },
    { pytanie: 'Czy pomagasz z hostingiem i domeną?', odpowiedz: 'Jasne. Doradzę, co wybrać, skonfiguruję wszystko i postawię projekt tak, żeby po prostu działał.' },
    { pytanie: 'Co z poprawkami po oddaniu?', odpowiedz: 'Drobne poprawki w okresie wsparcia są za darmo. Później możemy przejść na stałą opiekę albo rozliczać się godzinowo.' },
    { pytanie: 'Robisz modele 3D pod Minecrafta?', odpowiedz: 'Tak – itemy, skrzynki, postacie i dekoracje w Blockbenchu, gotowe do wrzucenia na serwer razem z teksturami.' },
    { pytanie: 'Zobaczę postępy w trakcie?', odpowiedz: 'Oczywiście. Na bieżąco wysyłam podgląd, a przy stronach dostajesz link do wersji testowej.' },
  ],
  kontakt: { email: '', discord: '', discordLink: '', instagram: '', tiktok: '', youtube: '', github: '', behance: '', dribbble: '', x: '' },
  formularz: {
    budzety: ['Do 300 zł', '300–1000 zł', '1000–3000 zł', 'Powyżej 3000 zł', 'Jeszcze nie wiem'],
    terminy: ['Jak najszybciej', 'Do 2 tygodni', 'Do miesiąca', 'Bez pośpiechu'],
  },
  cta: { tytul: 'Masz pomysł? *Zróbmy z niego coś konkretnego.*', opis: 'Napisz kilka zdań o projekcie – zwykle odpisuję w ciągu kilku godzin.' },
  seo: {
    tytul: 'kxnto™ – strony, boty Discord, pluginy i modele 3D',
    opis: 'Portfolio kxnto: strony WWW, sklepy serwerów, boty Discord, pluginy Minecraft, modele 3D i grafika. Zobacz projekty i napisz po wycenę.',
  },
  stopka: { tekst: 'Zaprojektowane i zakodowane w Polsce.' },
};

// ───────── czyszczenie (ostro przy zapisie z panelu, łagodnie przy odczycie z bazy) ─────────
function czyscic(scisle) {
  const t = (v, max, nazwa, { wiele = false, zapas = '' } = {}) => {
    let s = typeof v === 'string' ? v.replace(/\r\n?/g, '\n') : typeof v === 'number' ? String(v) : zapas;
    s = (wiele ? s.replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n') : s.replace(/\s+/g, ' ')).trim();
    s = s.replace(/[\u0000-\u0009\u000B-\u001F\u007F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, '');
    if (s.length > max) {
      if (scisle) throw new BladHttp(400, `${nazwa}: maksymalnie ${max} znaków.`);
      s = s.slice(0, max);
    }
    return s;
  };
  const n = (v, min, max, zapas = null) => {
    if (v === '' || v === null || v === undefined) return zapas;
    const x = Number(v);
    return Number.isFinite(x) ? Math.min(max, Math.max(min, Math.round(x))) : zapas;
  };
  const tab = (v, max, nazwa) => {
    const a = Array.isArray(v) ? v : [];
    if (a.length > max) {
      if (scisle) throw new BladHttp(400, `${nazwa}: maksymalnie ${max} pozycji.`);
      return a.slice(0, max);
    }
    return a;
  };
  const kolor = (v, zapas) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v.toLowerCase() : zapas);
  const lnk = (v, nazwa) => {
    const s = t(v, 300, nazwa);
    if (!s) return '';
    try {
      const u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`);
      if (!['http:', 'https:'].includes(u.protocol) || !u.hostname.includes('.')) throw new Error();
      return u.href;
    } catch {
      if (scisle) throw new BladHttp(400, `${nazwa}: wklej pełny adres (https://…).`);
      return '';
    }
  };
  const krotkie = (v, max, dl, nazwa) =>
    tab(v, max, nazwa)
      .map((x) => t(x, dl, nazwa))
      .filter(Boolean);

  return (d = {}) => {
    const D = DOMYSLNE;
    const h = d.hero || {};
    const c = d.cennik || {};
    const o = d.oMnie || {};
    const k = d.kontakt || {};
    const f = d.formularz || {};
    const wynik = {
      kolor: kolor(d.kolor, D.kolor),
      kolor2: kolor(d.kolor2, D.kolor2),
      dostepny: typeof d.dostepny === 'boolean' ? d.dostepny : D.dostepny,
      dostepnyTekst: t(d.dostepnyTekst ?? D.dostepnyTekst, 60, 'Status dostępności'),
      hero: {
        nad: t(h.nad ?? D.hero.nad, 120, 'Hero – nadtytuł'),
        tytul: t(h.tytul ?? D.hero.tytul, 140, 'Hero – tytuł') || D.hero.tytul,
        opis: t(h.opis ?? D.hero.opis, 400, 'Hero – opis', { wiele: true }),
        przycisk: t(h.przycisk ?? D.hero.przycisk, 30, 'Hero – przycisk') || D.hero.przycisk,
        przycisk2: t(h.przycisk2 ?? D.hero.przycisk2, 30, 'Hero – drugi przycisk') || D.hero.przycisk2,
      },
      statystyki: tab(d.statystyki ?? D.statystyki, 4, 'Statystyki').map((s) => ({
        auto: ['projekty', 'kategorie', 'opinie'].includes(s?.auto) ? s.auto : '',
        liczba: n(s?.liczba, 0, 1e7, 0),
        sufiks: t(s?.sufiks, 4, 'Statystyka – dopisek'),
        etykieta: t(s?.etykieta, 40, 'Statystyka – opis'),
      })),
      technologie: krotkie(d.technologie ?? D.technologie, 30, 30, 'Technologie'),
      uslugi: tab(d.uslugi ?? D.uslugi, 12, 'Usługi')
        .map((u) => ({
          tytul: t(u?.tytul, 40, 'Usługa – nazwa'),
          opis: t(u?.opis, 220, 'Usługa – opis', { wiele: true }),
          tagi: krotkie(u?.tagi, 6, 24, 'Usługa – tagi'),
          makieta: MAKIETY.includes(u?.makieta) ? u.makieta : 'strona',
          kategoria: t(u?.kategoria, 60, 'Usługa – kategoria'),
        }))
        .filter((u) => u.tytul),
      proces: tab(d.proces ?? D.proces, 8, 'Proces')
        .map((p) => ({ tytul: t(p?.tytul, 40, 'Etap – nazwa'), czas: t(p?.czas, 20, 'Etap – czas'), opis: t(p?.opis, 260, 'Etap – opis', { wiele: true }), punkty: krotkie(p?.punkty, 5, 24, 'Etap – punkty') }))
        .filter((p) => p.tytul),
      cennik: {
        tytul: t(c.tytul ?? D.cennik.tytul, 60, 'Cennik – tytuł'),
        opis: t(c.opis ?? D.cennik.opis, 300, 'Cennik – opis', { wiele: true }),
        pozycje: tab(c.pozycje ?? D.cennik.pozycje, 9, 'Cennik')
          .map((p) => ({
            nazwa: t(p?.nazwa, 40, 'Cennik – nazwa'),
            cena: n(p?.cena, 0, 1e6, null),
            od: typeof p?.od === 'boolean' ? p.od : true,
            opis: t(p?.opis, 160, 'Cennik – opis'),
            punkty: krotkie(p?.punkty, 6, 40, 'Cennik – punkty'),
            wyrozniona: p?.wyrozniona === true,
          }))
          .filter((p) => p.nazwa),
      },
      oMnie: {
        nad: t(o.nad ?? D.oMnie.nad, 80, 'O mnie – nadtytuł'),
        tytul: t(o.tytul ?? D.oMnie.tytul, 120, 'O mnie – tytuł'),
        tekst: t(o.tekst ?? D.oMnie.tekst, 1500, 'O mnie – tekst', { wiele: true }),
        lokalizacja: t(o.lokalizacja ?? D.oMnie.lokalizacja, 60, 'O mnie – lokalizacja'),
        avatar: typeof o.avatar === 'string' && /^[a-f0-9]{24}$/.test(o.avatar) ? o.avatar : '',
        umiejetnosci: tab(o.umiejetnosci ?? D.oMnie.umiejetnosci, 10, 'Umiejętności')
          .map((u) => ({ nazwa: t(u?.nazwa, 40, 'Umiejętność – nazwa'), opis: t(u?.opis, 60, 'Umiejętność – opis'), poziom: n(u?.poziom, 0, 100, 80) }))
          .filter((u) => u.nazwa),
      },
      faq: tab(d.faq ?? D.faq, 20, 'FAQ')
        .map((q) => ({ pytanie: t(q?.pytanie, 120, 'FAQ – pytanie'), odpowiedz: t(q?.odpowiedz, 800, 'FAQ – odpowiedź', { wiele: true }) }))
        .filter((q) => q.pytanie && q.odpowiedz),
      kontakt: {
        email: (() => {
          const e = t(k.email, 120, 'E-mail').toLowerCase();
          if (e && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) {
            if (scisle) throw new BladHttp(400, 'E-mail kontaktowy wygląda na niepoprawny.');
            return '';
          }
          return e;
        })(),
        discord: t(k.discord, 40, 'Nick na Discordzie'),
        discordLink: lnk(k.discordLink, 'Link do Discorda'),
        instagram: lnk(k.instagram, 'Instagram'),
        tiktok: lnk(k.tiktok, 'TikTok'),
        youtube: lnk(k.youtube, 'YouTube'),
        github: lnk(k.github, 'GitHub'),
        behance: lnk(k.behance, 'Behance'),
        dribbble: lnk(k.dribbble, 'Dribbble'),
        x: lnk(k.x, 'X / Twitter'),
      },
      formularz: {
        budzety: krotkie(f.budzety ?? D.formularz.budzety, 8, 30, 'Budżety'),
        terminy: krotkie(f.terminy ?? D.formularz.terminy, 8, 30, 'Terminy'),
      },
      cta: { tytul: t(d.cta?.tytul ?? D.cta.tytul, 120, 'CTA – tytuł'), opis: t(d.cta?.opis ?? D.cta.opis, 240, 'CTA – opis') },
      seo: { tytul: t(d.seo?.tytul ?? D.seo.tytul, 70, 'SEO – tytuł') || D.seo.tytul, opis: t(d.seo?.opis ?? D.seo.opis, 170, 'SEO – opis') },
      stopka: { tekst: t(d.stopka?.tekst ?? D.stopka.tekst, 80, 'Stopka') },
    };
    if (!wynik.formularz.budzety.length) wynik.formularz.budzety = [...D.formularz.budzety];
    if (!wynik.formularz.terminy.length) wynik.formularz.terminy = [...D.formularz.terminy];
    return wynik;
  };
}
export const czyscScisle = czyscic(true);
const czyscLuzno = czyscic(false);

let pamiec = null;
export async function pobierz() {
  if (pamiec) return pamiec;
  if (!bazaGotowa()) return czyscLuzno({});
  const doc = await Ustawienia.findById('strona').lean();
  pamiec = czyscLuzno(doc?.dane || {});
  return pamiec;
}

export async function zapisz(dane) {
  const czyste = czyscScisle(dane);
  await Ustawienia.updateOne({ _id: 'strona' }, { $set: { dane: czyste } }, { upsert: true });
  pamiec = czyste;
  return czyste;
}

// pierwsze uruchomienie: domyślne kategorie + treści
poPolaczeniu(async () => {
  if (!(await Kategoria.estimatedDocumentCount())) {
    await Kategoria.insertMany(DOMYSLNE_KATEGORIE.map((k, i) => ({ ...k, kolejnosc: i })));
    console.log(`📁 Dodałem ${DOMYSLNE_KATEGORIE.length} domyślnych kategorii (zmienisz je w panelu).`);
  }
  if (!(await Ustawienia.exists({ _id: 'strona' }))) await Ustawienia.create({ _id: 'strona', dane: czyscScisle({}) });
  pamiec = null;
});
