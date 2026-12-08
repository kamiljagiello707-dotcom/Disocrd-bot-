// 🎄 ChristasShop ˈ CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// Produkty, blacklistę, sklep otwarty/zamknięty, powiadomienia i weryfikację zmienisz też z Discorda: #panel-zarządzania.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.
// Zasada wyglądu: w tekstach NIE MA zwykłych emotek – wszystkie ikonki to czerwone emotki z folderu emotki/.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'ChristasShop',
  brandEmoji: '🎄', // emotka w nagłówku (w ramce z kodem własne <:x:id> się nie pokazują – tylko tu zostaje zwykła)
  color: 0xe11d2e, // kolor paska przy wiadomościach (czerwień świąteczna)
  year: 2026, // rok w stopce (null = bieżący)
  header: {
    tryb: 'leaf', // 'leaf' = duży napis w ramce, który sam się łamie („🎄 ˈ CHRISTɑSSHOP™ × / PANƐL KLIƐNTA”) • 'linia' • 'duzy' • 'blok'
    gap: 2, // ile spacji między słowami tytułu i wokół ×
  },
  brandText: 'ChristasShop', // marka w tekście, stopce i kategoriach
  brandHeader: 'CHRISTɑSSHOP', // marka w nagłówku (pusta = z name)
  botNick: 'ChrıstasShop™ ＼ Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów („panɛl”, „rɛgulamın”)
  channelLettersStart: true, // „ı” także na początku słowa („ınformacjɛ”)
  brandStyle: 'upper',
  titleStyle: 'upper', // tytuł w nagłówku: WIELKIE litery z Ɛ (PANƐL KLIƐNTA)
  sep: 'ˈ', // separator emotka ˈ tekst (U+02C8) – po KAŻDEJ emotce
  emojiWRamce: true, // gdyby gdzieś trafiła zwykła emotka – dostaje ramkę `…`
  footerMode: 'leaf', // stopka „logo • ChristasShop™ © 2026” ('aqua' = „logo © 2026 Marka™ × Sekcja”)
  footerSmall: true, // stopka małym, szarym tekstem (-#)
  sekcja: '###', // wielkość nagłówków sekcji w tickecie („Informacje O Użytkowniku:”)
  menuOpisy: true, // opisy pod opcjami menu (jak w LeafShop)
  channelPrefix: 'ǀǀ', // początek nazw kanałów („ǀǀ 🧸 ＼ panɛl”)
  channelSep: '＼', // znak między emotką a nazwą kanału
  channelSpace: '⠀', // „spacja” w nazwach kanałów (zwykłą Discord zamienia na „-”); pusta = bez spacji
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról / kategorii – puste = bierze z data/setup.json (po /setup)
  ids: {
    channels: {},
    categories: {},
    roles: {},
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:blik:123…>' albo animowaną '<a:strzalka:123…>'.
  // Zwykłe emoji poniżej to tylko zapas – bot przy starcie podmienia je na CZERWONE emotki z folderu emotki/ (emotki aplikacji).
  emojis: {
    logo: '🎄', arrow: '➡️', cart: '🛒', basket: '🧺', money: '💵', wallet: '👛', package: '📦', tag: '🏷️', help: '❔', warn: '⚠️',
    heart: '❤️', hearts: '💕', search: '🔍', ticket: '🎫', lock: '🔒', unlock: '🔓', user: '👤', users: '👥', info: 'ℹ️', number: '🔢',
    time: '⏰', calendar: '📅', star: '⭐', ok: '✅', no: '❌', bell: '🔔', chart: '📊', legit: '✅', verify: '🛡️', party: '🎉',
    gift: '🎁', pencil: '✏️', settings: '⚙️', medal: '🏅', crown: '👑', rocket: '🚀', fire: '🔥', plus: '➕', minus: '➖', scroll: '📜',
    transcript: '📄', claim: '🙋', refund: '🔁', handshake: '🤝', link: '🔗', wave: '👋', idea: '💡', paid: '💸', megaphone: '📢',
    hammer: '🔨', ban: '🚫', invite: '📨', leave: '🚪', folder: '📁', bot: '🤖', discord: '💬', support: '🎧', puzzle: '🧩',
    computer: '🖥️', thumb: '👍', review: '📝', pin: '📌',
    blik: '📱', przelew: '🏦', paypal: '🅿️', psc: '💳', mypsc: '💳', ltc: '🪙', crypto: '🪙', revolut: '💳', gpay: '💳', card: '💳',
  },

  // czerwone emotki w kafelkach (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'cs_',
    files: {
      logo: 'logo', arrow: 'arrow', cart: 'koszyk', basket: 'koszyk', money: 'kasa', wallet: 'kasa', package: 'paczka', tag: 'lista', help: 'pytajnik',
      warn: 'ostrzezenie', heart: 'serce', hearts: 'e8', search: 'lupa', ticket: 'ticket', lock: 'klodka', unlock: 'klodka_otwarta', user: 'osoba',
      users: 'members', info: 'info', number: 'zwoj', time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', ok: 'check', no: 'x', bell: 'dzwonek',
      chart: 'statystyki', legit: 'legit', verify: 'tarcza', party: 'konfetti', gift: 'prezent', pencil: 'olowek', settings: 'ustawienia',
      medal: 'medal', crown: 'korona', rocket: 'rakieta', fire: 'rakieta', plus: 'pos_plus', minus: 'zakaz', scroll: 'zwoj', transcript: 'lista',
      claim: 'klodka', refund: 'odswiez', handshake: 'like', link: 'e27', wave: 'dziekujemy', idea: 'pomysl', paid: 'kasa', megaphone: 'czat',
      hammer: 'mlotek', ban: 'zakaz', invite: 'invite', leave: 'leave', folder: 'e29', bot: 'pos_bot', discord: 'pos_discord',
      support: 'pos_support', puzzle: 'puzzle', computer: 'pos_komputer', thumb: 'like', review: 'opinie', pin: 'e25',
      blik: 'e30', przelew: 'e32', paypal: 'e31', psc: 'klodka', mypsc: 'e21', ltc: 'e19', crypto: 'e24', revolut: 'e32', gpay: 'e33', card: 'e32',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera. Zalecany rozmiar 1200×400.
  // W paczce są banery ZASTĘPCZE – podmień pliki w assets/ na swoje (te same nazwy) i gotowe.
  banners: {
    tickety: 'assets/banner-tickety.png',
    zakup: 'assets/banner-zakup.png',
    pomoc: 'assets/banner-pomoc.png',
    partnerstwo: 'assets/banner-partnerstwo.png',
    odwolanie: 'assets/banner-odwolanie.png',
    nagroda: 'assets/banner-nagroda.png',
    legit: 'assets/banner-legit.png',
    weryfikacja: 'assets/banner-weryfikacja.png',
    powitalnia: 'assets/banner-powitalnia.png',
    regulamin: 'assets/banner-regulamin.png',
    platnosci: 'assets/banner-platnosci.png',
    produkty: 'assets/banner-produkty.png',
    kadra: 'assets/banner-kadra.png',
    klient: 'assets/banner-klient.png',
    blacklista: 'assets/banner-blacklista.png',
    zaproszenia: 'assets/banner-zaproszenia.png',
    partnerstwa: 'assets/banner-partnerstwa.png',
    reakcje: 'assets/banner-reakcje.png',
    dzienne: 'assets/banner-dzienne.png',
    zamowienia: 'assets/banner-zamowienia.png',
    rozliczenia: 'assets/banner-rozliczenia.png',
    admin: 'assets/banner-admin.png',
    embed: 'assets/banner-embed.png',
  },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['{lc} legit checków', '{osoby} osób na serwerze', '{zamowienia} zrealizowanych zamówień', 'Wesołych Świąt od {nazwa}!'],
  statusEvery: 30,

  // ───────────── SKLEP ─────────────
  shop: {
    open: true, // sklep otwarty (zamknięty = zakup się nie otworzy, reszta ticketów działa)
    // metody płatności (formularz zakupu i panel #informacje) – emoji to klucz z emojis, fee = prowizja w %, min = minimalna kwota
    methods: [
      { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
      { id: 'przelew', name: 'Przelew', emoji: 'przelew', fee: 0 },
      { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 5 },
      { id: 'ltc', name: 'Litecoin', emoji: 'ltc', fee: 0 },
      { id: 'krypto', name: 'Inne Krypto', emoji: 'crypto', fee: 0 },
      { id: 'psc', name: 'Paysafecard', emoji: 'psc', fee: 15 },
      { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 20, min: 30 },
      { id: 'revolut', name: 'Revolut', emoji: 'revolut', fee: 0 },
    ],
  },

  // ───────────── PRODUKTY (startowy asortyment) ─────────────
  // Wgrywa się do data/products.json przy pierwszym starcie. Potem zmieniasz wszystko w #panel-zarządzania → Produkty.
  // stan: liczba sztuk (null = bez limitu, 0 = brak – przycisk „Kup” się wyłącza). Po realizacji stan zmniejsza się sam.
  products: [
    { name: 'Nitro', emoji: 'rocket', opis: 'Nitro, boosty i dekoracje profilu', subs: [
      { name: 'Nitro Boost', emoji: 'rocket', opis: 'Pełne Nitro na Twoje konto', items: [
        { name: 'Nitro Boost 1M', czas: '1 miesiąc', cena: 19.99, stan: 5 },
        { name: 'Nitro Boost 1M z gwarancją', czas: '1 miesiąc', cena: 23.99, stan: 3 },
        { name: 'Nitro Boost 1R', czas: '1 rok', cena: 159.99, stan: 1 },
      ] },
      { name: 'Nitro Basic', emoji: 'star', opis: 'Tańsza wersja Nitro', items: [
        { name: 'Nitro Basic 1M', czas: '1 miesiąc', cena: 7.49, stan: 10 },
        { name: 'Nitro Basic 1R', czas: '1 rok', cena: 64.99, stan: 2 },
      ] },
      { name: 'Server Boosty', emoji: 'chart', opis: 'Boosty na Twój serwer', items: [
        { name: '2x Server Boost', czas: '1 miesiąc', cena: 10.99, stan: null },
        { name: '14x Server Boost', czas: '1 miesiąc', cena: 64.99, stan: null },
      ] },
      { name: 'Dekoracje Profilu', emoji: 'gift', opis: 'Ramki i efekty profilu', items: [
        { name: 'Dekoracja do 5 PLN', czas: 'na zawsze', cena: 9.99, stan: null },
        { name: 'Efekt Profilu', czas: 'na zawsze', cena: 14.99, stan: null },
      ] },
    ] },
    { name: 'Streaming', emoji: 'computer', opis: 'Filmy, seriale i muzyka', subs: [
      { name: 'Netflix', emoji: 'computer', opis: 'Seansik na święta', items: [
        { name: 'Netflix Premium 1M', czas: '1 miesiąc', cena: 13.99, stan: 4 },
        { name: 'Netflix Premium 3M', czas: '3 miesiące', cena: 36.99, stan: 2 },
      ] },
      { name: 'Spotify', emoji: 'heart', opis: 'Muzyka bez reklam', items: [
        { name: 'Spotify Premium 1M', czas: '1 miesiąc', cena: 8.99, stan: 6 },
        { name: 'Spotify Premium 3M', czas: '3 miesiące', cena: 21.99, stan: 3 },
      ] },
      { name: 'Disney+ i Max', emoji: 'star', opis: 'Bajki i hity HBO', items: [
        { name: 'Disney+ 1M', czas: '1 miesiąc', cena: 12.99, stan: 3 },
        { name: 'Max 1M', czas: '1 miesiąc', cena: 12.99, stan: 3 },
      ] },
    ] },
    { name: 'Gry', emoji: 'puzzle', opis: 'Klucze, waluty i doładowania', subs: [
      { name: 'Klucze Steam', emoji: 'puzzle', opis: 'Losowe i wybrane gry', items: [
        { name: 'Losowy Klucz Steam', czas: 'na zawsze', cena: 4.99, stan: null },
        { name: 'Klucz Premium Steam', czas: 'na zawsze', cena: 14.99, stan: 8 },
      ] },
      { name: 'V-Bucks', emoji: 'money', opis: 'Waluta do Fortnite', items: [
        { name: '1000 V-Bucks', czas: 'jednorazowo', cena: 26.99, stan: null },
        { name: '2800 V-Bucks', czas: 'jednorazowo', cena: 69.99, stan: null },
      ] },
    ] },
    { name: 'Karty Podarunkowe', emoji: 'card', opis: 'Doładowania i vouchery', subs: [
      { name: 'Steam i PSN', emoji: 'card', opis: 'Kody do portfela', items: [
        { name: 'Steam Gift Card 50 PLN', czas: 'jednorazowo', cena: 52.99, stan: null },
        { name: 'PSN Card 50 PLN', czas: 'jednorazowo', cena: 53.99, stan: null },
      ] },
    ] },
    { name: 'Usługi', emoji: 'pencil', opis: 'Grafiki, boty i serwery Discord', subs: [
      { name: 'Grafiki', emoji: 'pencil', opis: 'Logo, banery, emotki', items: [
        { name: 'Logo + Baner', czas: 'jednorazowo', cena: 39.99, stan: null },
        { name: 'Pakiet Emotek (10 szt.)', czas: 'jednorazowo', cena: 24.99, stan: null },
      ] },
      { name: 'Discord', emoji: 'bot', opis: 'Boty i serwery pod klucz', items: [
        { name: 'Bot Discord na zamówienie', czas: 'jednorazowo', cena: 99.99, stan: null },
        { name: 'Postawienie serwera', czas: 'jednorazowo', cena: 49.99, stan: null },
      ] },
    ] },
  ],

  // ───────────── POWIADOMIENIA ─────────────
  // (zmienisz też w #panel-zarządzania → Powiadomienia)
  notify: {
    card: true, // karta zamówienia na #zamówienia (ping roli Sprzedawca + przycisk Przejmij)
    ping: true, // ping roli Sprzedawca w nowym tickecie (wiadomość znika po chwili)
    dm: true, // PV do każdego sprzedawcy o nowym zamówieniu
    client: true, // PV do klienta przy każdej zmianie statusu (przejęty, wyceniony, opłacony)
    restock: true, // ogłoszenie na #ogłoszenia, gdy produkt wraca na stan (ping roli Restocki)
  },

  // ───────────── ZAZNACZ REAKCJE (role za reakcję) ─────────────
  // Bot sam dodaje reakcje pod panelem. Klient klika reakcję = dostaje rolę, odznacza = rola znika.
  reactionRoles: [
    { key: 'rr_restock', name: 'Restocki', emoji: 'package', opis: 'Info o __dostawach__ - kto pierwszy, ten lepszy.' },
    { key: 'rr_promo', name: 'Promocje', emoji: 'tag', opis: 'Zniżki i __kody__, zanim znikną.' },
    { key: 'rr_konkurs', name: 'Konkursy', emoji: 'gift', opis: 'Świąteczne __konkursy__ i rozdania.' },
    { key: 'rr_news', name: 'Ogłoszenia', emoji: 'megaphone', opis: 'Nowości i __zmiany__ w sklepie.' },
    { key: 'rr_partner', name: 'Partnerstwa', emoji: 'handshake', opis: 'Nowe __partnerstwa__ i serwery.' },
  ],

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    enabled: true, // bez weryfikacji widać tylko #weryfikacja (wyłączone = rola Zweryfikowany od razu po wejściu)
    captcha: true, // szybkie działanie (np. 4 + 7) w okienku – odsiewa boty
    minAccountDays: 0, // konto młodsze niż X dni = odmowa (0 = bez limitu)
  },

  // ───────────── RANGI ZA WYDATKI (nadają się same) ─────────────
  ranks: [
    { key: 'rank1', name: 'Stały Klient', min: 50, color: 0xfda4af },
    { key: 'rank2', name: 'VIP Klient', min: 200, color: 0xfb7185 },
    { key: 'rank3', name: 'Legenda Sklepu', min: 500, color: 0xbe123c },
  ],

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    enabled: true,
    fakeDays: 7, // konto młodsze niż X dni = „fałszywe” zaproszenie (nie liczy się)
    announce: true, // wiadomość na #zaproszenia przy każdym wejściu
    leaveLog: true, // wyjście z serwera → log
    // role dostaje sam bot • claim: true = nagrodę wydaje administracja (odbiór na tickecie „Odbiór Nagrody”)
    rewards: [
      { count: 5, role: 'Mikołajek', color: 0xfecdd3, text: 'rola **Mikołajek**' },
      { count: 15, role: 'Elf Zaproszeń', color: 0xfb7185, text: '`10.00 PLN` do wydania w sklepie', claim: true },
      { count: 30, role: 'Renifer VIP', color: 0xbe123c, text: '`30.00 PLN` do wydania w sklepie', claim: true },
    ],
  },

  // ───────────── PARTNERSTWA ─────────────
  partners: {
    minMembers: 100, // wymagania pokazane w panelu
    cooldownDays: 7, // ten sam serwer (link) liczy się raz na X dni
    stawka: 0.5, // ile płacimy realizatorowi za 1 partnerstwo (trafia do rozliczeń)
  },

  // ───────────── ROZLICZENIA ─────────────
  // Sprzedawca przyjmuje kasę od klientów → oddaje sklepowi sprzedaż minus swoją prowizję. Realizator dostaje stawkę za partnerstwa.
  rozliczenia: {
    prowizja: 10, // % od sprzedaży dla sprzedawcy
  },

  // ───────────── DZIENNE LC ─────────────
  daily: {
    enabled: true, // codziennie po północy raport z poprzedniego dnia na #dzienne-lc
  },

  // ───────────── STATYSTYKI ─────────────
  stats: { every: 5 }, // co ile minut odświeża się panel #nasze-statystyki

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'admin', name: 'Administracja', color: 0x9f1222, hoist: true },
      { key: 'seller', name: 'Sprzedawca', color: 0xe11d2e, hoist: true, mentionable: true }, // mentionable = bot może pingować sprzedawców
      { key: 'partner', name: 'Realizator Partnerstw', color: 0xf43f5e, hoist: true, mentionable: true },
      { key: 'client', name: 'Klient', color: 0xfda4af, hoist: true },
      { key: 'member', name: 'Zweryfikowany', color: 0xffe4e6, hoist: false },
      { key: 'blacklist', name: 'Blacklista', color: 0x3f3f46, hoist: false },
    ],
    // typ: verify = widzą tylko niezweryfikowani • public = wszyscy czytają • write = wszyscy piszą • react = czytają i dają reakcje
    //      partner = czytają wszyscy, piszą realizatorzy • staff = administracja + sprzedawcy • admin = tylko administracja
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'verify', emoji: '🛡️', name: 'weryfikacja', type: 'verify' },
        { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'public' },
        { key: 'rules', emoji: '📕', name: 'regulamin', type: 'public' },
        { key: 'payments', emoji: '💴', name: 'informacje', type: 'public' },
        { key: 'reactions', emoji: '🔔', name: 'zaznacz role', type: 'react' },
      ] },
      { key: 'sklep', name: 'Sklep', channels: [
        { key: 'products', emoji: '🏷️', name: 'asortyment', type: 'public' },
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'client', emoji: '🧸', name: 'panel', type: 'public' },
        { key: 'team', emoji: '✨', name: 'nasza kadra', type: 'public' },
        { key: 'stats', emoji: '🔱', name: 'nasze statystyki', type: 'public' },
        { key: 'legit', emoji: '🎁', name: 'opinie', type: 'write', counter: 'legit' },
        { key: 'daily', emoji: '📅', name: 'dzienne lc', type: 'public' },
        { key: 'blacklist', emoji: '🏴', name: 'blacklista', type: 'public' },
        { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      ] },
      { key: 'spolecznosc', name: 'Społeczność', channels: [
        { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
        { key: 'partners', emoji: '🤝', name: 'partnerstwa', type: 'partner' },
      ] },
      { key: 'zarzad', name: 'Administracja', private: true, channels: [
        { key: 'admin', emoji: '⚙️', name: 'panel zarządzania', type: 'admin' },
        { key: 'orders', emoji: '🔔', name: 'zamówienia', type: 'staff' },
        { key: 'settle', emoji: '💰', name: 'rozliczenia', type: 'admin' },
        { key: 'logs', emoji: '📁', name: 'logi', type: 'admin' },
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
    autoCloseAfterLc: 10, // po legit checku klienta ticket zamyka się sam po X s (0 = wyłączone)
    noReplyMinutes: 10, // po ilu minutach bez odpowiedzi sprzedawcy: „Nikt jeszcze Ci nie odpisał?”
    idleHours: 24, // klient milczy X godzin po odpowiedzi sprzedawcy → przypomnienie
    idleCloseHours: 12, // … a po kolejnych X godzinach ticket zamyka się sam
    // nazwa kanału zmienia się sama ze statusem: „🛒 ˈ zakup-nick” → „🔒 ˈ …” → „💸 ˈ …” → „✅ ˈ …”
    status: {
      nowy: { emoji: null, label: 'Czeka na sprzedawcę' }, // null = emotka kategorii
      przejety: { emoji: '🔒', label: 'W realizacji' },
      oplacony: { emoji: '💸', label: 'Opłacone' },
      zrealizowany: { emoji: '✅', label: 'Zrealizowane' },
    },
    // kategorie: prefix = początek ID ticketa (ZAM-0001), purchase = ticket zakupu, hidden = nie ma go w menu panelu
    // pytania: type 'metoda' (wybór płatności), 'text' (pole; style short/paragraph, required, display 'block' = osobny blok)
    categories: [
      {
        id: 'zakup', label: 'Zakup Produktu', emoji: 'cart', channelEmoji: '🛒', slug: 'zakup', prefix: 'ZAM', kategoria: 'Tickety Zakup', purchase: true, roles: ['seller'], banner: 'zakup',
        opis: 'Kupujesz coś spoza listy',
        sekcja: 'Informacje O Zamówieniu:',
        intro: 'Sprzedawca **zaraz** się odezwie - zwykle odpisujemy w __kilka minut__.',
        questions: [
          { id: 'produkt', type: 'text', label: 'Jaki produkt chcesz kupić?', placeholder: 'np. Nitro Boost 1M', required: true },
          { id: 'ilosc', type: 'text', label: 'Ilość', placeholder: 'np. 1', required: true, max: 4 },
          { id: 'metoda', type: 'metoda', label: 'Metoda Płatności' },
          { id: 'kod', type: 'text', label: 'Kod Zniżki (opcjonalnie)', placeholder: 'np. SWIETA10', required: false, max: 30 },
          { id: 'uwagi', type: 'text', label: 'Coś jeszcze? (opcjonalnie)', placeholder: 'np. wysyłka na PV', required: false, style: 'paragraph', display: 'block' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc / Problem', emoji: 'help', channelEmoji: '❓', slug: 'pomoc', prefix: 'POM', kategoria: 'Tickety Pomoc', roles: ['seller'], banner: 'pomoc',
        opis: 'Pytanie, reklamacja albo problem',
        sekcja: 'Informacje O Tickecie:',
        intro: 'Opisz **dokładnie**, co się dzieje - pomożemy __na spokojnie__.',
        questions: [
          { id: 'opis', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'np. kod z zamówienia nie działa', style: 'paragraph', required: true, display: 'block' },
          { id: 'zam', type: 'text', label: 'ID zamówienia (opcjonalnie)', placeholder: 'np. ZAM-0012', required: false, max: 20 },
        ],
      },
      {
        id: 'partnerstwo', label: 'Partnerstwo', emoji: 'handshake', channelEmoji: '🤝', slug: 'partnerstwo', prefix: 'PAR', kategoria: 'Tickety Partnerstwa', roles: ['partner'], banner: 'partnerstwo',
        opis: 'Wymiana reklam z Twoim serwerem',
        sekcja: 'Informacje O Partnerstwie:',
        intro: 'Realizator partnerstw **zaraz** wpadnie - przygotuj __reklamę__.',
        questions: [
          { id: 'link', type: 'text', label: 'Link do Twojego serwera', placeholder: 'https://discord.gg/…', required: true, max: 100 },
          { id: 'osoby', type: 'text', label: 'Ile osób ma Twój serwer?', placeholder: 'np. 350', required: true, max: 10 },
          { id: 'reklama', type: 'text', label: 'Treść Twojej reklamy', placeholder: 'wklej całą reklamę', style: 'paragraph', required: true, display: 'block', max: 1500 },
        ],
      },
      {
        id: 'nagroda', label: 'Odbiór Nagrody', emoji: 'gift', channelEmoji: '🎁', slug: 'nagroda', prefix: 'NAG', kategoria: 'Tickety Nagrody', roles: ['seller'], banner: 'nagroda',
        opis: 'Nagroda za zaproszenia lub konkurs',
        sekcja: 'Informacje O Nagrodzie:',
        intro: 'Sprawdzimy **nagrodę** i wydamy ją __jak najszybciej__.',
        questions: [
          { id: 'zaco', type: 'text', label: 'Za co jest nagroda?', placeholder: 'np. 15 zaproszeń, konkurs z 20.12', required: true },
          { id: 'opis', type: 'text', label: 'Szczegóły (opcjonalnie)', placeholder: 'np. wybieram Nitro Basic', required: false, style: 'paragraph', display: 'block' },
        ],
      },
      {
        id: 'odwolanie', label: 'Odwołanie Od Blacklisty', emoji: 'hammer', channelEmoji: '⚖️', slug: 'odwolanie', prefix: 'ODW', kategoria: 'Tickety Odwołania', roles: ['admin'], banner: 'odwolanie', hidden: true,
        sekcja: 'Informacje O Odwołaniu:',
        intro: 'Administracja **przeczyta** odwołanie i da znać __tutaj__.',
        questions: [{ id: 'powod', type: 'text', label: 'Dlaczego mamy zdjąć blacklistę?', placeholder: 'napisz szczerze, co się stało', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── LEGIT CHECK (kanał #opinie) ─────────────
  legit: {
    template: '+rep @sprzedawca x1 Produkt Jaki Kupiłeś [Metoda Płatności] [Kwota PLN]',
    example: '+rep @Mikołaj x1 Netflix Premium 1M [BLIK] [13.99 PLN]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'Zakupy', points: ['Zakupy robisz **tylko** przez __ticket__ - nikt z kadry nie pisze pierwszy na PV.', 'Płacisz dopiero, gdy sprzedawca **potwierdzi** zamówienie i poda __kwotę__.', 'Po odbiorze produktu wystaw **legit checka** na kanale __opinii__.'] },
    { title: 'Reklamacje', points: ['Problem z produktem zgłaszasz w ciągu **24 godzin** od zakupu.', 'Do reklamacji dołącz __zrzut ekranu__ - bez dowodu nie ruszymy sprawy.', 'Produkty **z gwarancją** wymieniamy przez cały czas jej trwania.'] },
    { title: 'Zachowanie', points: ['Szanuj kadrę i innych klientów - **zero** __obrażania__ i spamu.', 'Fałszywe legit checki i próby oszustwa kończą się **blacklistą**.', 'Reklama innych sklepów bez __partnerstwa__ jest zabroniona.'] },
  ],

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Tickety',
      p1: '**Chcesz coś kupić**, masz __problem__ z zamówieniem albo **chcesz partnerstwa**? Tutaj ogarniemy **wszystko**!',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **zajmiemy się resztą**!',
      placeholder: '💡 ˈ Wybierz Interesującą Cię Kategorię!',
      opened: '**Gotowe!** Twój ticket czeka ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej!** Kolejny ticket otworzysz {czas}.',
      shopClosed: 'Sklep jest teraz **zamknięty** - wracamy __niedługo__!',
      blacklisted: 'Jesteś na **blackliście** - możesz tylko __odwołać się__ na kanale blacklisty.',
      badQty: 'Ups, coś tu nie gra - ilość wpisz __liczbą__, np. `1`.',
      noStock: 'Ojj, **tego akurat brak** na stanie - daj znać na __tickecie__, może coś wymyślimy!',
      tooMany: 'Mamy na stanie tylko {stan} - **zmniejsz** ilość i spróbuj __jeszcze raz__.',
      minKwota: 'Metoda {metoda} działa od {min} - **wybierz** inną albo __dobierz__ coś do koszyka.',
      claimed: '{staff} **przejął** Twój ticket - __zaraz__ się odezwie!',
      unclaimed: '{staff} **oddał** ticket - zaraz zajmie się nim __ktoś inny__.',
      priced: '**Wycena gotowa!** Do zapłaty: {kwota} - metoda {metoda}.',
      paid: '**Płatność potwierdzona!** {staff} __zaraz__ wyda Ci {produkt}.',
      summon: '**Halo, jesteś tam?** {user}, czekamy na Twoją __odpowiedź__!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}**.',
      noReply: '**Nikt** z zespołu jeszcze Ci nie odpisał?',
      noReplyCta: '**Kliknij** __**poniżej**__, aby **powiadomić** sprzedawców.',
      notified: '{user} **woła** {role} - __zaraz__ ktoś się odezwie!',
      idle: '**Halo, jesteś tam?** {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__!',
      done: '**Zamówienie zrealizowane!** Wystaw **legit checka** ➜ {legit} - ticket zamknie się __sam__.',
      doneDm: '**Zamówienie zrealizowane!** **Skopiuj** legit checka i wyślij go na {legit} - ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? **Wbijaj śmiało!**',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** bardzo nam pomaga!',
      rated: '**Dzięki** za __ocenę__!',
      lcClose: '**Legit check** wystawiony! Ticket **zamknie się sam** {czas}.',
      orderDm: '**Nowe zamówienie** czeka na sprzedawcę!',
      taken: '**Przejęte!** Ticket ➜ {kanal}',
      takenAlready: 'To zamówienie **już przejął** {staff}.',
      statusDm: {
        przejety: '{staff} **przejął** Twoje zamówienie {id} - __zaraz__ się odezwie!',
        wycena: '**Wycena gotowa!** Do zapłaty za {id}: {kwota}',
        oplacony: '**Płatność potwierdzona!** Twoje zamówienie {id} jest __w realizacji__.',
      },
    },
    products: {
      title: 'Nasze Produkty',
      p1: '**Szukasz prezentu** pod choinkę? A może **Nitro**, __seansik__ albo **klucz do gry**? Pod tą choinką __znajdziesz wszystko__!',
      cta: '**Wybierz** kategorię produktu, który Cię __**interesuje**__!',
      placeholder: '💡 ˈ Wybierz Interesującą Cię Kategorię Cennika!',
      catCta: '**Wybierz** podkategorię __**poniżej**__!',
      catPlaceholder: '💡 ˈ Wybierz Podkategorię!',
      back: 'Powrót do kategorii',
      buy: 'Kliknij, aby zakupić!',
      soldOut: 'Brak na stanie',
      empty: 'Tu jeszcze **nic nie ma** - zajrzyj __niedługo__!',
      restock: '**Restock wjechał!** {produkt} znowu __dostępny__ - kto pierwszy, ten lepszy!',
    },
    legit: {
      title: 'Legit Check',
      p1: '**Kupiłeś** coś u nas? **Wystaw** legit checka według __wzoru__ - bez wzoru wiadomość __zniknie__ sama.',
      wzor: '**Wzór:**',
      przyklad: '**Przykład:**',
      wrong: 'Coś się **nie zgadza** we wzorze - zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      self: 'Nie możesz wystawić **legit checka** __samemu sobie__.',
      blacklisted: 'Jesteś na **blackliście** - Twoje legit checki __się nie liczą__.',
      record: '**NOWY REKORD!** Dzisiaj mamy `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    daily: {
      title: 'Dzienne LC',
      live: '**Tak idzie** dzisiejszy dzień w **ChristasShop™** - licznik __leci na żywo__!',
      liveCta: '**Po północy** wpada tu __podsumowanie__ całego dnia.',
      p1: '**Tak minął** {dzien} w **ChristasShop™** - dzięki, że __jesteście z nami__!',
      none: '**Spokojny dzień** - żadnych __legit checków__. Jutro **nadrabiamy**!',
      record: '**NOWY REKORD DNIA!** Jeszcze nigdy nie było __tylu__ legit checków!',
    },
    verify: {
      title: 'Weryfikacja',
      p1: '**Hej!** Naciśnij przycisk __poniżej__, żeby się **zweryfikować**. Dzięki temu dostaniesz **pełny dostęp** do __wszystkich__ kanałów.',
      cta: '**Spokojnie** - nie __sprzedamy__ Cię jako membera i **nigdzie** Cię nie dodamy!',
      button: 'Kliknij, aby się zweryfikować!',
      question: 'Ile to {a} + {b}?',
      done: '**Gotowe!** Witaj na **{serwer}** - zajrzyj na {produkty}.',
      wrong: 'Ups, **zły wynik** - kliknij __jeszcze raz__ i spróbuj ponownie.',
      already: '**Już jesteś** zweryfikowany!',
      tooYoung: 'Sorki, Twoje konto jest **za młode** - musi mieć co najmniej `{dni} dni`.',
    },
    welcome: {
      title: 'Witamy',
      p1: '**Siema** {user}! Witaj na **ChristasShop™** - rozgość się przy __choince__!',
      cta: '**Zajrzyj** na {regulamin} i {produkty} - __prezenty__ już czekają!',
    },
    rules: {
      title: 'Regulamin',
      p1: '**Będąc** na __naszym serwerze__ akceptujesz **automatycznie** nasz __regulamin__.',
      p2: '**Coś niejasne** albo masz __problem__? Możesz **od razu** do nas napisać.',
      read: 'Kliknij, aby przeczytać regulamin!',
      problem: 'Kliknij, aby zgłosić problem!',
    },
    payments: {
      title: 'Metody Płatności',
      p1: '**Płać tak**, jak Ci __wygodnie__ - obowiązują u nas **takie prowizje**:',
      cta: '**Prowizję** doliczamy __sami__ - zobaczysz ją od razu w **tickecie**.',
    },
    reactions: {
      title: 'Zaznacz Role',
      p1: '**Chcesz wiedzieć** o wszystkim __pierwszy__? **Zaznacz reakcję** pod tą wiadomością i odbierz __swoje rangi__!',
      cta: '**Odznacz** reakcję, a ranga __zniknie__ sama.',
    },
    team: {
      title: 'Nasza Kadra',
      p1: '**Poznaj** naszych __sprzedawców__! Wybierz osobę z listy, żeby zobaczyć jej **statystyki** i **ostatnie legitki**.',
      cta: '**Wybierz** interesującego Cię sprzedawcę z listy __**poniżej**__!',
      button: 'Kliknij, aby zobaczyć wszystkich sprzedawców!',
      placeholder: '💡 ˈ Wybierz Interesującego Cię Sprzedawcę!',
      pick: '**Wybierz** sprzedawcę z listy __poniżej__!',
      none: '**Jeszcze** nie mamy __sprzedawców__ - nadaj komuś rolę **Sprzedawca**.',
    },
    stats: {
      title: 'Statystyki',
      p1: 'Zobacz, **ile już razem** zrobiliśmy - liczby __nie kłamią__!',
    },
    client: {
      title: 'Panel Klienta',
      p1: '**Ciekawi Cię**, ile wydałeś **u nas** łącznie? Albo **chcesz zobaczyć** topkę __najlepszych__ klientów?',
      cta: '**Wybierz** interesującą Cię **opcję** __**poniżej**__!',
      placeholder: '💡 ˈ Wybierz Opcję, Którą Jesteś Zainteresowany!',
      keyMade: '**Twój klucz:** {klucz} - **zapisz go** i użyj na __nowym koncie__. Działa tylko raz.',
      keyDeleted: '**Klucz usunięty** - nikt już go __nie użyje__.',
      keyNone: 'Nie masz **żadnego** klucza - wygeneruj go w __panelu__.',
      keyBad: 'Ten klucz **nie istnieje** albo został __już użyty__.',
      keyOwn: 'To **Twój** klucz - użyj go na __nowym__ koncie.',
      moved: '**Przeniesione!** Historia zakupów i rangi są __na tym koncie__.',
    },
    blacklist: {
      title: 'Blacklista',
      remove: 'Kliknij, aby usunąć blacklistę!',
      appeal: 'Kliknij, aby odwołać się od blacklisty!',
      removed: 'Blacklista **zdjęta** - {user} może znowu __kupować__.',
      notYou: 'Odwołać się może **tylko** osoba z __tej__ blacklisty.',
    },
    invites: {
      title: 'Zaproszenia',
      p1: '**Zapraszaj** znajomych na święta i __zgarniaj nagrody__! **Wyjścia** i __fałszywe konta__ się nie liczą.',
      cta: '**Wybierz** opcję __**poniżej**__ - swoje zaproszenia, __topkę__ albo własny link.',
      placeholder: '💡 ˈ Wybierz, Co Chcesz Zobaczyć!',
      announce: '{member} wbił z zaproszenia {inviter} • ma teraz {liczba}',
      announceUnknown: '{member} wbił na serwer • nie wiemy, kto go __zaprosił__',
      levelUp: '**Level up!** {user} ma {liczba} i zgarnia: {nagroda}!',
      claimHint: 'Odbierz ją na __tickecie__ ➜ {tickety}',
      leave: '{user} **opuścił** serwer.',
    },
    partners: {
      title: 'Partnerstwa',
      p1: '**Masz serwer** i chcesz __wymienić się reklamami__? **Zrób z nami partnerstwo** - to szybka piłka!',
      cta: '**Kliknij** przycisk __**poniżej**__, a realizator **odezwie się** na tickecie.',
      button: 'Kliknij, aby złożyć partnerstwo!',
      dup: 'Ten serwer miał już **partnerstwo** {kiedy} - liczy się raz na `{dni} dni`.',
    },
    settle: {
      title: 'Rozliczenia',
      p1: '**Kto ile** przyjął i komu ile __wypłacić__? Wszystko liczy się **samo** - z legit checków, zamówień i __partnerstw__.',
      cta: '**Wybierz** osobę __**poniżej**__, żeby ją **rozliczyć**.',
      placeholder: '💡 ˈ Wybierz Osobę Do Rozliczenia!',
      done: '**Rozliczone!** {user} dostał __podsumowanie__ na PV.',
      dm: '**Twoje rozliczenie** w **ChristasShop™** jest __gotowe__ - dzięki za robotę!',
      none: '**Nikt** nie ma nic do __rozliczenia__ - czysto!',
    },
    admin: {
      title: 'Panel Zarządzania',
      cta: '**Wybierz**, co chcesz __zmienić__ • aktualizacja {czas}',
      placeholder: '⚙️ ˈ Wybierz, Co Chcesz Zrobić!',
    },
    errors: {
      noPerm: 'Hola hola - to **tylko dla __administracji__**.',
      generic: 'Ups, **coś się wysypało** - spróbuj __za chwilę__, a jak dalej nie działa, pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      noSetup: 'Najpierw **odpal** __/setup__ - brakuje kanałów albo ról.',
      badNumber: 'Ups, coś tu nie gra - wpisz __liczbę__, np. `25`.',
    },
  },
};
