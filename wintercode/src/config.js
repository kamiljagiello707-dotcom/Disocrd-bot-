// ❄️ WinterCode︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA I WYGLĄD ─────────────
  name: 'WinterCode',
  brandEmoji: '❄️', // emotka w nagłówku (tylko zwykłe emoji – w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x6cc4ff, // kolor paska przy wiadomościach (lodowy niebieski z banerów)
  year: 2026, // rok w stopce (null = bieżący)
  // nagłówek: 1. linia „❄️︲WinterCode™”, pod spodem „× TYTUŁ” grubą czcionką (spacje spychają tytuł do 2. linii)
  header: {
    pad: 5, // ile spacji przed emotką w 1. linii
    fill: 40, // spacje po marce – spychają „× TYTUŁ” do 2. linii (na telefonie i komputerze)
    titleFont: 'bold', // 'bold' = 𝗚𝗥𝗨𝗕𝗔 𝗖𝗭𝗖𝗜𝗢𝗡𝗞𝗔 • 'upper' = zwykłe WIELKIE litery
  },
  sep: '︲', // separator po KAŻDEJ emotce: w tekście, przyciskach, menu, placeholderach i nazwach kanałów (AquaCode: 'ˈ')
  sepSpace: '', // spacja wokół separatora ('' = „🛒︲Tekst”, ' ' = „🛒 ︲ Tekst”)
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  bannerFirst: true, // baner NAD menu i przyciskami (nagłówek → treść → baner → menu → stopka)
  sekcja: '##', // wielkość nagłówków sekcji („Informacje O Kliencie:”, „Paczki”)
  menuOpisy: true, // opisy pod opcjami menu (tylko tam, gdzie są wpisane – menu ticketów i ustawień)
  placeholder: '❌︲Nie wybrano żadnej opcji', // domyślny napis w menu
  timezone: 'Europe/Warsaw',
  currency: 'zł', // kwoty: „40 zł”, „45.50 zł”

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról / kategorii – puste = bierze z data/setup.json (po /setup)
  ids: {
    channels: { welcome: '', verify: '', pricing: '', tickets: '', reviews: '', legit: '', logs: '', transcripts: '' },
    categories: {},
    roles: { staff: '', client: '', member: '' },
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:bot:123…>' albo animowaną '<a:strzalka:123…>'.
  // Te, które zostawisz jako zwykłe emoji, bot przy starcie podmieni na Twoje emotki w kolorach WinterCode (folder emotki/).
  emojis: {
    logo: '❄️', arrow: '»', rules: '📜', price: '💸', cart: '🛒', bot: '🤖', www: '🖥️', discord: '🎮', rocket: '🚀',
    users: '👥', user: '👤', heart: '💙', puzzle: '🧩', ticket: '🎫', support: '🎧', help: '❔', chat: '💬', info: 'ℹ️',
    lock: '🔒', unlock: '🔓', settings: '⚙️', ok: '✅', no: '❌', bell: '🔔', pencil: '✏️', legit: '✅', star: '⭐',
    calendar: '📅', time: '⏰', chart: '📊', money: '💵', card: '💳', plus: '➕', minus: '➖', transcript: '📄', list: '📋',
    wave: '👋', warn: '⚠️', party: '🎉', gift: '🎁', crown: '👑', medal: '🏅', shield: '🛡️', folder: '📁', idea: '💡',
    search: '🔍', package: '📦', refresh: '🔄', like: '👍', review: '📝', hammer: '🔨',
    blik: '📱', przelew: '🏦', paypal: '🅿️', psc: '💳',
  },

  // Twoje emotki w kolorach WinterCode (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'wc_',
    files: {
      logo: 'logo', arrow: 'arrow', rules: 'zwoj', price: 'kasa', cart: 'koszyk', bot: 'pos_bot', www: 'pos_komputer', discord: 'pos_discord',
      rocket: 'rakieta', users: 'members', user: 'osoba', heart: 'serce', puzzle: 'puzzle', ticket: 'ticket', support: 'pos_support',
      help: 'pytajnik', chat: 'czat', info: 'info', lock: 'klodka', unlock: 'klodka_otwarta', settings: 'ustawienia', ok: 'check', no: 'x',
      bell: 'dzwonek', pencil: 'olowek', legit: 'legit', star: 'gwiazda', calendar: 'kalendarz', time: 'zegar', chart: 'statystyki',
      money: 'kasa', card: 'e32', plus: 'pos_plus', minus: 'zakaz', transcript: 'zwoj', list: 'lista', wave: 'dziekujemy', warn: 'ostrzezenie',
      party: 'konfetti', gift: 'prezent', crown: 'korona', medal: 'medal', shield: 'tarcza', folder: 'e29', idea: 'pomysl', search: 'lupa',
      package: 'paczka', refresh: 'odswiez', like: 'like', review: 'opinie', hammer: 'mlotek', blik: 'e30', przelew: 'e32', paypal: 'e31', psc: 'e21',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    powitalnia: 'assets/banner-powitalnia.png',
    weryfikacja: 'assets/banner-weryfikacja.png',
    cennik: 'assets/banner-cennik.png',
    boty: 'assets/banner-boty.png',
    strony: 'assets/banner-strony.png',
    tickety: 'assets/banner-tickety.png',
    ticket: 'assets/banner-tickety.png',
    opinie: 'assets/banner-opinie.png',
    legit: 'assets/banner-legit.png',
  },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['❄️︲{nazwa} × Boty i strony', '✅︲{lc} legit checków', '⭐︲{opinie} opinii', '🎫︲{tickety} otwartych ticketów'],
  statusEvery: 30,

  // ───────────── POWITALNIA ─────────────
  welcome: {
    enabled: true,
    ping: true, // oznacz nową osobę w powitaniu
    buttons: ['verify', 'pricing', 'tickets'], // przyciski-linki pod powitaniem (klucze kanałów)
  },

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    enabled: true,
    hideServer: true, // bez weryfikacji widać tylko kategorię startową (powitalnia + weryfikacja)
    codeLength: 5, // ile znaków ma kod z obrazka
    tries: 3, // ile prób, zanim bot każe chwilę odczekać
    lockMinutes: 5, // ile minut blokady po wyczerpaniu prób
    codeMinutes: 10, // ile minut ważny jest kod
    minAccountDays: 0, // minimalny wiek konta w dniach (0 = bez limitu)
  },

  // ───────────── OPINIE ─────────────
  reviews: {
    cooldownHours: 24, // jak często jedna osoba może wystawić opinię
    onlyClients: false, // true = tylko osoby z rolą Klient
    reaction: '💙', // reakcja bota pod każdą opinią
    stickyDelay: 3, // po ilu sekundach panel wraca na dół kanału
    ratings: [
      { id: 'jakosc', label: 'Jakość Produktów' },
      { id: 'czas', label: 'Czas Realizacji' },
      { id: 'przebieg', label: 'Przebieg Transakcji' },
    ],
  },

  // ───────────── CENNIK ─────────────
  // 2 kategorie w menu. price: null = wycena na tickecie. Cenę zmienisz też bez restartu: /cennik ustaw.
  // hosting: np. '5 zł / miesiąc' – pokaże się na karcie (null = bez wiersza)
  pricing: {
    categories: [
      {
        id: 'strony', label: 'Strony Internetowe', emoji: 'www', banner: 'strony', title: 'Strony WWW', ticket: 'strona',
        p1: '**Potrzebujesz strony**, która __robi wrażenie__? Wizytówka, landing albo **sklep** - zaprojektujemy i __postawimy__ ją za Ciebie!',
        cta: '**Wybierz** stronę z listy __**poniżej**__ - zobaczysz, **co dostajesz**, i __zamówisz__ wycenę.',
        placeholder: '🖥️︲Kliknij, aby wybrać stronę i zobaczyć, co dostajesz!',
        info: 'Każdą stronę **wyceniamy** pod Ciebie - napisz na __tickecie__, czego potrzebujesz!',
        wycena: { label: 'Wyceń swoją stronę', product: 'strona-custom' },
        hosting: null,
        prepare: [
          ['Logo I Kolory', 'PNG z przezroczystym tłem + kolor przewodni'],
          ['Teksty', 'opis firmy / serwera, oferta, dane kontaktowe'],
          ['Zdjęcia', 'grafiki albo zdjęcia, które mają być na stronie'],
          ['Domena', 'masz już swoją? Jak nie - pomożemy kupić'],
          ['Inspiracje', 'linki do stron, które Ci się podobają'],
        ],
      },
      {
        id: 'boty', label: 'Boty Discord', emoji: 'bot', banner: 'boty', title: 'Boty Discord', ticket: 'bot',
        p1: '**Szukasz __gotowego bota__?** Paczki od {od} - **postawione**, __skonfigurowane__ i **gotowe do działania**! Nic nie pasuje? **Bot Custom** zrobimy __od zera__ pod Twój serwer!',
        cta: '**Wybierz** paczkę z listy __**poniżej**__ - zobaczysz **cenę**, __funkcje__ i **portfolio**!',
        placeholder: '🤖︲Kliknij, aby wybrać bota i zobaczyć cenę, funkcje i portfolio!',
        info: 'Bot ma **więcej funkcji**, niż tu widać - pytaj śmiało na __tickecie__!',
        wycena: { label: 'Wyceń swojego bota', product: 'bot-custom' },
        hosting: null,
        prepare: [
          ['Logo', 'PNG, najlepiej 512×512 - pójdzie na awatar bota i do emotek'],
          ['Kolor Przewodni', 'np. #6CC4FF - jeden kolor na cały bot'],
          ['Banery', 'masz swoje? Super - jak nie, zrobimy je za Ciebie'],
          ['Teksty', 'regulamin, cennik, opisy kategorii ticketów'],
          ['Token Bota', 'nie masz? Pomożemy go założyć w 2 minuty'],
        ],
      },
    ],
  },
  products: [
    // ───── BOTY DISCORD ─────
    {
      id: 'bot-exchange', kat: 'boty', name: 'Bot Exchange', price: 40, emoji: 'money', time: '1-3 dni',
      opis: 'Kompletny bot pod serwer **exchange**. Wszystko w jednym: **tickety**, **prowizje**, **exchangerzy**, **rozliczenia**, **ochrona** i **statystyki**.',
      moduly: [
        { nazwa: 'Wymiany', emoji: 'cart', funkcje: ['Tickety Wymian', 'Automatyczne Prowizje', 'Kalkulator Prowizji', 'Kursy Walut', 'Zniżki', 'Kody QR', 'Middleman'] },
        { nazwa: 'Zaufanie klientów', emoji: 'ok', funkcje: ['Legit Check', 'Auto-LC', 'Opinie I Oceny', 'Lista Oszustów', 'Blacklista', 'Weryfikacja', 'Regulamin'] },
        { nazwa: 'Exchangerzy i ekipa', emoji: 'user', funkcje: ['Przejmowanie Ticketów', 'Limity', 'Rozliczenia', 'Urlopy', 'Ostrzeżenia I Kary', 'Nasza Kadra', 'Rekrutacja'] },
        { nazwa: 'Klienci i społeczność', emoji: 'heart', funkcje: ['Panel Klienta', 'Rangi Klientów', 'Priorytet VIP', 'Powitania', 'Konkursy', 'Zaproszenia', 'Topka'] },
        { nazwa: 'Ochrona i porządek', emoji: 'lock', funkcje: ['Anty-Raid', 'Anty-Link', 'Logi', 'Transkrypty'] },
        { nazwa: 'Podgląd i narzędzia', emoji: 'search', funkcje: ['Dzienne LC', 'Statystyki', 'Liczniki', 'Panel Ownera', 'Własny Design'] },
        { nazwa: 'Komendy moderacyjne', emoji: 'warn', funkcje: ['Ban', 'Kick', 'Mute', 'Czyszczenie Czatu', 'Wezwij Moderatora'] },
      ],
      portfolio: [],
    },
    {
      id: 'bot-shop', kat: 'boty', name: 'Bot Shop', price: 30, emoji: 'cart', time: '1-3 dni', dopisek: 'Nitro / MC / Konta',
      opis: 'Bot pod **sklep** z czym tylko chcesz - **Nitro**, waluty z **MC**, konta. Klient sam __wyklika__ zakup, a Ty tylko **realizujesz**.',
      moduly: [
        { nazwa: 'Sprzedaż', emoji: 'cart', funkcje: ['Tickety Zakupu', 'Cennik Z Kategoriami', 'Promocje Czasowe', 'Kody Rabatowe', 'Kalkulator Cen', 'Metody Płatności', 'Magazyn Kodów', 'Auto-Wysyłka'] },
        { nazwa: 'Zaufanie klientów', emoji: 'ok', funkcje: ['Legit Check', 'Auto-LC', 'Opinie I Oceny', 'Lista Oszustów', 'Weryfikacja', 'Regulamin'] },
        { nazwa: 'Klienci', emoji: 'heart', funkcje: ['Panel Klienta', 'Historia Zamówień', 'Rangi Za Wydane', 'Topka Klientów', 'Powitania', 'Konkursy', 'Zaproszenia'] },
        { nazwa: 'Obsługa', emoji: 'support', funkcje: ['Przejmowanie Ticketów', 'Wezwania Klientów', 'Przypomnienia', 'Transkrypty', 'Logi'] },
        { nazwa: 'Podgląd i narzędzia', emoji: 'search', funkcje: ['Statystyki', 'Liczniki', 'Raport Dnia', 'Własny Design'] },
      ],
      portfolio: [],
    },
    {
      id: 'bot-community', kat: 'boty', name: 'Bot Community', price: 40, emoji: 'heart', time: '1-2 dni',
      opis: 'Bot pod **społeczność** - __wita__ ludzi, **pilnuje** porządku i robi **konkursy**, żeby serwer żył.',
      moduly: [
        { nazwa: 'Społeczność', emoji: 'heart', funkcje: ['Powitania', 'Weryfikacja', 'Konkursy', 'Zaproszenia', 'Propozycje', 'Ankiety', 'Ogłoszenia'] },
        { nazwa: 'Aktywność', emoji: 'chart', funkcje: ['Statystyki', 'Liczniki', 'Topka', 'Role Za Reakcje', 'Rangi Za Zaproszenia'] },
        { nazwa: 'Ochrona i porządek', emoji: 'lock', funkcje: ['Anty-Raid', 'Anty-Link', 'Logi'] },
        { nazwa: 'Komendy moderacyjne', emoji: 'warn', funkcje: ['Ban', 'Kick', 'Mute', 'Ostrzeżenia I Kary', 'Czyszczenie Czatu'] },
        { nazwa: 'Pomoc', emoji: 'support', funkcje: ['Tickety', 'Transkrypty', 'Regulamin'] },
      ],
      portfolio: [],
    },
    {
      id: 'bot-automm', kat: 'boty', name: 'Bot Auto MM', price: 40, emoji: 'lock', time: '2-4 dni',
      opis: '**Automatyczny middleman** - bot __trzyma__ środki, aż obie strony **potwierdzą** wymianę. Zero __ściemy__, zero czekania na admina.',
      moduly: [
        { nazwa: 'Transakcje', emoji: 'lock', funkcje: ['Escrow LTC/SOL', 'Adres Do Wpłaty', 'Wykrywanie Wpłaty', 'Potwierdzenia Sieci', 'Wypłata Po Zgodzie', 'Zwrot Środków'] },
        { nazwa: 'Bezpieczeństwo', emoji: 'shield', funkcje: ['Prowizja MM', 'Spory', 'Wezwij Admina', 'Limity Kwot', 'Blacklista'] },
        { nazwa: 'Zaufanie klientów', emoji: 'ok', funkcje: ['Historia Transakcji', 'Legit Check', 'Auto-LC', 'Statystyki'] },
        { nazwa: 'Obsługa', emoji: 'support', funkcje: ['Tickety', 'Transkrypty', 'Logi'] },
      ],
      portfolio: [],
    },
    {
      id: 'bot-pullki', kat: 'boty', name: 'Bot Pullki', price: 40, emoji: 'user', time: '1-2 dni',
      opis: 'Bot do **pulli** - członkowie __weryfikują się__ przez Discorda, a Ty w razie bana **przenosisz** ich na nowy serwer jednym kliknięciem.',
      moduly: [
        { nazwa: 'Weryfikacja', emoji: 'ok', funkcje: ['Weryfikacja OAuth2', 'Strona Weryfikacji', 'Ochrona Przed Altami', 'Rola Po Weryfikacji'] },
        { nazwa: 'Pulle', emoji: 'users', funkcje: ['Zapis Członków', 'Przenoszenie Na Nowy Serwer', 'Pulle Na Żądanie', 'Licznik Pulli'] },
        { nazwa: 'Kopia serwera', emoji: 'folder', funkcje: ['Kopia Ról', 'Kopia Kanałów', 'Odtworzenie Serwera'] },
        { nazwa: 'Podgląd i narzędzia', emoji: 'search', funkcje: ['Panel Ownera', 'Statystyki', 'Logi'] },
      ],
      portfolio: [],
    },
    {
      id: 'bot-custom', kat: 'boty', name: 'Bot Custom', price: null, emoji: 'pencil', time: 'wg ustaleń', custom: true,
      opis: 'Nic z listy nie pasuje? **Zrobimy** bota __od zera__ pod Twój serwer - Ty mówisz, co ma robić, my **składamy** to w całość.',
      moduly: [
        { nazwa: 'Twój pomysł', emoji: 'idea', funkcje: ['Dowolne Systemy', 'Własne Komendy', 'Integracje API', 'Panele Z Menu'] },
        { nazwa: 'Wygląd', emoji: 'star', funkcje: ['Twoje Kolory', 'Twoje Emotki', 'Banery', 'Teksty Pod Klimat'] },
        { nazwa: 'Opieka', emoji: 'shield', funkcje: ['Poprawki', 'Hosting', 'Aktualizacje'] },
      ],
      portfolio: [],
    },
    // ───── STRONY INTERNETOWE ─────
    {
      id: 'strona-wizytowka', kat: 'strony', name: 'Strona Wizytówka', price: null, emoji: 'www', time: '3-5 dni',
      opis: '**Elegancka** strona o Tobie albo Twojej __firmie__ - szybka, **responsywna** i gotowa w kilka dni.',
      moduly: [
        { nazwa: 'Wygląd', emoji: 'star', funkcje: ['Responsywny Design', 'Twoje Kolory I Logo', 'Animacje', 'Tryb Ciemny'] },
        { nazwa: 'Treść', emoji: 'list', funkcje: ['Do 5 Podstron', 'Formularz Kontaktowy', 'Galeria', 'Mapa Dojazdu'] },
        { nazwa: 'Technika', emoji: 'settings', funkcje: ['Domena I Hosting', 'Certyfikat SSL', 'SEO', 'Szybkie Ładowanie'] },
      ],
      portfolio: [],
    },
    {
      id: 'strona-landing', kat: 'strony', name: 'Landing Page', price: null, emoji: 'rocket', time: '2-4 dni',
      opis: '**Jedna strona**, która __sprzedaje__ - idealna pod produkt, serwer albo **zapisy**.',
      moduly: [
        { nazwa: 'Sekcje', emoji: 'list', funkcje: ['Sekcja Startowa', 'Oferta', 'Opinie Klientów', 'FAQ', 'Licznik Czasu'] },
        { nazwa: 'Integracje', emoji: 'puzzle', funkcje: ['Widget Discorda', 'Przycisk Dołącz', 'Analityka', 'Formularz Zapisów'] },
        { nazwa: 'Technika', emoji: 'settings', funkcje: ['Responsywny Design', 'Certyfikat SSL', 'SEO'] },
      ],
      portfolio: [],
    },
    {
      id: 'strona-sklep', kat: 'strony', name: 'Sklep Internetowy', price: null, emoji: 'cart', time: '5-10 dni',
      opis: '**Sklep online** z prawdziwego zdarzenia - __koszyk__, **płatności** i panel do zarządzania.',
      moduly: [
        { nazwa: 'Sprzedaż', emoji: 'cart', funkcje: ['Produkty I Kategorie', 'Koszyk', 'Płatności Online', 'Kody Rabatowe', 'Auto-Wysyłka Kodów'] },
        { nazwa: 'Zarządzanie', emoji: 'settings', funkcje: ['Panel Admina', 'Zamówienia', 'Statystyki Sprzedaży', 'Powiadomienia Na Discord'] },
        { nazwa: 'Technika', emoji: 'shield', funkcje: ['Domena I Hosting', 'Certyfikat SSL', 'SEO'] },
      ],
      portfolio: [],
    },
    {
      id: 'strona-discord', kat: 'strony', name: 'Strona Pod Serwer', price: null, emoji: 'discord', time: '3-5 dni',
      opis: 'Strona dla Twojego **serwera Discord** - __statystyki__ na żywo, **kadra**, regulamin i logowanie Discordem.',
      moduly: [
        { nazwa: 'Serwer', emoji: 'discord', funkcje: ['Statystyki Na Żywo', 'Nasza Kadra', 'Regulamin', 'Cennik', 'Logowanie Discordem'] },
        { nazwa: 'Wygląd', emoji: 'star', funkcje: ['Responsywny Design', 'Twoje Kolory I Logo', 'Animacje'] },
      ],
      portfolio: [],
    },
    {
      id: 'strona-custom', kat: 'strony', name: 'Strona Custom', price: null, emoji: 'pencil', time: 'wg ustaleń', custom: true,
      opis: 'Masz **własny pomysł**? Zrobimy __dowolną__ stronę - od panelu po **aplikację webową**.',
      moduly: [
        { nazwa: 'Twój pomysł', emoji: 'idea', funkcje: ['Dowolny Projekt', 'Panel Użytkownika', 'Baza Danych', 'Integracje API'] },
        { nazwa: 'Opieka', emoji: 'shield', funkcje: ['Poprawki', 'Hosting', 'Aktualizacje'] },
      ],
      portfolio: [],
    },
  ],
  // Portfolio (przykład): portfolio: [{ nazwa: 'NitroLand', opis: 'Bot Shop pod sklep z Nitro', obraz: 'https://…/screen.png', link: 'https://discord.gg/…' }]
  modulesPerPage: 3, // ile modułów na jednej stronie „Wszystkie funkcje”

  // opisy funkcji w „Wszystkie funkcje” (nazwa z modułu → opis). Brak opisu = sama nazwa.
  features: {
    'Tickety Wymian': 'osobny ticket na każdą wymianę z formularzem',
    'Automatyczne Prowizje': 'bot sam liczy prowizję od kwoty i metody',
    'Kalkulator Prowizji': 'klient sprawdza, ile dostanie, zanim otworzy ticket',
    'Kursy Walut': 'aktualne kursy pobierane same z NBP',
    'Zniżki': 'niższa prowizja dla stałych klientów',
    'Kody QR': 'kod QR do wpłaty generowany w tickecie',
    'Middleman': 'wymiana przez zaufaną osobę z ekipy',
    'Legit Check': 'kanał LC ze wzorem, licznikiem i rekordem dnia',
    'Auto-LC': 'po legit checku ticket zamyka się sam',
    'Opinie I Oceny': 'karta opinii z ocenami i awatarem klienta',
    'Lista Oszustów': 'zgłoszenia scamerów z dowodami',
    'Blacklista': 'zablokowani nie otworzą ticketu',
    'Weryfikacja': 'captcha na wejściu - boty odpadają',
    'Regulamin': 'regulamin w działach pod jednym menu',
    'Przejmowanie Ticketów': 'kanał i kategoria zmieniają się na nick przejmującego',
    'Limity': 'dzienne limity kwot dla exchangerów',
    'Rozliczenia': 'ile kto zrobił i ile mu się należy',
    'Urlopy': 'zgłoszony urlop = brak nowych ticketów',
    'Ostrzeżenia I Kary': 'warny z historią i automatycznymi karami',
    'Nasza Kadra': 'panel z ekipą, który odświeża się sam',
    'Rekrutacja': 'podania do ekipy przez formularz',
    'Panel Klienta': 'klient sprawdza wydatki i historię zamówień',
    'Rangi Klientów': 'rangi same wpadają za wydane kwoty',
    'Priorytet VIP': 'VIP-y lądują na górze kolejki',
    'Powitania': 'karta powitalna z awatarem i numerem osoby',
    'Konkursy': 'konkursy z przyciskiem, wymaganiami i losowaniem',
    'Zaproszenia': 'liczenie zaproszeń bez fałszywych kont',
    'Topka': 'ranking najaktywniejszych i najlepszych',
    'Anty-Raid': 'blokada przy nalocie nowych kont',
    'Anty-Link': 'kasuje linki i zaproszenia do innych serwerów',
    'Logi': 'wszystko, co ważne, ląduje na kanale logów',
    'Transkrypty': 'zapis ticketu w HTML - na kanał i na PV klienta',
    'Dzienne LC': 'raport legit checków z każdego dnia',
    'Statystyki': 'obrót, tickety i LC w jednym panelu',
    'Liczniki': 'liczby w nazwach kanałów aktualizują się same',
    'Panel Ownera': 'ustawienia bota pod jednym menu',
    'Własny Design': 'Twoje kolory, emotki i banery',
    'Ban': 'ban z powodem i wpisem w logach',
    'Kick': 'wyrzucenie z serwera z logiem',
    'Mute': 'wyciszenie na wybrany czas',
    'Czyszczenie Czatu': 'kasuje wybraną liczbę wiadomości',
    'Wezwij Moderatora': 'jeden przycisk woła ekipę na kanał',
    'Tickety Zakupu': 'formularz z produktem i płatnością',
    'Cennik Z Kategoriami': 'produkty w menu z cenami i opisami',
    'Promocje Czasowe': 'promka startuje i kończy się sama',
    'Kody Rabatowe': 'kody procentowe i kwotowe z limitem użyć',
    'Kalkulator Cen': 'klient liczy, ile zapłaci',
    'Metody Płatności': 'BLIK, przelew, PayPal i PSC z prowizjami',
    'Magazyn Kodów': 'kody i konta czekają w bocie na wysyłkę',
    'Auto-Wysyłka': 'produkt leci na PV od razu po realizacji',
    'Historia Zamówień': 'lista wszystkich zakupów klienta',
    'Rangi Za Wydane': 'ranga wpada sama po przekroczeniu kwoty',
    'Topka Klientów': 'ranking najlepszych klientów',
    'Wezwania Klientów': 'ping na kanale i PV z terminem odpowiedzi',
    'Przypomnienia': 'cichy ticket dostaje przypomnienie i zamyka się sam',
    'Raport Dnia': 'codzienne podsumowanie obrotu i LC',
    'Propozycje': 'kanał propozycji z głosowaniem',
    'Ankiety': 'ankiety z przyciskami i wynikami na żywo',
    'Ogłoszenia': 'ładne ogłoszenia w stylu serwera',
    'Role Za Reakcje': 'ludzie sami wybierają role z menu',
    'Rangi Za Zaproszenia': 'nagrody za zaproszonych znajomych',
    'Tickety': 'pomoc w osobnych kanałach z kategoriami',
    'Escrow LTC/SOL': 'bot trzyma środki do końca wymiany',
    'Adres Do Wpłaty': 'osobny adres na każdą transakcję',
    'Wykrywanie Wpłaty': 'bot sam widzi, że kasa doszła',
    'Potwierdzenia Sieci': 'czeka na potwierdzenia, zanim ruszy dalej',
    'Wypłata Po Zgodzie': 'środki idą dalej, gdy obie strony potwierdzą',
    'Zwrot Środków': 'przy anulowaniu kasa wraca do wpłacającego',
    'Prowizja MM': 'prowizja liczona i pobierana automatycznie',
    'Spory': 'zgłoszenie sporu zamraża transakcję',
    'Wezwij Admina': 'przycisk woła admina do transakcji',
    'Limity Kwot': 'minimalne i maksymalne kwoty transakcji',
    'Historia Transakcji': 'każda transakcja zapisana z TXID',
    'Weryfikacja OAuth2': 'weryfikacja przez oficjalne logowanie Discorda',
    'Strona Weryfikacji': 'strona logowania w kolorach serwera',
    'Ochrona Przed Altami': 'nowe i podejrzane konta odpadają',
    'Rola Po Weryfikacji': 'rola wpada sama po zalogowaniu',
    'Zapis Członków': 'zweryfikowani zapisują się w bazie',
    'Przenoszenie Na Nowy Serwer': 'po banie serwera ludzie wracają na nowy',
    'Pulle Na Żądanie': 'dodajesz wybraną liczbę osób jedną komendą',
    'Licznik Pulli': 'widzisz, ile osób możesz przenieść',
    'Kopia Ról': 'zapis wszystkich ról z uprawnieniami',
    'Kopia Kanałów': 'zapis kategorii i kanałów',
    'Odtworzenie Serwera': 'stawia serwer z kopii jednym kliknięciem',
    'Dowolne Systemy': 'każdy system, jaki wymyślisz',
    'Własne Komendy': 'komendy szyte pod Twój serwer',
    'Integracje API': 'połączenie z innymi serwisami',
    'Panele Z Menu': 'nowoczesne panele z przyciskami i menu',
    'Twoje Kolory': 'jeden kolor przewodni w całym bocie',
    'Twoje Emotki': 'emotki wgrywane do bota automatycznie',
    'Banery': 'banery do każdej sekcji',
    'Teksty Pod Klimat': 'teksty pisane pod Twój serwer',
    'Poprawki': 'darmowe poprawki błędów po oddaniu',
    'Hosting': 'może chodzić u nas 24/7',
    'Aktualizacje': 'nowe funkcje dopisujemy na bieżąco',
    'Responsywny Design': 'wygląda dobrze na telefonie i komputerze',
    'Twoje Kolory I Logo': 'strona w barwach Twojej marki',
    'Animacje': 'płynne animacje przy przewijaniu',
    'Tryb Ciemny': 'jasny i ciemny motyw',
    'Do 5 Podstron': 'np. start, oferta, o nas, galeria, kontakt',
    'Formularz Kontaktowy': 'wiadomości lecą na maila albo Discorda',
    'Galeria': 'zdjęcia w ładnej siatce',
    'Mapa Dojazdu': 'mapa Google z Twoją lokalizacją',
    'Domena I Hosting': 'pomożemy kupić i podpiąć domenę',
    'Certyfikat SSL': 'kłódka w pasku i bezpieczne połączenie',
    'SEO': 'strona przygotowana pod Google',
    'Szybkie Ładowanie': 'lekka strona, która śmiga',
    'Sekcja Startowa': 'mocne hasło i przycisk na start',
    'Oferta': 'Twoje produkty albo usługi w kafelkach',
    'Opinie Klientów': 'opinie, które budują zaufanie',
    'FAQ': 'odpowiedzi na najczęstsze pytania',
    'Licznik Czasu': 'odliczanie do premiery albo promki',
    'Widget Discorda': 'liczba osób online z Twojego serwera',
    'Przycisk Dołącz': 'jedno kliknięcie i ktoś jest na serwerze',
    'Analityka': 'widzisz, ile osób wchodzi na stronę',
    'Formularz Zapisów': 'zapisy na listę albo betę',
    'Produkty I Kategorie': 'produkty ze zdjęciami i opisami',
    'Koszyk': 'klient kupuje kilka rzeczy naraz',
    'Płatności Online': 'BLIK, karta, PayPal i inne',
    'Auto-Wysyłka Kodów': 'kod leci na maila zaraz po płatności',
    'Panel Admina': 'dodajesz produkty bez grzebania w kodzie',
    'Zamówienia': 'lista zamówień ze statusami',
    'Statystyki Sprzedaży': 'obrót i najlepsze produkty',
    'Powiadomienia Na Discord': 'każde zamówienie wpada na Twój kanał',
    'Statystyki Na Żywo': 'osoby online i liczba członków',
    'Logowanie Discordem': 'użytkownicy logują się kontem Discord',
    'Cennik': 'ceny prosto z Twojego bota',
    'Dowolny Projekt': 'od panelu po aplikację webową',
    'Panel Użytkownika': 'konta i logowanie dla Twoich ludzi',
    'Baza Danych': 'dane zapisywane bezpiecznie',
  },

  // metody płatności w formularzu zamówienia; details = gdzie klient ma wpłacić (pokaże się w tickecie).
  // Puste details = dane do wpłaty poda obsługa na tickecie.
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', details: '' },
    { id: 'przelew', name: 'Przelew', emoji: 'przelew', details: '' },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', details: '' },
    { id: 'psc', name: 'Paysafecard', emoji: 'psc', details: '' },
  ],

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'staff', name: 'Developer', color: 0x6cc4ff, hoist: true },
      { key: 'client', name: 'Klient', color: 0xade1ff, hoist: false },
      { key: 'member', name: 'Zweryfikowany', color: 0x9fb4c8, hoist: false },
    ],
    // typ: public = wszyscy widzą, nie piszą • write = wszyscy piszą • staff = tylko ekipa
    // verified: true = kategoria widoczna dopiero po weryfikacji (gdy verify.hideServer)
    categories: [
      { key: 'start', emoji: '❄️', name: 'WinterCode', channels: [
        { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'public' },
        { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'public' },
      ] },
      { key: 'shop', emoji: '🛒', name: 'Sklep', verified: true, channels: [
        { key: 'pricing', emoji: '💸', name: 'cennik', type: 'public' },
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'reviews', emoji: '⭐', name: 'opinie', type: 'public', counter: 'reviews' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: 'legit' },
      ] },
      { key: 'admin', emoji: '🔒', name: 'Administracja', private: true, channels: [
        { key: 'logs', emoji: '📁', name: 'logi', type: 'staff' },
        { key: 'transcripts', emoji: '📄', name: 'transkrypty', type: 'staff' },
      ] },
    ],
  },

  // ───────────── TICKETY ─────────────
  tickets: {
    limit: 1, // ile otwartych ticketów naraz może mieć jedna osoba
    cooldown: 30, // sekundy między otwarciem kolejnych ticketów
    closeDelay: 5, // sekundy odliczania przed usunięciem kanału
    pingDelete: 3, // po ilu sekundach znika wiadomość z pingiem
    autoCloseAfterLc: 10, // po legit checku klienta zrealizowany ticket zamyka się sam po X s (0 = wyłączone)
    devCooldownMinutes: 10, // jak często klient może wołać Developera przyciskiem
    summonHours: 24, // wezwany klient ma tyle godzin na odpowiedź – potem ticket zamyka się sam (0 = bez zamykania)
    idleHours: 24, // klient milczy X godzin po odpowiedzi ekipy → przypomnienie na kanale i PV
    idleCloseHours: 12, // … a po kolejnych X godzinach ticket zamyka się sam
    // przejęcie: kanał wędruje do kategorii przejmującego, nazwy zmieniają się same (Discord: max 2 zmiany nazwy / 10 min na kanał)
    claim: {
      category: '🔒︲{staff}', // kategoria osoby, która przejęła ({staff} = jej nick)
      channel: '🔒︲{staff}-{klient}', // kanał po przejęciu
      done: '✅︲zrealizowane-{klient}', // kanał po „Oznacz jako zrealizowane”
    },
    // pytania: type 'produkt' (wybór z cennika, kat = boty/strony), 'platnosc' (wybór metody), 'text' (pole; style short/paragraph)
    // display: inline = w linii • block = osobny blok kodu. Max 5 pytań na kategorię (limit Discorda).
    categories: [
      {
        id: 'bot', label: 'Zakup Bota', description: 'Gotowa paczka z cennika', emoji: 'bot', channelEmoji: '🤖', slug: 'bot',
        kategoria: 'Tickety Boty', kategoriaEmoji: '🤖', order: true, roles: ['staff'], banner: 'ticket',
        intro: '**Dzięki** za __zamówienie__! **Developer** zaraz się odezwie - zwykle w __kilka minut__ ⏳',
        questions: [
          { id: 'produkt', type: 'produkt', kat: 'boty', label: 'Który bot?' },
          { id: 'serwer', type: 'text', label: 'Nazwa Twojego serwera', placeholder: 'np. NitroLand', required: true },
          { id: 'wyglad', type: 'text', label: 'Kolor i styl (opcjonalnie)', placeholder: 'np. niebieski, zimowy klimat, logo w załączniku', required: false },
          { id: 'dodatki', type: 'text', label: 'Coś do dodania? (opcjonalnie)', placeholder: 'np. własne kategorie ticketów, inne teksty', style: 'paragraph', required: false, display: 'block' },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'strona', label: 'Zakup Strony', description: 'Strona internetowa - wycena na tickecie', emoji: 'www', channelEmoji: '🌐', slug: 'strona',
        kategoria: 'Tickety Strony', kategoriaEmoji: '🌐', order: true, roles: ['staff'], banner: 'ticket',
        intro: '**Super**, że __wpadasz__! **Opisz** stronę na spokojnie - **wycenimy** ją i __damy znać__ ⏳',
        questions: [
          { id: 'produkt', type: 'produkt', kat: 'strony', label: 'Jaka strona?' },
          { id: 'opis', type: 'text', label: 'Co ma być na stronie?', placeholder: 'Podstrony, funkcje, styl - im więcej, tym dokładniejsza wycena', style: 'paragraph', required: true, display: 'block' },
          { id: 'domena', type: 'text', label: 'Masz domenę? (opcjonalnie)', placeholder: 'np. mojsklep.pl albo „nie mam”', required: false },
          { id: 'termin', type: 'text', label: 'Na kiedy? (opcjonalnie)', placeholder: 'np. do końca miesiąca', required: false },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'custom', label: 'Bot Custom', description: 'Bot od zera pod Ciebie - wycena', emoji: 'pencil', channelEmoji: '🧩', slug: 'custom',
        kategoria: 'Tickety Boty', kategoriaEmoji: '🤖', order: true, product: 'bot-custom', roles: ['staff'], banner: 'ticket',
        intro: '**Fajny** pomysł! **Opisz** wszystko na __spokojnie__ - wycenimy to i **damy znać** ⏳',
        questions: [
          { id: 'opis', type: 'text', label: 'Jakiego bota potrzebujesz?', placeholder: 'Wypisz systemy, np. tickety, sklep, ekonomia, weryfikacja...', style: 'paragraph', required: true, display: 'block' },
          { id: 'serwer', type: 'text', label: 'Nazwa Twojego serwera', placeholder: 'np. NitroLand', required: true },
          { id: 'budzet', type: 'text', label: 'Budżet (opcjonalnie)', placeholder: 'np. 60 zł', required: false },
          { id: 'termin', type: 'text', label: 'Na kiedy? (opcjonalnie)', placeholder: 'np. do piątku', required: false },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', description: 'Pytanie albo problem z botem lub stroną', emoji: 'support', channelEmoji: '❓', slug: 'pomoc',
        kategoria: 'Tickety Pomoc', kategoriaEmoji: '🎧', roles: ['staff'], banner: 'ticket',
        intro: '**Napisz**, __w czym pomóc__ - **odpiszemy** najszybciej, jak się da ⏳',
        questions: [
          { id: 'problem', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem (screeny wrzucisz po otwarciu)', style: 'paragraph', required: true, display: 'block' },
          { id: 'dotyczy', type: 'text', label: 'Czego dotyczy? (opcjonalnie)', placeholder: 'np. Bot Shop kupiony w zeszłym tygodniu', required: false },
        ],
      },
      {
        id: 'inne', label: 'Inne', description: 'Współpraca, partnerstwo i reszta', emoji: 'chat', channelEmoji: '💬', slug: 'inne',
        kategoria: 'Tickety Pomoc', kategoriaEmoji: '🎧', roles: ['staff'], banner: 'ticket',
        intro: '**Spoko**, że __piszesz__! Daj znać **szczegóły**, a zaraz się odezwiemy 🤝',
        questions: [{ id: 'sprawa', type: 'text', label: 'Z czym przychodzisz?', placeholder: 'np. współpraca, partnerstwo, pytanie', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @realizator Produkt [Kwota]',
    example: '+rep @WinterCode Bot Shop [30 zł]',
    staffCanChat: true, // ekipa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    welcome: {
      title: 'Powitalnia',
      footer: 'Powitalnia',
      p1: '**Siema** {user}! Witaj na {marka} - __rozgość się__ i **czuj się jak u siebie**!',
      cta: '**Zweryfikuj się** i zajrzyj do __**cennika**__ - boty i strony czekają!',
    },
    verify: {
      title: 'Weryfikacja',
      footer: 'Weryfikacja',
      p1: '**Zanim wbijesz** dalej - pokaż, że __nie jesteś botem__! Przepisz **kod z obrazka** i lecisz.',
      cta: '**Kliknij** przycisk __**poniżej**__ - to zajmie **5 sekund**!',
      button: 'Kliknij, aby się zweryfikować!',
      captcha: '**Przepisz** kod z obrazka __**poniżej**__ - wielkość liter **nie ma znaczenia**.',
      already: '**Spokojnie**, już jesteś __zweryfikowany__ - śmigaj po serwerze!',
      ok: '**Witaj na pokładzie!** Masz już dostęp do __całego serwera__ - zajrzyj do {cennik}!',
      wrong: 'Ups, **zły kod** 😅 Spróbuj __jeszcze raz__ - zostało Ci {proby}.',
      locked: '**Wolniej, wolniej** 😄 Za dużo prób - spróbujesz znowu {czas}.',
      young: 'Sorki, Twoje konto jest **za młode** 😕 Musi mieć co najmniej __{dni} dni__.',
      expired: 'Kod **wygasł** ⏳ Trzymaj __nowy__!',
      noRole: 'Weryfikacja **jeszcze nie działa** - administracja musi odpalić __/setup__.',
    },
    pricing: {
      title: 'Cennik',
      footer: 'Cennik',
      p1: '**Szukasz bota** na serwer albo __strony__ z prawdziwego zdarzenia? U nas **ogarniesz** jedno i drugie!',
      cta: '**Wybierz** kategorię __**poniżej**__ - zobaczysz **paczki**, __ceny__ i **funkcje**!',
      customPrice: 'wycena indywidualna',
      once: 'jednorazowo',
      buyBot: 'Kliknij, aby zakupić tego bota!',
      buySite: 'Kliknij, aby zamówić tę stronę!',
      buyCustom: 'Kliknij, aby zamówić wycenę!',
      more: 'Nie wszystko jest tu wypisane - **masz pytanie** o coś konkretnego? **Otwórz ticket**, odpowiemy __na luzie__.',
      prepareInfo: 'Listę rzeczy, które musisz przygotować, **dostaniesz na tickecie** - albo zerknij __**poniżej**__.',
      prepareTitle: 'Co Przygotować',
      prepareP1: '**Zbierz** to przed zamówieniem - wszystko __pójdzie szybciej__!',
      prepareCta: 'Masz wszystko? **Kliknij** __**poniżej**__ i zamów - resztę **ogarniemy** na tickecie!',
      noPortfolio: 'Portfolio tej paczki **wrzucimy wkrótce** - zapytaj o przykłady na __tickecie__!',
    },
    tickets: {
      title: 'Tickety',
      footer: 'Tickety',
      p1: '**Chcesz zamówić bota** albo __stronę__? Masz **pytanie** albo coś __nie działa__? Otwórz ticket!',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **ogarniemy resztę**!',
      summaryTitle: 'Ticket',
      opened: '**Gotowe!** Twój ticket czeka tutaj ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej** 😄 Kolejny ticket otworzysz {czas}.',
      devTitle: 'Developer',
      dev: '**Chcesz przyspieszyć** sprawę? **Kliknij** __**poniżej**__ i zawołaj __Developera__!',
      devButton: 'Powiadom Developera',
      devCalled: '{user} **woła** {kto} - __zaraz__ ktoś wpadnie na ticket! 🔔',
      devLast: 'Ostatnio wołany {czas}',
      devCooldown: '**Wolniej, wolniej** 😄 Developera zawołasz znowu {czas}.',
      claimed: '{staff} **przejął** Twój ticket - od teraz __on się Tobą zajmie__ 😎',
      unclaimed: '{staff} **odprzejął** ticket - zaraz zajmie się nim __ktoś inny__.',
      claimedOther: 'Ten ticket **przejął już** {staff} - tylko on (albo admin) może go __odprzejąć__.',
      settingsP1: '**Co robimy** z ticketem {id}? **Wybierz** akcję __**poniżej**__.',
      summonTitle: 'Wezwanie',
      summon: '**Halo** {user}! 👀 **Czekamy** na Twoją __odpowiedź__ w tickecie.',
      summonCta: 'Nie odpiszesz do {czas} - ticket **zamknie się sam**.',
      summonCtaNoClose: 'Odpisz __**tutaj**__ albo kliknij przycisk **poniżej**.',
      summonButton: 'Już jestem!',
      summonDm: '**Hej!** Ekipa {serwer} **czeka** na Ciebie w tickecie - __zajrzyj__ jak najszybciej!',
      summonBack: '{staff} - **klient jest** z powrotem na tickecie! 🎉',
      summonAnswered: '**Klient odpisał** {czas} - __dzięki__!',
      idle: '**Halo, jesteś tam?** 👀 {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      idleDm: '**Hej!** Czekamy na Twoją odpowiedź w tickecie ➜ {kanal} - jak nic nie napiszesz do {czas}, **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__ - do zobaczenia! 👋',
      paymentInfo: '**Zapłać** i wrzuć __screen__ potwierdzenia - Developer **od razu** rusza z robotą!',
      paymentWait: '**Kwotę** poda Developer po __wycenie__ - wtedy **zapłacisz**.',
      paid: '**Płatność zaksięgowana!** 💸 Lecimy z __robotą__ - damy znać, jak wszystko będzie **gotowe** 🚀',
      unpaid: '{staff} **cofnął** oznaczenie płatności.',
      priceSet: '{staff} **ustawił** kwotę do zapłaty: {kwota}',
      lcTitle: 'Legit Check',
      done: '**Zamówienie zrealizowane!** Dzięki za __zaufanie__ 💙 Wystaw **legit checka** na {legit} - ticket zamknie się __sam__.',
      doneCta: '**Skopiuj** gotowy wzór __**powyżej**__ i wklej na **legit check**.',
      doneDm: '**Twoje zamówienie jest gotowe!** 🎁 Dzięki za __zaufanie__ 💙 Skopiuj gotowy **legit check** i wyślij go na {legit} - ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? Wbijaj śmiało - **zawsze pomożemy** 😉',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** - bardzo nam to pomaga!',
      rated: '**Dzięki wielkie** za __ocenę__! 💙 To dla nas **serio dużo** znaczy.',
      lcClose: '**Legit check** wystawiony ✅ Ticket **zamknie się sam** {czas}.',
    },
    reviews: {
      title: 'Opinie',
      footer: 'Opinie',
      cardTitle: 'Opinia',
      p1: '**Wystawiając** nam __opinię__ dajesz **innym** znać, co Cię u nas **__zadowoliło__**. Każda **buduje** __zaufanie__!',
      cta: '**Kliknij** przycisk __**poniżej**__ i oceń nas w **3 kategoriach**!',
      button: 'Kliknij, aby wystawić opinię!',
      thanks: '**Dzięki wielkie** za __opinię__! 💙 To dla nas **serio dużo** znaczy.',
      cooldown: '**Już oceniłeś** nas niedawno 😄 Kolejną opinię wystawisz {czas}.',
      onlyClients: 'Opinie wystawiają **tylko klienci** - __zamów__ coś, a potem wracaj! 😉',
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      p1: '**Kupiłeś** u nas bota albo __stronę__? Wystaw **legit checka** - pokaż innym, że **jesteśmy LEGIT**!',
      cta: '**Skopiuj** wzór __**powyżej**__, uzupełnij i wyślij - **10 sekund** roboty!',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      self: 'Nie wystawisz **legit checka** __samemu sobie__ 😅',
      record: '**NOWY REKORD!** 🔥 Dzisiaj wpadło `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    errors: {
      noPerm: 'Hola hola 😅 - to **tylko dla __Developerów__**.',
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      badAmount: 'Ups, coś tu nie gra 😅 - wpisz __kwotę liczbą__, np. `40`.',
    },
  },
};
