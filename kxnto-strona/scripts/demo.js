// npm run demo – wrzuca przykładowe projekty (okładki, galerie, modele 3D) i opinie, żeby strona nie świeciła pustkami.
// npm run demo -- --usun – usuwa wszystko, co dodał ten skrypt (Twoje projekty i opinie zostają nietknięte).
// Przykłady w panelu mają plakietkę „Przykład” – możesz je też usunąć jednym kliknięciem w Projekty.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { polacz, rozlacz, bazaGotowa, Projekt, Opinia } from '../src/db.js';
import { zapiszBufor, sprzatnij } from '../src/pliki.js';
import { sprawdzProjekt, plikiProjektu, wolnySlug, sprawdzOpinie } from '../src/admin.js';
import { slug as zrobSlug } from '../src/walidacja.js';

const KATALOG = path.join(path.dirname(fileURLToPath(import.meta.url)), 'demo-pliki');
const AUTOR = 'demo';

const PROJEKTY = [
  {
    tytul: 'SkyMC – sklep z rangami i kluczami',
    kategoria: 'sklepy',
    lead: 'Sklep serwera Skyblock spięty z grą: płatności BLIK, rangi i klucze wydawane w kilka sekund, kody rabatowe i panel sprzedaży na żywo.',
    klient: 'SkyMC.pl',
    rok: 2026,
    czas: '3 tygodnie',
    rola: 'Projekt + frontend + backend',
    kontekst:
      'SkyMC sprzedawał rangi przez **gotowy sklep z szablonu**. Strona ładowała się kilka sekund, nie pokazywała statusu serwera, a rangi trzeba było czasem nadawać ręcznie po zgłoszeniu na tickecie.\n\nWłaściciel chciał sklepu, który *wygląda jak część serwera* i działa sam – bez pilnowania 24/7.',
    zakres:
      '- projekt sklepu od zera: strona główna, karta produktu, koszyk, płatność\n- integracja z serwerem przez RCON – rangi i klucze wpadają automatycznie\n- płatności BLIK, PayPal i przelew + kody rabatowe\n- panel sprzedaży: przychód, zamówienia, najlepsze produkty\n- status serwera i licznik graczy na żywo',
    funkcje: [
      'Wydanie rangi w grze średnio w 3 sekundy od płatności',
      'Kody rabatowe z limitem użyć i datą końca',
      'Status serwera i liczba graczy odświeżana co 30 s',
      'Panel sprzedaży z wykresem przychodu i listą zamówień',
      'Gracz nie musi być online – nagroda czeka na wejście',
      'Wersja mobilna dopracowana pod BLIK na telefonie',
    ],
    efekt:
      'W pierwszym miesiącu sprzedaż wzrosła o **38%**, a zgłoszenia „nie dostałem rangi” praktycznie zniknęły. Sklep ładuje się poniżej sekundy i ma 99 punktów w Lighthouse.',
    technologie: ['Node.js', 'MongoDB', 'RCON', 'BLIK', 'PayPal'],
    tagi: ['sklep', 'minecraft', 'skyblock', 'płatności'],
    okladka: 'sklep.jpg',
    galeria: [
      ['sklep-platnosc.jpg', 'Koszyk z kodem rabatowym i płatnością BLIK'],
      ['sklep-panel.jpg', 'Panel sprzedaży – przychód z ostatnich 30 dni'],
    ],
    wyrozniony: true,
  },
  {
    tytul: 'NovaBot – tickety, weryfikacja i logi',
    kategoria: 'boty',
    lead: 'Bot Discord dla studia z 12 tysiącami osób: tickety z kategoriami, weryfikacja z kodem, transkrypty i pełne logi serwera.',
    klient: 'Nova Studio',
    rok: 2026,
    czas: '2 tygodnie',
    rola: 'Bot + panele + hosting',
    kontekst:
      'Nova Studio obsługiwało zamówienia na **trzech różnych botach** naraz. Tickety ginęły, nikt nie wiedział, kto co przejął, a fala botów na serwerze co tydzień robiła bałagan.',
    zakres:
      '- jeden bot zamiast trzech, z panelami zrobionymi w Components V2\n- tickety z kategoriami, przejmowaniem i przypomnieniami\n- weryfikacja z kodem z obrazka\n- transkrypty HTML i logi wszystkiego na osobnym kanale\n- hosting i monitoring 24/7',
    funkcje: [
      'Tickety z formularzem zależnym od kategorii',
      'Przejmij / odprzejmij i ping działu po otwarciu',
      '„Nikt nie odpisał?” – przypomnienie po 15 minutach ciszy',
      'Weryfikacja z kodem z obrazka i blokadą nowych kont',
      'Transkrypt HTML na PV i na kanał logów po zamknięciu',
      'Auto-mod: linki, spam, wzmianki masowe',
    ],
    efekt:
      'Średni czas pierwszej odpowiedzi spadł z **38 minut do 4**, a rajdy botów skończyły się po pierwszym tygodniu z nową weryfikacją.',
    technologie: ['discord.js', 'Node.js', 'MongoDB', 'Components V2'],
    tagi: ['discord', 'tickety', 'weryfikacja', 'bot'],
    okladka: 'bot.jpg',
    galeria: [['bot-weryfikacja.jpg', 'Weryfikacja z kodem i logi serwera']],
    wyrozniony: true,
  },
  {
    tytul: 'Pixel Agency – strona studia kreatywnego',
    kategoria: 'strony',
    lead: 'Strona agencji z animacjami przy przewijaniu, case studies i formularzem wyceny – szybka jak landing, efektowna jak showreel.',
    klient: 'Pixel Agency',
    rok: 2026,
    czas: '4 tygodnie',
    rola: 'Projekt UI + frontend',
    kontekst:
      'Agencja miała **ładne realizacje i nudną stronę**. Stary szablon nie pokazywał procesu, a formularz kontaktowy zbierał głównie spam.',
    zakres:
      '- nowa identyfikacja strony: typografia, kolory, siatka\n- animacje przy przewijaniu bez ciężkich bibliotek\n- case studies z galeriami i wynikami klientów\n- formularz wyceny z zabezpieczeniem przed spamem\n- wersja mobilna projektowana równolegle z desktopem',
    funkcje: [
      'Animacje wejścia sekcji i płynne przewijanie',
      'Szablon case study edytowany bez programisty',
      'Formularz wyceny z budżetem i terminem',
      '99–100 punktów w Lighthouse na każdej podstronie',
    ],
    efekt: 'Czas na stronie wzrósł **2,4×**, a liczba sensownych zapytań z formularza podwoiła się w pierwszym kwartale.',
    technologie: ['HTML', 'CSS', 'JavaScript', 'Node.js'],
    tagi: ['strona', 'agencja', 'animacje', 'portfolio'],
    okladka: 'strona.jpg',
    galeria: [['strona-mobile.jpg', 'Wersja mobilna – strona główna, realizacje i kontakt']],
    wyrozniony: true,
  },
  {
    tytul: 'Legendarna skrzynia – model 3D',
    kategoria: 'modele-3d',
    lead: 'Low-poly skrzynia z teksturą w stylu pixel art – lekka na tyle, że kręci się płynnie nawet na starym telefonie.',
    klient: 'SkyMC.pl',
    rok: 2026,
    czas: '3 dni',
    rola: 'Modelowanie + tekstury',
    kontekst: 'SkyMC potrzebował **skrzyni do sklepu i animacji otwierania** – w tym samym stylu co itemy na serwerze.',
    zakres: '- model low-poly\n- tekstura 64×64 w stylu serwera\n- eksport .glb gotowy pod stronę i Blockbench',
    funkcje: ['Pod 100 trójkątów – zero lagów na stronie', 'Tekstura w stylu pixel art', 'Plik .glb do podglądu 3D na stronie'],
    efekt: 'Skrzynia trafiła do sklepu, na baner sezonu i do animacji otwierania w pluginie.',
    technologie: ['Blender', 'Blockbench', 'glTF'],
    tagi: ['3d', 'low-poly', 'minecraft', 'skrzynia'],
    okladka: 'model-skrzynia.jpg',
    galeria: [['model-skrzynia-siatka.jpg', 'Siatka modelu – sama geometria bez tekstury']],
    model: 'skrzynia.glb',
    wyrozniony: true,
  },
  {
    tytul: 'Kryształy many – item 3D',
    kategoria: 'modele-3d',
    lead: 'Klaster kryształów na kamiennej podstawie – item do sklepu i dekoracja lobby w jednym.',
    klient: 'LegendMC',
    rok: 2026,
    czas: '2 dni',
    rola: 'Modelowanie',
    kontekst: 'LegendMC robił event „Kryształowa jaskinia” i potrzebował **jednego modelu do gry, sklepu i social mediów**.',
    zakres: '- model low-poly z podziałem na materiały\n- warianty kolorów pod różne rzadkości\n- render do grafik eventu',
    funkcje: ['Materiały z delikatnym połyskiem', 'Warianty kolorystyczne bez nowego modelu', 'Render do grafik eventu'],
    efekt: 'Model trafił do gry jako nagroda eventowa i na wszystkie grafiki promujące event.',
    technologie: ['Blender', 'glTF'],
    tagi: ['3d', 'item', 'event'],
    okladka: 'model-krysztaly.jpg',
    model: 'krysztaly.glb',
  },
  {
    tytul: 'Wyspa spawnu – lobby 3D',
    kategoria: 'modele-3d',
    lead: 'Latająca wyspa z drzewem – podgląd lobby, zanim ktokolwiek postawił pierwszy blok na serwerze.',
    klient: 'Frostland',
    rok: 2026,
    czas: '1 tydzień',
    rola: 'Koncept + model',
    kontekst: 'Frostland chciał **zobaczyć spawn, zanim budowniczowie zaczną pracę** – i od razu mieć grafiki do zapowiedzi.',
    zakres: '- koncept wyspy w stylu serwera\n- model 3D do obracania na stronie\n- rzuty do budowniczych',
    funkcje: ['Model do podglądu z każdej strony', 'Rzut z góry dla budowniczych', 'Kolory dopasowane do zimowej edycji'],
    efekt: 'Budowa spawnu zajęła o połowę mniej czasu, bo wszyscy pracowali na jednym, zatwierdzonym modelu.',
    technologie: ['Blender', 'Blockbench', 'glTF'],
    tagi: ['3d', 'lobby', 'spawn'],
    okladka: 'model-wyspa.jpg',
    galeria: [['model-wyspa-gora.jpg', 'Widok z góry – rzut dla budowniczych']],
    model: 'wyspa.glb',
    wyrozniony: true,
  },
  {
    tytul: 'CaseOpening – plugin skrzynek',
    kategoria: 'pluginy',
    lead: 'Plugin skrzynek z animacją ruletki, szansami w configu i ogłoszeniami rzadkich dropów – lekki nawet przy 300 graczach.',
    klient: 'LegendMC',
    rok: 2025,
    czas: '10 dni',
    rola: 'Plugin + config',
    kontekst: 'Stary plugin skrzynek **zrzucał TPS przy każdym otwarciu** i nie dało się zmienić szans bez restartu serwera.',
    zakres: '- plugin od zera pod Paper 1.20–1.21\n- trzy animacje: ruletka, spirala, szybka\n- przeładowanie configu bez restartu\n- integracja z LuckPerms i sklepem',
    funkcje: ['Animacja ruletki z podświetleniem wygranej', 'Szanse i nagrody w jednym pliku YAML', '/skrzynia reload bez restartu', 'Ogłoszenie na czacie przy rzadkim dropie', 'Komendy jako nagrody (np. ranga na 7 dni)'],
    efekt: 'Plugin zużywa **0,02 ms na tick** przy 300 graczach, a skrzynie stały się najlepiej sprzedającym się produktem w sklepie.',
    technologie: ['Java', 'Paper API', 'LuckPerms', 'YAML'],
    tagi: ['plugin', 'skrzynie', 'minecraft', 'paper'],
    okladka: 'plugin.jpg',
    galeria: [['plugin-config.jpg', 'Konfiguracja skrzyni – szanse, nagrody i animacja']],
  },
  {
    tytul: 'LegendMC – panel statystyk graczy',
    kategoria: 'grafika',
    lead: 'Projekt UI strony statystyk: profil gracza, wykresy, rankingi gildii i system komponentów do dalszej rozbudowy.',
    klient: 'LegendMC',
    rok: 2025,
    czas: '2 tygodnie',
    rola: 'UI/UX',
    kontekst: 'Statystyki były **tabelką z liczbami**, której nikt nie oglądał. Serwer chciał, żeby gracze chwalili się profilem.',
    zakres: '- research: co gracze chcą porównywać\n- projekt profilu, rankingu i gildii\n- system komponentów w Figmie dla developera',
    funkcje: ['Profil gracza z najważniejszymi liczbami na górze', 'Wykres aktywności i ranking gildii', 'Komponenty gotowe do przeniesienia do kodu'],
    efekt: 'Po wdrożeniu gracze zaczęli wrzucać zrzuty profili na Discorda – **+60%** odwiedzin strony statystyk.',
    technologie: ['Figma', 'UI/UX'],
    tagi: ['ui', 'ux', 'dashboard', 'statystyki'],
    okladka: 'grafika.jpg',
    galeria: [['grafika-figma.jpg', 'Projekt w Figmie – ekrany i komponenty']],
  },
  {
    tytul: 'NightRP – rebranding serwera',
    kategoria: 'branding',
    lead: 'Nowe logo, paleta i typografia dla serwera RP – od favikony po banery na Discordzie.',
    klient: 'NightRP',
    rok: 2025,
    czas: '1 tydzień',
    rola: 'Branding',
    kontekst: 'NightRP miał **pięć różnych logo** w zależności od tego, kto robił grafikę. Nic do siebie nie pasowało.',
    zakres: '- znak i logotyp w wersji pełnej i skróconej\n- paleta kolorów i typografia\n- mini księga znaku z zasadami użycia',
    funkcje: ['Logo czytelne od 32 px do billboardu', 'Paleta 5 kolorów z nazwami', 'Pliki SVG, PNG i wersje na ciemne/jasne tło'],
    efekt: 'Wszystkie grafiki serwera wyglądają wreszcie jak jedna marka.',
    technologie: ['Illustrator', 'Figma'],
    tagi: ['logo', 'branding', 'rp'],
    okladka: 'branding.jpg',
  },
  {
    tytul: 'Frostland – pakiet banerów na sezon',
    kategoria: 'banery',
    lead: 'Komplet grafik na start zimowego sezonu: miniaturka YouTube, baner Discorda i posty promocyjne.',
    klient: 'Frostland',
    rok: 2026,
    czas: '4 dni',
    rola: 'Grafika',
    kontekst: 'Start sezonu musiał **wyglądać jak event**, a nie jak kolejna aktualizacja.',
    zakres: '- key visual sezonu\n- 12 formatów: YouTube, Discord, Instagram, TikTok\n- pliki źródłowe do dalszych promek',
    funkcje: ['Jeden projekt – 12 formatów', 'Spójne z brandingiem serwera', 'Edytowalne pliki do kolejnych promocji'],
    efekt: 'Miniaturka zapowiedzi miała najwyższe CTR na kanale w tym roku.',
    technologie: ['Photoshop', 'Figma'],
    tagi: ['banery', 'social media', 'sezon'],
    okladka: 'banery.jpg',
  },
  {
    tytul: 'Frostland – animowane intro',
    kategoria: 'motion',
    lead: '4-sekundowe intro z logo na YouTube i TikToka – lekkie, dźwiękowo zgrane i gotowe w trzech formatach.',
    klient: 'Frostland',
    rok: 2026,
    czas: '5 dni',
    rola: 'Motion design',
    kontekst: 'Kanał serwera **nie miał żadnego intro**, a filmy zaczynały się od czarnego ekranu.',
    zakres: '- animacja logo i napisu\n- efekty cząsteczek i dźwięk\n- eksport 16:9, 9:16 i 1:1',
    funkcje: ['Długość 4 s – nie nudzi widza', 'Zgrane z dźwiękiem whoosh', 'Trzy formaty z jednego projektu'],
    efekt: 'Intro leci w każdym filmie i shorcie – kanał wreszcie jest rozpoznawalny od pierwszej sekundy.',
    technologie: ['After Effects', 'Premiere Pro'],
    tagi: ['intro', 'animacja', 'youtube'],
    okladka: 'motion.jpg',
  },
  {
    tytul: 'PvP Pack „Czysty” 16×',
    kategoria: 'tekstury',
    lead: 'Paczka tekstur pod PvP: krótsze miecze, czytelne mikstury i niższy ogień – więcej FPS i lepsza widoczność.',
    klient: 'Projekt własny',
    rok: 2025,
    czas: '2 tygodnie',
    rola: 'Pixel art',
    kontekst: 'Gracze PvP **ciągle prosili o paczkę**, która nie zasłania widoku i nie zjada FPS.',
    zakres: '- 312 tekstur 16×16\n- wersje pod 1.8.9 i 1.20+\n- połączone szkło dzięki OptiFine CTM',
    funkcje: ['Krótsze miecze i niższy ogień', 'Mikstury rozróżnialne po kolorze', 'Wersje 1.8.9 i 1.20+'],
    efekt: 'Ponad **4 000 pobrań** w pierwszym miesiącu.',
    technologie: ['Aseprite', 'Blockbench'],
    tagi: ['tekstury', 'pvp', 'pixel art'],
    okladka: 'tekstury.jpg',
  },
  {
    tytul: 'Frostland – Discord od zera',
    kategoria: 'konfiguracje',
    lead: 'Pełny setup serwera Discord: 40 kanałów, 18 ról z hierarchią, uprawnienia i boty – gotowe na start sezonu.',
    klient: 'Frostland',
    rok: 2026,
    czas: '3 dni',
    rola: 'Konfiguracja',
    kontekst: 'Discord Frostlandu rósł **bez planu** – kanały dublowały się, a uprawnienia były ustawiane „na oko”.',
    zakres: '- struktura kategorii i kanałów\n- role z hierarchią i kolorami\n- uprawnienia sprawdzone rola po roli\n- konfiguracja botów: tickety, weryfikacja, logi',
    funkcje: ['40 kanałów w 6 kategoriach', '18 ról z czytelną hierarchią', 'Uprawnienia przetestowane na kontach testowych'],
    efekt: 'Nowi gracze od razu wiedzą, gdzie co jest, a moderacja ma o połowę mniej pracy.',
    technologie: ['Discord', 'discord.js'],
    tagi: ['discord', 'setup', 'konfiguracja'],
    okladka: 'konfiguracja.jpg',
  },
];

