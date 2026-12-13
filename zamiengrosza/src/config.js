// 🪙 ZamieńGrosza︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// Prowizje, blacklistę, exchange otwarty/zamknięty, powiadomienia i weryfikację zmienisz też z Discorda: #panel-zarządzania.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.
// Zasada wyglądu: w tekstach NIE MA zwykłych emotek – wszystkie ikonki to złote emotki z folderu emotki/.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'ZamieńGrosza',
  brandEmoji: '🪙', // emotka w nagłówku (w ramce z kodem własne <:x:id> się nie pokazują – tylko tu zostaje zwykła)
  color: 0xf5b700, // kolor paska przy wiadomościach (złoty grosz)
  year: 2026, // rok w stopce (null = bieżący)
  header: {
    tryb: 'leaf', // 'leaf' = duży napis w ramce, który sam się łamie („🪙︲ZAMIƐŃGROSZA™ × / PROWIZJƐ”) • 'linia' • 'duzy' • 'blok'
    gap: 2, // ile spacji między słowami tytułu i wokół ×
  },
  brandText: 'ZamieńGrosza', // marka w tekście, stopce i kategoriach
  brandHeader: 'ZAMIƐŃGROSZA', // marka w nagłówku (pusta = z name)
  botNick: 'ZamıeńGrosza™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów („prowızjɛ”, „rɛgulamın”)
  channelLettersStart: true, // „ı” także na początku słowa
  brandStyle: 'upper',
  titleStyle: 'upper', // tytuł w nagłówku: WIELKIE litery z Ɛ (PANƐL KLIƐNTA)
  sep: '︲', // separator emotka︲tekst – po KAŻDEJ emotce (w tekście, przyciskach, menu, kanałach)
  sepTight: true, // separator bez spacji dookoła („Emotka︲Tekst”) – pilnuje tego jedno miejsce w kodzie
  emojiWRamce: true, // gdyby gdzieś trafiła zwykła emotka – dostaje ramkę `…`
  footerMode: 'leaf', // stopka „logo • ZamieńGrosza™ © 2026” ('aqua' = „logo © 2026 Marka™ × Sekcja”)
  footerSmall: true, // stopka małym, szarym tekstem (-#)
  sekcja: '###', // wielkość nagłówków sekcji w tickecie („Informacje O Kliencie:”)
  menuOpisy: true, // opisy pod opcjami menu
  channelPrefix: 'ǀǀ', // początek nazw kanałów („ǀǀ💸︲prowızjɛ”)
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
  // Zwykłe emoji poniżej to tylko zapas – bot przy starcie podmienia je na ZŁOTE emotki z folderu emotki/ (emotki aplikacji).
  emojis: {
    logo: '🪙', arrow: '➡️', cart: '🛒', basket: '🧺', money: '💵', wallet: '👛', package: '📦', tag: '🏷️', help: '❔', warn: '⚠️',
    heart: '❤️', hearts: '💕', search: '🔍', ticket: '🎫', lock: '🔒', unlock: '🔓', user: '👤', users: '👥', info: 'ℹ️', number: '🔢',
    time: '⏰', calendar: '📅', star: '⭐', ok: '✅', no: '❌', bell: '🔔', chart: '📊', legit: '✅', verify: '🛡️', party: '🎉',
    gift: '🎁', pencil: '✏️', settings: '⚙️', medal: '🏅', crown: '👑', rocket: '🚀', fire: '🔥', plus: '➕', minus: '➖', scroll: '📜',
    transcript: '📄', claim: '🙋', refund: '🔁', handshake: '🤝', link: '🔗', wave: '👋', idea: '💡', paid: '💸', megaphone: '📢',
    hammer: '🔨', ban: '🚫', invite: '📨', leave: '🚪', folder: '📁', bot: '🤖', discord: '💬', support: '🎧', puzzle: '🧩',
    computer: '🖥️', thumb: '👍', review: '📝', pin: '📌', exchange: '🔄', calc: '🧮',
    blik: '📱', przelew: '🏦', paypal: '🅿️', psc: '💳', mypsc: '💳', revolut: '💳', ltc: '🪙', usdt: '🪙', crypto: '🪙', card: '💳',
  },

  // złote emotki w kafelkach (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'zg_',
    files: {
      logo: 'logo', arrow: 'arrow', cart: 'koszyk', basket: 'koszyk', money: 'kasa', wallet: 'kasa', package: 'paczka', tag: 'lista', help: 'pytajnik',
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
    wymiana: 'assets/banner-wymiana.png',
    pomoc: 'assets/banner-pomoc.png',
    partnerstwo: 'assets/banner-partnerstwo.png',
    odwolanie: 'assets/banner-odwolanie.png',
    nagroda: 'assets/banner-nagroda.png',
    legit: 'assets/banner-legit.png',
    weryfikacja: 'assets/banner-weryfikacja.png',
    powitalnia: 'assets/banner-powitalnia.png',
    regulamin: 'assets/banner-regulamin.png',
    prowizje: 'assets/banner-prowizje.png',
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
  status: ['{lc} legit checków', '{osoby} osób na serwerze', '{zamowienia} udanych wymian', 'Wymieniaj z {nazwa}!'],
  statusEvery: 30,

  // ───────────── EXCHANGE ─────────────
  shop: {
    open: true, // exchange otwarty (zamknięty = ticket wymiany się nie otworzy, reszta ticketów działa)
  },
  exchange: {
    // metody wymiany – emoji to klucz z emojis
    methods: [
      { id: 'blik', name: 'BLIK', emoji: 'blik' },
      { id: 'przelew', name: 'Przelew', emoji: 'przelew' },
      { id: 'paypal', name: 'PayPal', emoji: 'paypal' },
      { id: 'revolut', name: 'Revolut', emoji: 'revolut' },
      { id: 'psc', name: 'Paysafecard', emoji: 'psc' },
      { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc' },
      { id: 'ltc', name: 'Litecoin', emoji: 'ltc' },
      { id: 'usdt', name: 'USDT', emoji: 'usdt' },
    ],
    // prowizja w % dla pary „Z czego” → „Na co” • brak pary = tej wymiany nie robimy
    // Zmienisz to też z Discorda: #panel-zarządzania → Prowizje (zapis w data/exchange.json ma pierwszeństwo)
    fees: {
      blik: { paypal: 5, revolut: 3, ltc: 4, usdt: 4 },
      przelew: { blik: 2, paypal: 5, revolut: 3, ltc: 4, usdt: 4 },
      paypal: { blik: 8, przelew: 8, revolut: 8, ltc: 7, usdt: 7 },
      revolut: { blik: 3, przelew: 3, paypal: 6, ltc: 4, usdt: 4 },
      psc: { blik: 15, przelew: 15, paypal: 18, revolut: 15, ltc: 15, usdt: 15 },
      mypsc: { blik: 20, przelew: 20, ltc: 20, usdt: 20 },
      ltc: { blik: 4, przelew: 4, paypal: 7, revolut: 4, usdt: 2 },
      usdt: { blik: 4, przelew: 4, paypal: 7, revolut: 4, ltc: 2 },
    },
    min: { psc: 20, mypsc: 30 }, // minimalna kwota wymiany dla metody „Z czego” (PLN)
    minDefault: 10, // minimum dla reszty metod
    example: 100, // przykład w karcie metody: „ze 100.00 PLN dostajesz …”
  },

  // ───────────── POWIADOMIENIA ─────────────
  notify: {
    card: true, // karta wymiany na #nowe-wymiany (ping roli Exchanger + przycisk Przejmij)
    ping: true, // ping roli Exchanger w nowym tickecie (wiadomość znika po chwili)
    dm: true, // PV do każdego exchangera o nowej wymianie
    client: true, // PV do klienta przy każdej zmianie statusu (przejęta, zmieniona kwota, środki otrzymane)
    restock: true, // ogłoszenie na #ogłoszenia, gdy zmieni się prowizja (ping roli Kursy)
  },

  // ───────────── ZAZNACZ REAKCJE (role za reakcję) ─────────────
  // Bot sam dodaje reakcje pod panelem. Klient klika reakcję = dostaje rolę, odznacza = rola znika.
  reactionRoles: [
    { key: 'rr_kursy', name: 'Kursy', emoji: 'exchange', opis: 'Info, gdy __prowizje__ idą w dół.' },
    { key: 'rr_promo', name: 'Promocje', emoji: 'tag', opis: 'Wymiany __bez prowizji__ i kody.' },
    { key: 'rr_konkurs', name: 'Konkursy', emoji: 'gift', opis: 'Konkursy i __rozdania__ hajsu.' },
    { key: 'rr_news', name: 'Ogłoszenia', emoji: 'megaphone', opis: 'Nowości i __zmiany__ na serwerze.' },
    { key: 'rr_partner', name: 'Partnerstwa', emoji: 'handshake', opis: 'Nowe __partnerstwa__ i serwery.' },
  ],

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    enabled: true, // bez weryfikacji widać tylko #weryfikacja (wyłączone = rola Zweryfikowany od razu po wejściu)
    captcha: true, // szybkie działanie (np. 4 + 7) w okienku – odsiewa boty
    minAccountDays: 0, // konto młodsze niż X dni = odmowa (0 = bez limitu)
  },

  // ───────────── RANGI ZA WYMIENIONĄ KWOTĘ (nadają się same) ─────────────
  ranks: [
    { key: 'rank1', name: 'Brązowy Grosz', min: 100, color: 0xcd7f32 },
    { key: 'rank2', name: 'Srebrny Grosz', min: 500, color: 0xc0c7d0 },
    { key: 'rank3', name: 'Złoty Grosz', min: 2000, color: 0xffd23f },
  ],

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    enabled: true,
    fakeDays: 7, // konto młodsze niż X dni = „fałszywe” zaproszenie (nie liczy się)
    announce: true, // wiadomość na #zaproszenia przy każdym wejściu
    leaveLog: true, // wyjście z serwera → log
    // role dostaje sam bot • claim: true = nagrodę wydaje administracja (odbiór na tickecie „Odbiór Nagrody”)
    rewards: [
      { count: 5, role: 'Grosik', color: 0xfde68a, text: 'rola **Grosik**' },
      { count: 15, role: 'Skarbnik', color: 0xf5b700, text: '`50.00 PLN` wymiany __bez prowizji__', claim: true },
      { count: 30, role: 'Bankier', color: 0xb45309, text: '`150.00 PLN` wymiany __bez prowizji__', claim: true },
    ],
  },

  // ───────────── PARTNERSTWA ─────────────
  partners: {
    minMembers: 100, // wymagania pokazane w panelu
    cooldownDays: 7, // ten sam serwer (link) liczy się raz na X dni
    stawka: 0.5, // ile płacimy realizatorowi za 1 partnerstwo (trafia do rozliczeń)
  },

  // ───────────── ROZLICZENIA ─────────────
  // Exchanger robi wymiany za swoje środki i zbiera prowizję → oddaje serwerowi część prowizji, a resztę zostawia sobie.
  // Realizator partnerstw dostaje stawkę za partnerstwa.
  rozliczenia: {
    udzial: 50, // % zebranej prowizji, który zostaje u exchangera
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
      { key: 'admin', name: 'Administracja', color: 0xb45309, hoist: true },
      { key: 'seller', name: 'Exchanger', color: 0xf5b700, hoist: true, mentionable: true }, // mentionable = bot może pingować exchangerów
      { key: 'partner', name: 'Realizator Partnerstw', color: 0xfbbf24, hoist: true, mentionable: true },
      { key: 'client', name: 'Klient', color: 0xfde68a, hoist: true },
      { key: 'member', name: 'Zweryfikowany', color: 0xfef3c7, hoist: false },
      { key: 'blacklist', name: 'Blacklista', color: 0x3f3f46, hoist: false },
    ],
    // typ: verify = widzą tylko niezweryfikowani • public = wszyscy czytają • write = wszyscy piszą • react = czytają i dają reakcje
    //      partner = czytają wszyscy, piszą realizatorzy • staff = administracja + exchangerzy • admin = tylko administracja
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'verify', emoji: '🛡️', name: 'weryfikacja', type: 'verify' },
        { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'public' },
        { key: 'rules', emoji: '📕', name: 'regulamin', type: 'public' },
        { key: 'reactions', emoji: '🔔', name: 'zaznacz role', type: 'react' },
      ] },
      { key: 'exchange', name: 'Exchange', channels: [
        { key: 'exchange', emoji: '💸', name: 'prowizje', type: 'public' },
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'client', emoji: '💳', name: 'panel klienta', type: 'public' },
        { key: 'team', emoji: '✨', name: 'exchangerzy', type: 'public' },
        { key: 'stats', emoji: '📊', name: 'statystyki', type: 'public' },
        { key: 'legit', emoji: '⭐', name: 'opinie', type: 'write', counter: 'legit' },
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
        { key: 'orders', emoji: '🔔', name: 'nowe wymiany', type: 'staff' },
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
    noReplyMinutes: 10, // po ilu minutach bez odpowiedzi exchangera: „Nikt jeszcze Ci nie odpisał?”
    idleHours: 24, // klient milczy X godzin po odpowiedzi exchangera → przypomnienie
    idleCloseHours: 12, // … a po kolejnych X godzinach ticket zamyka się sam
    // nazwa kanału zmienia się sama ze statusem: „💱︲wymiana-nick” → „🔒︲…” → „💸︲…” → „✅︲…”
    status: {
      nowy: { emoji: null, label: 'Czeka na exchangera' }, // null = emotka kategorii
      przejety: { emoji: '🔒', label: 'W realizacji' },
      oplacony: { emoji: '💸', label: 'Środki otrzymane' },
      zrealizowany: { emoji: '✅', label: 'Wymienione' },
    },
    // kategorie: prefix = początek ID ticketa (WYM-0001), exchange = ticket wymiany, hidden = nie ma go w menu panelu
    // pytania: type 'z' / 'na' (wybór metody), 'text' (pole; style short/paragraph, required, display 'block' = osobny blok)
    categories: [
      {
        id: 'wymiana', label: 'Wymiana', emoji: 'exchange', channelEmoji: '💱', slug: 'wymiana', prefix: 'WYM', kategoria: 'Tickety Wymiana', exchange: true, roles: ['seller'], banner: 'wymiana',
        opis: 'Wymień szmal z jednej metody na drugą',
        sekcja: 'Informacje O Wymianie:',
        intro: 'Exchanger **zaraz** się odezwie - zwykle odpisujemy w __kilka minut__.',
        questions: [
          { id: 'kwota', type: 'text', label: `Ile chcesz wymienić? (PLN)`, placeholder: 'np. 100', required: true, max: 10 },
          { id: 'z', type: 'z', label: 'Z czego wymieniasz?' },
          { id: 'na', type: 'na', label: 'Na co wymieniasz?' },
          { id: 'uwagi', type: 'text', label: 'Coś jeszcze? (opcjonalnie)', placeholder: 'np. wypłata na konto w Revolucie', required: false, style: 'paragraph', display: 'block' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', emoji: 'help', channelEmoji: '❓', slug: 'pomoc', prefix: 'POM', kategoria: 'Tickety Pomoc', roles: ['seller'], banner: 'pomoc',
        opis: 'Pytanie, problem albo reklamacja',
        sekcja: 'Informacje O Tickecie:',
        intro: 'Opisz **dokładnie**, co się dzieje - pomożemy __na spokojnie__.',
        questions: [
          { id: 'opis', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'np. nie dostałem wypłaty z wymiany', style: 'paragraph', required: true, display: 'block' },
          { id: 'zam', type: 'text', label: 'ID wymiany (opcjonalnie)', placeholder: 'np. WYM-0012', required: false, max: 20 },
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
          { id: 'opis', type: 'text', label: 'Szczegóły (opcjonalnie)', placeholder: 'np. wymiana PSC na BLIK bez prowizji', required: false, style: 'paragraph', display: 'block' },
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
    template: '+rep @exchanger Wymiana [Z Czego ➜ Na Co] [Kwota PLN]',
    example: '+rep @Kuba Wymiana [Paysafecard ➜ BLIK] [100.00 PLN]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'Wymiany', points: ['Wymiany robisz **tylko** przez __ticket__ - nikt z exchangerów nie pisze pierwszy na PV.', 'Wysyłasz środki dopiero, gdy exchanger **potwierdzi** wymianę i poda __dane__.', 'Po wymianie wystaw **legit checka** na kanale __opinii__.'] },
    { title: 'Prowizje i reklamacje', points: ['Obowiązuje prowizja z kanału __prowizji__ - bot liczy ją **sam** w tickecie.', 'Problem z wymianą zgłaszasz w ciągu **24 godzin**, najlepiej ze __zrzutem ekranu__.', 'Kody PSC muszą być **pełne i nieużyte** - zużyty kod to __brak wypłaty__.'] },
    { title: 'Zachowanie', points: ['Szanuj ekipę i innych - **zero** __obrażania__ i spamu.', 'Fałszywe legit checki, chargebacki i scam kończą się **blacklistą**.', 'Reklama innych exchange bez __partnerstwa__ jest zabroniona.'] },
  ],

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Tickety',
      p1: '**Hejka!** Chcesz **wymienić szmal** albo po prostu potrzebujesz __pomocy__? **Stwórz ticket**, a __administracja__ się Tobą zajmie!',
      cta: '**Utwórz ticketa** __**poniżej**__, a my **zajmiemy się resztą**!',
      placeholder: '💡︲Wybierz Kategorię Ticketa!',
      opened: '**Gotowe!** Twój ticket czeka ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej!** Kolejny ticket otworzysz {czas}.',
      shopClosed: 'Exchange jest teraz **zamknięty** - wracamy __niedługo__!',
      blacklisted: 'Jesteś na **blackliście** - możesz tylko __odwołać się__ na kanale blacklisty.',
      badKwota: 'Ups, coś tu nie gra - kwotę wpisz __liczbą__, np. `100`.',
      samePair: 'Wymiana na **to samo**? Wybierz __inną__ metodę w polu „Na co”.',
      noPair: 'Tej wymiany **nie robimy** - zerknij na {prowizje} i wybierz __inną parę__.',
      minKwota: 'Wymiana z {metoda} działa od {min} - **podbij** kwotę i spróbuj __jeszcze raz__.',
      claimed: '{staff} **przejął** Twój ticket - __zaraz__ się odezwie!',
      unclaimed: '{staff} **oddał** ticket - zaraz zajmie się nim __ktoś inny__.',
      changed: '**Wymiana zmieniona!** Kwota {kwota} . prowizja {prowizja} - dostaniesz {wyplata}.',
      paid: '**Środki dotarły!** {staff} __zaraz__ wyśle Ci {wyplata}.',
      summon: '**Halo, jesteś tam?** {user}, czekamy na Twoją __odpowiedź__!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}**.',
      noReply: '**Exchangerzy** się __obijają__? Nikt Ci jeszcze nie odpisał?',
      noReplyCta: '**Kliknij** __**poniżej**__ i **pogoń** exchangerów do roboty!',
      notified: '{user} **woła** {role} - __zaraz__ ktoś się odezwie!',
      idle: '**Halo, jesteś tam?** {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__!',
      done: '**Wymiana zrobiona!** Wystaw **legit checka** ➜ {legit} - ticket zamknie się __sam__.',
      doneDm: '**Wymiana zrobiona!** **Skopiuj** legit checka i wyślij go na {legit} - ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? **Wbijaj śmiało!**',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** bardzo nam pomaga!',
      rated: '**Dzięki** za __ocenę__!',
      lcClose: '**Legit check** wystawiony! Ticket **zamknie się sam** {czas}.',
      orderDm: '**Nowa wymiana** czeka na exchangera!',
      taken: '**Przejęte!** Ticket ➜ {kanal}',
      takenAlready: 'Tę wymianę **już przejął** {staff}.',
      statusDm: {
        przejety: '{staff} **przejął** Twoją wymianę {id} - __zaraz__ się odezwie!',
        zmiana: '**Wymiana zmieniona!** {id}: wysyłasz {kwota}, dostajesz {wyplata}.',
        oplacony: '**Środki dotarły!** Wymiana {id} jest __w realizacji__ - zaraz dostaniesz wypłatę.',
      },
    },
    exchange: {
      title: 'Prowizje',
      p1: '**Ile kosztuje** wymiana? Tu masz __wszystkie prowizje__ - **bez ukrytych opłat**, liczymy uczciwie!',
      cta: '**Wybierz**, z czego wymieniasz, albo od razu **policz** wymianę __**poniżej**__!',
      placeholder: '💡︲Z Czego Wymieniasz?',
      calc: 'Oblicz Wymianę',
      ticket: 'Stwórz Ticket',
      fromP1: '**Wymieniasz** z {metoda}? Tyle bierzemy __prowizji__ - przykład liczony **od {przyklad}**.',
      fromCta: '**Policz** dokładnie albo od razu **stwórz ticket** __**poniżej**__!',
      calcP1: '**Tak wygląda** Twoja wymiana - wszystko policzone __do grosza__!',
      calcCta: '**Pasuje?** Kliknij __**poniżej**__, a ticket otworzy się z **wpisaną kwotą**.',
      calcTicket: 'Stwórz Ticket Z Tą Wymianą',
      changed: '**Nowe prowizje!** {para} teraz tylko {fee} - __wymieniaj taniej__!',
    },
    legit: {
      title: 'Legit Check',
      p1: '**Wymieniłeś** u nas __szmal__? **Wystaw** legit checka według __wzoru__ - bez wzoru wiadomość __zniknie__ sama.',
      wzor: '**Wzór:**',
      przyklad: '**Przykład:**',
      wrong: 'Coś się **nie zgadza** we wzorze - zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      self: 'Nie możesz wystawić **legit checka** __samemu sobie__.',
      blacklisted: 'Jesteś na **blackliście** - Twoje legit checki __się nie liczą__.',
      record: '**NOWY REKORD!** Dzisiaj mamy `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    daily: {
      title: 'Dzienne LC',
      live: '**Tak idzie** dzisiejszy dzień w **ZamieńGrosza™** - licznik __leci na żywo__!',
      liveCta: '**Po północy** wpada tu __podsumowanie__ całego dnia.',
      p1: '**Tak minął** {dzien} w **ZamieńGrosza™** - dzięki, że __wymieniacie z nami__!',
      none: '**Spokojny dzień** - żadnych __legit checków__. Jutro **nadrabiamy**!',
      record: '**NOWY REKORD DNIA!** Jeszcze nigdy nie było __tylu__ legit checków!',
    },
    verify: {
      title: 'Weryfikacja',
      p1: '**Hej!** Naciśnij przycisk __poniżej__, żeby się **zweryfikować**. Dzięki temu dostaniesz **pełny dostęp** do __wszystkich__ kanałów.',
      cta: '**Spokojnie** - nie __sprzedamy__ Cię jako membera i **nigdzie** Cię nie dodamy!',
      button: 'Kliknij, aby się zweryfikować!',
      question: 'Ile to {a} + {b}?',
      done: '**Gotowe!** Witaj na **{serwer}** - zerknij na {produkty}.',
      wrong: 'Ups, **zły wynik** - kliknij __jeszcze raz__ i spróbuj ponownie.',
      already: '**Już jesteś** zweryfikowany!',
      tooYoung: 'Sorki, Twoje konto jest **za młode** - musi mieć co najmniej `{dni} dni`.',
    },
    welcome: {
      title: 'Witamy',
      p1: '**Siema** {user}! Witaj na **ZamieńGrosza™** - tu __wymienisz szmal__ szybko i bez stresu!',
      cta: '**Zajrzyj** na {regulamin} i {produkty} - __prowizje__ już czekają!',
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
      title: 'Exchangerzy',
      p1: '**Poznaj** naszych __exchangerów__! Wybierz osobę z listy, żeby zobaczyć jej **statystyki** i **ostatnie legitki**.',
      cta: '**Wybierz** exchangera z listy __**poniżej**__!',
      button: 'Kliknij, aby zobaczyć wszystkich exchangerów!',
      placeholder: '💡︲Wybierz Exchangera!',
      pick: '**Wybierz** exchangera z listy __poniżej__!',
      none: '**Jeszcze** nie mamy __exchangerów__ - nadaj komuś rolę **Exchanger**.',
    },
    stats: {
      title: 'Statystyki',
      p1: 'Zobacz, **ile już razem** wymieniliśmy - liczby __nie kłamią__!',
    },
    client: {
      title: 'Panel Klienta',
      p1: '**Ciekawi Cię**, ile już u nas **wymieniłeś**? Albo **chcesz zobaczyć** topkę __najlepszych__ klientów?',
      cta: '**Wybierz** interesującą Cię **opcję** __**poniżej**__!',
      placeholder: '💡︲Wybierz, Co Chcesz Sprawdzić!',
      stats: 'Twoje Statystyki',
      history: 'Twoje Wymiany',
      top: 'Topka Klientów',
      noHistory: '**Jeszcze** nic u nas nie __wymieniłeś__ - pierwszy ticket czeka ➜ {tickety}',
      noTop: '**Topka** jest jeszcze __pusta__ - bądź pierwszy!',
    },
    blacklist: {
      title: 'Blacklista',
      remove: 'Kliknij, aby usunąć blacklistę!',
      appeal: 'Kliknij, aby odwołać się od blacklisty!',
      removed: 'Blacklista **zdjęta** - {user} może znowu __wymieniać__.',
      notYou: 'Odwołać się może **tylko** osoba z __tej__ blacklisty.',
    },
    invites: {
      title: 'Zaproszenia',
      p1: '**Zapraszaj** znajomych i __zgarniaj nagrody__ - nawet wymiany **bez prowizji**! **Wyjścia** i __fałszywe konta__ się nie liczą.',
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
      p1: '**Kto ile** wymienił i ile __prowizji__ oddaje? Wszystko liczy się **samo** - z wymian, legit checków i __partnerstw__.',
      cta: '**Wybierz** osobę __**poniżej**__, żeby ją **rozliczyć**.',
      placeholder: '💡︲Wybierz Osobę Do Rozliczenia!',
      done: '**Rozliczone!** {user} dostał __podsumowanie__ na PV.',
      dm: '**Twoje rozliczenie** w **ZamieńGrosza™** jest __gotowe__ - dzięki za robotę!',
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
