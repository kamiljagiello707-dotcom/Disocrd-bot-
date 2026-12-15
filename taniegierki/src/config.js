// 🎮 TanieGierki︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik (i .env). Dane (tickety, LC, sprzedawcy, rozliczenia, ostrzeżenia…) siedzą w MongoDB – nie w plikach.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// W tekstach działają wstawki w klamrach, np. {user}, {kwota} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'Tanie Gierki',
  brandText: 'TaniεGiεrki', // marka w tekście i stopce („© 2026 TaniεGiεrki™ × Panel Klienta”)
  brandSpaced: 'Taniε Giεrki', // marka w kategoriach i rangach („🎮 ヽ Taniε Giεrki™ • Zamówiεnia!”)
  brandHeader: 'TANIE GIERKI', // marka w nagłówku w ramce
  brandEmoji: '🎮', // emotka w nagłówku (w ramce z kodem działają tylko zwykłe emoji) i w kategoriach
  color: 0x1a9fff, // kolor paska przy wiadomościach (niebieski jak w launcherze)
  year: 2026, // rok w stopce (null = bieżący)
  sep: 'ˈ', // separator „emotka ˈ tekst” – po KAŻDEJ emotce
  channelSep: 'ヽ', // „💳ヽmεtody·płaтnoścι”
  ticketSep: '⠀•⠀', // kanały ticketów „🛒⠀•⠀nick” (⠀ = „spacja”, zwykłą Discord zamienia na „-”)
  channelLetters: { e: 'ε', i: 'ι', t: 'т' }, // podmiana liter w nazwach kanałów
  catLetters: { e: 'ε', i: 'ι' }, // podmiana liter w kategoriach i rangach
  timezone: 'Europe/Warsaw',
  currency: 'PLN',
  botNick: 'TaniεGiεrki™ ヽ Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Zwykłe emoji to tylko zapas – bot przy starcie wgrywa niebieskie emotki z folderu emotki/ jako emotki aplikacji
  // i podmienia nimi te poniżej. Chcesz swoje? Wpisz tu "<:nazwa:id>" – bot jej nie ruszy.
  emojis: {
    logo: '🎮', arrow: '»', ok: '✅', no: '❌', info: 'ℹ️', user: '👤', users: '👥', cart: '🛒', money: '💵', dolar: '💲', time: '⏰', calendar: '📅',
    star: '⭐', chart: '📊', crown: '👑', medal: '🏅', rocket: '🚀', lock: '🔒', unlock: '🔓', pencil: '✏️', settings: '⚙️', search: '🔍', list: '📋',
    scroll: '📜', refresh: '🔁', warn: '⚠️', plus: '➕', gift: '🎁', package: '📦', ticket: '🎫', bell: '🔔', shield: '🛡️', ban: '⛔', hammer: '🔨',
    invite: '📨', leave: '🚪', legit: '✅', like: '👍', dislike: '👎', heart: '💙', chat: '💬', idea: '💡', question: '❓', puzzle: '🧩', diamond: '💎',
    game: '🕹️', box: '🧰', support: '🎧', bot: '🤖', discord: '💬', server: '🖥️', card: '💳', blik: '📱', paypal: '🅿️', ltc: '🪙', crypto: '🪙',
    psc: '🎟️', party: '🎉', thanks: '💝', folder: '📁', handshake: '🤝', map: '🗺️', anchor: '⚓', pickaxe: '⛏️', bulb: '💡', key: '🔑',
  },
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'tg_', // nazwy emotek aplikacji: tg_check, tg_e27…
    files: {
      logo: 'logo', arrow: 'e27', ok: 'check', no: 'x', info: 'info', user: 'osoba', users: 'members', cart: 'koszyk', money: 'kasa', dolar: 'dolar',
      time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', chart: 'statystyki', crown: 'korona', medal: 'medal', rocket: 'rakieta', lock: 'klodka',
      unlock: 'klodka_otwarta', pencil: 'olowek', settings: 'ustawienia', search: 'lupa', list: 'lista', scroll: 'zwoj', refresh: 'odswiez',
      warn: 'ostrzezenie', plus: 'pos_plus', gift: 'prezent', package: 'paczka', ticket: 'ticket', bell: 'dzwonek', shield: 'tarcza', ban: 'zakaz',
      hammer: 'mlotek', invite: 'invite', leave: 'leave', legit: 'legit', like: 'like', dislike: 'dislike', heart: 'serce', chat: 'czat', idea: 'pomysl',
      question: 'pytajnik', puzzle: 'puzzle', diamond: 'diament', game: 'pos_komputer', box: 'skrzynia', support: 'pos_support', bot: 'pos_bot',
      discord: 'pos_discord', server: 'serwer', card: 'e32', blik: 'e30', paypal: 'e31', ltc: 'e19', crypto: 'e24', psc: 'e21', party: 'konfetti',
      thanks: 'dziekujemy', folder: 'e29', handshake: 'e8', map: 'mapa', anchor: 'kotwica', pickaxe: 'kilof', bulb: 'e22', key: 'klodka',
    },
  },

  // ───────────── BANERY (pliki w assets/banery – albo link https://…) ─────────────
  banners: {
    tickety: 'assets/banery/tickety.png', produkty: 'assets/banery/produkty.png', lc: 'assets/banery/lc.png', legit: 'assets/banery/legit.png',
    dzienne: 'assets/banery/dzienne.png', platnosci: 'assets/banery/platnosci.png', weryfikacja: 'assets/banery/weryfikacja.png',
    powitalnia: 'assets/banery/powitalnia.png', zaproszenia: 'assets/banery/zaproszenia.png', rekrutacja: 'assets/banery/rekrutacja.png',
    realizator: 'assets/banery/realizator.png', partnerstwa: 'assets/banery/partnerstwa.png', stawka: 'assets/banery/stawka.png',
    blacklista: 'assets/banery/blacklista.png', oszusci: 'assets/banery/oszusci.png', middleman: 'assets/banery/middleman.png',
    ticket: 'assets/banery/ticket.png', admin: 'assets/banery/admin.png', sprzedawcy: 'assets/banery/sprzedawcy.png',
    rozliczenia: 'assets/banery/rozliczenia.png', ostrzezenia: 'assets/banery/ostrzezenia.png',
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🎮 {nazwa} × najtańsze gry', '✅ {lc} Legit Checków', '🛒 {dzis} zamówień dzisiaj', '👥 {czlonkowie} członków'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup) ─────────────
  roles: [
    { key: 'admin', name: 'Administracja', color: 0xff4757, hoist: true },
    { key: 'seller', name: 'Sprzedawca', color: 0x1a9fff, hoist: true },
    { key: 'support', name: 'Pomocnik', color: 0x66c0f4, hoist: true },
    { key: 'mm', name: 'Middleman', color: 0x2ed573, hoist: true },
    { key: 'realizator', name: 'Realizator', color: 0xffc312, hoist: true },
    { key: 'client', name: 'Klient', color: 0x7fd3ff, hoist: true },
    { key: 'member', name: 'Zweryfikowany', color: 0x99aab5 },
    { key: 'blacklisted', name: 'Black Lista', color: 0x2f3136 },
    { key: 'inv5', name: 'Zapraszający 5+', color: 0xa29bfe },
    { key: 'inv15', name: 'Zapraszający 15+', color: 0x6c5ce7 },
    { key: 'inv30', name: 'Zapraszający 30+', color: 0x4834d4 },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      lc = zweryfikowani piszą (legit checki) • staff = obsługa • admin = administracja • realizator = realizatorzy + administracja
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
    ] },
    { key: 'catShop', name: 'Sklep', type: 'public', channels: [
      { key: 'products', emoji: '🛒', name: 'nasze gry', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'lc', emoji: '✅', name: 'legit checks', type: 'lc', counter: 'lc' },
      { key: 'daily', emoji: '📅', name: 'dzienne lc', type: 'public', counter: 'daily' },
      { key: 'legit', emoji: '🤝', name: 'zaznacz reakcje', type: 'react', counter: 'legit' },
    ] },
    { key: 'catCommunity', name: 'Społeczność', type: 'public', channels: [
      { key: 'chat', emoji: '💭', name: 'czat', type: 'write' },
      { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
      { key: 'recruitment', emoji: '💼', name: 'rekrutacja', type: 'public' },
      { key: 'middleman', emoji: '🛡️', name: 'middleman', type: 'public' },
      { key: 'blacklist', emoji: '⛔', name: 'black lista', type: 'public' },
      { key: 'scam', emoji: '🚨', name: 'zgłoś oszusta', type: 'public' },
      { key: 'partners', emoji: '🔗', name: 'partnerstwa', type: 'public', counter: 'partners' },
    ] },
    { key: 'catRealizator', name: 'Realizatorzy', type: 'realizator', channels: [
      { key: 'rate', emoji: '🏆', name: 'stawka', type: 'realizator' },
      { key: 'realizatorPanel', emoji: '💼', name: 'panel realizatora', type: 'realizator' },
      { key: 'realizatorChat', emoji: '💬', name: 'chat realizatora', type: 'realizatorWrite' },
    ] },
    { key: 'catStaff', name: 'Zespół', type: 'staff', channels: [
      { key: 'sellerPanel', emoji: '💰', name: 'panel sprzedawcy', type: 'staff' },
      { key: 'staffChat', emoji: '💬', name: 'chat zespołu', type: 'staffWrite' },
    ] },
    { key: 'catAdmin', name: 'Administracja', type: 'admin', channels: [
      { key: 'adminPanel', emoji: '⚙️', name: 'panel admina', type: 'admin' },
      { key: 'logGeneral', emoji: '🚨', name: 'logi ogólne', type: 'admin' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'logi lc', type: 'admin' },
      { key: 'logPunish', emoji: '⚠️', name: 'logi kar', type: 'admin' },
      { key: 'logInvites', emoji: '📨', name: 'logi zaproszeń', type: 'admin' },
      { key: 'logMoney', emoji: '💰', name: 'logi finansów', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup
  ticketCategories: [
    { key: 'tkZakup', name: 'Zamówienia' }, { key: 'tkPomoc', name: 'Pomoc' }, { key: 'tkReklamacja', name: 'Reklamacja' },
    { key: 'tkPartner', name: 'Współpraca' }, { key: 'tkMm', name: 'Middleman' }, { key: 'tkOszust', name: 'Oszust' },
    { key: 'tkRekrutacja', name: 'Rekrutacja' }, { key: 'tkDowod', name: 'Dowody' },
  ],
  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', products: 'products', payments: 'payments', tickets: 'tickets', lcInfo: 'lc', daily: 'daily', legit: 'legit',
    invites: 'invites', recruitment: 'recruitment', middleman: 'middleman', blacklist: 'blacklist', scam: 'scam', partnersInfo: 'partners',
    rate: 'rate', realizator: 'realizatorPanel', seller: 'sellerPanel', admin: 'adminPanel',
  },

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 2, // ile ticketów naraz może mieć jedna osoba
    noReplyMin: 10, // po ilu min bez odpowiedzi zespołu pokazać „Nikt jeszcze Ci nie odpisał?” + Powiadom Zespół
    notifyCooldownMin: 15, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 36, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach)
    autoLcH: 12, // po „Zrealizowano” – po tylu h bez +rep bot sam wystawia Auto LC
    closeDelaySec: 5,
    types: [
      { id: 'zakup', label: 'Zakup Gry', emoji: 'cart', chEmoji: '🛒', category: 'tkZakup', description: 'Kup grę, klucz albo doładowanie!', purchase: true,
        questions: [
          { id: 'produkt', label: 'Jaką grę chcesz kupić?', placeholder: 'np. Red Dead Redemption 2 – Konto Steam' },
          { id: 'ilosc', label: 'Ilość', placeholder: '1', value: '1', max: 3 },
          { id: 'metoda', label: 'Jakiej Metody Płatności Użyjesz?', type: 'metoda' },
          { id: 'konto', label: 'Na jakie konto? (opcjonalnie)', placeholder: 'np. nowe konto / mój Steam: nick (przy kluczach)', required: false },
        ] },
      { id: 'pomoc', label: 'Potrzebuję Pomocy', emoji: 'question', chEmoji: '❓', category: 'tkPomoc', description: 'Masz pytanie? Pomożemy!',
        questions: [{ id: 'tresc', label: 'Treść Pomocy', style: 'paragraph', placeholder: 'Opisz, w czym możemy Ci pomóc...' }] },
      { id: 'reklamacja', label: 'Reklamacja', emoji: 'warn', chEmoji: '⚠️', category: 'tkReklamacja', description: 'Coś nie działa? Naprawimy to!',
        questions: [
          { id: 'zamowienie', label: 'Co kupiłeś i kiedy?', placeholder: 'np. GTA V – konto, 12.12.2026' },
          { id: 'problem', label: 'Co dokładnie nie działa?', style: 'paragraph', placeholder: 'Opisz problem jak najdokładniej...' },
          { id: 'dowod', label: 'Dowód (link do screena)', placeholder: 'https://...', required: false },
        ] },
      { id: 'partner', label: 'Współpraca', emoji: 'handshake', chEmoji: '🤝', category: 'tkPartner', description: 'Masz propozycję współpracy?',
        questions: [
          { id: 'kto', label: 'Kim jesteś / co reprezentujesz?', placeholder: 'np. serwer Discord, youtuber, sklep...' },
          { id: 'propozycja', label: 'Twoja propozycja', style: 'paragraph', placeholder: 'Opisz, co proponujesz...' },
        ] },
      { id: 'inne', label: 'Coś Innego', emoji: 'chat', chEmoji: '💬', category: 'tkPomoc', description: 'Inna sprawa? Pisz śmiało!',
        questions: [{ id: 'tresc', label: 'O co chodzi?', style: 'paragraph', placeholder: 'Napisz, z czym przychodzisz...' }] },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    // wzór: +rep @sprzedawca [Ilość]x [Produkt] [Kwota PLN] [Metoda Płatności]
    pattern: '+rep @sprzedawca [Ilość]x [Produkt] [Kwota PLN] [Metoda Płatności]',
    example: '+rep @tanie.gierki 1x Red Dead Redemption 2 [54.99 PLN] [BLIK]',
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
  },
  // ───────────── DZIENNE LC ─────────────
  daily: { hour: 0, minute: 5 }, // o której wysłać podsumowanie poprzedniego dnia
  // ───────────── CZY JESTEŚMY LEGIT ─────────────
  legit: { yes: '✅', no: '❌', proofHours: 24, timeoutDays: 7 },

  // ───────────── METODY PŁATNOŚCI ─────────────
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'kodblik', name: 'Kod BLIK', emoji: 'blik', fee: 0 },
    { id: 'paypal', name: 'PayPal F&F', emoji: 'paypal', fee: 0 },
    { id: 'przelew', name: 'Przelew', emoji: 'card', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'crypto', name: 'Inne Crypto', emoji: 'crypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15 },
    { id: 'mypsc', name: 'MyPSC Email', emoji: 'psc', fee: 20, min: 30 },
    { id: 'revolut', name: 'Revolut', emoji: 'money', fee: 0 },
  ],

  // ───────────── CENNIK ─────────────
  shop: {
    perPage: 5, // ile gier na jednej stronie
    steamCountry: 'pl', // ceny ze Steama w złotówkach
    autoRefreshH: 24, // co ile h bot sam odświeża ceny ze Steama (0 = tylko ręcznie)
  },

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    captcha: true, // okienko z prostym działaniem (anty-boty)
    minAccountDays: 3, // młodsze konta nie przejdą weryfikacji (0 = wyłączone)
    maxTries: 3, // błędne odpowiedzi → przerwa
    cooldownMin: 5,
  },
  // ───────────── POWITALNIA ─────────────
  welcome: { dm: true, goodbye: true },
  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    fakeDays: 7, // konto młodsze niż tyle dni = fałszywe zaproszenie
    rewards: [{ at: 5, role: 'inv5' }, { at: 15, role: 'inv15' }, { at: 30, role: 'inv30' }],
  },
  // ───────────── SPRZEDAWCY I ROZLICZENIA ─────────────
  sellers: {
    nickFormat: '{nick} [{limit}]', // nick sprzedawcy na serwerze – {limit} = limit w zł bez groszy
    sellerCut: 20, // ile % z zamówienia zostaje u sprzedawcy (reszta = do oddania sklepowi)
    blockOverLimit: true, // sprzedawca z pełnym limitem nie przejmie ticketu zakupu, dopóki się nie rozliczy
  },
  // ───────────── OSTRZEŻENIA ─────────────
  warns: {
    expireDays: 30, // ostrzeżenie wygasa po tylu dniach
    punish: [
      { at: 3, action: 'timeout', minutes: 60 },
      { at: 5, action: 'timeout', minutes: 1440 },
      { at: 7, action: 'kick' },
    ],
  },
  // ───────────── BLACK LISTA ─────────────
  blacklist: { onJoin: 'ban' }, // ban | kick | role | nic – co zrobić, gdy osoba z black listy wejdzie na serwer
  // ───────────── MIDDLEMAN ─────────────
  middleman: {
    fees: [{ upTo: 50, fee: 2 }, { upTo: 200, fee: 5 }, { upTo: 500, fee: 10 }, { upTo: null, percent: 3 }],
    steps: ['Strona 1 przekazała towar/kasę Middlemanowi', 'Middleman sprawdził i potwierdził', 'Strona 2 przekazała swoją część', 'Middleman wydał wszystko - transakcja zamknięta'],
  },
  // ───────────── REKRUTACJA ─────────────
  recruitment: {
    cooldownDays: 7, // po odrzuceniu – po ilu dniach można złożyć nowe podanie
    positions: [
      { id: 'seller', name: 'Sprzedawca', role: 'seller', emoji: 'cart', open: true },
      { id: 'support', name: 'Pomocnik', role: 'support', emoji: 'support', open: true },
      { id: 'mm', name: 'Middleman', role: 'mm', emoji: 'shield', open: true },
      { id: 'realizator', name: 'Realizator', role: 'realizator', emoji: 'handshake', open: true },
    ],
    questions: [
      { id: 'wiek', label: 'Ile masz lat?', placeholder: 'np. 17', max: 3 },
      { id: 'doswiadczenie', label: 'Twoje doświadczenie', style: 'paragraph', placeholder: 'Gdzie już pracowałeś? Co robiłeś?' },
      { id: 'czas', label: 'Ile czasu dziennie możesz poświęcić?', placeholder: 'np. 3-4h dziennie' },
      { id: 'dlaczego', label: 'Dlaczego akurat Ty?', style: 'paragraph', placeholder: 'Przekonaj nas!' },
    ],
  },
  // ───────────── PARTNERSTWA I REALIZATORZY ─────────────
  partners: {
    rates: [{ min: 0, rate: 0.1 }, { min: 100, rate: 0.25 }, { min: 300, rate: 0.5 }, { min: 1000, rate: 1 }, { min: 3000, rate: 2 }], // stawka (zł) wg liczby osób na serwerze partnera
    minPayout: 5, // minimalna wypłata (zł)
    repeatDays: 14, // z tym samym serwerem partnerstwo można zrobić znowu po tylu dniach
    payoutMethods: ['BLIK', 'PayPal', 'LTC', 'Przelew'],
    ad: '🎮 **Tanie Gierki™** – najtańsze gry na Steam w Polsce!\n🔥 Konta i klucze Steam nawet do **-80%** taniej niż w sklepie\n✅ Setki legit checków • szybka realizacja • middleman\n🎁 Konkursy i nagrody za zaproszenia\n👉 {link}',
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    errors: {
      generic: 'Ups, **coś się wysypało**! Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      noDb: 'Baza danych **chwilowo nie odpowiada**! Spróbuj __za minutę__.',
      noAdmin: 'Hola hola! To **tylko dla __administracji__**.',
      noStaff: 'Hola hola! To **tylko dla __zespołu__** sklepu.',
      cooldown: 'Wolniej, wolniej! Możesz znowu {kiedy}.',
      blacklisted: 'Jesteś na **__Black Liście__** sklepu - ta opcja jest dla Ciebie **zablokowana**.',
      notSetup: 'Ten kanał **nie jest jeszcze ustawiony**! Administracja musi wpisać __/setup__.',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Hej!** Naciśnij przycisk __poniżej__, żeby się **zweryfikować**! Dzięki temu **uzyskasz** pełny dostęp **__do wszystkich__** kanałów serwera!',
      psst: '**pssst!** Nie __sprzedamy__ Cię jako membersa / **__nie dodamy__** Cię nigdzie!',
      button: 'Kliknij, aby zweryfikować się na naszym serwerze!',
    },
    tickets: {
      title: 'Stwórz Ticket',
      body: '**Chcesz kupić grę** bądź **potrzebujesz pomocy** od __administracji__? Bądź __Twoja gra przestała działać__ i chcesz ją **wymienić**? Lub **coś innego**?',
      cta: '**Skorzystaj** z menu __poniżej__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
      placeholder: 'Wybierz Interesującą Cię Kategorię...',
    },
    lc: {
      title: 'Legit Check',
      done: 'Dzięki za **__Legit Checka__**! To dla nas **serio dużo** znaczy.',
      bad: 'Coś się **nie zgadza** we wzorze! Zerknij na __przykład__ i spróbuj jeszcze raz.',
    },
    legit: {
      title: 'Czy Jesteśmy Legit?',
      yes: 'Uważasz, że **jesteśmy __LEGIT__**? Zostaw reakcję {yes} __pod__ **tą wiadomością!**',
      no: 'Twierdzisz, że __nie__ **jesteśmy __LEGIT__**? Zareaguj {no} __pod__ **tą wiadomością!**',
      warn: '**Wystawienie** reakcji {no} __bez dowodu__ skutkuje **natychmiastową przerwą na {dni} dni!**',
    },
    products: {
      title: 'Nasze Gry',
      body: '**Szukasz taniej gry** na Steama? Może wolisz __klucz na swoje konto__? **A może doładowanie** portfela? U nas **__znajdziesz wszystko, czego potrzebujesz__**!',
      cta: '**Wybierz** kategorię gier __poniżej__ albo **wyszukaj** grę po nazwie!',
      placeholder: 'Wybierz Kategorię Gier...',
    },
    payments: { title: 'Metody Płatności', body: '**Płać tak, jak Ci wygodnie!** Obowiązują u nas __następujące__ **prowizje:**' },
  },
};
