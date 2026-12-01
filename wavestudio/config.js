// 🌊 WaveStudio ︲ KONFIGURACJA
// Tu zmieniasz ID kanałów i ról, banery, metody płatności, usługi w ticketach itd.
// Po zmianie wystarczy zrestartować bota.

// ╭──────────────────────────────────────────────╮
// │        WaveStudio ︲ konfiguracja            │
// ╰──────────────────────────────────────────────╯

// Emotki serwerowe (bot musi być na serwerze, z którego pochodzą)
const E = {
  e3: '<:emoji_3:1576577031695499494>',
  e12: '<:emoji_12:1576577640112848987>',
  e22: '<:emoji_22:1576578341601804329>',
  e29: '<:emoji_29:1576579039299117127>',
  // kadra
  e8: '<:emoji_8:1576577451746922576>',
  e25: '<:emoji_25:1576578556937371840>',
  e27: '<:emoji_27:1576578743676444782>',
  // metody płatności
  e19: '<:emoji_19:1576578061359521922>',
  e21: '<:emoji_21:1576578213956554822>',
  e24: '<:emoji_24:1576578483675463750>',
  e30: '<:emoji_30:1576601451512332328>',
  e31: '<:emoji_31:1576602686663434380>',
  e32: '<:emoji_32:1576602751620751410>',
  e33: '<:emoji_33:1576602851520544948>',
};