const OPINIE = [
  { autor: 'Kuba', rola: 'Właściciel SkyMC', tytul: 'Sklep, który sprzedaje sam', tresc: 'Sklep śmiga, rangi wpadają w kilka sekund, a sprzedaż poszła w górę o prawie 40%. Wszystko na czas i z dobrym kontaktem.', ocena: 5, projekt: 0 },
  { autor: 'Ola', rola: 'Zarząd Nova Studio', tytul: 'Koniec chaosu z ticketami', tresc: 'Jeden bot zamiast trzech i wreszcie widać, kto co przejął. Klienci dostają odpowiedź w kilka minut.', ocena: 5, projekt: 1 },
  { autor: 'Marta', rola: 'Pixel Agency', tytul: 'Strona, którą chce się przewijać', tresc: 'Animacje są płynne, strona szybka, a zapytania z formularza są w końcu sensowne. Polecam!', ocena: 5, projekt: 2 },
  { autor: 'Wiktor', rola: 'Developer LegendMC', tytul: '', tresc: 'Projekt w Figmie był tak dopracowany, że przeniesienie go do kodu zajęło mi dwa dni. Komponenty to złoto.', ocena: 5, projekt: 7 },
  { autor: 'Dawid', rola: 'Właściciel NightRP', tytul: '', tresc: 'Nowe logo zrobiło robotę – serwer wreszcie wygląda jak jedna marka.', ocena: 5, projekt: 8 },
  { autor: 'Szymon', rola: 'Admin Frostland', tytul: '', tresc: 'Banery, intro i cały Discord od jednej osoby. Drobne poprawki zrobione od ręki.', ocena: 4, projekt: 10 },
];

