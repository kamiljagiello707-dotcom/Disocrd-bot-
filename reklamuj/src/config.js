// 📢 Reklamuj™︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (reklamy, tickety, LC, sprzedawcy, rozliczenia, zaproszenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 💜 fioletowe emotki: klucz = nazwa pliku w emotki/ (np. emotki/portfel.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '📢', strzalki: '»', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', zakaz: '⛔', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', members: '👥', serce: '💜', gwiazda: '⭐', iskry: '✨', hot: '🔥', nowosc: '🆕', korona: '👑', medal: '🏅', puchar: '🏆',
  koszyk: '🛒', sklep: '🏪', portfel: '👛', pieniadze: '💵', pln: '💰', cena: '🏷️', znizka: '🏷️', procent: '💯', karta: '💳', paragon: '🧾', zwrot: '↩️',
  blik: '📱', bank: '🏦', paypal: '🅿️', ltc: '🪙', krypto: '🪙', psc: '🎟️',
  hashtag: '#️⃣', megafon: '📣', dzwonek: '🔔', rakieta: '🚀', gora: '🔝', link: '🔗', obraz: '🖼️', gazeta: '📰', oko: '👁️', discord: '💬',
  zegar: '🕐', klepsydra: '⏳', kalendarz: '📅', statystyki: '📊', wykres: '📈', lista: '📋', folder: '📁',
  regulamin: '📜', pinezka: '📌', ticket: '🎫', support: '🛟', czat: '💬', opinie: '📝', olowek: '✏️', koperta: '✉️', wyslij: '📨', kopiuj: '📋',
  klodka: '🔒', otwarta: '🔓', klucz: '🔑', tarcza: '🛡️', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', przelacz: '🔀', lupa: '🔍', kosz: '🗑️',
  kadra: '👥', konto: '🪪', partner: '🤝', zaproszenie: '📬', prezent: '🎁', boost: '💎', transkrypt: '📄', topka: '🏆', wyjscie: '🚪', machanie: '👋',
  nr1: '🥇', nr2: '🥈', nr3: '🥉',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'Reklamuj',
  slogan: 'Wybij Swój Serwer',
  brandText: 'Rεklɑmuj', // marka w tekście i stopce („© 2026 Rεklɑmuj™ × Panel Klienta”)
  brandHeader: 'Reklamuj', // marka w nagłówku w ramce (bot sam robi z niej małe kapitaliki)
  brandEmoji: '📢', // emotka w nagłówku (w ramce z kodem działają tylko zwykłe emoji)
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi do 2. i 3. linii
  color: 0x8b5cf6, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: '︲', // „📬︲zɑproszεnιɑ”
  ticketSep: '︲', // kanały ticketów „🛒︲nick”, po przejęciu „🔒︲nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta w całym bocie – zmiana TYLKO tutaj; kurs LTC liczy się w tej samej walucie
  botNick: 'Rεklɑmuj™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany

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
    prefix: 'rk_', // nazwy emotek aplikacji: rk_portfel, rk_megafon…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1200×350) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), rules: baner('regulamin'), welcome: baner('powitalnia'), news: baner('ogloszenie'), payments: baner('platnosci'),
    cennik: baner('cennik'), tickets: baner('tickety'), zakup: baner('zakup'), pomoc: baner('pomoc'), partnerstwo: baner('partnerstwo'), rekrutacja: baner('rekrutacja'),
    client: baner('klient'), kadra: baner('kadra'), lc: baner('lc'), reviews: baner('opinie'), invites: baner('zaproszenia'), inviteTop: baner('topka'),
    ad: baner('reklama'), seller: baner('sprzedawca'), settlements: baner('rozliczenia'), admin: baner('admin'), transcript: baner('transkrypt'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['📢 {name} × {slogan}', '📣 Aktywne reklamy: {ads}', '✅ Legit checki: {lc}', '👥 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup) ─────────────
  roles: [
    // staff: true = rola dostaje „Timeout Members” – dzięki temu komendy zespołu widzi tylko obsługa
    { key: 'owner', name: 'Właściciel', color: 0xffd60a, hoist: true, staff: true },
    { key: 'admin', name: 'Administrator', color: 0xff4d6d, hoist: true, staff: true },
    { key: 'mod', name: 'Moderator', color: 0xff8fab, hoist: true, staff: true },
    { key: 'support', name: 'Support', color: 0x64dfdf, hoist: true, staff: true },
    { key: 'seller', name: 'Sprzedawca', color: 0x8b5cf6, hoist: true },
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot nadaje je sam po opublikowaniu reklamy
    { key: 'client500', name: 'Klient 500+', color: 0x5b21b6, hoist: true },
    { key: 'client150', name: 'Klient 150+', color: 0x7c3aed, hoist: true },
    { key: 'client50', name: 'Klient 50+', color: 0xa78bfa, hoist: true },
    { key: 'client', name: 'Klient', color: 0xc4b5fd, hoist: true },
    { key: 'inv30', name: 'Zaproszenia 30+', color: 0xf59e0b },
    { key: 'inv15', name: 'Zaproszenia 15+', color: 0xfbbf24 },
    { key: 'inv5', name: 'Zaproszenia 5+', color: 0xfde68a },
    { key: 'member', name: 'Członek', color: 0x99aab5 },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą • lc = zweryfikowani piszą (+rep)
  //      team = obsługa + sprzedawcy czytają • teamWrite = piszą • seller = sprzedawcy czytają • staff = obsługa czyta • admin = administracja • adminWrite = pisze
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'start' },
      { key: 'rules', emoji: '📋', name: 'regulamin', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Informacje', type: 'public', channels: [
      { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      { key: 'kadra', emoji: '👨‍💼', name: 'nasza kadra', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
    ] },
    { key: 'catOffer', name: 'Reklamuj Się', type: 'public', channels: [
      { key: 'cennik', emoji: '💎', name: 'cennik', type: 'public' },
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
      { key: 'clientPanel', emoji: '💲', name: 'panel klienta', type: 'public' },
      { key: 'ads', emoji: '📣', name: 'reklamy', type: 'public' }, // pojedyncze reklamy klientów
    ] },
    { key: 'catAds', name: 'Reklamy Klientów', type: 'public', channels: [] }, // tu powstają własne kanały klientów (pełna kategoria = bot sam robi kolejną)
    { key: 'catTrust', name: 'Zaufanie', type: 'public', channels: [
      { key: 'lc', emoji: '✅', name: 'legit checks', type: 'lc', counter: 'lc' },
      { key: 'reviews', emoji: '🌟', name: 'opinie klientów', type: 'public', counter: 'reviews' },
    ] },
    { key: 'catCommunity', name: 'Społeczność', type: 'public', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
    ] },
    { key: 'catTeam', name: 'Zespół', type: 'team', channels: [
      { key: 'teamNews', emoji: '📢', name: 'ogłoszenia zespołu', type: 'team' },
      { key: 'sellerPanel', emoji: '💼', name: 'panel sprzedawcy', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'teamChat', emoji: '💬', name: 'czat zespołu', type: 'teamWrite' },
    ] },
    { key: 'catAdmin', name: 'Administracja', type: 'admin', channels: [
      { key: 'adminChat', emoji: '💬', name: 'czat administracji', type: 'adminWrite' },
      { key: 'adminPanel', emoji: '⚙️', name: 'panel admina', type: 'admin' },
      { key: 'adReview', emoji: '📝', name: 'zmiany w reklamach', type: 'staff' }, // klient zmienia treść reklamy → tu ją zatwierdzacie
      { key: 'settleAcc', emoji: '💸', name: 'wpłaty sprzedawców', type: 'admin' },
      { key: 'transcripts', emoji: '📜', name: 'transkrypty', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'dowody', type: 'staff' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'logGeneral', emoji: '🗂️', name: 'logi ogólne', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logAds', emoji: '📣', name: 'logi reklam', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💰', name: 'logi finansów', type: 'admin' },
      { key: 'logInvites', emoji: '📬', name: 'logi zaproszeń', type: 'admin' },
      { key: 'logMembers', emoji: '👋', name: 'logi członków', type: 'admin' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'admin' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi zespołu', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właściciela)
  ticketCategories: [
    { key: 'tkOrder', name: 'Tickety · Zakup', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkHelp', name: 'Tickety · Pomoc', roles: ['admin', 'mod', 'support'] },
    { key: 'tkPartner', name: 'Tickety · Partnerstwo', roles: ['admin', 'mod'] },
    { key: 'tkJob', name: 'Tickety · Rekrutacja', roles: ['admin'] },
  ],
  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', kadra: 'kadra', payments: 'payments', cennik: 'cennik', tickets: 'tickets', client: 'clientPanel',
    lcInfo: 'lc', reviews: 'reviews', inviteTop: 'inviteTop', seller: 'sellerPanel', settlements: 'settlements', admin: 'adminPanel',
  },

  // ───────────── CENNIKI ─────────────
  // To ceny startowe – przy pierwszym /setup lecą do bazy, a potem zmieniasz je na Discordzie: Panel Admina → Zmień Cennik.
  // kind: channel = własny kanał klienta • post = jeden wpis na #reklamy • addon = dodatek do własnego kanału
  // days = ile dni wisi reklama • ping = everyone | here | none • pings = ile pingów jest w cenie (bot rozkłada je równo na cały czas)
  cennik: [
    { id: 'kanal', kind: 'channel', name: 'Własny Kanał', emoji: 'hashtag', items: [
      { key: 'kanal3', name: '3 Dni', days: 3, ping: 'here', pings: 1, price: 25 },
      { key: 'kanal7', name: 'Tydzień', days: 7, ping: 'everyone', pings: 1, price: 50 },
      { key: 'kanal14', name: '2 Tygodnie', days: 14, ping: 'everyone', pings: 2, price: 85 },
      { key: 'kanal30', name: 'Miesiąc', days: 30, ping: 'everyone', pings: 4, price: 150 },
    ] },
    { id: 'reklama', kind: 'post', name: 'Pojedyncza Reklama', emoji: 'megafon', items: [
      { key: 'post', name: 'Bez Pingu', days: 7, ping: 'none', pings: 0, price: 5 },
      { key: 'postHere', name: 'Z Pingiem Here', days: 7, ping: 'here', pings: 1, price: 10 },
      { key: 'postEveryone', name: 'Z Pingiem Everyone', days: 7, ping: 'everyone', pings: 1, price: 20 },
    ] },
    { id: 'dodatki', kind: 'addon', name: 'Dodatki', emoji: 'rakieta', items: [
      { key: 'plusPing', name: 'Dodatkowy Ping Everyone', effect: 'ping', price: 15 },
      { key: 'plusTop', name: 'Kanał Na Samej Górze', effect: 'top', price: 10 },
    ] },
  ],

  // ───────────── REKLAMY ─────────────
  ads: {
    pingHour: 17, // o której lecą kolejne pingi (pierwszy leci od razu po publikacji)
    pingGapMin: 30, // min. odstęp między pingami dwóch różnych reklam (żeby nie leciały jeden po drugim)
    remindH: 24, // ile godzin przed końcem klient dostaje PV „kończy się reklama”
    inviteCheckH: 12, // co ile bot sprawdza, czy link klienta dalej działa
    maxText: 1500, // max znaków w treści reklamy
    approveEdits: true, // true = zmiana treści przez klienta czeka na akceptację na #zmiany-w-reklamach
    channelEmoji: '📣', // emotka w nazwie własnego kanału klienta
    topEmoji: '🔝', // …gdy ma dodatek „Kanał Na Samej Górze”
    reaction: '💜', // reakcja bota pod reklamą (pusty = bez)
  },

  // ───────────── RANGI KLIENTÓW (za wydaną kwotę, od najniższej) ─────────────
  // min = ile trzeba wydać łącznie. Bot daje najwyższą zdobytą, niższe zdejmuje („Klient” zostaje).
  clientRanks: [
    { key: 'client', min: 0 },
    { key: 'client50', min: 50 },
    { key: 'client150', min: 150 },
    { key: 'client500', min: 500 },
  ],

  // ───────────── ZESPÓŁ ─────────────
  team: {
    kadra: ['owner', 'admin', 'mod', 'support', 'seller'], // te rangi są na liście w Naszej Kadrze (od najwyższej)
    recruit: ['seller', 'support', 'mod'], // stanowiska w rekrutacji i przy „Przyjmij Do Zespołu”
  },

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
    autoLcH: 12, // po publikacji reklamy – po tylu h bez +rep bot sam wystawia Auto LC
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Opublikuj Reklamę” screen wpłaty jest obowiązkowy (trafia na #dowody)
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // own: true = formularz jest w osobnym module (cennik.js)
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zakup', label: 'Zakup Reklamy', emoji: 'koszyk', chEmoji: '🛒', category: 'tkOrder', banner: 'zakup', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', emoji: 'support', chEmoji: '❓', category: 'tkHelp', banner: 'pomoc', notify: ['support'],
        questions: [
          { id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. reklama się nie wyświetla', max: 900 },
          { id: 'code', label: 'ID Zamówienia (Opcjonalnie)', short: 'ID Zamówienia', placeholder: 'np. Kq7TzR2m', required: false, max: 20 },
        ] },
      { id: 'partnerstwo', label: 'Partnerstwo', emoji: 'partner', chEmoji: '🤝', category: 'tkPartner', banner: 'partnerstwo', notify: ['mod'],
        questions: [
          { id: 'link', label: 'Link Do Twojego Serwera', short: 'Link', placeholder: 'np. discord.gg/reklamuj', max: 120 },
          { id: 'text', label: 'Co Proponujesz?', short: 'Propozycja', style: 'paragraph', placeholder: 'np. reklama za reklamę', max: 600 },
        ] },
      { id: 'rekrutacja', label: 'Dołącz Do Zespołu', emoji: 'kadra', chEmoji: '💼', category: 'tkJob', banner: 'rekrutacja', notify: ['admin'],
        questions: [
          { id: 'rola', label: 'Na Jakie Stanowisko?', short: 'Stanowisko', type: 'select', options: ['Sprzedawca', 'Support', 'Moderator'] },
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 17', max: 10 },
          { id: 'text', label: 'Twoje Doświadczenie', short: 'Doświadczenie', style: 'paragraph', placeholder: 'np. pół roku jako sprzedawca, 80 legit checków', max: 600 },
          { id: 'czas', label: 'Ile Czasu Masz Dziennie?', short: 'Czas Dziennie', placeholder: 'np. 3 godziny', max: 60 },
        ] },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @sprzedawca [Reklama] [Kwota {currency}] [Metoda Płatności]',
    example: '+rep @colaq Własny Kanał Tydzień [50.00 {currency}] [BLIK]',
    reaction: '✅', // reakcja bota pod poprawnym LC (bot daje swoją emotkę „legit”, a jak jej brak – tę)
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // sprzedawca dostaje PV przy każdym LC na siebie
  },
  daily: { hour: 0, minute: 5 }, // o której wysłać podsumowanie poprzedniego dnia (na #logi-lc)

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko klient (ranga Klient albo zrealizowane zamówienie)
    cooldownH: 24,
    reaction: '💜',
  },

  // ───────────── METODY PŁATNOŚCI (fee = prowizja w %) ─────────────
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'krypto', name: 'Inne Krypto', emoji: 'krypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15 },
  ],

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

  // ───────────── SPRZEDAWCY, LIMITY I ROZLICZENIA ─────────────
  sellers: {
    nickFormat: '{nick} [LIMIT {limit}]', // nick sprzedawcy, np. „Colaq [LIMIT 20]” – bot ustawia go sam i pilnuje
    defaultLimit: 50, // podpowiedź w okienku „Dodaj Sprzedawcę”
    // ile % z każdej sprzedaży zostaje u sprzedawcy, reszta idzie dla serwera (właściciel nie oddaje nic).
    // To wartość startowa – zmieniasz ją w Panel Admina → Ustawienia, a pojedynczej osobie na jej karcie.
    sharePct: 30,
    blockOverLimit: true, // sprzedawca, który ma do oddania tyle co limit, nie przejmie zamówienia, dopóki się nie rozliczy
    remindDay: 1, // co tydzień w ten dzień (0 = niedziela, 1 = poniedziałek…) bot przypomina o rozliczeniu na PV
    remindHour: 18,
    payMethods: ['BLIK', 'Przelew', 'PayPal', 'PSC'], // ręczna wpłata (akceptuje administracja na #wpłaty-sprzedawców)
  },
  // ───────────── LTC (rozliczenia sprzedawców) ─────────────
  ltc: {
    address: env.LTC_ADDRESS || '',
    minConfirmations: 1,
    paymentValidMin: 30,
    tolerancePct: 1,
    recheckMin: 2,
    maxWaitH: 24,
    blockcypherToken: env.BLOCKCYPHER_TOKEN || '',
    explorer: 'https://litecoinspace.org/tx/',
  },
  // ───────────── LOGI SERWEROWE ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'Serwer', icon: 'osoby', lines: ['Szanuj __innych__.', 'Bez __spamu__ i reklam na czacie.', 'Reklama na PV = __ban__.', 'Obowiązuje regulamin __Discorda__.'] },
    { title: 'Reklamy', icon: 'megafon', lines: ['Link musi __działać__ cały czas.', 'Zero __NSFW__, scamu i cheatów.', 'Pinguje tylko __administracja__.', 'Zła treść = koniec reklamy __bez zwrotu__.'] },
    { title: 'Zakupy', icon: 'koszyk', lines: ['Kupujesz tylko na __tickecie__.', 'Płacisz __przed__ publikacją.', 'Po publikacji __nie ma zwrotów__.', 'Po zakupie wystaw __legit checka__.'] },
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
      noSeller: 'To jest **tylko dla __sprzedawców__**.',
      cooldown: '**Wolniej!** Możesz znowu {when}.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
      closed: 'Zamówienia są **__wstrzymane__**. Wpadnij **później**!',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Hejka!** Kliknij przycisk __**poniżej**__ i **odbierz** dostęp do __wszystkich__ kanałów!',
      cta: '**Bez obaw** - nie __dodamy__ Cię na żaden inny **serwer**!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      body: '**Będąc** na __naszym serwerze__ **akceptujesz** cały nasz **__regulamin__**.',
      cta: '**Coś nie gra?** Od razu nam to **__zgłoś__**, poniżej!',
      read: 'Kliknij, aby przeczytać regulamin!',
      report: 'Kliknij, aby zgłosić problem!',
    },
    payments: { title: 'Metody Płatności' },
    cennik: {
      title: 'Cennik',
      body: '**Chcesz wybić** swój __serwer__? Weź **własny kanał** z pingiem albo **__pojedynczą reklamę__**!',
      cta: '**Wybierz** cennik **który Cię __interesuje__**, poniżej!',
      placeholder: 'Wybierz cennik który Cię interesuje...',
      buy: 'Kliknij, aby zamówić!',
    },
    tickets: {
      title: 'Stwórz Ticket',
      body: '**Szukasz** nowych __osób__ na serwer? A może masz **pytanie** do **__administracji__**?',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **ogarniemy resztę**!',
      placeholder: 'Wybierz kategorię ticketa...',
    },
    client: {
      title: 'Panel Klienta',
      body: '**Ciekawi Cię** ile __osób__ wpadło z Twojej **reklamy**? Albo kto **__prowadzi__** w topce **klientów**?',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany...',
    },
    kadra: {
      title: 'Nasza Kadra',
      body: '**Chcesz wiedzieć** kto __zajmie się__ Twoją **reklamą**? Poznaj **__naszą ekipę__**!',
      cta: '**Wybierz** osobę **którą chcesz __sprawdzić__**, poniżej!',
      placeholder: 'Wybierz osobę z listy poniżej!',
    },
    lc: { title: 'Legit Check' },
    reviews: {
      title: 'Wystaw Opinię',
      body: '**Serwer urósł** po naszej __reklamie__? **Pochwal się** innym!',
      cta: '**Każda** opinia to dla nas **__mega wsparcie__**!',
      button: 'Kliknij, aby wystawić opinię!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** ściągnął do nas __najwięcej osób__?',
      button: 'Sprawdź Swoje Zaproszenia',
    },
    seller: {
      title: 'Panel Sprzedawcy',
      body: '**Chcesz zmienić** swoje __dane do płatności__? Albo **sprawdzić** ile masz do **__oddania__**?',
      cta: '**Wybierz** opcję z menu __**poniżej**__!',
      placeholder: 'Wybierz opcję z panelu sprzedawcy...',
    },
    settlements: {
      title: 'Rozliczenia',
      body: '**Masz** coś do __oddania__? **Rozlicz się** i sprzedawaj **__dalej__**!',
      button: 'Kliknij, aby się rozliczyć!',
      empty: '**Wszyscy** są __rozliczeni__!',
    },
    admin: {
      title: 'Panel Admina',
      body: '**Co** chcesz dzisiaj __ogarnąć__?',
      cta: '**Wybierz** opcję z menu __**poniżej**__!',
      placeholder: 'Wybierz opcję z panelu admina...',
    },
  },
};