const config = {
  shopName: 'WaveStudio',
  // Bot działa TYLKO na tych serwerach – z każdego innego sam od razu wychodzi (puste [] = wszędzie)
  dozwoloneSerwery: ['1533482460497580082'],
  // logo w nagłówkach – zwykła emotka (w ramce kodu custom emotki się nie wyświetlają)
  logo: '🌊',
  // przedrostek emotek bota (emotki aplikacji) – „ws_” = biały komplet WaveStudio (stare fioletowe „nh_” zostają nieużywane)
  emojiPrefix: 'ws_',
  sep: '︲',
  // Styl nazw kanałów zakładanych przez bota (jak AquaCode): kategoria „« 🌊 ˈ WαvεStudιo • Tιckεty”, kanał „ǀ│🛒・botˑnick”
  // „・” to szeroka kropka – wygląda jak „ • ” ze spacjami (zwykłych spacji Discord w kanałach tekstowych nie przepuszcza)
  nazwyKanalow: { marka: 'WαvεStudιo', litery: { a: 'α', e: 'ε', i: 'ι' }, kreski: 'ǀ│', kropka: '・', laczenie: 'ˑ' },
  // Kolor paska kontenera (czarny; null = brak paska)
  color: 0xffffff,
  // Ile spacji przed tekstem w dużych nagłówkach
  headerPad: 10,
  // nagłówek z samym tytułem (smooth) – te sekcje zostają z pełnym „🌊︲WAVƐSTUDIO™ × …” (tickety, podsumowania, legit check)
  naglowekPelnyDla: [
    'Tickety', 'Podsumowanie Ticketa', 'Ustawienia Ticketa', 'Ticket Zamknięty', 'Zamykanie', 'Wezwanie', 'Powiadomienie', 'Powiadomiono Sprzedawców',
    'Zespół nie odpisuje?', 'Sprzedawca nie odpisuje?', 'Cisza w Tickecie', 'Klient Czeka', 'Oceń Obsługę', 'Ocena Obsługi', 'Notatki o kliencie',
    'Etap Zlecenia', 'Wycena', 'Zlecenie Zrealizowane', 'Rekrutacja', 'Legit Check', 'Legit Check Wystawiony', 'Czy jesteśmy legit', 'Reakcja ❌', 'Dzienne LC',
  ],

  // Banery: nazwa pliku obok index.js albo link https://...
  banners: {
    klient: 'banner-klient.jpg',
    platnosci: 'banner-platnosci.jpg',
    kadra: 'banner-kadra.jpg',
    opinie: 'banner-opinie.jpg',
    blacklista: 'banner-blacklista.jpg',
    rekrutacja: 'banner-rekrutacja.jpg',
    tickety: 'banner-tickety.jpg',
    konkurs: 'banner-konkurs.jpg',
    regulamin: 'banner-regulamin.jpg',
    legit: 'banner-legit.jpg',
    weryfikacja: 'banner-weryfikacja.jpg',
    witamy: 'banner-witamy.jpg',
    czylegit: 'banner-czylegit.jpg',
    portfolio: 'banner-portfolio.jpg',
    cennik: 'banner-cennik.jpg',
    dzienne: 'banner-dzienne.jpg',
    statystyki: 'banner-statystyki.jpg',
    ogloszenie: 'banner-ogloszenie.jpg',
    ankieta: 'banner-ankieta.jpg',
    propozycje: 'banner-propozycje.jpg',
    faq: 'banner-faq.jpg',
    lojalnosc: 'banner-lojalnosc.jpg',
    t_montaz: 'banner-t-montaz.jpg',
    t_grafika: 'banner-t-grafika.jpg',
    t_bot: 'banner-t-bot.jpg',
    t_strona: 'banner-t-strona.jpg',
    t_design: 'banner-t-design.jpg',
    t_pomoc: 'banner-t-pomoc.jpg',
    t_reklamacja: 'banner-t-reklamacja.jpg',
    t_profil: 'banner-t-profil.jpg',
    owner: 'banner-owner.jpg',
    rozliczenia: 'banner-rozliczenia.jpg',
    tworcy: 'banner-tworcy.jpg',
    zlecenia: 'banner-zlecenia.jpg',
    dropy: 'banner-dropy.jpg',
    boosterzy: 'banner-boosterzy.jpg',
    emotki: 'banner-emotki.jpg',
    rekrutacjaadm: 'banner-rekrutacjaadm.jpg',
    podaniaadm: 'banner-podaniaadm.jpg',
  },

  // Kanały paneli – puste '' = panel wyśle się na kanale, na którym wpiszesz /panel
  channels: {
    klient: '1576629064674975846',
    platnosci: '1576629057368625255',
    kadra: '1576629081854976000',
    opinie: '1576629069028790367', // kanał opinii – tu trafiają opinie, a panel z przyciskiem zawsze wraca na dół
    blacklista: '1576629049550184650', // kanał blacklisty – puste = wpis trafi na kanał, na którym wpiszesz /wystaw_bl
    odwolania: '1576629108731805746', // kanał dla administracji z odwołaniami – puste = bot sam utworzy prywatny „ǀ│⚖️・odwołαnιαˑbl”
    rekrutacja: '1576629087605227761', // kanał z panelem „Dołącz do zespołu”
    weryfikacja: '1576628960538927134', // kanał z przyciskiem weryfikacji
    powitania: '1576628965227896883', // kanał z powitaniami nowych osób
    tickety: '1576629054939988069', // kanał z panelem ticketów
    konkursy: '1576629046870286529', // kanał konkursów – puste = konkurs wyśle się na kanale, gdzie wpiszesz /konkurs
    regulamin: '1576628972983423046',
    legit: '1576629076100259990', // kanał legit checków – panel ze wzorem zawsze na dole + licznik w nazwie (np. 🌊・lεgιtˑchεckι→0)
    dowody: '1576629114146783422', // prywatny kanał, gdzie bot przechowuje screeny z dowodami – puste = bot sam utworzy „ǀ│📁・dowodyˑbl”
    // puste = bot sam założy kanał przy starcie (w kategorii z „newChannels”) i wyśle panel
    czylegit: '1577039651787641002', // „Czy jesteśmy legit?” – reakcje ✅ / ❌ + licznik w nazwie (zαznαczˑrεαkcjε→N)
    portfolio: '1577039663535759420', // portfolio – prace zespołu ze zdjęciami (panel zawsze na dole)
    cennik: '1577039673845354506', // cennik usług + kolejka zleceń
    dzienne: '1577039688953237684', // codzienny raport „Dzienne LC” o 00:00 + licznik w nazwie (dzιεnnεˑlc→N)
    statystyki: '1577039680443121864', // statystyki studia na żywo
    ogloszenia: '1576629043460051067', // domyślny kanał dla /ogloszenie
    propozycje: '1577051517503021176', // propozycje klientów z głosowaniem
    faq: '1577051523030974528', // najczęstsze pytania
    // zarządzanie (Administracja)
    owner: '1577210460309291059', // panel ownera – widzi tylko właściciel (i role z uprawnieniem Administrator)
    rozliczenia: '1577210463056564306', // rozliczenia: ile kto ma oddać + zgłoszenia wpłat do potwierdzenia
    tworcy: '1577210465753505792', // panel twórców i adminów
    zlecenia: '1577210468613750856', // giełda zleceń: każde nowe zamówienie z przyciskiem „Biorę”
    system: '1577210476763283566', // kanał systemowy serwera – stąd bot wie o boostach (nikt poza adm go nie widzi)
    // publiczne
    dropy: '1577210471168217118', // dropy: kto pierwszy, ten lepszy
    boosterzy: '1577210473940516884', // podziękowania za boosty + nagrody
    emotki: '1577334875319574599', // generator emotek (tylko administracja)
    rekrutacjaadm: '1577373306745524398', // rekrutacja do administracji (panel publiczny + ogłoszenia przyjęć i awansów)
    podaniaadm: '1577373309849436261', // podania do administracji, głosowanie, okres próbny (tylko zarząd)
  },

  // Gdzie bot zakłada nowe kanały (ID kategorii) i jak je nazywa
  newChannels: {
    czylegit: { parent: '1576628968914817134', name: '📌・zαznαczˑrεαkcjε→0' },
    portfolio: { parent: '1576629052264157254', name: 'ǀ│🖼️・portfolιo' },
    cennik: { parent: '1576629052264157254', name: 'ǀ│💸・cεnnιk' },
    dzienne: { parent: '1576628968914817134', name: '💜・dzιεnnεˑlc→0' },
    statystyki: { parent: '1576628968914817134', name: 'ǀ│📊・stαtystykι' },
    propozycje: { parent: '1576629090352631888', name: 'ǀ│💡・propozycjε' },
    faq: { parent: '1576628968914817134', name: 'ǀ│❓・fαq' },
  },

  // Etapy zlecenia (Ustawienia ticketa → Zmień etap). Klient dostaje PV przy każdej zmianie.
  etapy: ['W kolejce', 'W realizacji', 'Poprawki', 'Gotowe do odbioru'],

  // Poziomy lojalności – liczone z wydanej kwoty. Rabat nalicza się sam przy wycenie (lepszy z: kod / poziom)
  lojalnosc: {
    rabatAutomatyczny: true,
    poziomy: [
      { nazwa: 'Nowy klient', od: 0, rabat: 0, emoji: '🌱', roleId: '' },
      { nazwa: 'Brąz', od: 100, rabat: 3, emoji: '🥉', roleId: '' },
      { nazwa: 'Srebro', od: 300, rabat: 5, emoji: '🥈', roleId: '' },
      { nazwa: 'Złoto', od: 700, rabat: 8, emoji: '🥇', roleId: '' },
      { nazwa: 'Diament', od: 1500, rabat: 12, emoji: '💎', roleId: '' },
    ],
  },

  // FAQ – pytania w menu (emoji = klucz emotki bota albo zwykła emotka)
  faq: [
    { pytanie: 'Ile czeka się na zamówienie?', emoji: 'zegar', odpowiedz: 'Zależy od usługi – czasy są w **cenniku**. Grafika zwykle **1–2 dni**, bot **3–7 dni**, strona **5–10 dni**.' },
    { pytanie: 'Jak zapłacić?', emoji: 'koszyk', odpowiedz: 'BLIK, PSC, PayPal, krypto i inne – lista z prowizjami jest na kanale **metod płatności**. Płacisz po **wycenie** w tickecie.' },
    { pytanie: 'Czy mogę prosić o poprawki?', emoji: 'olowek', odpowiedz: 'Jasne! Poprawki robimy w ramach zlecenia – napisz w **tickecie**, co zmienić.' },
    { pytanie: 'Czy jest rabat dla stałych klientów?', emoji: 'prezent', odpowiedz: 'Tak – **poziomy lojalności** (Brąz, Srebro, Złoto, Diament) dają stały rabat do **12%**. Sprawdzisz w **Panelu Klienta**.' },
    { pytanie: 'Co jeśli coś jest nie tak z zamówieniem?', emoji: 'ostrzezenie', odpowiedz: 'Otwórz ticket **Reklamacja** – sprawdzimy i naprawimy. Bez stresu.' },
  ],

  // Szablony odpowiedzi dla zespołu (/szablon i Ustawienia ticketa). {klient} {sprzedawca} {usluga} {kwota}
  szablony: [
    { id: 'platnosc', nazwa: 'Prośba o płatność', emoji: 'koszyk', tresc: 'Hej {klient}! Wycena gotowa: **{kwota}**.\nPo płatności wrzuć **potwierdzenie** tutaj – od razu ruszamy z pracą!' },
    { id: 'wtoku', nazwa: 'Praca w toku', emoji: 'zegar', tresc: '{klient}, **{usluga}** jest w trakcie robienia.\nDamy znać, jak tylko będzie gotowe – zwykle to **kwestia godzin**.' },
    { id: 'podglad', nazwa: 'Podgląd do akceptacji', emoji: 'lupa', tresc: '{klient}, wrzucamy **podgląd** – zerknij i daj znać, czy wszystko gra.\nJak coś do poprawy – pisz śmiało!' },
    { id: 'gotowe', nazwa: 'Zlecenie gotowe', emoji: 'check', tresc: 'Gotowe, {klient}! **{usluga}** czeka na Ciebie.\nBędzie nam miło, jak zostawisz **legit check** i **opinię**!' },
    { id: 'czekamy', nazwa: 'Czekamy na odpowiedź', emoji: 'dzwonek', tresc: 'Hej {klient}, czekamy na Twoją **odpowiedź** w tickecie.\nBez niej nie możemy ruszyć dalej.' },
  ],

  // Martwe tickety: po X godzinach bez żadnej wiadomości ostrzeżenie, po kolejnych Y – zamknięcie
  autoZamykanie: {
    poGodzinach: 48,
    ostrzezenieGodzin: 24,
  },

  // „Czy jesteśmy legit?” – co robić z reakcją ❌
  czyLegit: {
    przerwaDni: 7, // długość przerwy (timeout) za ❌ bez dowodu
    autoPrzerwa: false, // true = przerwa od razu po ❌, false = zespół decyduje przyciskiem w logach
  },

  // Portfolio – kto może dodawać prace (oprócz administracji i ról z sellerRoleIds): każdy z kadry
  portfolio: {
    kadraMozeDodawac: true,
  },

  // Role systemowe
  roles: {
    verified: '1576628943216316456', // dostaje po weryfikacji (widzi serwer)
    unverified: '1576628946320101376', // dostaje po wejściu, zabierana po weryfikacji
    client: '1576628940414648351', // dostaje po pierwszym zrealizowanym zleceniu
  },

  // Tickety (zamówienia i pomoc). dept = stanowisko z rekrutacji – jego rola dostaje ping
  tickets: {
    parentId: '1576629116940329171', // kategoria na tickety – puste = bot sam utworzy „« 🌊 ˈ WαvεStudιo • Tιckεty”
    staffRoleIds: ['1576628911368831156', '1576628914002853939', '1576628920655290439'], // role, które widzą wszystkie tickety (np. Zarząd, Support)
    logChannelId: '1576629105858707607', // logi z transkryptami – puste = bot sam utworzy „ǀ│📁・logιˑtιckεtów”
    remindAfterMinutes: 10, // po ilu min bez wiadomości sprzedawcy pojawia się „Powiadom sprzedawców” (PV + ping)
    pingDzialu: true, // po otwarciu ticketa bot oznacza rolę działu (np. Bot Developer) w małym panelu
    // mały panel w tickecie: klient zaznacza, czego potrzebuje (zespół widzi to w podsumowaniu i na giełdzie zleceń)
    // zKalkulatora = funkcje i ceny z botyDiscord.wycena (z szacunkową ceną na żywo), opcje = własna lista (max 25)
    szczegoly: {
      bot: { tytul: 'Wypisz funkcje', etykieta: 'Funkcje', zKalkulatora: true },
      strona: { tytul: 'Wypisz podstrony i funkcje', etykieta: 'Strona', opcje: ['Strona główna', 'Oferta / cennik', 'Galeria / portfolio', 'Formularz kontaktowy', 'Sklep / koszyk', 'Logowanie i konta', 'Panel admina', 'Blog / aktualności', 'Wersja mobilna', 'Domena + hosting'] },
      grafika: { tytul: 'Co mamy zaprojektować?', etykieta: 'Grafiki', opcje: ['Logo', 'Baner', 'Avatar', 'Miniaturka YouTube', 'Emotki', 'Ikony kanałów', 'Banery do paneli bota', 'Grafika na social media'] },
      montaz: { tytul: 'Co mamy zmontować?', etykieta: 'Montaż', opcje: ['Short / TikTok', 'Film na YouTube', 'Intro / outro', 'Napisy', 'Efekty i przejścia', 'Muzyka i dźwięki', 'Color grading', 'Miniaturka do filmu'] },
      design: { tytul: 'Co ustawić na serwerze?', etykieta: 'Serwer', opcje: ['Kanały i kategorie', 'Role', 'Uprawnienia', 'Emotki', 'Banery', 'Boty', 'Weryfikacja', 'Styl nazw kanałów'] },
      profil: { tytul: 'Co zrobić na profilu?', etykieta: 'Profil', opcje: ['Avatar', 'Banner profilu', 'Opis / bio', 'Dekoracja awatara', 'Spójny styl z serwerem'] },
    },
    categories: {
      zakup: { label: 'Zakup', description: 'Zamów montaż, grafikę, bota, stronę…', emoji: 'koszyk', prefix: '🛒', service: true },
      reklamacja: { label: 'Reklamacja', description: 'Problem z zamówieniem', emoji: 'ostrzezenie', prefix: '⚠️', slug: 'reklamacja', dept: 'Support', banner: 't_reklamacja' },
      pomoc: { label: 'Pomoc', description: 'Pytanie lub problem', emoji: 'pos_support', prefix: '❓', slug: 'pomoc', dept: 'Support', banner: 't_pomoc' },
    },
    // co można kupić w kategorii „Zakup” (dept = stanowisko, którego rola dostaje ping)
    services: [
      { id: 'montaz', label: 'Montaż', description: 'Filmy, shorty, intro', emoji: 'pos_capcut', dept: 'Montażysta', banner: 't_montaz', price: 'od 30 PLN', time: '1–3 dni' },
      { id: 'grafika', label: 'Grafika', description: 'Logo, banery, miniaturki', emoji: 'pos_adobe', dept: 'Grafik', banner: 't_grafika', price: 'od 15 PLN', time: '1–2 dni' },
      { id: 'bot', label: 'Bot Discord', description: 'Bot na Twój serwer', emoji: 'pos_bot', dept: 'Bot Developer', banner: 't_bot', price: 'od 60 PLN', time: '3–7 dni' },
      { id: 'strona', label: 'Strona WWW', description: 'Strony i landing page', emoji: 'pos_komputer', dept: 'Web Developer', banner: 't_strona', price: 'od 120 PLN', time: '5–10 dni' },
      { id: 'design', label: 'Server Design', description: 'Kanały, role, uprawnienia', emoji: 'pos_discord', dept: 'Server Design', banner: 't_design', price: 'od 40 PLN', time: '1–3 dni' },
      { id: 'profil', label: 'Profil Design', description: 'Avatar, banner profilu', emoji: 'osoba', dept: 'Profil Design', banner: 't_profil', price: 'od 20 PLN', time: '1–2 dni' },
      { id: 'inne', label: 'Inne', description: 'Coś innego? Opisz w tickecie', emoji: 'pos_plus', dept: '', banner: 'tickety', price: 'wycena', time: 'indywidualnie' },
    ],
  },

  // ── ZARZĄDZANIE: owner, rozliczenia, zespół ──
  // Panel ownera widzi i klika tylko właściciel: ID z „ids”, rola „rolaId” albo właściciel serwera
  wlasciciel: { ids: [], rolaId: '1576634916916035740' },
  finanse: {
    prowizja: 20, // % od każdego zlecenia, który twórca oddaje studiu (każdemu możesz ustawić inny w panelu ownera)
    celMiesieczny: 2000, // cel obrotu na miesiąc (PLN) – pasek postępu w panelu ownera
  },
  zespol: {
    maxOstrzezen: 3, // po tylu ostrzeżeniach panel podpowie zawieszenie
    tworcyRoleIds: ['1576628928968138925', '1576628932042690560', '1576628926342631586', '1576628923448426729', '1576628934643286026', '1576628937549680900'], // role twórców (widzą panel twórców i giełdę zleceń)
  },
  zlecenia: {
    pvDoTworcow: true, // nowe zamówienie → PV do twórców z pasującego działu (bez osób na „Offline” i zawieszonych)
  },

  // ── DROPY ── kto pierwszy kliknie „Odbierz”, ten dostaje kod rabatowy (albo nagrodę z opisu)
  dropy: {
    dniWaznosci: 7, // ile dni ważny jest kod z dropa
    auto: { wlaczone: true, kanal: 'dropy', coGodzin: [6, 12], procent: 10, ilosc: 1, minut: 30 }, // losowy drop co 6–12 h
  },

  // ── BOOSTY ── podziękowanie + kod rabatowy + rola za kolejne boosty
  boosty: {
    dniWaznosci: 30,
    nagrody: [
      { boosty: 1, rabat: 10, rolaId: '1577068026379894881' }, // Booster #1
      { boosty: 2, rabat: 20, rolaId: '1577068025692299347' }, // Booster #2
    ],
  },

  // ── REKRUTACJA DO ADMINISTRACJI ── podanie (3 kroki) → głosowanie zarządu → rozmowa → okres próbny → pełny skład
  // + powołania (z akceptacją na PV), awanse, degradacje i zdjęcia z administracji
  rekrutacjaAdm: {
    rekruterzy: ['1576628911368831156'], // kto ocenia podania (Zarząd) – owner i uprawnienie Administrator zawsze
    glosyDoPrzyjecia: 2, // ile głosów „Za” to „próg osiągnięty” (podpowiedź na karcie podania)
    okresProbnyDni: 7,
    odstepPoOdrzuceniuDni: 14, // po odrzuceniu – po ilu dniach można złożyć kolejne podanie
    waznoscPowolaniaGodzin: 72, // tyle czasu ma osoba na przyjęcie powołania
    // drabina od najniższego: awans = o szczebel wyżej, degradacja = o szczebel niżej
    stanowiska: [
      {
        id: 'pomocnik',
        nazwa: 'Pomocnik',
        emoji: 'pos_support',
        rolaId: '1576628920655290439',
        miejsca: 3,
        otwarte: true,
        opis: 'Pomagasz klientom na czacie i w ticketach pomocy, odpowiadasz na pytania.',
        wymagania: { wiek: 14, dniKonta: 30, dniNaSerwerze: 3, wiadomosci: 0 },
        pytania: [
          'Dlaczego chcesz zostać Pomocnikiem?',
          'Klient pyta o status zamówienia, a sprzedawca nie odpisuje od godziny. Co robisz?',
          'Ktoś na czacie wrzuca linki do innych serwerów. Co robisz?',
          'Jak odpowiesz komuś, kto jest niemiły, a potrzebuje pomocy?',
        ],
      },
      {
        id: 'moderator',
        nazwa: 'Moderator',
        emoji: 'tarcza',
        rolaId: '1576628916255461458',
        miejsca: 2,
        otwarte: true,
        opis: 'Pilnujesz porządku na czacie, rozwiązujesz konflikty i reagujesz na łamanie regulaminu.',
        wymagania: { wiek: 15, dniKonta: 90, dniNaSerwerze: 14, wiadomosci: 0 },
        pytania: [
          'Dlaczego chcesz zostać Moderatorem?',
          'Dwie osoby kłócą się na czacie i zaczynają się obrażać. Co robisz krok po kroku?',
          'Klient twierdzi, że sprzedawca go oszukał, ale nie ma dowodów. Jak to rozwiążesz?',
          'Co zrobisz, gdy ktoś z administracji łamie regulamin?',
          'Jakie kary znasz i kiedy użyjesz każdej z nich?',
        ],
      },
      {
        id: 'administracja',
        nazwa: 'Administrator',
        emoji: 'korona',
        rolaId: '1576628914002853939',
        miejsca: 1,
        otwarte: true,
        opis: 'Ogarniasz zespół, rozwiązujesz trudne sprawy i rozwijasz serwer razem z zarządem.',
        wymagania: { wiek: 16, dniKonta: 180, dniNaSerwerze: 30, wiadomosci: 0, zeStanowiska: 'moderator' }, // tylko awans z Moderatora
        pytania: [
          'Dlaczego chcesz zostać Administratorem i co wniesiesz do zespołu?',
          'Jak zorganizowałbyś pracę Pomocników i Moderatorów?',
          'Ktoś z zespołu nadużywa uprawnień. Jak reagujesz?',
          'Na serwer wchodzi raid (masowe wejścia botów). Co robisz w pierwszych 5 minutach?',
          'Masz pomysł na ulepszenie serwera? Opisz go.',
        ],
      },
      { id: 'zarzad', nazwa: 'Zarząd', emoji: 'korona', rolaId: '1576628911368831156', miejsca: 2, otwarte: false, tylkoPowolanie: true, opis: 'Tylko z powołania przez ownera.' },
    ],
    // pytania pomocnicze na rozmowie (widzi je tylko zarząd w kanale rozmowy)
    pytaniaRozmowa: [
      'Opowiedz o sobie w 3 zdaniach.',
      'Ile realnie czasu dziennie dasz radę poświęcić?',
      'Co zrobisz, jeśli nie będziesz wiedział, jak pomóc klientowi?',
      'Dlaczego mamy wybrać właśnie Ciebie?',
    ],
  },

  // ── GENERATOR EMOTEK (tylko administracja) ── ikony w stylu bota w wybranym kolorze → serwer / bot / PNG / ZIP
  // gradient: [najjaśniejszy (góra), jasny, główny, najciemniejszy (dół)] – możesz dopisać własne kolory (max 25)
  generatorEmotek: { domyslny: 'bialy', prefiks: '' },

  // ── PODZIĘKOWANIA OD BOTA ── po zrealizowanym zleceniu: PV do klienta (z kodem na następne) i do twórcy
  podziekowania: { kodRabat: 5, dniWaznosci: 30, dlaTworcy: true },

  // ── WYCENA AI ── klient opisuje bota, AI (Claude) dobiera funkcje z „botyDiscord.wycena”, bot liczy cenę
  // klucz API: w pliku .env → ANTHROPIC_API_KEY=... (bez klucza działa prostsza wycena po słowach kluczowych)
  ai: { model: 'claude-opus-5-5', limitNaGodzine: 3, limitDzienny: 100 },

  // ── GOTOWE BOTY + WYCENA BOTA (w cenniku) ──
  // emoji = klucz emotki bota (koszyk, kasa, serce, tarcza…), ceny w PLN – zmieniasz tutaj, panel odświeży się sam
  botyDiscord: {
    hosting: 5, // PLN / miesiąc (płatny osobno)
    paczki: [
      {
        id: 'shop',
        nazwa: 'Bot Shop',
        emoji: 'koszyk',
        cena: 60,
        dopisek: 'Mc / Nitro / Vinted',
        obrazek: '', // link do avatara bota (puste = logo WaveStudio)
        opis: 'Kompletny bot pod **sklep**. Wszystko w jednym: **tickety**, **cennik**, **legit checki**, **opinie** i **statystyki**.',
        moduly: [
          { nazwa: 'Sprzedaż', emoji: 'koszyk', funkcje: ['Tickety zakupowe', 'Cennik z kategoriami', 'Kalkulator', 'Kody rabatowe', 'Metody płatności', 'Magazyn kodów', 'Auto-wysyłka', 'Restock'] },
          { nazwa: 'Zaufanie klientów', emoji: 'check', funkcje: ['Legit Check', 'Dzienne LC', 'Opinie i Oceny', 'Czy jesteśmy legit', 'Blacklista', 'Weryfikacja', 'Regulamin'] },
          { nazwa: 'Klienci i społeczność', emoji: 'serce', funkcje: ['Panel Klienta', 'Poziomy lojalności', 'Konkursy', 'Powitania', 'Propozycje', 'Ankiety', 'Ogłoszenia'] },
          { nazwa: 'Ekipa', emoji: 'osoba', funkcje: ['Nasza Kadra', 'Rekrutacja', 'Przejmowanie ticketów', 'Notatki o klientach', 'Szablony odpowiedzi', 'Raporty'] },
          { nazwa: 'Ochrona i porządek', emoji: 'tarcza', funkcje: ['Anty-Raid', 'Anty-Link', 'Logi', 'Transkrypty', 'Auto-zamykanie'] },
          { nazwa: 'Podgląd i narzędzia', emoji: 'lupa', funkcje: ['Statystyki', 'Liczniki kanałów', 'Własny design'] },
          { nazwa: 'Komendy moderacyjne', emoji: 'ostrzezenie', funkcje: ['Ban', 'Kick', 'Mute', 'Czyszczenie czatu', 'Wezwij moderatora'] },
        ],
      },
      {
        id: 'exchange',
        nazwa: 'Bot Exchange',
        emoji: 'kasa',
        cena: 60,
        dopisek: 'PSC / BLIK / Crypto',
        obrazek: '',
        opis: 'Kompletny bot pod serwer **exchange**. Wszystko w jednym: **tickety wymian**, **prowizje**, **exchangerzy**, **rozliczenia** i **ochrona**.',
        moduly: [
          { nazwa: 'Wymiany', emoji: 'kasa', funkcje: ['Tickety wymian', 'Automatyczne prowizje', 'Kalkulator prowizji', 'Kursy walut', 'Middleman', 'Kody rabatowe'] },
          { nazwa: 'Zaufanie klientów', emoji: 'check', funkcje: ['Legit Check', 'Dzienne LC', 'Opinie i Oceny', 'Lista oszustów', 'Blacklista', 'Weryfikacja', 'Regulamin'] },
          { nazwa: 'Exchangerzy i ekipa', emoji: 'osoba', funkcje: ['Przejmowanie ticketów', 'Limity', 'Rozliczenia', 'Urlopy', 'Ostrzeżenia i kary', 'Nasza Kadra', 'Rekrutacja'] },
          { nazwa: 'Klienci i społeczność', emoji: 'serce', funkcje: ['Panel Klienta', 'Poziomy lojalności', 'Konkursy', 'Powitania', 'Ogłoszenia'] },
          { nazwa: 'Ochrona i porządek', emoji: 'tarcza', funkcje: ['Anty-Raid', 'Anty-Link', 'Logi', 'Transkrypty'] },
          { nazwa: 'Podgląd i narzędzia', emoji: 'lupa', funkcje: ['Statystyki', 'Liczniki kanałów', 'Raporty', 'Własny design'] },
          { nazwa: 'Komendy moderacyjne', emoji: 'ostrzezenie', funkcje: ['Ban', 'Kick', 'Mute', 'Czyszczenie czatu', 'Wezwij moderatora'] },
        ],
      },
      {
        id: 'community',
        nazwa: 'Bot Community',
        emoji: 'serce',
        cena: 60,
        dopisek: 'Gaming / Fani / Ekipa',
        obrazek: '',
        opis: 'Bot pod **społeczność**: powitania, **poziomy**, konkursy, propozycje i **porządek** na czacie.',
        moduly: [
          { nazwa: 'Społeczność', emoji: 'serce', funkcje: ['Powitania', 'Weryfikacja', 'Role za reakcje', 'Propozycje', 'Ankiety', 'Ogłoszenia'] },
          { nazwa: 'Zabawa', emoji: 'konfetti', funkcje: ['Konkursy', 'Poziomy i XP', 'Topka aktywności', 'Urodziny'] },
          { nazwa: 'Ekipa', emoji: 'osoba', funkcje: ['Tickety pomocy', 'Nasza Kadra', 'Rekrutacja'] },
          { nazwa: 'Ochrona i porządek', emoji: 'tarcza', funkcje: ['Anty-Raid', 'Anty-Link', 'Auto-mod', 'Logi'] },
          { nazwa: 'Podgląd i narzędzia', emoji: 'lupa', funkcje: ['Statystyki', 'Liczniki kanałów', 'Regulamin', 'Własny design'] },
          { nazwa: 'Komendy moderacyjne', emoji: 'ostrzezenie', funkcje: ['Ban', 'Kick', 'Mute', 'Czyszczenie czatu', 'Ostrzeżenia'] },
        ],
      },
      {
        id: 'studio',
        nazwa: 'Bot Studio',
        emoji: 'pos_bot',
        cena: 90,
        dopisek: 'taki jak nasz',
        obrazek: '',
        opis: 'Bot pod **studio i usługi** – dokładnie taki, jak ten na WaveStudio: **zlecenia z etapami**, **portfolio**, **cennik z kolejką** i **oceny obsługi**.',
        moduly: [
          { nazwa: 'Zlecenia', emoji: 'ticket', funkcje: ['Tickety zleceń', 'Etapy zlecenia', 'Wyceny z rabatem', 'Kody rabatowe', 'Kolejka zleceń', 'Powiadom sprzedawców'] },
          { nazwa: 'Oferta', emoji: 'paczka', funkcje: ['Cennik usług', 'Portfolio', 'Kalkulator wyceny', 'FAQ', 'Status studia'] },
          { nazwa: 'Zaufanie klientów', emoji: 'check', funkcje: ['Legit Check', 'Dzienne LC', 'Czy jesteśmy legit', 'Opinie i Oceny', 'Ocena obsługi', 'Blacklista'] },
          { nazwa: 'Klienci i społeczność', emoji: 'serce', funkcje: ['Panel Klienta', 'Moje zlecenia', 'Poziomy lojalności', 'Propozycje', 'Ankiety', 'Konkursy'] },
          { nazwa: 'Zespół', emoji: 'osoba', funkcje: ['Nasza Kadra', 'Dostępność', 'Rekrutacja', 'Notatki o klientach', 'Szablony odpowiedzi', 'Raporty'] },
          { nazwa: 'Ochrona i porządek', emoji: 'tarcza', funkcje: ['Transkrypty', 'Logi', 'Auto-zamykanie', 'Tylko Twój serwer'] },
          { nazwa: 'Podgląd i narzędzia', emoji: 'lupa', funkcje: ['Statystyki', 'Ogłoszenia', 'Liczniki kanałów', 'Własny design'] },
        ],
      },
      // bez „moduly” = brak karty paczki, wybór otwiera „Wyceń swojego bota”
      { id: 'custom', nazwa: 'Bot Custom', emoji: 'olowek', cena: null, dopisek: 'od zera pod Ciebie' },
    ],
    // „Wszystkie funkcje” – krótki opis każdej funkcji (brak opisu = sama nazwa)
    opisy: {
      'Tickety zakupowe': 'formularz pod kategorię, podsumowanie i „Do zapłaty”',
      'Cennik z kategoriami': 'produkty z cenami w menu, odświeża się sam',
      Kalkulator: 'klient sam liczy, ile zapłaci albo dostanie',
      'Kody rabatowe': 'kod w formularzu, bot sam odejmuje rabat',
      'Metody płatności': 'lista płatności z prowizjami',
      'Magazyn kodów': 'wgrywasz kody i konta, bot pilnuje stanu',
      'Auto-wysyłka': 'po realizacji produkt leci sam na PV',
      Restock: 'ogłoszenie, gdy produkt wraca na stan',
      'Legit Check': 'wzór + reakcja, licznik w nazwie kanału',
      'Dzienne LC': 'raport o północy z rekordami dnia',
      'Opinie i Oceny': 'gwiazdki 1–5, panel zawsze na dole',
      'Czy jesteśmy legit': 'reakcje ✅ / ❌ z licznikiem',
      Blacklista: 'wpisy z dowodami i odwołaniami',
      'Lista oszustów': 'sprawdzisz kogoś przed wymianą',
      Weryfikacja: 'przycisk na wejście, rola po kliknięciu',
      Regulamin: 'regulamin w panelu z przyciskami',
      'Panel Klienta': 'ile wydałeś, historia i topka',
      'Poziomy lojalności': 'Brąz → Diament, rabat rośnie sam',
      Konkursy: 'zapisy przyciskiem, wymagania i losowanie',
      Powitania: 'powitanie z awatarem i licznikiem osób',
      Propozycje: 'pomysły z głosowaniem 👍 / 👎',
      Ankiety: 'głosowanie z paskami na żywo',
      Ogłoszenia: 'formularz → ładny panel z pingiem',
      'Nasza Kadra': 'karty zespołu z rolą i stażem',
      Rekrutacja: 'podania w ticketach z decyzją',
      'Przejmowanie ticketów': 'Przejmij ↔ Odprzejmij, widać kto obsługuje',
      'Notatki o klientach': 'widzi je tylko zespół',
      'Szablony odpowiedzi': 'gotowe wiadomości jednym kliknięciem',
      Raporty: 'obrót, zlecenia i ranking sprzedawców',
      Dostępność: 'status zespołu 🟢 🟡 🔴',
      'Anty-Raid': 'blokuje masowe wejścia botów',
      'Anty-Link': 'usuwa linki i zaproszenia',
      'Auto-mod': 'filtr spamu i wulgaryzmów',
      Logi: 'zapis akcji na serwerze',
      Transkrypty: 'zapis ticketa w HTML na PV i do logów',
      'Auto-zamykanie': 'martwe tickety zamykają się same',
      'Tylko Twój serwer': 'bota nie da się dodać nigdzie indziej',
      Statystyki: 'panel z liczbami na żywo',
      'Liczniki kanałów': 'liczby w nazwach kanałów',
      'Własny design': 'banery i emotki pod Twój styl',
      Ban: 'z powodem i wpisem w logach',
      Kick: 'wyrzucenie z serwera',
      Mute: 'wyciszenie na wybrany czas',
      'Czyszczenie czatu': 'usuwa ostatnie wiadomości',
      Ostrzeżenia: 'ostrzeżenia z historią',
      'Wezwij moderatora': 'ping do moderacji jednym kliknięciem',
      'Tickety wymian': 'formularz: co, ile i na co',
      'Automatyczne prowizje': 'bot sam liczy prowizję od kwoty',
      'Kalkulator prowizji': 'klient sprawdza, ile dostanie',
      'Kursy walut': 'aktualne kursy w panelu',
      Middleman: 'bezpieczna wymiana przez zaufaną osobę',
      Limity: 'limity kwot dla exchangerów',
      Rozliczenia: 'kto ile wymienił i zarobił',
      Urlopy: 'exchanger zgłasza nieobecność',
      'Ostrzeżenia i kary': 'kary dla ekipy z historią',
      'Role za reakcje': 'każdy sam wybiera swoje role',
      'Poziomy i XP': 'levele za aktywność na czacie',
      'Topka aktywności': 'ranking najaktywniejszych',
      Urodziny: 'życzenia od bota w dniu urodzin',
      'Tickety pomocy': 'pomoc i zgłoszenia w ticketach',
      'Tickety zleceń': 'formularz z budżetem i kodem rabatowym',
      'Etapy zlecenia': 'W kolejce → W realizacji → Gotowe',
      'Wyceny z rabatem': 'cena po rabacie z kodu albo poziomu',
      'Kolejka zleceń': 'ile zleceń jest teraz w realizacji',
      'Powiadom sprzedawców': 'ping na PV, gdy nikt nie odpisuje',
      'Cennik usług': 'usługi z ceną i czasem realizacji',
      Portfolio: 'prace zespołu z galerią ◀ ▶',
      'Kalkulator wyceny': 'klient sam wycenia zamówienie',
      FAQ: 'odpowiedzi jednym kliknięciem',
      'Status studia': 'przerwa blokuje zakupy jedną komendą',
      'Ocena obsługi': 'gwiazdki na PV po zamknięciu ticketa',
      'Moje zlecenia': 'klient widzi etap swojego zamówienia',
    },
    // „Co przygotować” – co klient ma mieć na start (pełna lista na tickecie po zakupie)
    przygotuj: ['Logo i banery (nie masz? zrobimy je u nas)', 'Emotki – mogą być nasze, fioletowe albo w Twoim kolorze', 'Kolor przewodni i nazwa sklepu', 'Teksty: regulamin, cennik, metody płatności', 'Serwer z kanałami – albo zostaw to nam (Server Design)'],
    // „Wyceń swojego bota” – baza + funkcje + hosting → cena od–do i czas realizacji
    wycena: {
      rozrzut: 0.25, // ±25% wokół sumy (np. 20 PLN → 15–25 PLN)
      bazy: [
        { id: 'zero', nazwa: 'Bot od zera', emoji: 'olowek', cena: 20, dni: 1 },
        { id: 'paczka', nazwa: 'Gotowa paczka + dodatki', emoji: 'paczka', cena: 60, dni: 0.5 },
        { id: 'rozbudowa', nazwa: 'Rozbudowa Twojego bota', emoji: 'ustawienia', cena: 10, dni: 0.5 },
      ],
      funkcje: [
        { id: 'tickety', nazwa: 'Tickety + transkrypty', cena: 15, dni: 1 },
        { id: 'legit', nazwa: 'Legit check + licznik', cena: 10, dni: 0.5 },
        { id: 'opinie', nazwa: 'Opinie z gwiazdkami', cena: 10, dni: 0.5 },
        { id: 'weryfikacja', nazwa: 'Weryfikacja', cena: 5, dni: 0.5 },
        { id: 'powitania', nazwa: 'Powitania', cena: 5, dni: 0.5 },
        { id: 'regulamin', nazwa: 'Regulamin z przyciskami', cena: 5, dni: 0.5 },
        { id: 'cennik', nazwa: 'Cennik / produkty', cena: 10, dni: 0.5 },
        { id: 'kalkulator', nazwa: 'Kalkulator walut', cena: 10, dni: 0.5 },
        { id: 'kody', nazwa: 'Kody rabatowe', cena: 10, dni: 0.5 },
        { id: 'panel', nazwa: 'Panel klienta + topka', cena: 10, dni: 0.5 },
        { id: 'konkursy', nazwa: 'Konkursy', cena: 10, dni: 0.5 },
        { id: 'blacklista', nazwa: 'Blacklista z dowodami', cena: 10, dni: 0.5 },
        { id: 'rekrutacja', nazwa: 'Rekrutacja', cena: 15, dni: 1 },
        { id: 'kadra', nazwa: 'Nasza kadra', cena: 5, dni: 0.5 },
        { id: 'statystyki', nazwa: 'Statystyki + liczniki kanałów', cena: 10, dni: 0.5 },
        { id: 'dzienne', nazwa: 'Dzienne LC', cena: 10, dni: 0.5 },
        { id: 'autowysylka', nazwa: 'Auto-wysyłka produktów', cena: 20, dni: 1 },
        { id: 'propozycje', nazwa: 'Propozycje z głosowaniem', cena: 5, dni: 0.5 },
        { id: 'ankiety', nazwa: 'Ankiety', cena: 5, dni: 0.5 },
        { id: 'ogloszenia', nazwa: 'Ogłoszenia', cena: 5, dni: 0.5 },
        { id: 'ochrona', nazwa: 'Anty-raid i anty-link', cena: 15, dni: 1 },
        { id: 'logi', nazwa: 'Logi serwera', cena: 10, dni: 0.5 },
        { id: 'moderacja', nazwa: 'Komendy moderacyjne', cena: 10, dni: 0.5 },
        { id: 'lojalnosc', nazwa: 'Poziomy lojalności', cena: 15, dni: 1 },
        { id: 'design', nazwa: 'Banery i emotki pod Twój styl', cena: 20, dni: 1 },
      ],
      hosting: [
        { id: 'brak', nazwa: 'Bez hostingu', emoji: 'x', cena: 0 },
        { id: '1m', nazwa: 'Hosting na 1 miesiąc', emoji: 'rakieta', cena: 5 },
        { id: '3m', nazwa: 'Hosting na 3 miesiące', emoji: 'rakieta', cena: 14 },
        { id: '6m', nazwa: 'Hosting na 6 miesięcy', emoji: 'rakieta', cena: 27 },
      ],
    },
  },

  // Regulamin (przycisk „Kliknij, aby zapoznać się z regulaminem”)
  rules: [
    { title: 'Postanowienia ogólne', rules: ['Bycie na serwerze oznacza akceptację regulaminu.', 'Nieznajomość regulaminu nie zwalnia z jego przestrzegania.', 'Administracja może zmienić regulamin w każdej chwili.'] },
    { title: 'Zamówienia', rules: ['Zamówienia składasz **tylko przez Ticket**.', 'Cenę ustala realizator po zapoznaniu się z opisem.', 'Prace startują po akceptacji wyceny i płatności (lub zaliczki).'] },
    { title: 'Płatności i zwroty', rules: ['Akceptujemy metody z kanału metod płatności (prowizje według cennika).', 'Zwrot możliwy, jeśli praca nie została rozpoczęta.', 'Chargeback / cofnięcie płatności = **blacklista**.'] },
    { title: 'Zachowanie', rules: ['Szanuj innych – zakaz obrażania, spamu i reklam.', 'Zakaz podszywania się pod zespół WaveStudio.', 'Próba oszustwa kończy się **blacklistą**.'] },
  ],

  // Rekrutacja
  recruit: {
    categoryId: '1576629119767281682', // kategoria na tickety rekrutacji – puste = bot sam utworzy „« 🌊 ˈ WαvεStudιo • Rεkrutαcjα”
    staffRoleIds: ['1576628911368831156', '1576628914002853939'], // role zarządu, które widzą tickety rekrutacji (administratorzy zawsze)
    // stanowiska: emotka z OE (klucz), opcjonalnie rola nadawana po przyjęciu
    positions: [
      { name: 'Montażysta', emoji: 'pos_capcut', roleId: '1576628923448426729' },
      { name: 'Grafik', emoji: 'pos_adobe', roleId: '1576628926342631586' },
      { name: 'Bot Developer', emoji: 'pos_bot', roleId: '1576628928968138925' },
      { name: 'Web Developer', emoji: 'pos_komputer', roleId: '1576628932042690560' },
      { name: 'Server Design', emoji: 'pos_discord', roleId: '1576628934643286026' },
      { name: 'Profil Design', emoji: 'osoba', roleId: '1576628937549680900' },
      { name: 'Inne', emoji: 'pos_plus', roleId: '' },
    ],
  },

  // Blacklista
  blacklist: {
    color: 0xffffff, // kolor paska przy wpisach (biały, jak reszta)
    roleId: '', // opcjonalnie: rola nadawana osobom z blacklisty (np. bez dostępu do kanałów)
    appealCooldownHours: 24, // po odrzuceniu – po ilu godzinach można złożyć kolejne odwołanie
  },

  // Opinie
  opinions: {
    cooldownMinutes: 60, // jak często jedna osoba może wystawić opinię
    notifyCreator: true, // PV do twórcy, gdy dostanie opinię
  },

  // Metody płatności i prowizje
  payments: [
    { emoji: E.e30, name: 'BLIK', fee: '0%' },
    { emoji: E.e21, name: 'PSC', fee: '7%' },
    { emoji: E.e19, name: 'LTC', fee: '0%' },
    { emoji: E.e24, name: 'Crypto Waluta', fee: '0%' },
    { emoji: E.e33, name: 'GPay', fee: '5%' },
    { emoji: E.e31, name: 'PayPal', fee: '0%' },
    { emoji: E.e32, name: 'Visa', fee: '10%' },
  ],

  // Role, które mogą dodawać zakupy (/zakup). Administratorzy mogą zawsze. Np. ['123456789012345678']
  sellerRoleIds: ['1576628911368831156', '1576628914002853939'],

  // Token bota. Najlepiej w pliku .env (TOKEN=...), albo wklej go tutaj między ''.
  token: '',
};

Object.assign(global, { E, config });