async function plik(nazwa) {
  const bufor = await fs.readFile(path.join(KATALOG, nazwa));
  const model = nazwa.endsWith('.glb');
  const { id } = await zapiszBufor(bufor, { rodzaj: model ? 'model' : 'obraz', kto: AUTOR, nazwa, wh: model ? null : [1600, 1000] });
  return id;
}

async function usun() {
  const projekty = await Projekt.find({ autor: AUTOR }, { _id: 1 }).lean();
  for (const p of projekty) {
    await sprzatnij(`projekt:${p._id}`, []);
    await Projekt.deleteOne({ _id: p._id });
  }
  const opinie = await Opinia.find({ przyklad: true }, { _id: 1 }).lean();
  for (const o of opinie) {
    await sprzatnij(`opinia:${o._id}`, []);
    await Opinia.deleteOne({ _id: o._id });
  }
  console.log(`🧹 Usunięto ${projekty.length} przykładowych projektów i ${opinie.length} opinii.`);
}

async function dodaj() {
  if (await Projekt.exists({ autor: AUTOR })) {
    console.log('ℹ️  Przykładowe projekty już są w bazie. Żeby wrzucić je od nowa: npm run demo -- --usun, a potem npm run demo.');
    return;
  }
  const ostatni = await Projekt.findOne({}, { kolejnosc: 1 }).sort({ kolejnosc: -1 }).lean();
  const start = (ostatni?.kolejnosc ?? -1) + 1;
  const slugi = [];
  for (const [i, d] of PROJEKTY.entries()) {
    const dane = {
      ...d,
      okladka: await plik(d.okladka),
      galeria: await Promise.all((d.galeria || []).map(async ([f, podpis]) => ({ plik: await plik(f), podpis }))),
      model: d.model ? { plik: await plik(d.model), autoObrot: true } : null,
      widoczny: true,
      wyrozniony: !!d.wyrozniony,
    };
    const w = await sprawdzProjekt(dane, { czesciowy: false }); // te same zasady co w panelu
    w.slug = await wolnySlug(zrobSlug(w.tytul), null);
    const p = { ...w, autor: AUTOR, kolejnosc: start + i };
    const nowy = new Projekt(p);
    p._id = nowy._id;
    await plikiProjektu(p);
    Object.assign(nowy, { okladkaWH: p.okladkaWH, galeria: p.galeria, model: p.model || undefined });
    await nowy.save();
    slugi.push(w.slug);
    console.log(`  ✅ ${w.tytul}${d.model ? '  (+ model 3D)' : ''}`);
  }
  const ostOp = await Opinia.findOne({}, { kolejnosc: 1 }).sort({ kolejnosc: -1 }).lean();
  const startOp = (ostOp?.kolejnosc ?? -1) + 1;
  for (const [i, o] of OPINIE.entries()) {
    const w = await sprawdzOpinie({ ...o, projekt: slugi[o.projekt] || '', widoczna: true }, false);
    await Opinia.create({ ...w, przyklad: true, kolejnosc: startOp + i });
  }
  console.log(`\n🔥 Dodano ${PROJEKTY.length} przykładowych projektów i ${OPINIE.length} opinii.`);
  console.log('   Strona pokaże je w ciągu minuty (albo od razu po restarcie serwera).');
  console.log('   Przed startem strony usuń je w panelu (Projekty → „Usuń przykładowe”) albo: npm run demo -- --usun');
}

try {
  await polacz();
  if (!bazaGotowa()) {
    console.error('❌ Nie połączyłem się z MongoDB – sprawdź MONGODB_URI w pliku .env.');
    process.exitCode = 1;
  } else if (process.argv.includes('--usun')) await usun();
  else await dodaj();
} catch (e) {
  console.error(`❌ Coś się wysypało: ${e.message}`);
  process.exitCode = 1;
} finally {
  await rozlacz().catch(() => {});
  process.exit();
}
