// 🍃 AstraShop ˈ CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {liczba} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'AstraShop',
  brandEmoji: '🍃', // emotka w nagłówku (tylko zwykłe emoji – w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x22c55e, // kolor paska przy wiadomościach (zielony)
  year: 2026, // rok w stopce (null = bieżący)
  headerPad: 22, // ile spacji przed emotką w 1. linii nagłówka (wyśrodkowanie)
  brandStyle: 'upper', // nazwa w nagłówku: 'upper' = ASTRASHOP™ • 'smallcaps' = Aꜱᴛʀᴀꜱhᴏᴘ™ • 'plain' = AstraShop™
  sep: 'ˈ', // separator emotka ˈ tekst (U+02C8)
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  footerSmall: true, // stopka małym tekstem (-#)
  channelPrefix: '││', // początek nazw kanałów (wygląda jak „||”; zwykłe | Discord potrafi wyciąć)
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról / kategorii – puste = bierze z data/setup.json (po /setup)
  ids: {
    channels: { welcome: '', invites: '', tickets: '', pricing: '', promos: '', legit: '', logs: '', transcripts: '' },
    categories: { tickets: '' },
    roles: { staff: '', client: '', member: '', promoPing: '' },
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:nitro:123…>' albo animowaną '<a:strzalka:123…>'.
  // Te, które zostawisz jako zwykłe emoji, bot przy starcie podmieni na Twoje zielone emotki (folder emotki/ → emotki aplikacji).
  emojis: {
    logo: '🍃',
    cart: '🛒',
    arrow: '»',
    search: '🔍',
    money: '💵',
    card: '💳',
    ticket: '🎫',
    nitro: '🎁',
    boost: '🚀',
    decor: '✨',
    gift: '🎁',
    help: '🆘',
    job: '💼',
    other: '📂',
    repair: '🔁',
    lock: '🔒',
    unlock: '🔓',
    user: '👤',
    users: '👥',
    number: '🔢',
    time: '⏰',
    calendar: '📅',
    star: '⭐',
    ok: '✅',
    no: '❌',
    wait: '⏳',
    crown: '👑',
    info: 'ℹ️',
    bell: '🔔',
    chart: '📊',
    shield: '🛡️',
    legit: '✅',
    party: '🎉',
    pencil: '✏️',
    settings: '⚙️',
    heart: '💚',
    chat: '💬',
    warn: '⚠️',
    medal: '🏅',
    box: '📦',
    refresh: '🔄',
    invite: '📨',
    link: '🔗',
    fire: '🔥',
    tag: '🏷️',
    scroll: '📜',
    wave: '👋',
    claim: '🙋',
    plus: '➕',
    minus: '➖',
    transcript: '📄',
    folder: '📁',
    blik: '📱',
    psc: '💳',
    paypal: '🅿️',
    ltc: '🪙',
    crypto: '🪙',
    visa: '💳',
    gpay: '📱',
  },
  medals: ['🥇', '🥈', '🥉'],

  // Twoje emotki (folder emotki/) wgrywane przy starcie jako emotki aplikacji z prefiksem – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'as_',
    files: {
      logo: 'logo', cart: 'koszyk', arrow: 'arrow', search: 'lupa', money: 'kasa', card: 'e32', ticket: 'ticket', nitro: 'pos_discord',
      boost: 'rakieta', decor: 'konfetti', gift: 'prezent', help: 'pytajnik', job: 'pos_support', other: 'e29', repair: 'odswiez',
      lock: 'klodka', unlock: 'klodka_otwarta', user: 'osoba', users: 'members', number: 'lista', time: 'zegar', calendar: 'kalendarz',
      star: 'gwiazda', ok: 'check', no: 'x', wait: 'zegar', crown: 'korona', info: 'info', bell: 'dzwonek', chart: 'statystyki',
      shield: 'tarcza', legit: 'legit', party: 'konfetti', pencil: 'olowek', settings: 'ustawienia', heart: 'serce', chat: 'czat',
      warn: 'ostrzezenie', medal: 'medal', box: 'paczka', refresh: 'odswiez', invite: 'pos_plus', link: 'e27', fire: 'konfetti', tag: 'lista',
      scroll: 'zwoj', wave: 'dziekujemy', claim: 'osoba', plus: 'pos_plus', minus: 'zakaz', transcript: 'zwoj', folder: 'e29',
      blik: 'e30', psc: 'e21', paypal: 'e31', ltc: 'e19', crypto: 'e24', visa: 'e32', gpay: 'e33',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    witamy: 'assets/banner-witamy.png',
    zaproszenia: 'assets/banner-zaproszenia.png',
    tickety: 'assets/banner-tickety.png',
    ticket: 'assets/banner-ticket.png',
    legit: 'assets/banner-legit.png',
    cennik: 'assets/banner-cennik.png',
    promocje: 'assets/banner-promocje.png',
    embed: 'assets/banner-embed.png',
  },
  // napisy na banerach (npm run banners)
  bannerTitles: {
    witamy: 'WITAMY', zaproszenia: 'ZAPROSZENIA', tickety: 'STWÓRZ TICKET', ticket: 'TICKET', legit: 'LEGIT CHECK',
    cennik: 'CENNIK', promocje: 'PROMOCJE', embed: 'ASTRASHOP',
  },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['🎫 ˈ {nazwa} × Tickety', '🎁 ˈ Najtańsze Nitro w mieście', '✅ ˈ {lc} legit checków', '👥 ˈ {osoby} osób na serwerze', '🎄 ˈ Świąteczne promki trwają!'],
  statusEvery: 30,

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'staff', name: 'Obsługa', color: 0x22c55e, hoist: true },
      { key: 'client', name: 'Klient', color: 0x86efac, hoist: false },
      { key: 'member', name: 'Członek', color: 0x94a3b8, hoist: false },
      { key: 'promoPing', name: 'Ping Promocje', color: 0xf59e0b, hoist: false },
    ],
    // typ: public = wszyscy widzą, nie piszą • write = wszyscy piszą • staff = tylko obsługa
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'public' },
        { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
      ] },
      { key: 'shop', name: 'Sklep', channels: [
        { key: 'pricing', emoji: '🛒', name: 'cennik', type: 'public' },
        { key: 'promos', emoji: '🔥', name: 'promocje', type: 'public' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: true },
      ] },
      { key: 'client', name: 'Strefa Klienta', channels: [{ key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' }] },
      { key: 'tickets', name: 'Tickety', private: true, channels: [] },
      { key: 'admin', name: 'Administracja', private: true, channels: [
        { key: 'logs', emoji: '📁', name: 'logi', type: 'staff' },
        { key: 'transcripts', emoji: '📄', name: 'transkrypty', type: 'staff' },
      ] },
    ],
  },

  // ───────────── POWITALNIA ─────────────
  welcome: {
    enabled: true,
    autoRoles: ['member'], // klucze ról z setup (albo ID) dawane od razu po wejściu
    dm: false, // dodatkowo PV z powitaniem
    leaveLog: true, // wyjście z serwera → log
  },

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    enabled: true,
    fakeDays: 7, // konto młodsze niż X dni = „fałszywe” zaproszenie (nie liczy się)
    announce: true, // wiadomość na kanale zaproszeń przy każdym wejściu
    rewards: [
      { count: 5, role: 'Zapraszacz', color: 0x4ade80, text: 'rola **Zapraszacz** + `−5%` na Nitro' },
      { count: 10, role: 'Mistrz Zaproszeń', color: 0x16a34a, text: 'rola **Mistrz Zaproszeń** + `−10%` na Nitro' },
      { count: 25, role: 'Legenda', color: 0x15803d, text: 'rola **Legenda** + `Nitro Basic 1 miesiąc` gratis (odbierz na tickecie)' },
    ],
  },

  // ───────────── TICKETY ─────────────
  tickets: {
    limit: 1, // ile otwartych ticketów naraz może mieć jedna osoba
    cooldown: 30, // sekundy między otwarciem kolejnych ticketów
    closeDelay: 5, // sekundy odliczania przed usunięciem kanału
    pingDelete: 3, // po ilu sekundach znika wiadomość z pingiem
    autoCloseAfterLc: 10, // po legit checku klienta ticket zamyka się sam po X s (0 = wyłączone)
    // display: inline = w jednej linii • block = osobny blok kodu pod etykietą
    categories: [
      {
        id: 'nitro', label: 'Zakup Nitro', emoji: 'nitro', slug: 'nitro', description: 'Nitro Boost albo Basic – miesiąc, rok, gift.',
        intro: '**Dzięki** za __zamówienie__! **Obsługa** zaraz poda Ci __płatność__ – zwykle odpisujemy w **kilka minut** ⏳',
        roles: ['staff'], banner: 'ticket', buy: true,
        questions: [
          { id: 'produkt', label: 'Jaki produkt?', placeholder: 'np. Nitro Boost – 1 miesiąc', style: 'short', required: true, display: 'inline' },
          { id: 'ilosc', label: 'Ile sztuk?', placeholder: 'np. 1', style: 'short', required: false, display: 'inline' },
          { id: 'platnosc', label: 'Metoda płatności', placeholder: 'BLIK / PSC / PayPal / LTC…', style: 'short', required: true, display: 'inline' },
          { id: 'kod', label: 'Kod rabatowy (opcjonalnie)', placeholder: 'np. SWIETA20', style: 'short', required: false, display: 'inline', promo: true },
          { id: 'uwagi', label: 'Coś jeszcze?', placeholder: 'Np. na kiedy potrzebujesz', style: 'paragraph', required: false, display: 'block' },
        ],
      },
      {
        id: 'boosty', label: 'Server Boosty', emoji: 'boost', slug: 'boosty', description: 'Boosty na Twój serwer – 2x albo 14x.',
        intro: '**Boosty** wjadą na __Twój serwer__ szybciej, niż myślisz 🚀 **Obsługa** już tu leci!',
        roles: ['staff'], banner: 'ticket', buy: true,
        questions: [
          { id: 'produkt', label: 'Ile boostów i na jak długo?', placeholder: 'np. 14 boostów – 3 miesiące', style: 'short', required: true, display: 'inline' },
          { id: 'serwer', label: 'Link do serwera', placeholder: 'https://discord.gg/…', style: 'short', required: true, display: 'inline' },
          { id: 'platnosc', label: 'Metoda płatności', placeholder: 'BLIK / PSC / PayPal / LTC…', style: 'short', required: true, display: 'inline' },
          { id: 'kod', label: 'Kod rabatowy (opcjonalnie)', placeholder: 'np. SWIETA20', style: 'short', required: false, display: 'inline', promo: true },
        ],
      },
      {
        id: 'dekoracje', label: 'Dekoracje profilu', emoji: 'decor', slug: 'dekoracje', description: 'Dekoracje awatara i efekty profilu.',
        intro: '**Odpicujemy** Ci __profil__ ✨ Napisz, **którą dekorację** chcesz – podeślemy podgląd!',
        roles: ['staff'], banner: 'ticket', buy: true,
        questions: [
          { id: 'produkt', label: 'Jaka dekoracja / efekt?', placeholder: 'np. Efekt profilu „Zimowy”', style: 'short', required: true, display: 'inline' },
          { id: 'platnosc', label: 'Metoda płatności', placeholder: 'BLIK / PSC / PayPal / LTC…', style: 'short', required: true, display: 'inline' },
          { id: 'kod', label: 'Kod rabatowy (opcjonalnie)', placeholder: 'np. SWIETA20', style: 'short', required: false, display: 'inline', promo: true },
        ],
      },
      {
        id: 'wymiana', label: 'Wymiana / reklamacja', emoji: 'repair', slug: 'wymiana', description: 'Produkt nie działa albo wygasł? Ogarniemy.',
        intro: '**Spokojnie**, __ogarniemy to__! Wrzuć **screen** problemu, a my sprawdzimy zamówienie 🔁',
        roles: ['staff'], banner: 'ticket',
        questions: [
          { id: 'zamowienie', label: 'Co i kiedy kupiłeś?', placeholder: 'np. Nitro Boost 1M, 01.12', style: 'short', required: true, display: 'inline' },
          { id: 'problem', label: 'Co się stało?', placeholder: 'Opisz krótko problem', style: 'paragraph', required: true, display: 'block' },
        ],
      },
      {
        id: 'hurt', label: 'Współpraca / hurt', emoji: 'job', slug: 'hurt', description: 'Większe ilości, reselling, partnerstwo.',
        intro: '**Fajnie**, że chcesz __współpracować__! Napisz **szczegóły**, a właściciel się odezwie 🤝',
        roles: ['staff'], banner: 'ticket',
        questions: [
          { id: 'oferta', label: 'Co proponujesz?', placeholder: 'np. 20x Nitro Boost miesięcznie', style: 'paragraph', required: true, display: 'block' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', emoji: 'help', slug: 'pomoc', description: 'Pytanie albo problem – pomożemy.',
        intro: '**Siema!** Napisz, __w czym pomóc__ – **odpiszemy** najszybciej, jak się da ⏳',
        roles: ['staff'], banner: 'ticket',
        questions: [{ id: 'problem', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem', style: 'paragraph', required: true, display: 'block' }],
      },
      {
        id: 'inne', label: 'Inne', emoji: 'other', slug: 'inne', description: 'Coś innego? Śmiało pisz.',
        intro: '**Dzięki** za __zgłoszenie__! **Obsługa** zaraz się odezwie.',
        roles: ['staff'], banner: 'ticket',
        questions: [{ id: 'opis', label: 'Czego dotyczy ticket?', placeholder: 'Opisz krótko sprawę', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── CENNIK ─────────────
  // id produktu jest potrzebne do promocji i kodów (products: ['nitro-boost-1m'] albo ['kat:nitro'] albo ['all'])
  pricing: {
    categories: [
      {
        id: 'nitro', label: 'Nitro Boost', emoji: 'nitro', ticket: 'nitro', description: 'Pełne Nitro – 2 boosty, HD, duże pliki.',
        items: [
          { id: 'nitro-boost-1m', name: 'Nitro Boost – 1 miesiąc', price: 24.99 },
          { id: 'nitro-boost-3m', name: 'Nitro Boost – 3 miesiące', price: 69.99 },
          { id: 'nitro-boost-12m', name: 'Nitro Boost – 12 miesięcy', price: 229.99 },
          { id: 'nitro-gift-1m', name: 'Nitro Gift (link) – 1 miesiąc', price: 27.99 },
        ],
      },
      {
        id: 'basic', label: 'Nitro Basic', emoji: 'gift', ticket: 'nitro', description: 'Tańsze Nitro – emotki i większe pliki.',
        items: [
          { id: 'nitro-basic-1m', name: 'Nitro Basic – 1 miesiąc', price: 9.99 },
          { id: 'nitro-basic-12m', name: 'Nitro Basic – 12 miesięcy', price: 89.99 },
        ],
      },
      {
        id: 'boosty', label: 'Server Boosty', emoji: 'boost', ticket: 'boosty', description: 'Level 1–3 dla Twojego serwera.',
        items: [
          { id: 'boost-2x-1m', name: '2x Boost – 1 miesiąc', price: 9.99 },
          { id: 'boost-14x-1m', name: '14x Boost – 1 miesiąc', price: 49.99 },
          { id: 'boost-14x-3m', name: '14x Boost – 3 miesiące', price: 129.99 },
        ],
      },
      {
        id: 'dekoracje', label: 'Dekoracje profilu', emoji: 'decor', ticket: 'dekoracje', description: 'Dekoracje awatara i efekty profilu.',
        items: [
          { id: 'deko-awatar', name: 'Dekoracja awatara', price: 9.99, from: true },
          { id: 'deko-efekt', name: 'Efekt profilu', price: 12.99, from: true },
          { id: 'deko-pakiet', name: 'Pakiet: dekoracja + efekt', price: 19.99, from: true },
        ],
      },
    ],
    payments: [
      { emoji: 'blik', name: 'BLIK', fee: '0%' },
      { emoji: 'psc', name: 'Paysafecard', fee: '10%' },
      { emoji: 'paypal', name: 'PayPal', fee: '0%' },
      { emoji: 'ltc', name: 'Litecoin', fee: '0%' },
      { emoji: 'crypto', name: 'USDT / krypto', fee: '0%' },
      { emoji: 'visa', name: 'Karta / Visa', fee: '5%' },
    ],
  },

  // ───────────── PROMOCJE I KODY ─────────────
  promos: {
    pingRole: true, // przy nowej promocji pinguj rolę „Ping Promocje”
    stack: false, // false = liczy się większy rabat (promocja albo kod), true = kod dolicza się do ceny promocyjnej
    checkEvery: 60, // co ile sekund sprawdzać koniec promocji
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @sprzedawca Produkt [Kwota] [Metoda płatności]',
    example: '+rep @AstraShop Nitro Boost 1M [24.99 PLN] [BLIK]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Tickety',
      footer: 'Panel Ticketów',
      p1: '**Chcesz kupić** __Nitro__, **boosty** czy __dekoracje profilu__? Potrzebujesz **pomocy** od __administracji__? A może **produkt wygasł** i chcesz go __wymienić__?',
      cta: '**Skorzystaj** z menu __**poniżej**__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
      placeholder: '🔍 ˈ Kliknij, aby wybrać, w czym możemy pomóc',
      actionPlaceholder: '📁 ˈ Wybierz akcję ticketa',
      opened: '**Gotowe!** Twój ticket ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} – __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej** 😄 Kolejny ticket otworzysz {czas}.',
      claimed: '{staff} **przejął** Twój ticket – od teraz __on się Tobą zajmie__ 😎',
      unclaimed: '{staff} **oddał** ticket – zaraz zajmie się nim __ktoś inny__.',
      remind: '**Halo, jesteś tam?** 👀 {user}, czekamy na Twoją __odpowiedź__ w tickecie!',
      remindDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}** 👀',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__ – do zobaczenia! 👋',
      closeConfirm: '**Na pewno** zamknąć ten ticket? Transkrypt __zostanie zapisany__.',
      done: '**Zamówienie zrealizowane!** Dzięki za __zakup__ 💚 Wystaw **legit checka** ➜ {legit} – ticket zamknie się __sam__.',
      doneDm: '**Dzięki za zakup** na **{serwer}**! 💚 Będzie nam **mega miło**, jak wystawisz __legit checka__ ➜ {legit}',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? Wbijaj śmiało – **zawsze pomożemy** 😉',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** – to bardzo nam pomaga!',
      rated: '**Dzięki wielkie** za __ocenę__! 💚 To dla nas **serio dużo** znaczy.',
      lcClose: '**Legit check** wystawiony ✅ Ticket **zamknie się sam** {czas}.',
    },
    pricing: {
      title: 'Cennik',
      footer: 'Cennik',
      p1: '**Masz ochotę** na __Nitro__? Może wolisz **boosty** na serwer albo __odpicować profil__? U nas **__znajdziesz wszystko, czego potrzebujesz__**!',
      p2: '**Ceny** są __najniższe w mieście__, a **promocje** wjeżdżają regularnie 🔥',
      cta: '**Wybierz** kategorię produktu, który Cię **interesuje** – kupisz __jednym kliknięciem__!',
      placeholder: '🛒 ˈ Wybierz kategorię produktów',
      buyPlaceholder: '💵 ˈ Kliknij, aby kupić produkt',
      paymentsLabel: 'Metody płatności',
      paymentsDesc: 'Jak możesz zapłacić i jakie są prowizje.',
      paymentsText: '**Płać tak, jak Ci wygodnie** 💳 Obowiązują u nas **następujące prowizje:**',
    },
    promos: {
      title: 'Promocje',
      footer: 'Promocje',
      p1: '**Szukasz** __taniego Nitro__? Tu znajdziesz **wszystkie aktywne promocje** i __kody rabatowe__!',
      none: '**Teraz** nie ma aktywnych __promocji__ – włącz **Ping Promocje**, a nic Cię nie ominie 🔔',
      cta: '**Kupujesz** w cenniku ➜ {cennik} – __rabat__ liczy się **sam**!',
      placeholder: '🏷️ ˈ Wybierz, co chcesz sprawdzić',
      newAnnounce: '**NOWA PROMOCJA!** 🔥 **{tytul}** – __{rabat}__ taniej do {koniec}. Kto pierwszy, ten lepszy!',
      ended: 'Promocja **zakończona** – dzięki, że __byliście__! Kolejna już niedługo 👀',
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      p1: '**Kupiłeś** u nas? **Wystaw** __legit checka__ – pokaż **innym**, że __jesteśmy LEGIT__!',
      cta: '**Skopiuj** wzór __poniżej__, uzupełnij i wyślij – **zajmie Ci to 10 sekund**!',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      record: '**NOWY REKORD!** 🔥 Dzisiaj zrobiliśmy `{liczba}` legit checków – **jesteście najlepsi**!',
    },
    welcome: {
      title: 'Witamy',
      footer: 'Powitalnia',
      p1: '**Siema** {user}! Witaj na **{serwer}™** – __najtańsze Nitro__ w mieście 🎄',
      cta: '**Zajrzyj** do __cennika__ ➜ {cennik} i **wbijaj na ticket** ➜ {tickety}!',
      leave: '{user} **opuścił** serwer – było nas `{liczba}` osób.',
    },
    invites: {
      title: 'Zaproszenia',
      footer: 'Zaproszenia',
      p1: '**Zapraszaj** znajomych i __zgarniaj nagrody__! Każda **osoba**, która z Tobą wbije, to __krok bliżej__ do darmowego Nitro 🎁',
      p2: '**Fałszywe konta** (młodsze niż `{dni} dni`) i __wyjścia__ się **nie liczą** – bez kombinowania 😉',
      cta: '**Wybierz** opcję __poniżej__ – sprawdzisz **swoje zaproszenia** albo __topkę__!',
      placeholder: '📨 ˈ Wybierz, co chcesz zobaczyć',
      announce: '{member} wbił na serwer z zaproszenia {inviter} – ma teraz {liczba}!',
      announceUnknown: '{member} wbił na serwer – nie wiemy, kto go __zaprosił__ 🤔',
      levelUp: '**Level up!** 🚀 {user} ma {liczba} i zgarnia: {nagroda}!',
    },
    errors: {
      noPerm: 'Hola hola 😅 – to **tylko dla __obsługi__**.',
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa – pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      noSetup: 'Najpierw **odpal** __/setup__ – brakuje kanałów albo ról.',
    },
  },
};
