// 💎 FalityShop︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// Kursy serwerów, blacklistę, sklep otwarty/zamknięty, powiadomienia i weryfikację zmienisz też z Discorda: #panel-zarządzania.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.
// Zasada wyglądu: w tekstach NIE MA zwykłych emotek – wszystkie ikonki to turkusowe emotki z folderu emotki/.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'FalityShop',
  brandEmoji: '💎', // emotka w kategoriach i zapasowa w nagłówku (w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x22d3c5, // kolor paska przy wiadomościach (diamentowy turkus)
  year: 2026, // rok w stopce (null = bieżący)
  header: {
    tryb: 'fality', // 'fality' = **```⭐FalityShop × WYSTAW OPINIĘ```** • 'leaf' • 'linia' • 'duzy' • 'blok'
    // emotka przed nazwą sklepu w nagłówku – osobna dla każdego panelu (klucz = tytuł małymi literami)
    emojis: {
      'wystaw opinię': '⭐', opinia: '⭐', tickety: '🎫', 'podsumowanie ticketa': '🎫', 'panel klienta': '👤', 'twój profil': '👤', 'historia lc': '📜',
      'zrealizowane tickety': '✅', kalkulator: '🧮', 'kursy serwerów': '💲', witamy: '👋', weryfikacja: '🛡️', 'dzienne lc': '📅', 'czy legit?': '❓',
      'legit check': '✅', 'prośba o legit check': '✅', 'zamówienie zrealizowane': '✅', statystyki: '📊', 'nasza kadra': '👑', regulamin: '📕',
      blacklista: '🏴', 'panel zarządzania': '⚙️', rozliczenia: '💰', 'nowe zamówienie': '🛒', zaproszenia: '📨', partnerstwa: '🤝', 'zaznacz role': '🔔', dowody: '📸',
    },
  },
  brandText: 'FalityShop', // marka w tekście, stopce, nagłówku i kategoriach
  brandHeader: 'FalityShop',
  botNick: 'FalıtyShop︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów („kalkulator”, „rɛgulamın”)
  channelLettersStart: true, // „ı” także na początku słowa
  brandStyle: 'plain',
  titleStyle: 'caps', // tytuł w nagłówku: zwykłe WIELKIE litery (WYSTAW OPINIĘ)
  sep: '︲', // separator emotka︲tekst – po KAŻDEJ emotce (w tekście, przyciskach, menu, kanałach)
  quoteArrow: true, // każda linia akapitu zaczyna się strzałką („> strzałka︲Wystawiając nam opinię…”)
  ctaGray: false, // wezwanie do akcji zwykłym tekstem (true = szare -#)
  sepTight: true, // separator bez spacji dookoła („Emotka︲Tekst”) – pilnuje tego jedno miejsce w kodzie
  emojiWRamce: true, // gdyby gdzieś trafiła zwykła emotka – dostaje ramkę `…`
  footerMode: 'fality', // stopka „logo・FalityShop © 2026” ('leaf' = „logo • Marka™ © 2026”)
  footerSmall: true, // stopka małym, szarym tekstem (-#)
  sekcja: '###', // wielkość nagłówków sekcji w tickecie („Informacje O Użytkowniku:”)
  menuOpisy: true, // opisy pod opcjami menu
  channelPrefix: 'ǀǀ', // początek nazw kanałów („ǀǀ🧮︲kalkulator”)
  channelSep: '︲', // znak między emotką a nazwą kanału
  channelSpace: '', // „spacja” w nazwach kanałów (np. '⠀'); pusta = bez spacji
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
  // Zwykłe emoji poniżej to tylko zapas – bot przy starcie podmienia je na TURKUSOWE emotki z folderu emotki/ (emotki aplikacji).
  emojis: {
    logo: '💎', arrow: '➡️', strzalka: '➡️', diament: '💎', kilof: '⛏️', dolar: '💲', serwer: '🧱', cart: '🛒', basket: '🧺', money: '💵', wallet: '👛', package: '📦', tag: '🏷️', help: '❔', warn: '⚠️',
    heart: '❤️', hearts: '💕', search: '🔍', ticket: '🎫', lock: '🔒', unlock: '🔓', user: '👤', users: '👥', info: 'ℹ️', number: '🔢',
    time: '⏰', calendar: '📅', star: '⭐', ok: '✅', no: '❌', bell: '🔔', chart: '📊', legit: '✅', verify: '🛡️', party: '🎉',
    gift: '🎁', pencil: '✏️', settings: '⚙️', medal: '🏅', crown: '👑', rocket: '🚀', fire: '🔥', plus: '➕', minus: '➖', scroll: '📜',
    transcript: '📄', claim: '🙋', refund: '🔁', handshake: '🤝', link: '🔗', wave: '👋', idea: '💡', paid: '💸', megaphone: '📢',
    hammer: '🔨', ban: '🚫', invite: '📨', leave: '🚪', folder: '📁', bot: '🤖', discord: '💬', support: '🎧', puzzle: '🧩',
    computer: '🖥️', thumb: '👍', review: '📝', pin: '📌', exchange: '🔄', calc: '🧮',
    blik: '📱', przelew: '🏦', paypal: '🅿️', psc: '💳', mypsc: '💳', revolut: '💳', ltc: '🪙', usdt: '🪙', crypto: '🪙', card: '💳',
  },

  // turkusowe emotki w kafelkach (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'fs_',
    files: {
      logo: 'logo', arrow: 'arrow', strzalka: 'strzalka', diament: 'diament', kilof: 'kilof', dolar: 'dolar', serwer: 'serwer', cart: 'koszyk', basket: 'koszyk', money: 'kasa', wallet: 'kasa', package: 'paczka', tag: 'lista', help: 'pytajnik',
      warn: 'ostrzezenie', heart: 'serce', hearts: 'e8', search: 'lupa', ticket: 'ticket', lock: 'klodka', unlock: 'klodka_otwarta', user: 'osoba',
      users: 'members', info: 'info', number: 'zwoj', time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', ok: 'check', no: 'x', bell: 'dzwonek',
      chart: 'statystyki', legit: 'legit', verify: 'tarcza', party: 'konfetti', gift: 'prezent', pencil: 'olowek', settings: 'ustawienia',
      medal: 'medal', crown: 'korona', rocket: 'rakieta', fire: 'rakieta', plus: 'pos_plus', minus: 'zakaz', scroll: 'zwoj', transcript: 'lista',
      claim: 'klodka', refund: 'odswiez', handshake: 'like', link: 'e27', wave: 'dziekujemy', idea: 'pomysl', paid: 'kasa', megaphone: 'czat',
      hammer: 'mlotek', ban: 'zakaz', invite: 'invite', leave: 'leave', folder: 'e29', bot: 'pos_bot', discord: 'pos_discord',
      support: 'pos_support', puzzle: 'puzzle', computer: 'pos_komputer', thumb: 'like', review: 'opinie', pin: 'e25', exchange: 'odswiez', calc: 'statystyki',
      blik: 'e30', przelew: 'bank', paypal: 'e31', psc: 'e21', mypsc: 'e21', revolut: 'revolut', ltc: 'e19', usdt: 'e24', crypto: 'e24', card: 'e32',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera. Zalecany rozmiar 1200×400.
  // Podmień plik w assets/ na swój (ta sama nazwa) i gotowe.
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
    kalkulator: 'assets/banner-kalkulator.png',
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
    opinie: 'assets/banner-opinie.png',
    czylegit: 'assets/banner-czylegit.png',
    embed: 'assets/banner-embed.png',
  },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['{lc} legit checków', '{osoby} osób na serwerze', '{zamowienia} udanych zamówień', 'Kupuj hajs w {nazwa}!'],
  statusEvery: 30,

  // ───────────── SKLEP ─────────────
  shop: {
    open: true, // sklep otwarty (zamknięty = ticket zakupu się nie otworzy, reszta ticketów działa)
  },
  // serwery i tryby z kursem: ile $ serwerowych dostajesz za 1 PLN • min = minimalna kwota zakupu (PLN)
  // Zmienisz to też z Discorda: #panel-zarządzania → Kursy (zapis w data/kursy.json ma pierwszeństwo)
  serwery: {
    lista: [
      { id: 'anarchia_ls', serwer: 'Anarchia', tryb: 'LifeSteal', kurs: 150000, min: 5 },
      { id: 'anarchia_box', serwer: 'Anarchia', tryb: 'BoxPvP', kurs: 2000000, min: 5 },
      { id: 'minestar_sur', serwer: 'Minestar', tryb: 'Survival', kurs: 80000, min: 10 },
      { id: 'rapy_ls', serwer: 'Rapy', tryb: 'LifeSteal', kurs: 120000, min: 5 },
      { id: 'pyk_box', serwer: 'PykMC', tryb: 'BoxPvP', kurs: 1500000, min: 5 },
    ],
    minDefault: 5, // minimum, gdy serwer nie ma własnego
    przyklady: [10, 25, 50], // przykłady w karcie serwera: „za 10.00 PLN dostajesz …”
  },
  // metody płatności • fee = prowizja w % (zmniejsza to, ile $ dostajesz) – 0 = bez prowizji
  metody: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'przelew', name: 'Przelew', emoji: 'przelew', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 5 },
    { id: 'psc', name: 'Paysafecard', emoji: 'psc', fee: 10 },
    { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 15 },
    { id: 'ltc', name: 'Litecoin', emoji: 'ltc', fee: 0 },
  ],

  // ───────────── POWIADOMIENIA ─────────────
  notify: {
    card: true, // karta zamówienia na #zamówienia (ping roli Sprzedawca + przycisk Przejmij)
    ping: true, // ping roli Sprzedawca w nowym tickecie (wiadomość znika po chwili)
    dm: true, // PV do każdego sprzedawcy o nowym zamówieniu
    client: true, // PV do klienta przy każdej zmianie statusu (przejęte, zmienione, opłacone)
    restock: true, // ogłoszenie na #ogłoszenia, gdy kurs serwera pójdzie w górę (więcej $ za 1 PLN, ping roli Kursy)
  },

  // ───────────── ZAZNACZ REAKCJE (role za reakcję) ─────────────
  // Bot sam dodaje reakcje pod panelem. Klient klika reakcję = dostaje rolę, odznacza = rola znika.
  reactionRoles: [
    { key: 'rr_kursy', name: 'Kursy', emoji: 'dolar', opis: 'Info, gdy __kursy__ idą w górę.' },
    { key: 'rr_promo', name: 'Promocje', emoji: 'tag', opis: 'Promki i __kody rabatowe__.' },
    { key: 'rr_konkurs', name: 'Konkursy', emoji: 'gift', opis: 'Konkursy i __rozdania__ hajsu.' },
    { key: 'rr_news', name: 'Ogłoszenia', emoji: 'megaphone', opis: 'Nowości i __zmiany__ na serwerze.' },
    { key: 'rr_partner', name: 'Partnerstwa', emoji: 'handshake', opis: 'Nowe __partnerstwa__ i serwery.' },
  ],

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    enabled: true, // bez weryfikacji widać tylko #weryfikacja (wyłączone = rola Zweryfikowany od razu po wejściu)
    captcha: false, // true = szybkie działanie (np. 4 + 7) w okienku • false = jeden klik i „Pomyślnie zweryfikowano”
    minAccountDays: 0, // konto młodsze niż X dni = odmowa (0 = bez limitu)
  },

  // ───────────── RANGI ZA WYDANĄ KWOTĘ (nadają się same) ─────────────
  ranks: [
    { key: 'rank1', name: 'Kopacz', min: 50, color: 0x99f6e4 },
    { key: 'rank2', name: 'Górnik', min: 200, color: 0x2dd4bf },
    { key: 'rank3', name: 'Diamentowy Klient', min: 500, color: 0x0d9488 },
  ],

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    enabled: true,
    fakeDays: 7, // konto młodsze niż X dni = „fałszywe” zaproszenie (nie liczy się)
    announce: true, // wiadomość na #zaproszenia przy każdym wejściu
    leaveLog: true, // wyjście z serwera → log
    // role dostaje sam bot • claim: true = nagrodę wydaje administracja (odbiór na tickecie „Odbiór Nagrody”)
    rewards: [
      { count: 5, role: 'Werbownik', color: 0x99f6e4, text: 'rola **Werbownik**' },
      { count: 15, role: 'Rekruter', color: 0x2dd4bf, text: '`10.00 PLN` do wydania __w sklepie__', claim: true },
      { count: 30, role: 'Ambasador', color: 0x0d9488, text: '`30.00 PLN` do wydania __w sklepie__', claim: true },
    ],
  },

  // ───────────── PARTNERSTWA ─────────────
  partners: {
    minMembers: 100, // wymagania pokazane w panelu
    cooldownDays: 7, // ten sam serwer (link) liczy się raz na X dni
    stawka: 0.5, // ile płacimy realizatorowi za 1 partnerstwo (trafia do rozliczeń)
  },

  // ───────────── ROZLICZENIA ─────────────
  // Sprzedawca przyjmuje kasę od klientów → część zostaje u niego (udzial %), resztę oddaje sklepowi.
  // Realizator partnerstw dostaje stawkę za partnerstwa.
  rozliczenia: {
    udzial: 20, // % sprzedaży, który zostaje u sprzedawcy
  },

  // ───────────── CZY LEGIT ─────────────
  czyLegit: {
    przerwaDni: 7, // przerwa (timeout) za ❌ bez dowodów
    naDowodyGodz: 24, // ile godzin ma osoba z ❌ na wrzucenie dowodów na tickecie
  },

  // ───────────── OPINIE ─────────────
  opinie: {
    stickyDelay: 3, // po ilu sekundach panel „Wystaw opinię” wraca na dół kanału
    cooldownGodz: 24, // jedna opinia na X godzin od jednej osoby
  },

  // ───────────── DZIENNE LC ─────────────
  daily: {
    enabled: true, // codziennie po północy raport z poprzedniego dnia na #dzienne-lc
  },

  // ───────────── STATYSTYKI ─────────────
  stats: { every: 5 }, // co ile minut odświeża się panel #statystyki

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'admin', name: 'Administracja', color: 0x0f766e, hoist: true },
      { key: 'seller', name: 'Sprzedawca', color: 0x22d3c5, hoist: true, mentionable: true }, // mentionable = bot może pingować sprzedawców
      { key: 'partner', name: 'Realizator Partnerstw', color: 0x5eead4, hoist: true, mentionable: true },
      { key: 'client', name: 'Klient', color: 0xa5faec, hoist: true },
      { key: 'member', name: 'Zweryfikowany', color: 0xccfbf1, hoist: false },
      { key: 'blacklist', name: 'Blacklista', color: 0x3f3f46, hoist: false },
    ],
    // typ: verify = widzą tylko niezweryfikowani • public = wszyscy czytają • write = wszyscy piszą • react = czytają i dają reakcje
    //      partner = czytają wszyscy, piszą realizatorzy • staff = administracja + sprzedawcy • admin = tylko administracja
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'verify', emoji: '🛡️', name: 'weryfikacja', type: 'verify' },
        { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'public' },
        { key: 'rules', emoji: '📕', name: 'regulamin', type: 'public' },
        { key: 'reactions', emoji: '🔔', name: 'zaznacz role', type: 'react' },
      ] },
      { key: 'sklep', name: 'Sklep', channels: [
        { key: 'calc', emoji: '🧮', name: 'kalkulator', type: 'public' },
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'client', emoji: '👤', name: 'panel klienta', type: 'public' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: 'legit' },
        { key: 'opinie', emoji: '⭐', name: 'opinie', type: 'react', counter: 'opinie' },
        { key: 'czylegit', emoji: '❓', name: 'czy legit', type: 'react' },
        { key: 'daily', emoji: '📅', name: 'dzienne lc', type: 'public' },
        { key: 'team', emoji: '👑', name: 'nasza kadra', type: 'public' },
        { key: 'stats', emoji: '📊', name: 'statystyki', type: 'public' },
        { key: 'blacklist', emoji: '🏴', name: 'blacklista', type: 'public' },
        { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      ] },
      { key: 'spolecznosc', name: 'Społeczność', channels: [
        { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
        { key: 'partners', emoji: '🤝', name: 'partnerstwa', type: 'partner' },
      ] },
      { key: 'zarzad', name: 'Administracja', private: true, channels: [
        { key: 'admin', emoji: '⚙️', name: 'panel zarządzania', type: 'admin' },
        { key: 'orders', emoji: '🛒', name: 'zamówienia', type: 'staff' },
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
    // nazwa kanału zmienia się sama ze statusem: „🛒︲zakup-nick” → „🔒︲…” → „💸︲…” → „✅︲…”
    status: {
      nowy: { emoji: null, label: 'Czeka na sprzedawcę' }, // null = emotka kategorii
      przejety: { emoji: '🔒', label: 'W realizacji' },
      oplacony: { emoji: '💸', label: 'Opłacone' },
      zrealizowany: { emoji: '✅', label: 'Zrealizowane' },
    },
    // kategorie: prefix = początek ID ticketa (ZAK-0001), zakup = ticket zakupu hajsu, hidden = nie ma go w menu panelu
    // pytania: type 'serwer' / 'metoda' (wybór z listy), 'text' (pole; style short/paragraph, required, display 'block' = osobny blok)
    categories: [
      {
        id: 'zakup', label: 'Zakup', emoji: 'cart', channelEmoji: '🛒', slug: 'zakup', prefix: 'ZAK', kategoria: 'Tickety Zakup', zakup: true, roles: ['seller'], banner: 'zakup',
        opis: 'Kup hajs na wybranym serwerze',
        sekcja: 'Opis Zakupu:',
        intro: 'Sprzedawca **zaraz** się odezwie - zwykle odpisujemy w __kilka minut__.',
        questions: [
          { id: 'kwota', type: 'text', label: 'Za ile chcesz kupić? (PLN)', placeholder: 'np. 20', required: true, max: 10 },
          { id: 'serwer', type: 'serwer', label: 'Serwer i tryb' },
          { id: 'metoda', type: 'metoda', label: 'Metoda płatności' },
          { id: 'nick', type: 'text', label: 'Twój nick w grze', placeholder: 'np. Steve_PL', required: true, max: 32 },
          { id: 'uwagi', type: 'text', label: 'Coś jeszcze? (opcjonalnie)', placeholder: 'np. jestem na spawnie po 18:00', required: false, style: 'paragraph', display: 'block' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', emoji: 'help', channelEmoji: '❓', slug: 'pomoc', prefix: 'POM', kategoria: 'Tickety Pomoc', roles: ['seller'], banner: 'pomoc',
        opis: 'Pytanie, problem albo reklamacja',
        sekcja: 'Informacje O Tickecie:',
        intro: 'Opisz **dokładnie**, co się dzieje - pomożemy __na spokojnie__.',
        questions: [
          { id: 'opis', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'np. nie dostałem hajsu na serwerze', style: 'paragraph', required: true, display: 'block' },
          { id: 'zam', type: 'text', label: 'ID zamówienia (opcjonalnie)', placeholder: 'np. ZAK-0012', required: false, max: 20 },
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
          { id: 'opis', type: 'text', label: 'Szczegóły (opcjonalnie)', placeholder: 'np. hajs na Anarchii LifeSteal', required: false, style: 'paragraph', display: 'block' },
        ],
      },
      {
        id: 'dowody', label: 'Dowody', emoji: 'warn', channelEmoji: '🔎', slug: 'dowody', prefix: 'DOW', kategoria: 'Tickety Dowody', roles: ['admin'], banner: 'czylegit', hidden: true,
        sekcja: 'Informacje O Zgłoszeniu:',
        intro: 'Wrzuć tu **dowody** (zrzuty ekranu, nagrania) - administracja __sprawdzi__ wszystko na spokojnie.',
        questions: [{ id: 'opis', type: 'text', label: 'Co się stało?', placeholder: 'opisz sytuację i dodaj dowody na tickecie', style: 'paragraph', required: true, display: 'block' }],
      },
      {
        id: 'odwolanie', label: 'Odwołanie Od Blacklisty', emoji: 'hammer', channelEmoji: '⚖️', slug: 'odwolanie', prefix: 'ODW', kategoria: 'Tickety Odwołania', roles: ['admin'], banner: 'odwolanie', hidden: true,
        sekcja: 'Informacje O Odwołaniu:',
        intro: 'Administracja **przeczyta** odwołanie i da znać __tutaj__.',
        questions: [{ id: 'powod', type: 'text', label: 'Dlaczego mamy zdjąć blacklistę?', placeholder: 'napisz szczerze, co się stało', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── LEGIT CHECK (kanał #legit-check) ─────────────
  legit: {
    template: '+rep @sprzedawca Kupiłem [Ile $ Serwer Tryb] [Metoda] [Kwota PLN]',
    example: '+rep @Kuba Kupiłem [1.5M$ Anarchia LifeSteal] [BLIK] [10.00 PLN]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'Zakupy', points: ['Kupujesz **tylko** przez __ticket__ - nikt ze sprzedawców nie pisze pierwszy na PV.', 'Płacisz dopiero, gdy sprzedawca **potwierdzi** zamówienie i poda __dane__.', 'Hajs dostajesz na nick z __ticketu__ - **sprawdź** go dwa razy.'] },
    { title: 'Reklamacje', points: ['Problem z zamówieniem zgłaszasz w ciągu **24 godzin**, najlepiej ze __zrzutem ekranu__.', 'Za hajs stracony w grze (śmierć, scam, ban na serwerze) **nie odpowiadamy**.', 'Kody PSC muszą być **pełne i nieużyte** - zużyty kod to __brak zamówienia__.'] },
    { title: 'Zachowanie', points: ['Szanuj ekipę i innych - **zero** __obrażania__ i spamu.', 'Fałszywe legit checki, chargebacki i scam kończą się **lotem** i __blacklistą__.', 'Reakcja na „czy legit” bez dowodów to **przerwa na 7 dni**.'] },
  ],

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Tickety',
      p1: '**Chcesz kupić** hajs na serwer albo potrzebujesz __pomocy__? **Stwórz ticket**, a nasz __zespół__ zajmie się resztą!',
      cta: '**Wybierz** kategorię z menu __**poniżej**__!',
      placeholder: '💡︲Wybierz Kategorię Ticketa!',
      opened: '**Gotowe!** Twój ticket czeka ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej!** Kolejny ticket otworzysz {czas}.',
      shopClosed: 'Sklep jest teraz **zamknięty** - wracamy __niedługo__!',
      blacklisted: 'Jesteś na **blackliście** - możesz tylko __odwołać się__ na kanale blacklisty.',
      badKwota: 'Ups, coś tu nie gra - kwotę wpisz __liczbą__, np. `20`.',
      noServer: 'Tego serwera **już nie ma** w kursach - zerknij na {kalkulator} i wybierz __inny__.',
      minKwota: 'Na {serwer} sprzedajemy od {min} - **podbij** kwotę i spróbuj __jeszcze raz__.',
      claimed: '{staff} **przejął** Twój ticket - __zaraz__ się odezwie!',
      unclaimed: '{staff} **oddał** ticket - zaraz zajmie się nim __ktoś inny__.',
      changed: '**Zamówienie zmienione!** Płacisz {kwota} - dostaniesz {dolary}.',
      paid: '**Płatność dotarła!** {staff} __zaraz__ wyśle Ci {dolary} na serwerze.',
      summon: '**Halo, jesteś tam?** {user}, czekamy na Twoją __odpowiedź__!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}**.',
      noReply: '**Sprzedawcy** się __obijają__? Nikt Ci jeszcze nie odpisał?',
      noReplyCta: '**Kliknij** __**poniżej**__ i **pogoń** sprzedawców do roboty!',
      notified: '{user} **woła** {role} - __zaraz__ ktoś się odezwie!',
      idle: '**Halo, jesteś tam?** {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__!',
      lcAsk: '**Zamówienie zrealizowane!** Dzięki za __zakup__ w **FalityShop**! Będzie nam **mega miło**, jak wystawisz legit checka ➜ {legit}',
      lcAskCta: '**Skopiuj** gotowego legit checka __**poniżej**__ - po wysłaniu ticket **zamknie się sam**.',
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
        zmiana: '**Zamówienie zmienione!** {id}: płacisz {kwota}, dostajesz {dolary}.',
        oplacony: '**Płatność dotarła!** Zamówienie {id} jest __w realizacji__ - hajs zaraz będzie na serwerze.',
      },
    },
    calc: {
      title: 'Kalkulator',
      p1: '**Oblicz**, ile dostaniesz __hajsu__ na wybranym **serwerze**!',
      p2: '**Kliknij** „Oblicz”, wybierz serwer, wpisz kwotę i **wyślij** - resztę policzymy __sami__.',
      cta: 'Pasuje kurs? **Kup od razu** - przycisk __**poniżej**__!',
      calc: 'Oblicz',
      buy: 'Kup Teraz',
      empty: '**Jeszcze** nie ma __kursów__ - administracja doda je w panelu zarządzania.',
      wynikP1: '**Tak wygląda** Twój zakup - policzone __co do dolara__!',
      dostaniesz: 'W Dolarach Serwerowych Dostaniesz',
      wynikCta: '**Pasuje?** Kliknij __**poniżej**__, a ticket otworzy się z **wpisaną kwotą**.',
      changed: '**Lepszy kurs!** Na {serwer} teraz {kurs} (było {stary}) - __więcej hajsu__ za te same pieniądze!',
      changedCta: '**Policz** swój zakup na {kalkulator}!',
    },
    legit: {
      title: 'Legit Check',
      p1: '**Kupiłeś** u nas __hajs__? **Wystaw** legit checka według __wzoru__ - bez wzoru wiadomość __zniknie__ sama.',
      wzor: '**Wzór:**',
      przyklad: '**Przykład:**',
      wrong: 'Coś się **nie zgadza** we wzorze - zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      self: 'Nie możesz wystawić **legit checka** __samemu sobie__.',
      blacklisted: 'Jesteś na **blackliście** - Twoje legit checki __się nie liczą__.',
      record: '**NOWY REKORD!** Dzisiaj mamy `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    daily: {
      title: 'Dzienne LC',
      live: '**Tak idzie** dzisiejszy dzień w **FalityShop** - licznik __leci na żywo__!',
      liveCta: '**Po północy** wpada tu __podsumowanie__ całego dnia.',
      p1: '**W tym dniu** zrealizowaliśmy {transakcje}!',
      p2: '**Łączna kwota** zamówień wyszła: {obrot}',
      thanks: '**Zespół FalityShop** wam __bardzo dziękuje__!',
      none: '**Spokojny dzień** - żadnych __zamówień__. Jutro **nadrabiamy**!',
      record: '**NOWY REKORD DNIA!** Jeszcze nigdy nie było __tylu__ legit checków!',
    },
    verify: {
      title: 'Weryfikacja',
      p1: '**Witamy** na **{serwer}**! **Zweryfikuj się**, aby zobaczyć __cały serwer__.',
      psst: '**Psst...** nie dodamy Cię nigdzie ani nie sprzedamy jako __members__ - **weryfikacja to nie autoryzacja!!**',
      button: 'Kliknij, aby się zweryfikować!',
      question: 'Ile to {a} + {b}?',
      done: '**Pomyślnie zweryfikowano!** Witaj na **{serwer}** - zerknij na {produkty}.',
      wrong: 'Ups, **zły wynik** - kliknij __jeszcze raz__ i spróbuj ponownie.',
      already: '**Już jesteś** zweryfikowany!',
      tooYoung: 'Sorki, Twoje konto jest **za młode** - musi mieć co najmniej `{dni} dni`.',
    },
    welcome: {
      title: 'Witamy',
      p1: '**Hej** {user}! **Widzę**, że do nas __wpadłeś__ - rozgość się!',
      p2: '**Na pewno** Ci się u nas __spodoba__ - mamy nadzieję, że **nie na 1 zakupie** się skończy!',
      psst: '**Psst...** pamiętaj, nieprzestrzeganie {regulamin} wiąże się z **lotem**!',
    },
    rules: {
      title: 'Regulamin',
      p1: '**Będąc** na __naszym serwerze__ akceptujesz **automatycznie** nasz __regulamin__.',
      p2: '**Coś niejasne** albo masz __problem__? Możesz **od razu** do nas napisać.',
      read: 'Kliknij, aby przeczytać regulamin!',
      problem: 'Kliknij, aby zgłosić problem!',
    },
    reactions: {
      title: 'Zaznacz Role',
      p1: '**Chcesz wiedzieć** o wszystkim __pierwszy__? **Zaznacz reakcję** pod tą wiadomością i odbierz __swoje rangi__!',
      cta: '**Odznacz** reakcję, a ranga __zniknie__ sama.',
    },
    team: {
      title: 'Nasza Kadra',
      p1: '**Poznaj** naszych __sprzedawców__ - sprawdź ich **statystyki** i __ostatnie legitki__!',
      cta: '**Kliknij** przycisk __**poniżej**__ i zobacz całą **kadrę**!',
      button: 'Kliknij, aby zobaczyć całą kadrę!',
      placeholder: '💡︲Wybierz Sprzedawcę!',
      pick: '**Wybierz** sprzedawcę z listy __poniżej__!',
      none: '**Jeszcze** nie mamy __sprzedawców__ - nadaj komuś rolę **Sprzedawca**.',
    },
    stats: {
      title: 'Statystyki',
      p1: 'Zobacz, **ile już razem** zrobiliśmy - liczby __nie kłamią__!',
    },
    client: {
      title: 'Panel Klienta',
      p1: '**Chcesz zobaczyć**, ile wydałeś na __naszym__ **Shopie**?',
      cta: '**Wybierz** poniżej opcję z menu __**i się dowiedz**__!',
      placeholder: '💡︲Wybierz, Co Chcesz Sprawdzić!',
      profile: 'Twój Profil',
      history: 'Historia LC',
      tickets: 'Zrealizowane Tickety',
      profileP1: '**Tak wygląda** Twój profil w **FalityShop** - wszystko liczy się __samo__!',
      historyP1: '**Twoja Historia:**',
      ticketsP1: '**Twoje zrealizowane** tickety - od __najnowszego__.',
      maxRank: '**Masz najwyższą** rangę - jesteś __legendą__ sklepu!',
      noHistory: '**Jeszcze** nie wystawiłeś __legit checka__ - pierwszy zakup czeka ➜ {tickety}',
      noTickets: '**Jeszcze** nie masz __zrealizowanych__ ticketów - pierwszy zakup czeka ➜ {tickety}',
    },
    czyLegit: {
      title: 'Czy Legit?',
      p1: '**Uważasz**, że jesteśmy __legit__? **Zostaw reakcję** {tak} pod tą wiadomością!',
      p2: '**Uważasz**, że __nie__ jesteśmy legit? **Przedstaw dowody** - reakcja {nie} otwiera __ticket__ z dowodami.',
      psst: '**Psst...** jeśli dowodów nie będzie - **przerwa na 7 dni**!',
      naNie: '**Dałeś** reakcję {nie} pod __czy legit__? **Wrzuć dowody** na tickecie, który otworzyłem ➜ {kanal} - masz na to {czas}.',
      naNieBezTicketu: '**Dałeś** reakcję {nie} pod __czy legit__? **Wrzuć dowody** na tickecie - masz na to {czas}, inaczej **przerwa na 7 dni**.',
      wTickecie: '**Wrzuć tu dowody** (zrzuty ekranu, nagrania) - masz na to {czas}. Nic nie wrzucisz = **przerwa na 7 dni** sama.',
      kara: '{user} dostał **przerwę na 7 dni** - reakcja {nie} __bez dowodów__.',
      ok: 'Dowody **przyjęte** - {user} __bez kary__.',
    },
    opinie: {
      title: 'Wystaw Opinię',
      p1: 'Wystawiając nam __opinię__ dajesz **innym** znać, co Cię u nas __zadowoliło__.',
      p2: 'Będziemy **__super__** __wdzięczni__ za każdą __wystawioną opinię__ - to buduje zaufanie do naszego sklepu!',
      p3: 'Opinię możesz napisać __klikając__ w przycisk **poniżej**.',
      button: 'Kliknij, aby wystawić opinię!',
      cardTitle: 'Opinia',
      dzieki: '**Dzięki wielkie** za __opinię__! To dla nas **serio dużo** znaczy.',
      cooldown: 'Kolejną **opinię** wystawisz {czas} - dzięki, że __chcesz__!',
      badOcena: 'Ups, coś tu nie gra - wybierz __ocenę__ od `1` do `5`.',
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
      p1: '**Zapraszaj** znajomych i __zgarniaj nagrody__ - nawet **kasę do wydania** w sklepie! **Wyjścia** i __fałszywe konta__ się nie liczą.',
      cta: '**Wybierz** opcję __**poniżej**__ - swoje zaproszenia, __topkę__ albo własny link.',
      placeholder: '💡︲Wybierz, Co Chcesz Zobaczyć!',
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
      p1: '**Kto ile** sprzedał i ile __oddaje__ sklepowi? Wszystko liczy się **samo** - z zamówień, legit checków i __partnerstw__.',
      cta: '**Wybierz** osobę __**poniżej**__, żeby ją **rozliczyć**.',
      placeholder: '💡︲Wybierz Osobę Do Rozliczenia!',
      done: '**Rozliczone!** {user} dostał __podsumowanie__ na PV.',
      dm: '**Twoje rozliczenie** w **FalityShop** jest __gotowe__ - dzięki za robotę!',
      none: '**Nikt** nie ma nic do __rozliczenia__ - czysto!',
    },
    admin: {
      title: 'Panel Zarządzania',
      cta: '**Wybierz**, co chcesz __zmienić__ • aktualizacja {czas}',
      placeholder: '⚙️︲Wybierz, Co Chcesz Zrobić!',
    },
    errors: {
      noPerm: 'Hola hola - to **tylko dla __administracji__**.',
      generic: 'Ups, **coś się wysypało** - spróbuj __za chwilę__, a jak dalej nie działa, pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      noSetup: 'Najpierw **odpal** __/setup__ - brakuje kanałów albo ról.',
      badNumber: 'Ups, coś tu nie gra - wpisz __liczbę__, np. `100`.',
    },
  },
};
