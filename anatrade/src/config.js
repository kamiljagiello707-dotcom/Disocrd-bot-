// 🧨 Anatrade™︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (ceny, tickety, LC, opinie, zaproszenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// ❤️ czerwone emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🧨', strzalki: '»', strzalka: '➡️', metki: '🏷️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '❤️',
  pieniadze: '💵', cena: '🏷️', karta: '💳', blik: '📱', bank: '🏦', paypal: '🅿️', psc: '🎟️', ltc: '🪙',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗', koszyk: '🛒',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', przelacz: '🔀', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  // ikonki trybów (cenniki) – pikselowe, bez ramki
  tryb_serce: '❤️', tryb_skrzynia: '📦', tryb_gwiazda: '⭐', tryb_wyspa: '🏝️', tryb_tron: '👑', tryb_donut: '🍩', tryb_cfg: '⚙️', tryb_moneta: '💰',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'Anatrade',
  slogan: 'Kaska MC',
  brandText: 'Anɑtrɑdε', // marka w tekście i stopce („© 2026 Anɑtrɑdε™ × Stwórz Ticket”)
  brandHeader: 'Anatrade', // marka w nagłówku w ramce (bot sam robi z niej małe kapitaliki)
  brandEmoji: '🧨', // emotka w nagłówku (w ramce z kodem działają tylko zwykłe emoji)
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi do 2. i 3. linii
  color: 0xe11d2e, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: '︲', // „📬︲zɑproszεnιɑ”
  ticketSep: '︲', // kanały ticketów „💸︲nick”, po przejęciu „🔒︲nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, którą płaci klient
  botNick: 'Anɑtrɑdε™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'at_', // nazwy emotek aplikacji: at_ticket, at_koszyk…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1200×350) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  // Każdy cennik ma swój: „cennik-<klucz trybu>.jpg”, a jak go nie ma (np. nowy tryb) – „cennik.jpg”.
  banners: {
    verify: baner('weryfikacja'), rules: baner('regulamin'), welcome: baner('powitalnia'), cennik: baner('cennik'), tickets: baner('tickety'), zakup: baner('zakup'), cfg: baner('cfg'), pomoc: baner('pomoc'), payment: baner('platnosc'),
    lc: baner('lc'), reviews: baner('opinie'), invites: baner('zaproszenia'), inviteTop: baner('topka'), owner: baner('panel'), transcript: baner('transkrypt'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🧨 {name} × {slogan}', '✅ Legit checki: {lc}', '🌟 Opinie: {reviews}', '👥 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup) ─────────────
  roles: [
    { key: 'owner', name: 'Właściciel', color: 0xffc21a, hoist: true },
    { key: 'admin', name: 'Administrator', color: 0xff4d5e, hoist: true },
    { key: 'support', name: 'Support', color: 0xff9aa5, hoist: true },
    { key: 'seller', name: 'Sprzedawca', color: 0xe11d2e, hoist: true },
    { key: 'client', name: 'Klient', color: 0xffd98a, hoist: true }, // bot daje ją sam po pierwszym zakupie
    { key: 'inv30', name: 'Zaproszenia 30+', color: 0xf59e0b },
    { key: 'inv15', name: 'Zaproszenia 15+', color: 0xfbbf24 },
    { key: 'inv5', name: 'Zaproszenia 5+', color: 0xfde68a },
    { key: 'member', name: 'Członek', color: 0x99aab5 },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • lc = zweryfikowani piszą (+rep)
  //      owner = tylko właściciel • admin = administracja czyta
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'start' },
      { key: 'rules', emoji: '📋', name: 'regulamin', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
    ] },
    { key: 'catCennik', name: 'Cennik', type: 'public', channels: [] }, // kanały cenników robi bot – jeden na każdy tryb (config.cennik i Panel Ownera)
    { key: 'catShop', name: 'Sklep', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
      { key: 'lc', emoji: '✅', name: 'legit checks', type: 'lc', counter: 'lc' },
      { key: 'reviews', emoji: '🌟', name: 'opinie klientów', type: 'public', counter: 'reviews' },
    ] },
    { key: 'catInvites', name: 'Zaproszenia', type: 'public', channels: [
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
    ] },
    { key: 'catOwner', name: 'Właściciel', type: 'owner', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'transcripts', emoji: '📜', name: 'transkrypty', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'dowody', type: 'admin' },
      { key: 'logGeneral', emoji: '🗂️', name: 'logi ogólne', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'logi lc', type: 'admin' },
      { key: 'logInvites', emoji: '📬', name: 'logi zaproszeń', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właściciela)
  ticketCategories: [
    { key: 'tkOrder', name: 'Tickety · Kaska', roles: ['admin', 'support', 'seller'] },
    { key: 'tkCfg', name: 'Tickety · CFG', roles: ['admin', 'support', 'seller'] },
    { key: 'tkHelp', name: 'Tickety · Pomoc', roles: ['admin', 'support'] },
  ],
  // jaki panel na jaki kanał (/setup i /panel)
  panels: { verify: 'verify', rules: 'rules', tickets: 'tickets', lcInfo: 'lc', reviews: 'reviews', inviteTop: 'inviteTop', owner: 'ownerPanel' },

  // ───────────── CENNIKI ─────────────
  // To wartości startowe – przy pierwszym /setup lecą do bazy, a potem zmieniasz je na Discordzie: Panel Ownera → wybierz cennik.
  // kind: kurs  = kaska „X$ za 1 PLN”: rate = kurs, big = lepszy kurs od kwoty bigFrom (PLN), min = najmniejsze zamówienie (PLN)
  //       lista = zwykłe pozycje z ceną w PLN (np. CFG)
  // icon = emotka przy nazwie, emoji = emotka w nazwie kanału
  cennik: {
    max: 20, // najwięcej cenników na serwerze
    maxOrder: 10000, // największe zamówienie w PLN (literówka typu „500kk” nie przejdzie)
    plnBare: 5000, // w tickecie sama liczba do tylu = PLN („50”), większa = kaska („550000”)
    list: [
      { key: 'anarchia-lifesteal', name: 'Anarchia Lifesteal', icon: 'tryb_serce', emoji: '❤️', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'anarchia-boxpvp', name: 'Anarchia BoxPvP', icon: 'tryb_skrzynia', emoji: '📦', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'minestar-lifesteal', name: 'Minestar Lifesteal', icon: 'tryb_gwiazda', emoji: '⭐', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'minestar-skypvp', name: 'Minestar SkyPvP', icon: 'tryb_wyspa', emoji: '🏝️', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'tronmc', name: 'TronMC', icon: 'tryb_tron', emoji: '👑', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'donutsmp', name: 'DonutSMP', icon: 'tryb_donut', emoji: '🍩', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'cfg', name: 'CFG', icon: 'tryb_cfg', emoji: '⚙️', kind: 'lista', items: [{ name: 'CFG Lifesteal', price: 10 }, { name: 'CFG BoxPvP', price: 10 }, { name: 'CFG SkyPvP', price: 10 }] },
    ],
    // ikonki do wyboru przy „Dodaj Cennik”
    icons: [
      { icon: 'tryb_moneta', emoji: '💰', name: 'Moneta' }, { icon: 'tryb_serce', emoji: '❤️', name: 'Serce' }, { icon: 'tryb_skrzynia', emoji: '📦', name: 'Skrzynia' }, { icon: 'tryb_gwiazda', emoji: '⭐', name: 'Gwiazda' },
      { icon: 'tryb_wyspa', emoji: '🏝️', name: 'Wyspa' }, { icon: 'tryb_tron', emoji: '👑', name: 'Tron' }, { icon: 'tryb_donut', emoji: '🍩', name: 'Donut' }, { icon: 'tryb_cfg', emoji: '⚙️', name: 'Zębatka' },
    ],
  },

  // ───────────── METODY PŁATNOŚCI (fee = prowizja w %, dolicza się sama do „Do Zapłaty”) ─────────────
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – opłacone zamówienia się nie zamykają
    autoLcH: 12, // po wydaniu kaski – po tylu h bez +rep bot sam wystawia Auto LC
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Kaska Wydana” screen wpłaty jest obowiązkowy (trafia na #dowody)
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // own: true = formularz jest w osobnym module (zakup.js)
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zakup', label: 'Zakup Kaski', emoji: 'pieniadze', chEmoji: '💸', category: 'tkOrder', banner: 'zakup', notify: ['seller'], order: true, own: true },
      { id: 'cfg', label: 'Zakup CFG', emoji: 'folder', chEmoji: '⚙️', category: 'tkCfg', banner: 'cfg', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', emoji: 'support', chEmoji: '❓', category: 'tkHelp', banner: 'pomoc', notify: ['support'],
        questions: [
          { id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie doszła mi kaska', max: 900 },
          { id: 'code', label: 'ID Ticketa (Opcjonalnie)', short: 'ID Ticketa Z Zakupu', placeholder: 'np. Kq7TzR2mWx', required: false, max: 20 },
        ] },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @sprzedawca [Co Kupujesz] [Kwota {currency}] [Metoda Płatności]',
    example: '+rep @sprzedawca 525k$ Anarchia Lifesteal [50.00 {currency}] [BLIK]',
    reaction: '✅', // reakcja bota pod poprawnym LC (bot daje swoją emotkę „legit”, a jak jej brak – tę)
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // sprzedawca dostaje PV przy każdym LC na siebie
  },
  daily: { hour: 0, minute: 5 }, // o której wysłać podsumowanie poprzedniego dnia (na #logi-lc)

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko klient (ranga Klient albo zrealizowane zamówienie)
    cooldownH: 24,
    reaction: '❤️',
  },

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    captcha: true, // okienko z prostym działaniem (anty-boty)
    minAccountDays: 3, // młodsze konta nie przejdą weryfikacji (0 = wyłączone)
    maxTries: 3,
    cooldownMin: 5,
  },

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    fakeDays: 7, // konto młodsze niż tyle dni = zaproszenie się nie liczy
    top: 10, // ile osób na #topka-zaproszeń
    rewards: [{ at: 5, role: 'inv5' }, { at: 15, role: 'inv15' }, { at: 30, role: 'inv30' }], // rangi za zaproszenia – bot daje je sam
  },

  // ───────────── REGULAMIN (krótko: 3–6 słów na punkt) ─────────────
  rules: [
    { title: 'Serwer', icon: 'osoby', lines: ['Szanuj __innych__.', 'Bez __spamu__ i reklam.', 'Reklama na PV = __ban__.', 'Obowiązuje regulamin __Discorda__.'] },
    { title: 'Zakupy', icon: 'koszyk', lines: ['Kupujesz tylko na __tickecie__.', 'Najpierw __wpłata__, potem kaska.', 'Podaj dobry __nick w grze__.', 'Wydanej kaski __nie zwracamy__.', 'Po zakupie wystaw __legit checka__.', 'Próba oszustwa = __ban__.'] },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body) + 1 szare zdanie na dole (cta).
  texts: {
    errors: {
      generic: 'Ups, **coś się wysypało**! Spróbuj __za chwilę__.',
      noDb: 'Baza **nie odpowiada**. Spróbuj __za minutę__.',
      noAdmin: 'To jest **tylko dla __administracji__**.',
      noOwner: 'To jest **tylko dla __właściciela__**.',
      noStaff: 'To jest **tylko dla __obsługi__**.',
      cooldown: '**Wolniej!** Możesz znowu {when}.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Cześć!** Kliknij przycisk __**poniżej**__, **odblokuj** wszystkie __kanały__ i **wbijaj** po __kaskę__!',
      cta: '**Spokojnie** - nie __dodamy__ Cię na żaden inny **serwer**!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      body: '**Będąc** na __naszym serwerze__ **akceptujesz** cały nasz **__regulamin__**!',
      cta: '**Zajrzyj** do niego przed __pierwszym zakupem__, żeby nie było **__niespodzianek__**!',
      button: 'Kliknij, aby przeczytać regulamin!',
      // sekcja z przyciskiem na powitalni i #zaproszenia
      check: 'Sprawdź nasz regulamin',
      open: 'Sprawdź',
    },
    welcome: {
      title: 'Nowa Osoba',
      body: '**Siemka** {user}! Fajnie **Cię** u __nas widzieć__!',
      body2: '**Super**, że __wpadasz__! **Kaska** już na Ciebie czeka, więc __rozgość się__.',
      remind: '**Pamiętaj**, że za __łamanie__ naszego **regulaminu** można dostać __bana__.',
      rules: 'Zanim __zrobisz__ ticketa, **zerknij** na __nasz regulamin__ - to tylko **chwila**.',
      count: 'Dzięki! Jesteś {n}. osobą!',
    },
    // wygląd 1:1 jak na zdjęciu wzoru
    cennik: {
      title: 'CENNIK',
      below: '__jeżeli mniej niż__',
      above: '__jeżeli więcej niż__',
      min: '__Minimalna kwota zamówienia wynosi__ **{min}**.',
      list: '__Plik dostajesz__ na swoim **tickecie**.',
      soldOut: '**Chwilowo** brak __kaski__ na tym trybie.',
      soldOutList: '**Chwilowo** brak __pozycji__ do kupienia.',
    },
    tickets: {
      title: 'Stwórz Ticket',
      body: '**Brakuje Ci** __kaski__ na serwerze albo dobrego **CFG**? A może masz **pytanie** do **__administracji__**?',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **ogarniemy resztę**!',
      placeholder: 'Wybierz kategorię ticketa...',
    },
    lc: { title: 'Legit Check' },
    reviews: {
      title: 'Wystaw Opinię',
      body: '**Kaska** doszła bez __problemu__? **Daj znać** innym, jak się u nas __kupuje__!',
      cta: '**Każda** opinia to dla nas **__mega wsparcie__**!',
      button: 'Kliknij, aby wystawić opinię!',
    },
    invites: { rules: 'Zanim __zrobisz__ ticketa, **rzuć okiem** na __nasz regulamin__.' },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** ściągnął do nas __najwięcej graczy__? **Zapraszaj** znajomych i zgarniaj **__rangi__**!',
      button: 'Sprawdź Swoje Zaproszenia',
    },
    owner: {
      title: 'Panel Ownera',
      body: '**Kurs** poszedł w __górę__? A może na którymś **trybie** __skończyła się kaska__?',
      cta: '**Wybierz** cennik, **który chcesz __zmienić__**, poniżej!',
      placeholder: 'Wybierz cennik, który chcesz zmienić...',
    },
  },
};
