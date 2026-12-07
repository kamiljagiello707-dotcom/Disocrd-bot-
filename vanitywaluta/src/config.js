// 💎 VanityWaluta ˈ CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// Kurs, minimum, otwarcie sklepu, powiadomienia i weryfikację zmienisz też bez restartu: #panel-admina.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'VanityWaluta',
  brandEmoji: '💎', // emotka w nagłówku (tylko zwykłe emoji – w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x5fbf3a, // kolor paska przy wiadomościach (zieleń trawy z logo)
  year: 2026, // rok w stopce (null = bieżący)
  header: {
    tryb: 'duzy', // 'duzy' = duży napis w ramce (# ```…```) • 'blok' = zwykły blok kodu
    pad: 9, // ile spacji przed emotką w 1. linii
    fill: 40, // spacje po emotce – spychają nazwę do 2. linii
  },
  brandText: 'VanıtyWaluta', // marka w tekście, stopce i kategoriach
  brandHeader: '', // marka w nagłówku – pusta = VANITYWALUTA
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów
  brandStyle: 'upper', // 'upper' = VANITYWALUTA™ • 'smallcaps' • 'plain'
  sep: 'ˈ', // separator emotka ˈ tekst (U+02C8) – po KAŻDEJ emotce
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  footerSmall: true, // stopka małym, szarym tekstem (-#)
  sekcja: '##', // wielkość nagłówków sekcji w tickecie („Informacje O Użytkowniku:”)
  menuOpisy: false, // opisy pod opcjami menu (bez opisów = czyściej)
  channelPrefix: 'ǀ│', // początek nazw kanałów (wygląda jak „||”)
  channelSpace: '⠀', // „spacja” w nazwach kanałów (zwykłą Discord zamienia na „-”); pusta = bez spacji
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról / kategorii – puste = bierze z data/setup.json (po /setup)
  ids: {
    channels: { verify: '', invites: '', cennik: '', tickets: '', legit: '', admin: '', orders: '', logs: '', transcripts: '' },
    categories: {},
    roles: { admin: '', seller: '', client: '', member: '' },
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:blik:123…>' albo animowaną '<a:strzalka:123…>'.
  // Te, które zostawisz jako zwykłe emoji, bot przy starcie podmieni na Twoje ZIELONE emotki (folder emotki/ → emotki aplikacji).
  emojis: {
    logo: '💎',
    arrow: '»',
    cart: '🛒',
    money: '💵',
    server: '🟩',
    calc: '🔁',
    help: '❔',
    warn: '⚠️',
    heart: '💚',
    search: '🔍',
    ticket: '🎫',
    lock: '🔒',
    unlock: '🔓',
    user: '👤',
    users: '👥',
    info: 'ℹ️',
    number: '🔢',
    time: '⏰',
    calendar: '📅',
    star: '⭐',
    ok: '✅',
    no: '❌',
    bell: '🔔',
    chart: '📊',
    legit: '✅',
    verify: '🛡️',
    party: '🎉',
    gift: '🎁',
    pencil: '✏️',
    settings: '⚙️',
    medal: '🏅',
    crown: '👑',
    rocket: '🚀',
    fire: '🔥',
    plus: '➕',
    minus: '➖',
    scroll: '📜',
    transcript: '📄',
    claim: '🙋',
    invite: '📨',
    leave: '🚪',
    link: '🔗',
    wave: '👋',
    idea: '💡',
    paid: '💸',
    blik: '📱',
    przelew: '🏦',
    paypal: '🅿️',
    psc: '💳',
  },
  medals: ['🥇', '🥈', '🥉'],

  // Twoje zielone emotki (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'vw_',
    files: {
      logo: 'logo', arrow: 'arrow', cart: 'koszyk', money: 'kasa', server: 'logo', calc: 'odswiez', help: 'pytajnik', warn: 'ostrzezenie',
      heart: 'serce', search: 'lupa', ticket: 'ticket', lock: 'klodka', unlock: 'klodka_otwarta', user: 'osoba', users: 'members', info: 'info',
      number: 'zwoj', time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', ok: 'check', no: 'x', bell: 'dzwonek', chart: 'statystyki',
      legit: 'legit', verify: 'tarcza', party: 'konfetti', gift: 'prezent', pencil: 'olowek', settings: 'ustawienia', medal: 'medal',
      crown: 'korona', rocket: 'rakieta', fire: 'rakieta', plus: 'pos_plus', minus: 'zakaz', scroll: 'zwoj', transcript: 'lista', claim: 'klodka',
      invite: 'invite', leave: 'leave', link: 'e27', wave: 'dziekujemy', idea: 'pomysl', paid: 'kasa',
      blik: 'e30', przelew: 'e32', paypal: 'e31', psc: 'e21',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    cennik: 'assets/banner-cennik.png',
    tickety: 'assets/banner-tickety.png',
    ticket: 'assets/banner-ticket.png',
    pomoc: 'assets/banner-pomoc.png',
    legit: 'assets/banner-legit.png',
    weryfikacja: 'assets/banner-weryfikacja.png',
    zaproszenia: 'assets/banner-zaproszenia.png',
    admin: 'assets/banner-admin.png',
    embed: 'assets/banner-embed.png',
  },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['⛏️ ˈ Anarchia LF • {kurs}', '✅ ˈ {lc} legit checków', '🛒 ˈ {zamowienia} zamówień', '👥 ˈ {osoby} graczy na serwerze'],
  statusEvery: 30,

  // ───────────── SKLEP: serwery i kurs ─────────────
  // rate = ile waluty dostaje klient za 1 PLN • unit = znak waluty w grze
  // Kurs i minimum zmienisz bez restartu w #panel-admina (Zmień Kurs) albo /kurs – cennik i tickety przeliczą się same.
  shop: {
    servers: [{ id: 'anarchia_lf', name: 'Anarchia Lifesteal', short: 'Anarchia LF', emoji: 'server', rate: 13000, unit: '$' }],
    min: 10, // minimalne zamówienie (PLN)
    max: 0, // maksymalne zamówienie na jeden ticket (0 = bez limitu)
    open: true, // sklep otwarty (zamknięty = cennik pokazuje „Zamknięte”, a ticket zakupu się nie otworzy)
    // metody płatności w formularzu zakupu – emoji to klucz z emojis
    methods: [
      { id: 'blik', name: 'BLIK', emoji: 'blik' },
      { id: 'przelew', name: 'Przelew', emoji: 'przelew' },
      { id: 'paypal', name: 'PayPal', emoji: 'paypal' },
      { id: 'psc', name: 'Paysafecard', emoji: 'psc' },
    ],
  },

  // ───────────── POWIADOMIENIA SPRZEDAWCÓW ─────────────
  // (zmienisz też w #panel-admina → Powiadomienia)
  notify: {
    card: true, // karta zamówienia na kanale #zamówienia (z pingiem roli Sprzedawca i przyciskiem Przejmij)
    ping: true, // ping roli Sprzedawca w nowym tickecie (wiadomość znika po chwili)
    dm: true, // PV do każdego sprzedawcy o nowym zamówieniu (z linkiem do ticketu)
  },

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    enabled: true, // bez weryfikacji gracz widzi tylko #weryfikacja (wyłączone = rola Zweryfikowany od razu po wejściu)
    captcha: true, // szybkie działanie (np. 4 + 7) w okienku – odsiewa boty
    minAccountDays: 0, // konto młodsze niż X dni = odmowa (0 = bez limitu)
    countEvery: 60, // co ile sekund max odświeżać licznik osób na panelu
  },

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'admin', name: 'Administracja', color: 0x3e8e24, hoist: true },
      { key: 'seller', name: 'Sprzedawca', color: 0x5fbf3a, hoist: true, mentionable: true }, // mentionable = bot może pingować sprzedawców
      { key: 'client', name: 'Klient', color: 0xa7f08a, hoist: true },
      { key: 'member', name: 'Zweryfikowany', color: 0xd9f7cc, hoist: false },
    ],
    // typ: verify = widzą tylko niezweryfikowani • public = wszyscy czytają • write = wszyscy piszą
    //      staff = administracja + sprzedawcy • admin = tylko administracja
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'verify', emoji: '🛡️', name: 'weryfikacja', type: 'verify' },
        { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
      ] },
      { key: 'sklep', name: 'Sklep', channels: [
        { key: 'cennik', emoji: '💎', name: 'cennik', type: 'public' },
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: 'legit' },
      ] },
      { key: 'zarzad', name: 'Administracja', private: true, channels: [
        { key: 'admin', emoji: '⚙️', name: 'panel admina', type: 'admin' },
        { key: 'orders', emoji: '🔔', name: 'zamówienia', type: 'staff' },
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
    // (Discord: 2 zmiany nazwy na 10 min – kolejne bot zrobi sam, jak minie limit)
    status: {
      nowy: { emoji: null, label: 'Czeka na sprzedawcę' }, // null = emotka kategorii
      przejety: { emoji: '🔒', label: 'W realizacji' },
      oplacony: { emoji: '💸', label: 'Opłacone' },
      zrealizowany: { emoji: '✅', label: 'Zrealizowane' },
    },
    // pytania: type 'serwer' (wybór serwera – przy jednym serwerze bot wpisuje go sam), 'nick' (nick w grze),
    // 'metoda' (metoda płatności), 'kwota' (PLN – waluta liczy się sama), 'text' (pole tekstowe; style short/paragraph)
    categories: [
      {
        id: 'zakup', label: 'Zakup Waluty', emoji: 'cart', channelEmoji: '🛒', slug: 'zakup', kategoria: 'Tickety Zakup', purchase: true, roles: ['seller'], banner: 'ticket',
        intro: 'Sprzedawca **zaraz** się odezwie ⏳',
        questions: [
          { id: 'serwer', type: 'serwer', label: 'Serwer i tryb' },
          { id: 'nick', type: 'nick', label: 'Twój nick w grze', placeholder: 'np. Steve_123' },
          { id: 'metoda', type: 'metoda', label: 'Metoda płatności' },
          { id: 'kwota', type: 'kwota', label: 'Za ile chcesz kupić? (PLN)', placeholder: 'np. 20' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', emoji: 'help', channelEmoji: '❓', slug: 'pomoc', kategoria: 'Tickety Pomoc', roles: ['seller'], banner: 'pomoc',
        intro: 'Napisz, **w czym pomóc** - odpiszemy __najszybciej__, jak się da ⏳',
        questions: [{ id: 'problem', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @sprzedawca Kupiłem [ile waluty] za [kwota] [serwer]',
    example: '+rep @Sprzedawca Kupiłem [260 000$] za [20 PLN] [Anarchia LF]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    enabled: true,
    fakeDays: 7, // konto młodsze niż X dni = „fałszywe” zaproszenie (nie liczy się)
    announce: true, // wiadomość na kanale zaproszeń przy każdym wejściu
    leaveLog: true, // wyjście z serwera → log
    // role dostaje sam bot • claim: true = nagrodę wydaje administracja (gracz odbiera na tickecie Pomoc)
    rewards: [
      { count: 5, role: 'Zapraszacz', color: 0xa7f08a, text: 'rola **Zapraszacz**' },
      { count: 15, role: 'Łowca Graczy', color: 0x6fd247, text: '`50 000$` na Anarchii', claim: true },
      { count: 30, role: 'Król Zaproszeń', color: 0x3e8e24, text: '`150 000$` na Anarchii', claim: true },
    ],
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    cennik: {
      title: 'Cennik',
      footer: 'Cennik',
      rate: '**Kurs:**',
      min: 'Minimalna kwota zamówienia wynosi {min}.',
      closed: 'Sklep jest teraz **zamknięty** - wracamy __niedługo__!',
      calcTitle: 'Przelicznik',
      calcPln: 'Zapłacisz',
      calcGet: 'Otrzymasz',
    },
    tickets: {
      title: 'Tickety',
      footer: 'Tickety',
      p1: '**Chcesz kupić** kaskę na __Anarchii__ albo potrzebujesz **pomocy**?',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **zajmiemy się resztą**!',
      placeholder: '🔍 ˈ Kliknij, aby wybrać kategorię',
      opened: '**Gotowe!** Twój ticket ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej** 😄 Kolejny ticket otworzysz {czas}.',
      shopClosed: 'Sklep jest teraz **zamknięty** 😕 Wracamy __niedługo__!',
      tooLow: 'Minimalne zamówienie to {min} - dorzuć __trochę__ i lecimy!',
      tooHigh: 'Na jeden ticket max {max} - większe zamówienie __ogarniemy__ na tickecie Pomoc.',
      badAmount: 'Ups, coś tu nie gra 😅 - wpisz __kwotę liczbą__, np. `20`.',
      badNick: 'Ups, coś tu nie gra 😅 - nick w grze to `3-16` znaków: __litery__, cyfry i `_`.',
      claimed: '{staff} **przejął** Twój ticket - __zaraz__ się odezwie 😎',
      unclaimed: '{staff} **oddał** ticket - zaraz zajmie się nim __ktoś inny__.',
      paid: '**Płatność potwierdzona** ✅ {staff} __zaraz__ wyda Ci walutę na nick {nick}.',
      summon: '**Halo, jesteś tam?** 👀 {user}, czekamy na Twoją __odpowiedź__!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}** 👀',
      noReply: '**Nikt** jeszcze Ci nie odpisał?',
      noReplyCta: 'Kliknij **poniżej**, aby **powiadomić** sprzedawców.',
      notified: '{user} **woła** {role} - __zaraz__ ktoś się odezwie! 🔔',
      idle: '**Halo, jesteś tam?** 👀 {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__! 👋',
      done: '**Zamówienie zrealizowane!** 💚 Wystaw **legit checka** ➜ {legit} - ticket zamknie się __sam__.',
      doneDm: '**Zamówienie zrealizowane!** 💚 **Skopiuj** legit checka i wyślij go na {legit} - ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Potrzebujesz więcej kaski? **Wbijaj śmiało** 😉',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** bardzo nam pomaga!',
      rated: '**Dzięki** za __ocenę__! 💚',
      lcClose: '**Legit check** wystawiony ✅ Ticket **zamknie się sam** {czas}.',
      orderDm: '**Nowe zamówienie** czeka na sprzedawcę 🔔',
      taken: '**Przejęte!** Ticket ➜ {kanal}',
      takenAlready: 'To zamówienie **już przejął** {staff}.',
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      p1: '**Kupiłeś** u nas kaskę? **Wystaw** __legit checka__ - to buduje **zaufanie**!',
      cta: '**Skopiuj** wzór __**poniżej**__, uzupełnij i wyślij na kanale.',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      record: '**NOWY REKORD!** 🔥 Dzisiaj mamy `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    verify: {
      title: 'Weryfikacja',
      footer: 'Weryfikacja',
      p1: '**Chcesz** wbić na __serwer__? **Potwierdź**, że nie jesteś botem!',
      cta: '**Kliknij** przycisk __**poniżej**__ i rozwiąż **szybkie** działanie.',
      button: 'Zweryfikuj się',
      count: '{liczba} graczy',
      question: 'Ile to {a} + {b}?',
      done: '**Gotowe!** Witaj na **{serwer}** 💚 Zerknij na {cennik}.',
      wrong: 'Ups, **zły wynik** 😅 Kliknij __jeszcze raz__ i spróbuj ponownie.',
      already: '**Już jesteś** zweryfikowany 😉',
      tooYoung: 'Sorki, Twoje konto jest **za młode** 😕 Musi mieć co najmniej `{dni} dni`.',
    },
    invites: {
      title: 'Zaproszenia',
      footer: 'Zaproszenia',
      p1: '**Zapraszaj** znajomych i __zgarniaj nagrody__! **Wyjścia** i __fałszywe konta__ się nie liczą.',
      cta: '**Wybierz** opcję __**poniżej**__ - **swoje zaproszenia**, __topkę__ albo własny link.',
      placeholder: '🔍 ˈ Kliknij, aby wybrać, co chcesz zobaczyć!',
      announce: '{member} wbił z zaproszenia {inviter} • ma teraz {liczba}',
      announceUnknown: '{member} wbił na serwer • nie wiemy, kto go __zaprosił__ 🤔',
      levelUp: '**Level up!** 🚀 {user} ma {liczba} i zgarnia: {nagroda}!',
      claimHint: 'Odbierz ją na __tickecie__ ➜ {tickety}',
      leave: '{user} **opuścił** serwer.',
    },
    admin: {
      title: 'Panel Admina',
      footer: 'Panel Admina',
      cta: '**Wybierz**, co chcesz __zmienić__ • aktualizacja {czas}',
      placeholder: '⚙️ ˈ Kliknij, aby wybrać, co chcesz zrobić',
    },
    errors: {
      noPerm: 'Hola hola 😅 - to **tylko dla __administracji__**.',
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      noSetup: 'Najpierw **odpal** __/setup__ - brakuje kanałów albo ról.',
    },
  },
};
