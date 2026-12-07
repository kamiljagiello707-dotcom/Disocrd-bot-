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
  // nazwy na serwerze: kategorie „❄️ヽWıntεrCodε™ • Zakupy”, kanały „💸ヽcεnnık”, rangi „ヽWıntεrCodε™ • Developer”
  names: {
    sep: 'ヽ', // emotka ヽ nazwa
    join: '·', // między słowami w kanałach tekstowych (zwykłą spację Discord zamienia na „-”)
    map: { i: 'ı', e: 'ε', E: 'Ɛ' }, // podmiana liter w nazwach (polskie znaki i nicki zostają)
    emoji: '❄️', // emotka przed każdą kategorią ('' = emotka z kategorii)
    category: '{emoji}ヽ{marka} • {nazwa}',
    role: 'ヽ{marka} • {nazwa}',
    sync: true, // /setup sam przemianowuje stare kanały, kategorie i rangi na ten styl
  },
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  bannerFirst: true, // baner NAD menu i przyciskami (nagłówek → treść → baner → menu → stopka)
  sekcja: '##', // wielkość nagłówków sekcji („Informacje O Kliencie:”, „Paczki”)
  menuOpisy: false, // opisy pod opcjami menu (false = czyste menu jak w AquaCode)
  placeholder: '❌︲Nie wybrano żadnej opcji', // domyślny napis w menu
  timezone: 'Europe/Warsaw',
  currency: 'zł', // kwoty: „40 zł”, „45.50 zł”

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  // 🔒 Bot działa TYLKO na tych serwerach – jak ktoś doda go gdzie indziej, od razu wychodzi (i wpada log).
  // Kolejne serwery dopiszesz tu albo w .env: ALLOWED_GUILDS=id1,id2. Pusta lista = bez blokady.
  allowedGuilds: [...new Set(['1578784682869391470', env.GUILD_ID, ...String(env.ALLOWED_GUILDS || '').split(',')].map((x) => String(x || '').trim()).filter(Boolean))],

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
    search: '🔍', package: '📦', refresh: '🔄', like: '👍', dislike: '👎', review: '📝', hammer: '🔨', invite: '📨', leave: '🚪',
    blik: '📱', przelew: '🏦', paypal: '🅿️', psc: '💳', ltc: '🪙', paleta: '🎨',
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
      package: 'paczka', refresh: 'odswiez', like: 'like', dislike: 'dislike', review: 'opinie', hammer: 'mlotek', invite: 'invite', leave: 'leave', blik: 'e30', przelew: 'e32', paypal: 'e31', psc: 'e21', ltc: 'e19', paleta: 'paleta',
    },
  },

  // ───────────── OPIS BOTA („O mnie” na profilu) ─────────────
  // Bot ustawia go sam przy starcie (tylko jak się zmienił). [emotka, tekst] – emotki tylko własne wc_, max 400 znaków.
  about: [
    ['logo', 'Bot serwera **{nazwa}™**'],
    ['bot', 'Tickety, cennik i opinie'],
    ['pencil', 'Wykonanie: **malvi**'],
    ['shield', 'Tylko dla {nazwa}™ © {rok}'],
  ],

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    powitalnia: 'assets/banner-powitalnia.webp',
    weryfikacja: 'assets/banner-weryfikacja.webp',
    cennik: 'assets/banner-cennik.webp',
    boty: 'assets/banner-boty.webp',
    strony: 'assets/banner-strony.webp',
    tickety: 'assets/banner-tickety.webp',
    ticket: 'assets/banner-tickety.webp',
    opinie: 'assets/banner-opinie.webp',
    legit: 'assets/banner-legit.webp',
    kadra: 'assets/banner-kadra.webp',
    portfolio: 'assets/banner-portfolio.webp',
    klient: 'assets/banner-klient.webp',
    regulamin: 'assets/banner-regulamin.webp',
    konkurs: 'assets/banner-konkurs.webp',
    promocja: 'assets/banner-promocja.webp',
    propozycje: 'assets/banner-propozycje.webp',
    zaproszenia: 'assets/banner-zaproszenia.webp',
    zarabiaj: 'assets/banner-zarabiaj.webp',
    rozliczenia: 'assets/banner-rozliczenia.webp',
    rekrutacja: 'assets/banner-rekrutacja.webp',
    grafiki: 'assets/banner-grafiki.webp',
  },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['❄️︲{nazwa} × Boty i strony', '✅︲{lc} legit checków', '⭐︲{opinie} opinii', '🎫︲{tickety} otwartych ticketów'],
  statusEvery: 30,

  // ───────────── POWITALNIA ─────────────
  welcome: {
    enabled: true,
    ping: true, // oznacz nową osobę w powitaniu
  },

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    enabled: true,
    hideServer: true, // bez weryfikacji widać tylko kategorię startową (powitalnia + weryfikacja)
    hideOther: true, // /setup chowa też Twoje inne kanały przed niezweryfikowanymi (prywatne zostają prywatne)
    codeLength: 5, // ile znaków ma kod z obrazka
    tries: 3, // ile prób, zanim bot każe chwilę odczekać
    lockMinutes: 5, // ile minut blokady po wyczerpaniu prób
    codeMinutes: 10, // ile minut ważny jest kod
    minAccountDays: 0, // minimalny wiek konta w dniach (0 = bez limitu)
    captcha: false, // false = jedno kliknięcie jak w AquaCode • true = kod z obrazka (captcha)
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
        p1: '**Wizytówka**, landing albo __sklep__ - **zaprojektujemy** i postawimy stronę __za Ciebie__!',
        cta: '**Wybierz** stronę __**poniżej**__, a zobaczysz, **co dostajesz**.',
        placeholder: '🖥️︲Kliknij, aby wybrać stronę!',
        wycena: { label: 'Wyceń swoją stronę', product: 'strona-custom' },
        hosting: null,
        prepare: [
          ['Logo I Kolory', 'PNG z przezroczystym tłem + kolor przewodni', 'idea'],
          ['Teksty', 'opis firmy / serwera, oferta, dane kontaktowe', 'pencil'],
          ['Zdjęcia', 'grafiki albo zdjęcia, które mają być na stronie', 'folder'],
          ['Domena', 'masz już swoją? Jak nie - pomożemy kupić', 'www'],
          ['Inspiracje', 'linki do stron, które Ci się podobają', 'search'],
        ],
      },
      {
        id: 'boty', label: 'Boty Discord', emoji: 'bot', banner: 'boty', title: 'Boty Discord', ticket: 'bot',
        p1: '**Gotowe boty** pod Twój serwer już __od__ {od} - **postawione** i __skonfigurowane__ za Ciebie!',
        cta: '**Wybierz** paczkę __**poniżej**__, a zobaczysz **cenę** i __funkcje__.',
        placeholder: '🤖︲Kliknij, aby wybrać bota!',
        wycena: { label: 'Wyceń swojego bota', product: 'bot-custom' },
        hosting: null,
        prepare: [
          ['Logo', 'PNG, najlepiej 512×512 - pójdzie na awatar bota i do emotek', 'idea'],
          ['Kolor Przewodni', 'np. #6CC4FF - jeden kolor na cały bot', 'heart'],
          ['Banery', 'masz swoje? Super - jak nie, zrobimy je za Ciebie', 'folder'],
          ['Teksty', 'regulamin, cennik, opisy kategorii ticketów', 'pencil'],
          ['Token Bota', 'nie masz? Pomożemy go założyć w 2 minuty', 'lock'],
        ],
      },
      {
        id: 'grafiki', label: 'Grafiki', emoji: 'paleta', banner: 'grafiki', title: 'Grafiki', ticket: 'grafika',
        p1: '**Logo**, banery albo __emotki__ pod serwer już __od__ {od} - **zaprojektujemy** wszystko w Twoim klimacie!',
        cta: '**Wybierz** grafikę __**poniżej**__, a zobaczysz **cenę** i __co dostajesz__.',
        placeholder: '🎨︲Kliknij, aby wybrać grafikę!',
        wycena: { label: 'Wyceń swoją grafikę', product: 'grafika-custom' },
        buy: 'Kliknij, aby zamówić tę grafikę!',
        hosting: null,
        prepare: [
          ['Nazwa I Napisy', 'nazwa serwera i teksty, które mają być na grafice', 'pencil'],
          ['Kolory', 'np. #6CC4FF - kolor przewodni albo 2-3 kolory', 'heart'],
          ['Logo', 'masz już swoje? Wrzuć PNG - dopasujemy resztę', 'idea'],
          ['Inspiracje', 'screeny grafik, które Ci się podobają', 'search'],
          ['Rozmiar', 'np. baner 1200×400, emotki 128×128 - jak nie wiesz, dobierzemy', 'folder'],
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
    // ───── GRAFIKI ─────
    {
      id: 'grafika-logo', kat: 'grafiki', name: 'Logo Serwera', price: 15, emoji: 'star', time: '1-2 dni',
      opis: '**Logo** pod Twój serwer albo __markę__ - czytelne na ikonce i **ostre** na banerze.',
      moduly: [
        { nazwa: 'Co dostajesz', emoji: 'gift', funkcje: ['Logo PNG', 'Przezroczyste Tło', 'Wersja Na Ikonę', 'Wersja Na Awatar Bota'] },
        { nazwa: 'Poprawki', emoji: 'refresh', funkcje: ['2 Rundy Poprawek', 'Twoje Kolory'] },
      ],
      portfolio: [],
    },
    {
      id: 'grafika-banery', kat: 'grafiki', name: 'Pakiet Banerów', price: 20, emoji: 'folder', time: '1-3 dni', dopisek: '6 banerów',
      opis: '**Banery** pod panele - __tickety__, cennik, opinie i reszta. **Jeden styl**, Twoje kolory.',
      moduly: [
        { nazwa: 'Co dostajesz', emoji: 'gift', funkcje: ['6 Banerów', 'Rozmiar 1200×400', 'PNG I WebP', 'Twoje Logo Na Każdym'] },
        { nazwa: 'Poprawki', emoji: 'refresh', funkcje: ['2 Rundy Poprawek', 'Dodatkowy Baner 4 zł'] },
      ],
      portfolio: [],
    },
    {
      id: 'grafika-emotki', kat: 'grafiki', name: 'Pakiet Emotek', price: 15, emoji: 'heart', time: '1-2 dni', dopisek: '20 emotek',
      opis: '**Emotki** w kolorach serwera - do __paneli bota__, kanałów i **reakcji**.',
      moduly: [
        { nazwa: 'Co dostajesz', emoji: 'gift', funkcje: ['20 Emotek', '128×128 PNG', 'Jeden Kolor Marki', 'Gotowe Pod Bota'] },
        { nazwa: 'Poprawki', emoji: 'refresh', funkcje: ['Podmiana Ikon', 'Dodatkowe Emotki'] },
      ],
      portfolio: [],
    },
    {
      id: 'grafika-pakiet', kat: 'grafiki', name: 'Pakiet Serwera', price: 45, emoji: 'package', time: '3-5 dni', dopisek: 'logo + banery + emotki',
      opis: '**Wszystko naraz** - logo, __banery__, emotki i **ikony rang** w jednym stylu. Najbardziej __opłacalne__.',
      moduly: [
        { nazwa: 'Co dostajesz', emoji: 'gift', funkcje: ['Logo', '6 Banerów', '20 Emotek', 'Ikony Rang', 'Baner Serwera'] },
        { nazwa: 'Poprawki', emoji: 'refresh', funkcje: ['3 Rundy Poprawek', 'Wszystkie Pliki Źródłowe'] },
      ],
      portfolio: [],
    },
    {
      id: 'grafika-custom', kat: 'grafiki', name: 'Grafika Custom', price: null, emoji: 'paleta', time: 'wg ustaleń', custom: true,
      opis: 'Masz **inny pomysł**? Miniaturka, __reklama__, animacja - **zrobimy** to pod Ciebie.',
      moduly: [
        { nazwa: 'Twój pomysł', emoji: 'idea', funkcje: ['Miniaturki', 'Reklamy Serwera', 'Animowane GIF', 'Grafiki Na Social Media'] },
        { nazwa: 'Poprawki', emoji: 'refresh', funkcje: ['Poprawki Do Skutku', 'Pliki Źródłowe'] },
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
  // details = dane do wpłaty (numer telefonu BLIK, numer konta, e-mail PayPal) – puste = „poda Developer na tickecie”
  // field = nazwa danych w tickecie • info = 1 zdanie w wiadomości „Płatność” ({kwota} = kwota w pigułce)
  // fields = formularz w panelu „Dane Płatności” (kanał 💳︲dane-płatności). 1. pole = główne (kopiuje je „Skopiuj Dane”),
  // tytul i opis mają swoje miejsce na karcie, reszta to zwykłe wiersze. check: blik / nrb / email / ltc (sprawdza i ładnie formatuje).
  // details = dane domyślne, gdy w panelu nic nie wpisano. Max 5 pól na metodę.
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', details: '', info: '**Zapłać** {kwota} BLIKiem na numer __poniżej__ i wrzuć **screen** potwierdzenia.', fields: [
      { id: 'numer', label: 'Numer Telefonu', placeholder: 'np. 123 456 789', check: 'blik' },
      { id: 'odbiorca', label: 'Odbiorca', placeholder: 'np. Kamil' },
      { id: 'tytul', label: 'Tytuł ({id} = ID ticketu)', placeholder: 'np. WinterCode {id}' },
      { id: 'opis', label: 'Opis', style: 'paragraph', placeholder: 'np. Przelew na telefon, nie prośba o BLIK' },
    ] },
    { id: 'przelew', name: 'Przelew', emoji: 'przelew', details: '', info: '**Zrób przelew** na {kwota} na konto __poniżej__ i wrzuć **potwierdzenie**.', fields: [
      { id: 'numer', label: 'Numer Konta', placeholder: 'np. 12 3456 7890 1234 5678 9012 3456', check: 'nrb' },
      { id: 'odbiorca', label: 'Odbiorca', placeholder: 'np. Kamil Nowak' },
      { id: 'tytul', label: 'Tytuł ({id} = ID ticketu)', placeholder: 'np. WinterCode {id}' },
      { id: 'opis', label: 'Opis', style: 'paragraph', placeholder: 'np. Zwykły przelew idzie do 1 dnia roboczego' },
    ] },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', details: '', info: '**Wyślij** {kwota} przez PayPal (__znajomi i rodzina__) i wrzuć **screen**.', fields: [
      { id: 'numer', label: 'E-mail PayPal', placeholder: 'np. kamil@gmail.com', check: 'email' },
      { id: 'odbiorca', label: 'Odbiorca', placeholder: 'np. Kamil' },
      { id: 'tytul', label: 'Tytuł ({id} = ID ticketu)', placeholder: 'np. WinterCode {id}' },
      { id: 'opis', label: 'Opis', style: 'paragraph', placeholder: 'np. Tylko znajomi i rodzina - bez prowizji' },
    ] },
    { id: 'psc', name: 'Paysafecard', emoji: 'psc', details: 'wyślij kod tutaj na tickecie', copy: false, info: '**Wyślij** kod Paysafecard za {kwota} __tutaj__ na tickecie.', fields: [
      { id: 'numer', label: 'Kod PSC', placeholder: 'np. wyślij kod tutaj na tickecie' },
      { id: 'opis', label: 'Opis', style: 'paragraph', placeholder: 'np. Przyjmujemy kody 50 i 100 zł' },
    ] },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', details: '', info: '**Wyślij** równowartość {kwota} w LTC na adres __poniżej__ i wrzuć **TXID**.', fields: [
      { id: 'numer', label: 'Adres Portfela LTC', placeholder: 'np. ltc1q… albo L…', check: 'ltc' },
      { id: 'siec', label: 'Sieć', placeholder: 'np. Litecoin (LTC)' },
      { id: 'opis', label: 'Opis', style: 'paragraph', placeholder: 'np. Kurs liczymy z Binance w chwili wpłaty' },
    ] },
  ],

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    // perms = uprawnienia rangi – /setup ustawia je sam (też przy kolejnym odpaleniu). Kolejność = od najwyższej.
    syncRolePerms: true, // false = /setup nie rusza uprawnień istniejących rang
    // ikony rang (serwer z 7+ boostami): pliki ikony-rang/<klucz rangi>.png + booster.png • Twoja własna ikona zostaje
    roleIcons: { enabled: true, folder: 'ikony-rang', booster: true },
    roles: [
      { key: 'owner', name: 'Właściciel', color: 0xe8f7ff, hoist: true, perms: ['Administrator'] },
      { key: 'admin', name: 'Zarząd', color: 0xc9ecff, hoist: true, perms: [
        'ViewChannel', 'SendMessages', 'ReadMessageHistory', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'UseExternalStickers',
        'ManageMessages', 'ManageThreads', 'ManageNicknames', 'ModerateMembers', 'MuteMembers', 'DeafenMembers', 'MoveMembers', 'KickMembers', 'BanMembers',
        'ManageChannels', 'ManageRoles', 'ManageGuildExpressions', 'ManageEvents', 'ViewAuditLog', 'MentionEveryone', 'PrioritySpeaker',
        'Connect', 'Speak', 'Stream', 'UseVAD', 'ChangeNickname', 'CreateInstantInvite',
      ] },
      { key: 'staff', name: 'Developer', color: 0x6cc4ff, hoist: true, perms: [
        'ViewChannel', 'SendMessages', 'ReadMessageHistory', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'UseExternalStickers',
        'ManageMessages', 'ManageThreads', 'ManageNicknames', 'ModerateMembers', 'MuteMembers', 'MoveMembers', 'Connect', 'Speak', 'Stream', 'UseVAD',
        'ChangeNickname', 'CreateInstantInvite',
      ] },
      { key: 'support', name: 'Support', color: 0x4fa8e8, hoist: true, perms: [
        'ViewChannel', 'SendMessages', 'ReadMessageHistory', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'UseExternalStickers',
        'ManageMessages', 'ModerateMembers', 'MuteMembers', 'Connect', 'Speak', 'Stream', 'UseVAD', 'ChangeNickname', 'CreateInstantInvite',
      ] },
      // Grafik: tickety Zakup Grafiki + z kanałów ekipy TYLKO czat ekipy i rozliczenia (nie jest w staffRoles)
      { key: 'grafik', name: 'Grafik', color: 0x9ad9ff, hoist: true, perms: [ // nadaje ją rekrutacja (stanowisko Grafik)
        'ViewChannel', 'SendMessages', 'ReadMessageHistory', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'UseExternalStickers',
        'Connect', 'Speak', 'Stream', 'UseVAD', 'ChangeNickname', 'CreateInstantInvite',
      ] },
      { key: 'bots', name: 'Boty', color: 0x7d8fa3, hoist: true, perms: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'Connect', 'Speak'] },
      { key: 'client', name: 'Klient', color: 0xade1ff, hoist: false, perms: [
        'ViewChannel', 'SendMessages', 'ReadMessageHistory', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'Connect', 'Speak', 'Stream', 'UseVAD',
        'ChangeNickname', 'CreateInstantInvite',
      ] },
      { key: 'promoter', name: 'Promotor', color: 0x8fd8ff, hoist: false, perms: [] }, // ma link serwera w statusie (Zarabiaj Na Statusie) – nadaje się i znika sama
      { key: 'member', name: 'Zweryfikowany', color: 0x9fb4c8, hoist: false, perms: [
        'ViewChannel', 'SendMessages', 'ReadMessageHistory', 'EmbedLinks', 'AttachFiles', 'AddReactions', 'UseExternalEmojis', 'Connect', 'Speak', 'UseVAD', 'ChangeNickname',
      ] },
    ],
    staffRoles: ['admin', 'staff', 'support'], // ekipa: widzi kanały ekipy, panele ekipy i tickety
    botsRole: true, // nowe boty na serwerze dostają rangę „Boty” same
    // typ: public = wszyscy widzą, nie piszą • write = wszyscy piszą • staff = tylko ekipa
    // verified: true = kategoria widoczna dopiero po weryfikacji (gdy verify.hideServer)
    // typ: public = czytają, nie piszą • write = piszą, reakcje tylko istniejące • chat = piszą + reakcje • staff = tylko ekipa
    //      voice = kanał głosowy • voice-staff = głosowy tylko dla ekipy
    categories: [
      { key: 'start', emoji: '❄️', name: 'Start', channels: [
        { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'public' },
        { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
        { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'public' },
        { key: 'rules', emoji: '📜', name: 'regulamin', type: 'public' },
      ] },
      { key: 'info', emoji: '📢', name: 'Ważne', verified: true, channels: [
        { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
        { key: 'giveaways', emoji: '🎉', name: 'konkursy', type: 'public' },
        { key: 'promos', emoji: '🏷️', name: 'promocje', type: 'public' },
        { key: 'team', emoji: '👑', name: 'nasza kadra', type: 'public' },
        { key: 'recruitment', emoji: '💼', name: 'rekrutacja', type: 'public' },
      ] },
      { key: 'shop', emoji: '🛒', name: 'Zakupy', verified: true, channels: [
        { key: 'pricing', emoji: '💸', name: 'cennik', type: 'public' },
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'portfolio', emoji: '🖼️', name: 'portfolio', type: 'public' },
        { key: 'clientPanel', emoji: '👤', name: 'panel klienta', type: 'public' },
      ] },
      { key: 'legits', emoji: '⭐', name: 'Legitki', verified: true, channels: [
        { key: 'reviews', emoji: '⭐', name: 'opinie', type: 'public', counter: 'reviews' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: 'legit' },
      ] },
      { key: 'community', emoji: '💬', name: 'Społeczność', verified: true, channels: [
        { key: 'chat', emoji: '💬', name: 'czat', type: 'chat' },
        { key: 'ideas', emoji: '💡', name: 'propozycje', type: 'public' },
        { key: 'boosts', emoji: '🚀', name: 'boosty', type: 'public' },
        { key: 'earn', emoji: '💰', name: 'zarabiaj na statusie', type: 'public' },
      ] },
      { key: 'voice', emoji: '🔊', name: 'Głosowe', verified: true, channels: [
        { key: 'voiceMain', emoji: '🔊', name: 'Pogadanka', type: 'voice' },
        { key: 'voiceHelp', emoji: '🎧', name: 'Pomoc', type: 'voice' },
        { key: 'voiceStaff', emoji: '🔒', name: 'Ekipa', type: 'voice-staff' },
      ] },
      { key: 'admin', emoji: '🔒', name: 'Administracja', private: true, channels: [
        { key: 'logs', emoji: '📁', name: 'logi', type: 'staff' },
        { key: 'transcripts', emoji: '📄', name: 'transkrypty', type: 'staff' },
        { key: 'shipping', emoji: '📦', name: 'wysyłka', type: 'staff' },
        { key: 'paydata', emoji: '💳', name: 'dane płatności', type: 'staff' },
        { key: 'portfolioAdmin', emoji: '🗂️', name: 'dodaj portfolio', type: 'staff' },
        { key: 'giveawayAdmin', emoji: '🎉', name: 'dodaj konkurs', type: 'staff' },
        { key: 'promoAdmin', emoji: '🏷️', name: 'dodaj promocję', type: 'staff' },
        { key: 'codesAdmin', emoji: '🎟️', name: 'kody rabatowe', type: 'staff' },
        { key: 'botSettings', emoji: '⚙️', name: 'ustawienia bota', type: 'staff' },
        { key: 'devPay', emoji: '💵', name: 'rozliczenia', type: 'staff', roles: ['grafik'] }, // roles = dodatkowe rangi spoza ekipy, które widzą kanał
        { key: 'staffChat', emoji: '💬', name: 'czat ekipy', type: 'staff', roles: ['grafik'] },
        { key: 'applications', emoji: '📨', name: 'podania', type: 'staff' },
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
    extrasMax: 10, // „Dopisz Funkcje” – ile dopisków klient może dodać w jednym tickecie
    // przejęcie: kanał wędruje do kategorii przejmującego, nazwy zmieniają się same (Discord: max 2 zmiany nazwy / 10 min na kanał)
    claim: {
      category: '{emoji}ヽ{marka} • {staff}', // kategoria osoby, która przejęła ({staff} = jej nick)
      channel: '🔒ヽ{staff}·{klient}', // kanał po przejęciu
      done: '✅ヽzrεalızowanε·{klient}', // kanał po „Oznacz jako zrealizowane”
    },
    // pytania: type 'produkt' (wybór z cennika, kat = boty/strony), 'platnosc' (wybór metody), 'text' (pole; style short/paragraph)
    // display: inline = w linii • block = osobny blok kodu. Max 5 pytań na kategorię (limit Discorda).
    categories: [
      {
        id: 'bot', label: 'Zakup Bota', description: 'Gotowa paczka z cennika', emoji: 'bot', channelEmoji: '🤖', slug: 'bot',
        kategoria: 'Tickety Boty', kategoriaEmoji: '🤖', order: true, extras: true, roles: ['staff'], banner: 'ticket',
        intro: '**Dzięki** za __zamówienie__ - **Developer** zaraz się odezwie!',
        questions: [
          { id: 'produkt', type: 'produkt', kat: 'boty', label: 'Który bot?' },
          { id: 'serwer', type: 'text', emoji: 'discord', label: 'Nazwa Twojego serwera', placeholder: 'np. NitroLand', required: true },
          { id: 'wyglad', type: 'text', emoji: 'idea', label: 'Kolor i styl (opcjonalnie)', placeholder: 'np. niebieski, zimowy klimat, logo w załączniku', required: false },
          { id: 'dodatki', type: 'text', label: 'Coś do dodania? (opcjonalnie)', placeholder: 'np. własne kategorie ticketów, inne teksty', style: 'paragraph', required: false, display: 'block' },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'strona', label: 'Zakup Strony', description: 'Strona internetowa - wycena na tickecie', emoji: 'www', channelEmoji: '🌐', slug: 'strona',
        kategoria: 'Tickety Strony', kategoriaEmoji: '🌐', order: true, extras: true, roles: ['staff'], banner: 'ticket',
        intro: '**Opisz** stronę na spokojnie - **wycenimy** ją i __damy znać__!',
        questions: [
          { id: 'produkt', type: 'produkt', kat: 'strony', label: 'Jaka strona?' },
          { id: 'opis', type: 'text', label: 'Co ma być na stronie?', placeholder: 'Podstrony, funkcje, styl - im więcej, tym dokładniejsza wycena', style: 'paragraph', required: true, display: 'block' },
          { id: 'domena', type: 'text', emoji: 'www', label: 'Masz domenę? (opcjonalnie)', placeholder: 'np. mojsklep.pl albo „nie mam”', required: false },
          { id: 'termin', type: 'text', emoji: 'calendar', label: 'Na kiedy? (opcjonalnie)', placeholder: 'np. do końca miesiąca', required: false },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'custom', label: 'Bot Custom', description: 'Bot od zera pod Ciebie - wycena', emoji: 'pencil', channelEmoji: '🧩', slug: 'custom',
        kategoria: 'Tickety Bot Custom', kategoriaEmoji: '🧩', order: true, extras: true, product: 'bot-custom', roles: ['staff'], banner: 'ticket',
        intro: '**Opisz** swojego bota - **wycenimy** go i __damy znać__!',
        questions: [
          { id: 'opis', type: 'text', label: 'Jakiego bota potrzebujesz?', placeholder: 'Wypisz systemy, np. tickety, sklep, ekonomia, weryfikacja...', style: 'paragraph', required: true, display: 'block' },
          { id: 'serwer', type: 'text', emoji: 'discord', label: 'Nazwa Twojego serwera', placeholder: 'np. NitroLand', required: true },
          { id: 'budzet', type: 'text', emoji: 'money', label: 'Budżet (opcjonalnie)', placeholder: 'np. 60 zł', required: false },
          { id: 'termin', type: 'text', emoji: 'calendar', label: 'Na kiedy? (opcjonalnie)', placeholder: 'np. do piątku', required: false },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'grafika', label: 'Zakup Grafiki', description: 'Logo, banery, emotki - obsługuje Grafik', emoji: 'paleta', channelEmoji: '🎨', slug: 'grafika',
        kategoria: 'Tickety Grafiki', kategoriaEmoji: '🎨', order: true, extras: true, roles: ['grafik'], banner: 'grafiki',
        obsluga: ['Grafik', 'Grafika'], // „Developer” w tekstach tego ticketu → „Grafik” / „Grafika”
        intro: '**Dzięki** za __zamówienie__ - **Grafik** zaraz się odezwie!',
        questions: [
          { id: 'produkt', type: 'produkt', kat: 'grafiki', label: 'Jaka grafika?' },
          { id: 'opis', type: 'text', label: 'Co ma być na grafice?', placeholder: 'Napisy, motyw, postać, elementy - im więcej, tym lepiej', style: 'paragraph', required: true, display: 'block' },
          { id: 'kolory', type: 'text', emoji: 'heart', label: 'Kolory i styl', placeholder: 'np. niebieski, zimowy, pixel-art', required: true },
          { id: 'inspiracje', type: 'text', emoji: 'search', label: 'Inspiracje (opcjonalnie)', placeholder: 'linki albo „wrzucę screeny na tickecie”', required: false },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', description: 'Pytanie albo problem z botem lub stroną', emoji: 'support', channelEmoji: '❓', slug: 'pomoc',
        kategoria: 'Tickety Pomoc', kategoriaEmoji: '🎧', roles: ['staff', 'support'], banner: 'ticket',
        intro: '**Napisz**, __w czym pomóc__ - **odpiszemy** najszybciej, jak się da!',
        questions: [
          { id: 'problem', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem (screeny wrzucisz po otwarciu)', style: 'paragraph', required: true, display: 'block' },
          { id: 'dotyczy', type: 'text', emoji: 'search', label: 'Czego dotyczy? (opcjonalnie)', placeholder: 'np. Bot Shop kupiony w zeszłym tygodniu', required: false },
        ],
      },
      {
        id: 'inne', label: 'Inne', description: 'Współpraca, partnerstwo i reszta', emoji: 'chat', channelEmoji: '💬', slug: 'inne',
        kategoria: 'Tickety Pomoc', kategoriaEmoji: '🎧', roles: ['staff', 'support'], banner: 'ticket',
        intro: '**Daj znać** szczegóły, a __zaraz__ się odezwiemy!',
        questions: [{ id: 'sprawa', type: 'text', label: 'Z czym przychodzisz?', placeholder: 'np. współpraca, partnerstwo, pytanie', style: 'paragraph', required: true, display: 'block' }],
      },
      // ticket rekrutacji – otwiera się sam po podaniu z kanału „rekrutacja” (nie ma go w menu ticketów), widzi go tylko Zarząd
      {
        id: 'rekrutacja', label: 'Rekrutacja', emoji: 'users', channelEmoji: '💼', slug: 'rekrutacja',
        kategoria: 'Tickety Rekrutacja', kategoriaEmoji: '💼', recruit: true, hidden: true, roles: ['admin'], banner: 'rekrutacja', questions: [],
      },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @realizator Produkt [Kwota] [Metoda Płatności]', // wzór LC (bot rozpoznaje @nick i oznaczenie, metoda opcjonalna)
    example: '+rep @WinterCode Bot Shop [30 zł] [BLIK]',
    staffCanChat: true, // ekipa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── NASZA KADRA ─────────────
  team: {
    roles: [
      { key: 'owner', emoji: 'crown' }, // klucze rang z setup.roles – kolejność w panelu
      { key: 'admin', emoji: 'shield' },
      { key: 'staff', emoji: 'bot' },
      { key: 'support', emoji: 'support' },
      { key: 'grafik', emoji: 'pencil' },
    ],
  },

  // ───────────── PANEL KLIENTA ─────────────
  client: {
    historyPerPage: 3, // ile zamówień na stronę w „Historia Zamówień”
    top: 10, // ile osób w topce
    transferHours: 24, // ile godzin ważny jest klucz do przeniesienia danych
  },

  // ───────────── KONKURSY ─────────────
  // Ekipa tworzy je na kanale „dodaj konkurs”, karta leci na #konkursy, bot sam losuje o czasie (też po restarcie).
  giveaways: {
    ping: 'everyone', // kogo pingnąć przy nowym konkursie: 'everyone', klucz rangi (np. 'member') albo '' = bez pingu
    pingDelete: 3, // po ilu sekundach ping znika (0 = zostaje)
    maxWinners: 20,
    maxDays: 60, // najdłuższy konkurs
    dmWinners: true, // zwycięzcy dostają PV z przyciskiem do ticketów
    refreshDelay: 2, // karta odświeża licznik uczestników co tyle sekund (Discord nie lubi spamu edycji)
  },

  // ───────────── PROMOCJE ─────────────
  // Rabat % na wszystko / kategorię / paczkę. Ceny w cenniku i otwartych ticketach przeliczają się same,
  // ogłoszenie leci na #promocje i po końcu zmienia się na „zakończona”. Tworzy je tylko Właściciel i Zarząd.
  promos: {
    ping: 'everyone',
    pingDelete: 3,
    maxPercent: 90,
    maxDays: 60,
    roles: ['owner', 'admin'], // kto może dodawać i kończyć promocje
  },

  // ───────────── KODY RABATOWE ─────────────
  // Właściciel / Zarząd dodaje kody na kanale „kody rabatowe”, klient wpisuje kod w tickecie (przycisk przy płatności).
  // Kod powitalny włączysz w tym samym panelu – to tylko wartości startowe.
  codes: {
    roles: ['owner', 'admin'], // kto dodaje kody i zmienia „Ustawienia Bota”
    maxPercent: 90,
    welcome: { enabled: false, proc: 10, godz: 48 }, // kod na PV po weryfikacji: rabat %, ważny tyle godzin
  },

  // ───────────── NAGRODY ZA BOOSTY (zmienisz w panelu „Ustawienia Bota”) ─────────────
  boosts: {
    enabled: true, // podziękowanie na kanale boostów
    rola: '', // ID rangi za boosta ('' = bez rangi)
    proc: 10, // kod rabatowy na PV (% – 0 = bez kodu)
    dni: 30, // ile dni ważny kod
    zabierz: true, // koniec boosta = ranga znika
    newMinutes: 15, // boost starszy niż tyle minut (np. po restarcie bota) = bez nagrody i podziękowania
  },

  // ───────────── ZARABIAJ NA STATUSIE (zmienisz w panelu „Ustawienia Bota”) ─────────────
  // Ktoś ma link serwera w statusie Discorda → co minutę dostaje punkty i rangę Promotor, punkty wymienia na kody rabatowe.
  // Wymaga Presence Intent (Developer Portal → Bot → Privileged Gateway Intents) – bez niego reszta bota działa normalnie.
  earn: {
    enabled: true,
    tekst: '', // co ma być w statusie ('' = link serwera: vanity albo stałe zaproszenie, które bot zrobi sam)
    perHour: 10, // punkty za godzinę z linkiem w statusie
    rola: 'promoter', // ranga, gdy link jest w statusie ('' = bez rangi)
    dni: 14, // ile dni ważny kod z wymiany
    rewards: [{ pkt: 100, proc: 5 }, { pkt: 250, proc: 10 }, { pkt: 500, proc: 15 }], // ile punktów = jaki rabat %
    top: 10,
  },

  // ───────────── ROZLICZENIA DEVELOPERÓW ─────────────
  // „Oznacz Jako Zrealizowane” → osoba, która przejęła ticket, dostaje swoją działkę (% kwoty) na saldo.
  // Developer prosi o wypłatę w panelu, Właściciel / Zarząd ją oznacza – wszystko na kanale „rozliczenia”.
  devPay: {
    enabled: true,
    proc: 70, // domyślna działka developera w % (każdemu ustawisz inną w Panelu Zarządu)
    min: 20, // minimalna wypłata (PLN)
    roles: ['owner', 'admin'], // kto wypłaca i poprawia salda
    workers: ['grafik'], // rangi spoza ekipy, które też mają zarobki (ekipa ma je zawsze)
    dm: true, // PV do developera: nowe zlecenie na saldzie, wypłata poszła / odrzucona
    top: 10,
  },

  // ───────────── REGULAMIN (każda zasada = 1 linia z własną emotką) ─────────────
  rules: [
    { emoji: 'heart', text: '**Szanuj** innych - zero __obrażania__, hejtu i spamu.' },
    { emoji: 'minus', text: '**Bez reklam** innych serwerów i sklepów - także na __PV__.' },
    { emoji: 'ticket', text: '**Zamówienia** i pytania o nie załatwiasz przez __ticket__.' },
    { emoji: 'card', text: '**Płacisz** przed realizacją, chyba że __Developer__ ustali inaczej.' },
    { emoji: 'lock', text: '**Pliki** i kody botów są __tylko dla Ciebie__ - bez odsprzedaży.' },
    { emoji: 'time', text: '**Czas realizacji** z cennika jest orientacyjny - __damy znać__, jak coś się przesunie.' },
    { emoji: 'warn', text: '**Złamanie** zasad = __ostrzeżenie__, wyciszenie albo ban.' },
  ],

  // ───────────── PROPOZYCJE (panel z przyciskiem na dole kanału, głosy Za / Przeciw, decyzja ekipy) ─────────────
  ideas: {
    onlyClients: true, // propozycje dodają tylko Klienci (i ekipa) • false = każdy zweryfikowany
    cooldownMin: 30, // co ile minut ta sama osoba może dodać kolejną
    dmAuthor: true, // PV do autora, gdy ekipa przyjmie albo odrzuci propozycję
    stickyDelay: 3, // panel wraca na dół kanału po tylu sekundach
  },

  // ───────────── ZAPROSZENIA (kto kogo zaprosił, topka, własny link) ─────────────
  invites: {
    fakeDays: 7, // konto młodsze niż tyle dni = fałszywe zaproszenie (nie liczy się)
    showUnknown: false, // wiadomość też wtedy, gdy nie wiadomo, kto zaprosił (np. pullki z innego bota)
    top: 10, // ile osób w topce
    rewards: [], // nagrody: [{ ile: 5, rola: 'ID rangi' }] – ranga za tyle prawdziwych zaproszeń (nadaje się sama)
    stickyDelay: 3,
  },

  // ───────────── PORTFOLIO ─────────────
  portfolio: {
    maxImageMB: 8, // max wielkość zdjęcia realizacji
  },

  // ───────────── WYSYŁKA NA PV (pliki botów / zamówienia) ─────────────
  shipping: {
    maxMB: 10, // limit plików na 1 wysyłkę (Discord dla botów: 10 MB) – większe daj linkiem
  },

  // ───────────── REKRUTACJA ─────────────
  // Panel na kanale „rekrutacja” → wybór stanowiska → podanie w okienku → prywatny ticket z Zarządem + karta na „podania”.
  // Przyjmij = ranga stanowiska (role = klucz rangi z setup.roles) + PV. Stanowiska otwierasz i zamykasz w „Ustawienia Bota”.
  recruitment: {
    cooldownDays: 7, // co ile dni można złożyć kolejne podanie
    positions: [
      {
        id: 'dev', name: 'Developer', emoji: 'bot', role: 'staff', open: true,
        questions: [
          { id: 'wiek', label: 'Ile masz lat?', max: 3, placeholder: 'np. 17' },
          { id: 'tech', label: 'W czym piszesz?', max: 200, placeholder: 'np. discord.js, Python, HTML/CSS, Next.js' },
          { id: 'portfolio', label: 'Portfolio / GitHub', max: 200, placeholder: 'link do Twoich projektów' },
          { id: 'czas', label: 'Ile czasu dziennie masz?', max: 50, placeholder: 'np. 2-3 h' },
          { id: 'dlaczego', label: 'Dlaczego Ty?', style: 'paragraph', max: 500, placeholder: 'Czym nas przekonasz?' },
        ],
      },
      {
        id: 'pomocnik', name: 'Pomocnik', emoji: 'support', role: 'support', open: true, // dostaje rangę Support (tickety Pomoc i Inne)
        questions: [
          { id: 'wiek', label: 'Ile masz lat?', max: 3, placeholder: 'np. 16' },
          { id: 'doswiadczenie', label: 'Gdzie już pomagałeś?', style: 'paragraph', max: 500, placeholder: 'Serwery, stanowiska, jak długo...' },
          { id: 'sytuacja', label: 'Klient się denerwuje - co robisz?', style: 'paragraph', max: 400, placeholder: 'Opisz krok po kroku' },
          { id: 'czas', label: 'Ile czasu dziennie masz?', max: 50, placeholder: 'np. 2-3 h' },
          { id: 'dlaczego', label: 'Dlaczego Ty?', style: 'paragraph', max: 500, placeholder: 'Czym nas przekonasz?' },
        ],
      },
      {
        id: 'grafik', name: 'Grafik', emoji: 'pencil', role: 'grafik', open: true,
        questions: [
          { id: 'wiek', label: 'Ile masz lat?', max: 3, placeholder: 'np. 18' },
          { id: 'programy', label: 'W czym robisz grafiki?', max: 200, placeholder: 'np. Photoshop, Figma, Blender' },
          { id: 'portfolio', label: 'Portfolio (link do prac)', max: 200, placeholder: 'np. behance.net/...' },
          { id: 'czas', label: 'Ile czasu dziennie masz?', max: 50, placeholder: 'np. 2-3 h' },
          { id: 'dlaczego', label: 'Dlaczego Ty?', style: 'paragraph', max: 500, placeholder: 'Czym nas przekonasz?' },
        ],
      },
    ],
    channelAccepted: '✅ヽprzyjęty·{klient}', // nazwa ticketu po decyzji
    channelRejected: '❌ヽodrzucony·{klient}',
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    // ZASADA: panel = 1 zdanie pod daną funkcję + szare wezwanie. Zero zwykłych emotek w tekście (ikonki dają własne emotki).
    welcome: {
      title: 'Powitalnia',
      footer: 'Powitalnia',
      p1: '**Hej** {user}! Witaj na {marka} - jesteś naszym {numer} __członkiem__!',
      cta: '**Zweryfikuj się** __**poniżej**__, a odblokujesz **cennik** i __tickety__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    verify: {
      title: 'Weryfikacja',
      footer: 'Weryfikacja',
      p1: '**Hej!** Naciśnij przycisk __**poniżej**__, żeby się __zweryfikować__ - dzięki temu **odblokujesz** cennik, tickety i **__opinie__**!',
      cta: '**pssst!** Nikomu Cię __nie sprzedamy__ i **__nigdzie nie dodamy__** - to tylko ochrona przed botami.',
      button: 'Kliknij, aby się zweryfikować!',
      ok: '**Gotowe!** Masz dostęp do __całego serwera__ - zajrzyj na {cennik}.',
      already: 'Jesteś już **zweryfikowany** - śmigaj po __serwerze__!',
      // tylko gdy verify.captcha = true
      captcha: '**Przepisz** kod z obrazka __**poniżej**__ - wielkość liter nie ma znaczenia.',
      wrong: '**Zły kod** - spróbuj __jeszcze raz__, zostało Ci {proby}.',
      locked: 'Za dużo prób - **spróbujesz znowu** {czas}.',
      young: 'Twoje konto jest **za młode** - musi mieć co najmniej __{dni} dni__.',
      expired: 'Kod **wygasł** - trzymaj __nowy__.',
      noRole: 'Weryfikacja **jeszcze nie działa** - administracja musi odpalić __/setup__.',
    },
    pricing: {
      title: 'Cennik',
      footer: 'Cennik',
      p1: '**Szukasz bota**, __strony__ albo **grafik** pod serwer? U nas **ogarniesz** wszystko w jednym miejscu!',
      cta: '**Wybierz** kategorię __**poniżej**__ - zobaczysz paczki, **ceny** i __funkcje__.',
      customPrice: 'wycena indywidualna',
      once: 'jednorazowo',
      buyBot: 'Kliknij, aby zakupić tego bota!',
      buySite: 'Kliknij, aby zamówić tę stronę!',
      buyCustom: 'Kliknij, aby zamówić wycenę!',
      more: 'Nie wszystko jest tu wypisane - masz pytanie? **Otwórz ticket**, odpowiemy __na luzie__.',
      prepareInfo: 'Listę rzeczy do przygotowania **dostaniesz na tickecie** po zakupie.',
      prepareTitle: 'Co Przygotować',
      prepareP1: '**Zbierz** to przed zamówieniem, a wszystko __pójdzie szybciej__.',
      prepareCta: '**Kliknij** __**poniżej**__ i zamów - resztę **ogarniemy** na tickecie.',
      noPortfolio: 'Portfolio tej paczki **wrzucimy wkrótce** - zapytaj o przykłady na __tickecie__.',
    },
    tickets: {
      title: 'Tickety',
      footer: 'Tickety',
      p1: '**Chcesz zamówić bota**, __stronę__ albo **grafikę**? A może **potrzebujesz pomocy** od __ekipy__?',
      cta: '**Skorzystaj** z menu __**poniżej**__, a my **zajmiemy się resztą**!',
      summaryTitle: 'Ticket',
      opened: '**Gotowe!** Twój ticket czeka ➜ {kanal}',
      alreadyOpen: 'Masz już **otwarty ticket** ➜ {kanal}',
      cooldown: '**Wolniej** - kolejny ticket otworzysz {czas}.',
      devTitle: 'Developer',
      dev: '**Kliknij** __**poniżej**__, aby **powiadomić** Developera o Twoim __tickecie__.',
      devButton: 'Powiadom Developera',
      devCalled: '{user} **woła** {kto} na __ticket__.',
      devLast: 'Ostatnio wołany {czas}',
      devCooldown: 'Developera **zawołasz znowu** {czas}.',
      claimed: '{staff} **przejął** Twój ticket i __zajmie się__ Tobą - oto __statystyki__:',
      unclaimed: '{staff} **oddał** ticket - zaraz przejmie go __ktoś inny__.',
      claimedOther: 'Ticket **przejął już** {staff} - tylko on albo admin może go __oddać__.',
      settingsP1: 'Ticket {id} ma status {status} - **wybierz**, co z nim zrobić, __**poniżej**__.',
      summonTitle: 'Wezwanie',
      summon: '{user}, **czekamy** na Twoją __odpowiedź__ w tickecie!',
      summonCta: 'Nie odpiszesz do {czas} - ticket **zamknie się sam**.',
      summonCtaNoClose: '**Odpisz** __tutaj__ albo kliknij przycisk **poniżej**.',
      summonButton: 'Już jestem!',
      summonDm: '**Zostałeś wezwany** do swojego __ticketa__ na {serwer}!',
      summonBack: '{staff} - **klient wrócił** na __ticket__!',
      summonAnswered: '**Klient odpisał** {czas}.',
      idle: '{user}, **jesteś tam?** Bez odpowiedzi ticket __zamknie się sam__ {czas}.',
      idleDm: '**Czekamy** na Twoją odpowiedź ➜ {kanal} - bez niej ticket __zamknie się__ {czas}.',
      closing: '**Zamykamy** ticket {czas} - dzięki, że __wpadłeś__!',
      payPick: '**Wybierz** metodę - karta z __danymi__ poleci na kanał.',
      paySent: 'Karta płatności {metoda} **wysłana** na kanał.',
      paymentWait: '**Kwotę** poda Developer po __wycenie__ - wtedy zapłacisz.',
      paid: '**Płatność zaksięgowana** - lecimy z __robotą__!',
      paidDone: 'Zamówienie **opłacone** i __zrealizowane__ - dzięki!',
      unpaid: '{staff} **cofnął** oznaczenie płatności.',
      priceSet: '{staff} **ustawił** kwotę do zapłaty: {kwota}',
      lcTitle: 'Wystaw Legit Checka',
      lcButton: 'Kliknij, aby wystawić legit checka!',
      doneThanks: '**Dziękujemy** {user} za __zaufanie__ i zamówienie {paczka}!',
      doneAsk: 'Wystaw **legit checka** na {legit} - wzór __poniżej__, wystarczy **skopiować**.',
      doneCta: 'Ticket **zamknie się sam** po wystawieniu __legit checka__.',
      doneTitle: 'Zamówienie Zrealizowane',
      doneDm: 'Twoje zamówienie {id} ({paczka}) zostało **zrealizowane**!',
      closedDm: '**Hejka!** Twój ticket został __zamknięty__ - dzięki za **zaufanie** do {serwer}!',
      rateAsk: '**Oceń** naszą __obsługę__ - jedno kliknięcie!',
      rated: '**Dzięki** za __ocenę__ {ocena} - to dla nas **serio dużo** znaczy.',
      lcClose: '**Legit check** wystawiony - ticket zamknie się __sam__ {czas}.',
      rateAgain: 'Ten ticket **już oceniłeś** - dzięki!',
      onlyClient: 'Ten przycisk jest **tylko dla klienta**.',
      summonDone: 'Wezwanie jest **już odhaczone**.',
      summoned: 'Wezwałem klienta {gdzie}.',
      closingNow: '**Zamykam** ticket.',
      alreadyDone: 'To zamówienie jest **już zrealizowane**.',
      priceOk: '**Ustawione** - do zapłaty {kwota}.',
      doneOk: '**Zrealizowane** - klient dostał __prośbę o legit check__ {gdzie}.',
      extraTitle: 'Dopisz Funkcje',
      extraP1: '**Zapomniałeś** czegoś w __formularzu__? Dopisz to tutaj - **Developer** zobaczy od razu.',
      extraCta: '**Kliknij** __**poniżej**__ - możesz dopisywać **kilka razy**.',
      extraButton: 'Dopisz Funkcje',
      extraNone: 'jeszcze nic',
      extraModal: 'Dopisz Funkcje',
      extraLabel: 'Co chcesz dopisać?',
      extraPlaceholder: 'np. system weryfikacji, logi wiadomości, ciemny motyw strony...',
      extraAdded: '{user} **dopisał** do zamówienia:',
      extraOk: '**Dopisane!** Developer już to __widzi__.',
      extraDone: 'Zamówienie jest **już zrealizowane** - napisz po prostu na __czacie__.',
      extraLimit: 'Masz już **{max} dopisków** - resztę napisz na __czacie__.',
      extraShort: 'Napisz **chociaż kilka słów** - co dokładnie dopisać?',
      extraDm: '**Klient dopisał funkcję** w tickecie {kanal} - zerknij!',
    },
    reviews: {
      title: 'Opinie',
      footer: 'Opinie',
      cardTitle: 'Opinia',
      p1: '**Wystawiając** nam __opinię__ dajesz **innym** znać, co Cię u nas **__zadowoliło__**!',
      cta: '**Kliknij** przycisk __**poniżej**__, aby **wystawić** opinię.',
      button: 'Kliknij, aby wystawić opinię!',
      thanks: '**Dzięki** za __opinię__ - to dla nas **dużo** znaczy!',
      cooldown: 'Kolejną **opinię** wystawisz {czas}.',
      onlyClients: 'Opinie wystawiają **tylko klienci** - __zamów__ coś i wracaj!',
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      template: 'Wzór:',
      example: 'Przykład:',
      wrong: 'Coś się **nie zgadza** we wzorze - zerknij na __przykład__ i spróbuj jeszcze raz.',
      self: 'Nie wystawisz **legit checka** __samemu sobie__.',
      record: '**Nowy rekord!** Dzisiaj wpadło {liczba} legit checków.',
    },
    team: {
      title: 'Nasza Kadra',
      p1: '**Poznaj** ekipę {marka} - wybierz osobę __**poniżej**__ i zobacz jej __statystyki__.',
      empty: '**Skład** pojawi się tu sam, jak nadasz rangi __ekipie__.',
      placeholder: 'Kliknij, aby wybrać osobę z ekipy',
      profileTitle: 'Profil',
      profileP1: 'Tak wygląda **robota** {user} w {marka}.',
      noMember: 'Tej osoby **nie ma już** w __ekipie__.',
      noRatings: 'brak ocen',
    },
    client: {
      title: 'Panel Klienta',
      p1: '**Sprawdź** swoje __zamówienia__ i wydatki - wybierz __**poniżej**__, co chcesz zobaczyć.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zobaczyć',
      opt: { stats: 'Moje Statystyki', history: 'Historia Zamówień', top: 'Topka Klientów', transfer: 'Przenieś Dane' },
      statsTitle: 'Moje Statystyki',
      statsP1: 'Tak wyglądają Twoje **zakupy** w {marka}.',
      noOrders: 'Nie masz jeszcze **zamówień** - zajrzyj do {kanal} i __lecimy__!',
      historyTitle: 'Historia Zamówień',
      historyP1: 'Twoje **zamówienia** - od __najnowszego__.',
      otherOrder: 'Zamówienie',
      topTitle: 'Topka Klientów',
      topP1: '**Najlepsi** klienci {marka} - dzięki, że __jesteście__!',
      topEmpty: '**Topka** jest jeszcze pusta - __bądź pierwszy__!',
      topJoin: '**Zamów** coś i __wskakuj__ do topki.',
      transferTitle: 'Przenieś Dane',
      transferP1: '**Zmieniasz** konto? Wygeneruj __klucz__ i użyj go na nowym - zamówienia **przejdą same**.',
      transferCta: '**Kliknij** __**poniżej**__, co chcesz zrobić.',
      keyWarn: '**Klucz** widzisz tylko teraz - __nikomu__ go nie dawaj.',
      noKey: 'brak',
      keyGen: 'Wygeneruj Klucz',
      keyNew: 'Nowy Klucz',
      keyUse: 'Użyj Klucza',
      keyDel: 'Usuń Klucz',
      modalTitle: 'Przenieś Dane',
      modalLabel: 'Klucz ze starego konta',
      keyBad: 'Ten **klucz** nie działa albo __wygasł__ - wygeneruj nowy na starym koncie.',
      keySame: 'To klucz z **tego** konta - użyj go na __nowym__.',
      nothingToMove: 'Nie masz jeszcze **zamówień** - nie ma czego __przenosić__.',
      moved: '**Przeniesione!** {ile} są już na __tym__ koncie.',
    },
    rules: {
      title: 'Regulamin',
      p1: '**Przeczytaj** zasady __poniżej__ - wejście na serwer to ich **akceptacja**.',
      cta: '**Masz pytanie** do zasad? Otwórz __ticket__ w kategorii Pomoc.',
    },
    giveaways: {
      title: 'Konkurs',
      p1: '**Wbijaj** do konkursu jednym __kliknięciem__ - do wygrania {nagroda}!',
      endedP1: 'Konkurs **zakończony** - gratulacje dla __zwycięzców__!',
      endedEmpty: 'Nikt się **nie zapisał** - następnym razem __wbijajcie__!',
      join: 'Dołącz',
      closed: 'Zakończony',
      req: { all: 'Wszyscy', client: 'Tylko Klienci' },
      joined: '**Jesteś w grze!** Trzymamy kciuki.',
      left: '**Wypisałeś się** z konkursu. Zmienisz zdanie? Kliknij __jeszcze raz__!',
      noReq: 'Sorki, ten konkurs jest **tylko dla __Klientów__** - zamów coś i wbijaj na kolejny!',
      over: 'Ten konkurs już się **zakończył** - wypatruj __kolejnego__!',
      winners: '**Mamy zwycięzców!** Gratulacje dla {kto} - __odbierzcie nagrodę__ na tickecie!',
      reroll: '**Nowe losowanie!** Gratulacje dla {kto} - __odbierzcie nagrodę__ na tickecie!',
      noOne: 'Nikt się **nie zapisał** do {nagroda} - następnym razem __wbijajcie__!',
      dm: 'Wygrałeś {nagroda} w konkursie na {marka} - __odbierz nagrodę__ na tickecie!',
      claim: 'Odbierz Nagrodę',
      adminTitle: 'Dodaj Konkurs',
      adminP1: '**Twórz** konkursy - lecą na {kanal}, a bot sam __losuje__ zwycięzców o czasie.',
      adminCta: '**Wybierz** __**poniżej**__, co chcesz zrobić.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zrobić',
      opt: { add: 'Nowy Konkurs', cyc: 'Konkurs Cykliczny', end: 'Zakończ Teraz', reroll: 'Losuj Ponownie', del: 'Usuń Konkurs', cycStop: 'Zatrzymaj Cykliczny' },
      cycModal: 'Konkurs Cykliczny',
      cycCreated: '**Cykliczny konkurs ustawiony!** {nagroda} co {co} - pierwszy już __wystartował__.',
      cycBadEvery: 'Co ile wpisz jak __7d__ - dłużej niż trwa konkurs (max {max} dni).',
      pickCyc: '**Wybierz** cykliczny konkurs, który __zatrzymujesz__.',
      noCyc: 'Nie ma **cyklicznych** konkursów - ustaw je w __Konkurs Cykliczny__.',
      cycStopped: '{nagroda} **już się nie powtórzy** - trwający konkurs leci do końca.',
      pickPlaceholder: 'Kliknij, aby wybrać konkurs',
      pickEnd: '**Wybierz** konkurs, który __kończysz__ teraz.',
      pickReroll: '**Wybierz** konkurs do __ponownego__ losowania.',
      pickDel: '**Wybierz** konkurs, który __usuwasz__.',
      none: 'Nie ma **aktywnych** konkursów - zacznij od __Nowy Konkurs__.',
      noneEnded: 'Nie ma jeszcze **zakończonych** konkursów z uczestnikami.',
      noneAll: 'Nie ma **żadnych** konkursów - zacznij od __Nowy Konkurs__.',
      modalTitle: 'Nowy Konkurs',
      badTime: 'Ups, czas wpisz jak __1d__, __12h__ albo __30m__ (max {max} dni).',
      badWinners: 'Zwycięzców może być od __1__ do __{max}__.',
      noChannel: 'Nie widzę kanału **konkursy** - odpal __/setup__ i spróbuj jeszcze raz.',
      created: '**Konkurs wystartował!** {nagroda} wisi już na {kanal}.',
      endedOk: '{nagroda} **zakończony** - zwycięzcy wylosowani.',
      rerollOk: '**Nowe losowanie** {nagroda} gotowe!',
      rerollNone: 'W {nagroda} nie ma już **nikogo** do wylosowania.',
      deleted: '{nagroda} **usunięty**.',
    },
    promos: {
      title: 'Promocja',
      p1: '**Promka wjechała!** {nazwa} - zgarnij __taniej__, zanim się skończy.',
      endedP1: '{nazwa} się **zakończyła** - dzięki, że __byliście__!',
      all: 'Wszystko',
      seePricing: 'Zobacz Cennik',
      openTicket: 'Stwórz Ticket',
      pricingLine: '**{nazwa}** - {proc} na __{cel}__, kończy się {koniec}!',
      adminTitle: 'Dodaj Promocję',
      adminP1: '**Ustaw** rabat - ceny w __cenniku__ i ticketach przeliczą się same, a ogłoszenie poleci na {kanal}.',
      adminCta: '**Wybierz** __**poniżej**__, co chcesz zrobić.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zrobić',
      opt: { add: 'Nowa Promocja', cyc: 'Promocja Cykliczna', end: 'Zakończ Promocję', cycStop: 'Zatrzymaj Cykliczną' },
      cycModal: 'Promocja Cykliczna',
      cycCreated: '**Cykliczna promka ustawiona!** {nazwa} {proc} co {co} - pierwsza już __ruszyła__.',
      cycBadEvery: 'Co ile wpisz jak __7d__ - dłużej niż trwa promka (max {max} dni).',
      pickCyc: '**Wybierz** cykliczną promkę, którą __zatrzymujesz__.',
      noCyc: 'Nie ma **cyklicznych** promocji - ustaw je w __Promocja Cykliczna__.',
      cycStopped: '{nazwa} **już się nie powtórzy** - trwająca promka leci do końca.',
      pickPlaceholder: 'Kliknij, aby wybrać promocję',
      pickEnd: '**Wybierz** promocję, którą __kończysz__ (zaplanowana = odwołana).',
      none: 'Nie ma **aktywnych** ani __zaplanowanych__ promocji.',
      modalTitle: 'Nowa Promocja',
      badPercent: 'Rabat wpisz jako __liczbę__ od 1 do {max}.',
      badTime: 'Ups, czas wpisz jak __3d__, __12h__ albo __30m__ (max {max} dni).',
      badStart: 'Start wpisz jak __2h__ albo __1d__ - puste pole = od razu.',
      noPerm: 'Promocje ustawia **tylko __Właściciel i Zarząd__**.',
      created: '**Promocja ruszyła!** {nazwa} {proc} - ceny w {kanal} już przeliczone.',
      planned: '**Zaplanowane!** {nazwa} ruszy {kiedy}.',
      endedOk: '{nazwa} **zakończona** - ceny wróciły do normy.',
      cancelled: '{nazwa} **odwołana** - nie ruszy.',
    },
    recruitment: {
      title: 'Rekrutacja',
      p1: '**Chcesz tworzyć** z nami __boty__, **pomagać** klientom albo robić __grafiki__? Dołącz do ekipy {marka}!',
      looking: 'Szukamy',
      none: 'teraz nikogo',
      cta: '**Wybierz** stanowisko __**poniżej**__ - **Zarząd** odpisze na __tickecie__.',
      placeholder: 'Kliknij, aby wybrać stanowisko',
      modalTitle: 'Podanie: {stanowisko}',
      summaryTitle: 'Podanie',
      intro: '**Dzięki** za __podanie__ - **Zarząd** przejrzy je i odpisze __tutaj__!',
      opened: '**Podanie wysłane!** Pogadamy tutaj ➜ {kanal}',
      cardTitle: 'Nowe Podanie',
      status: { pending: 'Czeka na decyzję', accepted: 'Przyjęty', rejected: 'Odrzucony' },
      accept: 'Przyjmij Do Zespołu',
      reject: 'Odrzuć Podanie',
      openTicket: 'Przejdź do ticketa',
      reasonLabel: 'Powód (dostanie go kandydat)',
      reasonPlaceholder: 'np. Za mało doświadczenia - wróć za miesiąc!',
      closed: 'Rekrutacja na to **stanowisko** jest teraz __zamknięta__.',
      pending: 'Masz już **podanie w trakcie** - poczekaj na __decyzję__.',
      cooldown: 'Kolejne **podanie** złożysz {czas}.',
      noPerm: 'Decyzje podejmuje **tylko __Zarząd__**.',
      decided: 'To podanie ma **już decyzję**.',
      gone: 'Tego **podania** już __nie ma__.',
      acceptedTicket: '{user} **witaj w ekipie!** Ranga {stanowisko} jest już __Twoja__ - tu dogadamy szczegóły.',
      rejectedTicket: '{user} tym razem **się nie udało** - spróbuj ponownie __za jakiś czas__.',
      acceptedOk: '**Przyjęty!** {gdzie}',
      rejectedOk: '**Odrzucone.** {gdzie}',
      noRole: 'Rangi **nie nadałem** - odpal __/setup__.',
      dmTitle: 'Rekrutacja',
      dmAccepted: '**Gratulacje!** Przyjęliśmy Cię na stanowisko {stanowisko} w {marka}!',
      dmRejected: 'Tym razem **się nie udało** na stanowisko {stanowisko} - spróbuj ponownie __za jakiś czas__.',
    },
    ideas: {
      title: 'Propozycje',
      p1: '**Masz pomysł**, co dodać na serwer albo do __oferty__? Wrzuć go - **ekipa** czyta każdą propozycję.',
      cta: '**Kliknij** __**poniżej**__ i opisz swój pomysł.',
      ctaClients: '**Kliknij** __**poniżej**__ - propozycje dodają **klienci**.',
      button: 'Dodaj Propozycję',
      cardTitle: 'Propozycja',
      modalTitle: 'Nowa Propozycja',
      up: 'Za',
      down: 'Przeciw',
      manage: 'Zarządzaj',
      status: { open: 'Czeka na decyzję', accepted: 'Przyjęta', rejected: 'Odrzucona' },
      sent: '**Dzięki!** Twoja propozycja wisi na {kanal} - niech __inni__ zagłosują.',
      cooldown: 'Kolejną **propozycję** dodasz {czas}.',
      onlyClients: 'Propozycje dodają **tylko klienci** - __zamów__ coś i wracaj!',
      noPerm: 'Decyzje podejmuje **tylko __ekipa__**.',
      gone: 'Tej **propozycji** już __nie ma__.',
      closed: 'Głosowanie jest już **zamknięte**.',
      decided: 'Gotowe - propozycja **#{n}** ma status {status}.',
      deleted: 'Propozycja **#{n}** __usunięta__.',
      dmTitle: 'Twoja Propozycja',
      dmP1: 'Ekipa {marka} sprawdziła Twoją __propozycję__!',
      see: 'Zobacz Propozycję',
      decisionLabel: 'Decyzja',
      commentLabel: 'Komentarz (opcjonalnie)',
      opt: { accepted: 'Przyjmij', rejected: 'Odrzuć', open: 'Wróć Do Głosowania', del: 'Usuń Propozycję' },
    },
    invites: {
      title: 'Zaproszenia',
      p1: '**Zapraszaj** znajomych na {marka} - każda __osoba__, która zostanie, liczy się do Twoich zaproszeń.',
      cta: '**Wybierz** __**poniżej**__, co chcesz zobaczyć.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zobaczyć',
      opt: { me: 'Moje Zaproszenia', link: 'Mój Link', top: 'Topka Zaproszeń' },
      joined: '{user} **wbił** na serwer!',
      fake: 'Konto ma mniej niż {dni} dni - __nie liczy się__ do zaproszeń.',
      unknown: 'nie wiadomo',
      vanity: 'link serwera',
      meTitle: 'Moje Zaproszenia',
      meP1: 'Tak wyglądają **zaproszenia** {user}.',
      linkTitle: 'Mój Link',
      linkP1: '**Wyślij** ten link znajomym - każde __wejście__ przez niego liczy się do Twoich zaproszeń.',
      noLink: 'Nie udało się **zrobić linku** - spróbuj __za chwilę__.',
      topTitle: 'Topka Zaproszeń',
      topP1: '**Najlepsi** zapraszający na {marka}.',
      topEmpty: 'Nikt jeszcze **nikogo** nie zaprosił - bądź __pierwszy__!',
      topJoin: '**Zaproś** kogoś i wskakuj do __topki__.',
      reward: '{user} **zgarnął** rangę {rola} za `{ile}` zaproszeń!',
      lastTitle: '**Ostatnio Zaprosiłeś:**',
      st: { ok: 'jest', left: 'wyszedł', fake: 'fałszywe' },
    },
    codes: {
      title: 'Kod Rabatowy',
      adminTitle: 'Kody Rabatowe',
      adminP1: '**Dodawaj** kody - klient wpisuje je w __tickecie__, a cena przelicza się sama.',
      adminCta: '**Wybierz** __**poniżej**__, co chcesz zrobić.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zrobić',
      opt: { add: 'Nowy Kod', list: 'Lista Kodów', welcome: 'Kod Powitalny', del: 'Usuń Kod' },
      modalTitle: 'Nowy Kod Rabatowy',
      welcomeModal: 'Kod Powitalny',
      pickPlaceholder: 'Kliknij, aby wybrać kod',
      pickDel: '**Wybierz** kod, który __usuwasz__.',
      none: 'Nie ma jeszcze **żadnych** kodów - zacznij od __Nowy Kod__.',
      listTitle: 'Lista Kodów',
      listP1: '**Twoje** kody rabatowe - od __najnowszych__.',
      badCode: 'Kod to __3-20 znaków__: litery, cyfry, „-” albo „_”.',
      exists: 'Kod {kod} **już jest** - wymyśl __inny__.',
      badDiscount: 'Rabat wpisz jak __10%__ albo __15 zł__ (max {max}%).',
      badLimit: 'Limit to __liczba__ - puste pole = bez limitu.',
      badTime: 'Ważność wpisz jak __7d__ albo __12h__ - puste pole = bez końca.',
      badHours: 'Ważność wpisz w __godzinach__ (1-720).',
      created: '**Kod gotowy!** {kod} daje {rabat} - klienci wpisują go w __tickecie__.',
      deleted: 'Kod {kod} **usunięty**.',
      welcomeSaved: 'Kod powitalny **{stan}**.',
      noPerm: 'Kody ustawia **tylko __Właściciel i Zarząd__**.',
      button: 'Kod Rabatowy',
      inputLabel: 'Twój kod rabatowy',
      bad: 'Nie ma **takiego kodu** - sprawdź, czy dobrze go __przepisałeś__.',
      expired: 'Ten kod **wygasł** - wypatruj __kolejnych__ promek!',
      notYours: 'Ten kod jest **przypisany** do __kogoś innego__.',
      used: 'Ten kod został **już wykorzystany** - limit się __skończył__.',
      usedByYou: 'Ten kod już **wykorzystałeś** - jeden kod = __jedno__ zamówienie.',
      wrongProduct: 'Ten kod działa **tylko na** __{cel}__.',
      paidAlready: 'Ticket jest już **opłacony** - kodu nie da się __dodać__.',
      onlyOwner: 'Kod wpisuje **tylko __właściciel__** ticketu.',
      applied: '**Kod wbity!** Do zapłaty {kwota} zamiast {stara}.',
      appliedPending: '**Kod zapisany!** Odejmiemy {rabat}, jak __Developer__ ustali cenę.',
      appliedInfo: '{user} **wbił** kod {kod} - {rabat} od ceny.',
      welcomeTitle: 'Kod Na Start',
      welcomeP1: 'Na start masz **{rabat}** na pierwsze zamówienie w {marka} - __nie przegap__!',
      dmCta: '**Wpisz** kod w tickecie - przycisk __**Kod Rabatowy**__ przy płatności.',
      openTicket: 'Stwórz Ticket',
    },
    boosts: {
      title: 'Boosty',
      thanks: '{user} **zboostował** serwer - dzięki, że __wspierasz__ {marka}!',
      dmTitle: 'Dzięki Za Boosta',
      dmP1: 'Za boosta masz **{rabat}** na zamówienie w {marka} - __korzystaj__!',
    },
    earn: {
      title: 'Zarabiaj Na Statusie',
      p1: '**Wpisz** nasz link w __status__ na Discordzie i **zbieraj punkty** - wymienisz je na __kody rabatowe__!',
      cta: '**Wybierz** __**poniżej**__, co chcesz zobaczyć.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zobaczyć',
      opt: { me: 'Moje Punkty', shop: 'Wymień Punkty', top: 'Topka Promotorów' },
      off: 'Zarabianie na statusie jest teraz **wyłączone**.',
      meTitle: 'Moje Punkty',
      meP1: 'Tak wyglądają **punkty** {user}.',
      on: 'link w statusie',
      offStatus: 'brak linku',
      meCta: '**Wpisz** {fraza} w __status__ - punkty lecą __co minutę__.',
      noIntent: 'Bot **nie widzi** statusów - Właściciel musi włączyć __Presence Intent__.',
      shopTitle: 'Wymień Punkty',
      shopP1: '**Wybierz** nagrodę - kod rabatowy poleci Ci __na PV__.',
      shopPh: 'Kliknij, aby wybrać nagrodę',
      noRewards: 'Nie ma jeszcze **żadnych** nagród - zajrzyj __później__.',
      noPoints: 'Masz **za mało** punktów - brakuje Ci {brak}. Zbieraj __dalej__!',
      bought: '**Gotowe!** Kod {kod} ({rabat}) poleciał Ci __na PV__.',
      boughtNoDm: '**Gotowe!** Twój kod: {kod} ({rabat}) - PV masz zamknięte, więc __zapisz go__.',
      dmTitle: 'Kod Za Status',
      dmP1: 'Za promowanie {marka} masz **{rabat}** na zamówienie - __korzystaj__!',
      topTitle: 'Topka Promotorów',
      topP1: '**Najwięcej godzin** z linkiem {marka} w statusie.',
      topEmpty: 'Nikt jeszcze **nie promuje** - bądź __pierwszy__!',
      topJoin: '**Wpisz** link w status i wskakuj do __topki__.',
    },
    devPay: {
      title: 'Rozliczenia',
      p1: '**Robisz** zlecenia, a bot sam **liczy** Twoją __działkę__ - wypłatę zgłaszasz jednym kliknięciem.',
      cta: '**Wybierz** __**poniżej**__, co chcesz zrobić.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zrobić',
      opt: { me: 'Moje Zarobki', ask: 'Poproś O Wypłatę', hist: 'Historia', top: 'Topka Ekipy', admin: 'Panel Zarządu' },
      off: 'Rozliczenia są teraz **wyłączone**.',
      meTitle: 'Moje Zarobki',
      meP1: 'Tak wyglądają **zarobki** {user}.',
      meCta: 'Do wypłaty od {min} - kliknij __**Poproś O Wypłatę**__.',
      askModal: 'Prośba O Wypłatę',
      tooLow: 'Do wypłaty masz {kwota} - minimum to {min}.',
      tooMuch: 'Możesz wypłacić **max** {kwota}.',
      already: 'Twoja prośba o {kwota} **już czeka** - Zarząd __zaraz ją ogarnie__.',
      asked: '**Prośba wysłana!** {kwota} - dostaniesz info __na PV__, jak wypłata pójdzie.',
      histTitle: 'Historia Rozliczeń',
      histP1: '**Ostatnie** rozliczenia {user}.',
      histEmpty: 'Nie masz jeszcze **żadnych** rozliczeń - pierwsze __zlecenie__ i lecimy!',
      topTitle: 'Topka Ekipy',
      topP1: '**Najwięcej** zarobione w tym __miesiącu__.',
      topEmpty: 'W tym miesiącu **jeszcze nic** - pierwsze zlecenie __czeka__!',
      adminTitle: 'Panel Zarządu',
      adminP1: '**Wypłacaj**, poprawiaj salda i ustawiaj __działki__ ekipy.',
      adminOpt: { req: 'Prośby O Wypłatę', dev: 'Rozlicz Osobę', set: 'Ustawienia Rozliczeń' },
      pickReq: 'Kliknij, aby wybrać prośbę',
      noReq: 'Nie ma **żadnych** próśb o wypłatę - __czysto__!',
      pickDev: 'Kliknij, aby wybrać osobę',
      devP1: 'Rozliczenie {dev}.',
      reqP1: 'Prośba o wypłatę od {dev}.',
      paidOk: '**Wypłacone!** {dev} dostał {kwota}.',
      rejectOk: 'Prośba {dev} **odrzucona**.',
      nothing: '{dev} nie ma **nic** do wypłaty.',
      fixOk: 'Saldo {dev} poprawione o {kwota} - teraz {saldo}.',
      shareOk: 'Działka {dev}: {proc}.',
      noAdmin: 'To **tylko dla __Właściciela i Zarządu__**.',
      dmNewTitle: 'Nowe Zlecenie',
      dmNew: 'Wpadło **{kwota}** za zlecenie {id} - do wypłaty masz {saldo}.',
      dmPaidTitle: 'Wypłata',
      dmPaid: 'Wypłata **{kwota}** poszła - dzięki za __robotę__!',
      dmRejected: 'Prośba o **{kwota}** została __odrzucona__ - pogadaj z Zarządem.',
    },
    settings: {
      title: 'Ustawienia Bota',
      p1: '**Zmieniaj** ustawienia bota bez wchodzenia na __hosting__ - działają od razu.',
      cta: '**Wybierz** __**poniżej**__, co chcesz ustawić.',
      placeholder: 'Kliknij, aby wybrać, co chcesz ustawić',
      opt: { boost: 'Nagrody Za Boosty', invAdd: 'Dodaj Nagrodę Za Zaproszenia', invDel: 'Usuń Nagrodę Za Zaproszenia', bonus: 'Bonus Zaproszeń', invites: 'Zaproszenia', ideas: 'Propozycje', earn: 'Zarabiaj Na Statusie', recruit: 'Rekrutacja' },
      badRewards: 'Nagrody wpisz jak __100=5, 250=10__ (punkty=rabat %).',
      saved: '**Zapisane!** Działa __od razu__.',
      noPerm: 'Ustawienia zmienia **tylko __Właściciel i Zarząd__**.',
      badNumber: 'Ups, w polu __{pole}__ wpisz liczbę.',
      rewardAdded: '**Nagroda dodana!** {rola} za `{ile}` zaproszeń.',
      rewardDeleted: 'Nagroda {rola} **usunięta**.',
      noRewards: 'Nie ma jeszcze **żadnych** nagród za zaproszenia.',
      pickReward: '**Wybierz** nagrodę, którą __usuwasz__.',
      pickPlaceholder: 'Kliknij, aby wybrać nagrodę',
      bonusOk: 'Bonus {user}: {bonus} - zaproszenia razem: {razem}.',
    },
    portfolio: {
      title: 'Portfolio',
      p1: '**Zobacz**, co już __zrobiliśmy__ - {liczba} i każda ma swoją kartę __poniżej__.',
      empty: '**Pierwsze** realizacje wpadną tu __lada chwila__.',
      cta: '**Chcesz** coś podobnego? **Kliknij** __**Zamów Podobny**__ pod kartą.',
      adminTitle: 'Dodaj Portfolio',
      adminP1: '**Dodawaj** realizacje - lecą na {kanal} i do karty paczki w __cenniku__.',
      adminCta: '**Wybierz** __**poniżej**__, co chcesz zrobić.',
      add: 'Dodaj Realizację',
      edit: 'Edytuj Realizację',
      del: 'Usuń Realizację',
      placeholder: 'Kliknij, aby wybrać, co chcesz zrobić',
      pickPlaceholder: 'Kliknij, aby wybrać realizację',
      pickEdit: '**Wybierz** realizację, którą __zmieniasz__.',
      pickDel: '**Wybierz** realizację, którą __usuwasz__.',
      none: 'Portfolio jest **puste** - zacznij od __Dodaj Realizację__.',
      modalAdd: 'Nowa Realizacja',
      modalEdit: 'Edytuj Realizację',
      other: 'Inne',
      view: 'Zobacz',
      order: 'Zamów Podobny',
      added: '**Dodane!** {nazwa} wisi już na {kanal}.',
      edited: '**Zapisane!** Karta {nazwa} podmieniona.',
      deleted: '{nazwa} **usunięte** z portfolio.',
      badLink: 'Link musi zaczynać się od __https://__.',
      badImage: 'Zdjęcie musi być **obrazkiem** (PNG, JPG, GIF, WebP) do {mb}.',
    },
    paydata: {
      title: 'Dane Płatności',
      p1: '**Ustaw** dane do wpłat - bot sam wrzuci je klientowi na __ticket__. Gotowe metody: {ile}.',
      cta: '**Wybierz** __**poniżej**__, co chcesz zrobić.',
      placeholder: 'Kliknij, aby wybrać, co chcesz zrobić',
      pickPlaceholder: 'Kliknij, aby wybrać metodę',
      add: 'Dodaj Dane',
      edit: 'Edytuj Dane',
      del: 'Usuń Dane',
      preview: 'Podgląd',
      modalTitle: 'Dane Płatności',
      none: 'brak danych',
      fallback: 'poda Developer na tickecie',
      pickAdd: '**Wybierz** metodę, do której dodajesz __dane__.',
      pickEdit: '**Wybierz** metodę, której __dane__ zmieniasz.',
      pickDel: '**Wybierz** metodę, której __dane__ usuwasz.',
      pickPreview: '**Wybierz** metodę - pokażę, jak wygląda na __tickecie__.',
      allSet: 'Każda metoda **ma już dane** - użyj __Edytuj Dane__.',
      noneSet: 'Nie ma jeszcze **żadnych danych** - zacznij od __Dodaj Dane__.',
      saved: '**Zapisane!** Dane {metoda} pójdą na każdy nowy __ticket__.',
      savedLive: '**Zapisane!** Dane {metoda} podmienione też w {ile}.',
      deleted: 'Dane {metoda} **usunięte**.',
      badGeneric: 'Coś się **nie zgadza** - sprawdź __dane__ i spróbuj jeszcze raz.',
      bad: {
        blik: 'Numer BLIK to **9 cyfr**, np. `123 456 789`.',
        nrb: 'Numer konta jest **za krótki** - wklej __cały__ numer.',
        email: 'Wpisz **e-mail** PayPal, np. `kamil@gmail.com`.',
        ltc: 'To nie wygląda na **adres LTC** - zaczyna się od `L`, `M` albo `ltc1`.',
      },
    },
    shipping: {
      title: 'Wysyłka',
      p1: '**Wyślij** klientowi __pliki bota__ albo **link** prosto na PV.',
      cta: '**Kliknij** __**poniżej**__, wybierz klienta i wrzuć pliki.',
      button: 'Wyślij Na PV',
      modalTitle: 'Wysyłka Na PV',
      other: 'Inne',
      dmTitle: 'Twoje Zamówienie',
      dmFiles: '**Trzymaj** {paczka} od {marka} - pliki masz __**poniżej**__!',
      dmLink: '**Trzymaj** {paczka} od {marka} - pobierzesz __**poniżej**__!',
      dmCta: 'Coś nie śmiga? **Pisz** na __ticket__ - ogarniemy.',
      noClient: 'Wybierz **klienta** - bocie nic nie wyślemy.',
      badLink: 'Link musi zaczynać się od __https://__.',
      empty: 'Dorzuć **pliki** albo __link__ - pusta paczka nie poleci.',
      tooBig: 'Pliki są **za ciężkie** (max {mb}) - wrzuć je na dysk i daj __link__.',
      dmClosed: '{klient} ma **zamknięte PV** - niech je __odblokuje__ i spróbuj jeszcze raz.',
      sent: '**Poszło!** {klient} ma już {ile} na PV.',
      inTicket: '{staff} wysłał Ci {paczka} na __PV__ - zerknij!',
    },
    errors: {
      noPerm: 'To **tylko dla __Developerów__**.',
      noAdmin: 'To **tylko dla __administratora__**.',
      generic: '**Coś się wysypało** - spróbuj __za chwilę__.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      badAmount: 'Wpisz __kwotę liczbą__, np. `40`.',
    },
  },
};
