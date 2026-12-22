// 💙 kxnto™︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik (i .env). Dane (tickety, LC, portfolio, sprzedawcy, partnerstwa, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// W tekstach działają wstawki w klamrach, np. {user}, {kwota} – bot podmienia je sam.

const env = process.env;

// powtarzające się pytania z formularzy zleceń
const TERMINY = ['Bez Pośpiechu', 'Do 2 Tygodni', 'Do Tygodnia', 'Do 3 Dni', 'Ekspres (24 h)'];
const pytania = {
  opis: (label, placeholder) => ({ id: 'opis', label, style: 'paragraph', placeholder, max: 900 }),
  budzet: { id: 'budzet', label: 'Jaki Masz Budżet?', placeholder: 'np. 150 zł albo „do ustalenia”', max: 40 },
  termin: { id: 'termin', label: 'Na Kiedy Potrzebujesz?', type: 'select', options: TERMINY },
  metoda: { id: 'metoda', label: 'Jakiej Metody Płatności Użyjesz?', type: 'metoda' },
};

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'kxnto',
  brandText: 'kxnto', // marka w tekście i stopce („© 2026 kxnto™ × Panel Klienta”)
  brandSpaced: 'kxnto', // marka w rangach („ヽkxnto™ • Klιεnτ 150+”)
  brandHeader: 'KXNTO', // marka w nagłówku w ramce
  brandEmoji: '💙', // emotka w nagłówku (w ramce z kodem działają tylko zwykłe emoji)
  headerIndent: 14, // spacje przed emotką w dużym nagłówku – na telefonie emotka ląduje sama w 1. linii po prawej
  color: 0x0066ff, // kolor paska przy wiadomościach (niebieski z logo K)
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: 'ヽ', // „💳ヽmetody·płaτnoścι”
  ticketSep: '⠀•⠀', // kanały ticketów „🤖⠀•⠀nick” (⠀ = „spacja”, zwykłą Discord zamienia na „-”)
  channelLetters: { e: 'ε', i: 'ι', t: 'τ' }, // podmiana liter w nazwach kanałów
  roleLetters: { e: 'ε', i: 'ι', t: 'τ' }, // podmiana liter w rangach („Klιεnτ”)
  catLetters: {}, // kategorie zostają zwykłe („kxnto™ ヽ Zespół”)
  timezone: 'Europe/Warsaw',
  currency: 'PLN',
  botNick: 'kxnto™ ヽ Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  siteUrl: env.SITE_URL || '', // adres Waszej strony (#nasza-strona) – możesz też ustawić go z Discorda: Panel Ownera → Nasza Strona

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Zwykłe emoji to tylko zapas – bot przy starcie wgrywa NIEBIESKIE emotki z folderu emotki/ jako emotki aplikacji
  // i podmienia nimi te poniżej. Chcesz swoje? Wpisz tu "<:nazwa:id>" – bot jej nie ruszy.
  emojis: {
    logo: '💙', arrow: '»', ok: '✅', no: '❌', info: 'ℹ️', user: '👤', users: '👥', cart: '🛒', money: '💵', dolar: '💲', time: '⏰', calendar: '📅',
    star: '⭐', chart: '📊', crown: '👑', medal: '🏅', rocket: '🚀', lock: '🔒', unlock: '🔓', pencil: '✏️', settings: '⚙️', search: '🔍', list: '📋',
    scroll: '📜', refresh: '🔁', warn: '⚠️', plus: '➕', gift: '🎁', package: '📦', ticket: '🎫', bell: '🔔', shield: '🛡️', ban: '⛔', hammer: '🔨',
    invite: '📨', leave: '🚪', legit: '✅', like: '👍', dislike: '👎', heart: '💙', chat: '💬', idea: '💡', question: '❓', puzzle: '🧩', diamond: '💎',
    box: '🧰', support: '🎧', bot: '🤖', server: '🖥️', card: '💳', visa: '💳', blik: '📱', paypal: '🅿️', ltc: '🪙', crypto: '🪙', psc: '🎟️', gpay: '🅖',
    party: '🎉', thanks: '💝', folder: '📁', handshake: '🤝', map: '🗺️', review: '📝', next: '➡️', person: '👤', tools: '⛏️', site: '💻', brush: '🎨',
    discord: '🎮', video: '🎬', proof: '📸', megaphone: '📢',
  },
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'kx_', // nazwy emotek aplikacji: kx_check, kx_e27…
    files: {
      logo: 'logo', arrow: 'e27', ok: 'check', no: 'x', info: 'info', user: 'osoba', users: 'members', cart: 'koszyk', money: 'kasa', dolar: 'dolar',
      time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', chart: 'statystyki', crown: 'korona', medal: 'medal', rocket: 'rakieta', lock: 'klodka',
      unlock: 'klodka_otwarta', pencil: 'olowek', settings: 'ustawienia', search: 'lupa', list: 'lista', scroll: 'zwoj', refresh: 'odswiez',
      warn: 'ostrzezenie', plus: 'pos_plus', gift: 'prezent', package: 'paczka', ticket: 'ticket', bell: 'dzwonek', shield: 'tarcza', ban: 'zakaz',
      hammer: 'mlotek', invite: 'invite', leave: 'leave', legit: 'legit', like: 'like', dislike: 'dislike', heart: 'serce', chat: 'czat', idea: 'pomysl',
      question: 'pytajnik', puzzle: 'puzzle', diamond: 'diament', box: 'skrzynia', support: 'pos_support', bot: 'pos_bot', server: 'serwer',
      card: 'e32', visa: 'e32', blik: 'e30', paypal: 'e31', ltc: 'e19', crypto: 'e24', psc: 'e21', gpay: 'e33', party: 'konfetti', thanks: 'dziekujemy',
      folder: 'e29', handshake: 'e8', map: 'mapa', review: 'opinie', next: 'strzalka', person: 'e12', tools: 'kilof', site: 'pos_komputer',
      brush: 'pos_adobe', discord: 'pos_discord', video: 'pos_capcut', proof: 'lupa', megaphone: 'dzwonek',
    },
  },

  // ───────────── BANERY ─────────────
  // Pliki siedzą w assets/banery/ – podmień plik (ta sama nazwa) albo wpisz tu link https://…
  // Brak pliku = panel po prostu bez banera (nic się nie wywala). Po podmianie: /panel odswiez albo restart.
  banners: {
    weryfikacja: 'assets/banery/weryfikacja.png', regulamin: 'assets/banery/regulamin.png', powitalnia: 'assets/banery/powitalnia.png',
    strona: 'assets/banery/strona.png', pingi: 'assets/banery/pingi.png', platnosci: 'assets/banery/platnosci.png', ogloszenia: 'assets/banery/ogloszenia.png',
    tickety: 'assets/banery/tickety.png', panel: 'assets/banery/panel-klienta.png', portfolio: 'assets/banery/portfolio.png',
    lc: 'assets/banery/legit.png', opinie: 'assets/banery/opinie.png', konkurs: 'assets/banery/konkursy.png',
    zapro: 'assets/banery/zaproszenia.png', topkaZapro: 'assets/banery/topka-zaproszen.png', blacklista: 'assets/banery/blacklista.png',
    oszusci: 'assets/banery/oszusci.png', partnerstwa: 'assets/banery/partnerstwa.png', realizator: 'assets/banery/panel-realizatora.png',
    sprzedawcy: 'assets/banery/panel-sprzedawcy.png', rozliczenia: 'assets/banery/rozliczenia.png', admin: 'assets/banery/panel-admina.png',
    owner: 'assets/banery/panel-ownera.png', ticket: 'assets/banery/ticket.png', tkZlecenie: 'assets/banery/zlecenie.png',
    tkPomoc: 'assets/banery/pomoc.png', tkWspolpraca: 'assets/banery/wspolpraca.png', tkOszust: 'assets/banery/zgloszenie.png',
    transcript: 'assets/banery/transkrypt.png',
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['💙 {nazwa} × boty, strony, grafiki', '✅ Legit Checków: {lc}', '⚙️ Zleceń w toku: {zlecenia}', '👥 Osób: {czlonkowie}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup) ─────────────
  roles: [
    { key: 'owner', name: 'Właściciel', color: 0xffc312, hoist: true },
    { key: 'admin', name: 'Administracja', color: 0xff4757, hoist: true },
    { key: 'mod', name: 'Moderator', color: 0xff7f50, hoist: true },
    { key: 'seniorSeller', name: 'Starszy Sprzedawca', color: 0x003ec2, hoist: true },
    { key: 'seller', name: 'Sprzedawca', color: 0x0066ff, hoist: true },
    { key: 'developer', name: 'Developer', color: 0x1e90ff, hoist: true },
    { key: 'grafik', name: 'Grafik', color: 0x54a0ff, hoist: true },
    { key: 'support', name: 'Pomocnik', color: 0x74b9ff, hoist: true },
    { key: 'realizator', name: 'Realizator Partnerstw', color: 0x48dbfb, hoist: true },
    { key: 'urlop', name: 'Urlop', color: 0x8395a7 },
    // rangi klientów za wydaną kaskę (config.clientRanks) – bot nadaje je sam po zrealizowanym zleceniu
    { key: 'client', name: 'Klient', color: 0xb8d8ff, hoist: true },
    { key: 'client50', name: 'Klient 50+', color: 0x8fc1ff, hoist: true },
    { key: 'client150', name: 'Klient 150+', color: 0x5ca4ff, hoist: true },
    { key: 'client500', name: 'Klient 500+', color: 0x2b86ff, hoist: true },
    { key: 'client1000', name: 'Klient 1000+', color: 0x0066ff, hoist: true },
    { key: 'member', name: 'Zweryfikowany', color: 0x99aab5 },
    { key: 'blacklisted', name: 'Black Lista', color: 0x2f3136 },
    { key: 'scammer', name: 'Oszust', color: 0x2f3136 },
    { key: 'inv5', name: 'Zapraszający 5+', color: 0xa29bfe },
    { key: 'inv15', name: 'Zapraszający 15+', color: 0x6c5ce7 },
    { key: 'inv30', name: 'Zapraszający 30+', color: 0x4834d4 },
    // pingi do wyboru (#wybierz-pinga)
    { key: 'pingNews', name: 'Ping Ogłoszenia', color: 0x576574 },
    { key: 'pingPortfolio', name: 'Ping Nowe Projekty', color: 0x576574 },
    { key: 'pingPromo', name: 'Ping Promocje', color: 0x576574 },
    { key: 'pingTerminy', name: 'Ping Wolne Terminy', color: 0x576574 },
    { key: 'pingGiveaway', name: 'Ping Konkursy', color: 0x576574 },
    { key: 'pingPartner', name: 'Ping Partnerstwa', color: 0x576574 },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      lc = zweryfikowani piszą (legit checki) • partner = zweryfikowani czytają, realizatorzy piszą (reklamy)
  //      realizator = realizatorzy czytają • seller = sprzedawcy czytają • staff = zespół czyta • staffWrite = zespół pisze
  //      admin = administracja • adminWrite = administracja pisze • owner = tylko właściciel
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'start' },
      { key: 'rules', emoji: '📋', name: 'regulamin', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Informacje', type: 'public', channels: [
      { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      { key: 'site', emoji: '🌐', name: 'nasza strona', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'wybierz pinga', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
    ] },
    { key: 'catStudio', name: 'Studio', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'portfolio', emoji: '🎨', name: 'portfolio', type: 'public', counter: 'portfolio' },
      { key: 'clientPanel', emoji: '💲', name: 'panel klienta', type: 'public' },
      { key: 'lc', emoji: '✅', name: 'legit checks', type: 'lc', counter: 'lc' },
      { key: 'reviews', emoji: '⭐', name: 'opinie', type: 'public', counter: 'reviews' },
    ] },
    { key: 'catCommunity', name: 'Społeczność', type: 'public', channels: [
      { key: 'chat', emoji: '💬', name: 'chat', type: 'write' },
      { key: 'giveaways', emoji: '🎁', name: 'konkursy', type: 'public' },
      { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
      { key: 'blacklist', emoji: '🏴', name: 'blacklista', type: 'public' },
      { key: 'scam', emoji: '🚫', name: 'oszuści', type: 'public' },
    ] },
    { key: 'catPartners', name: 'Partnerstwa', type: 'public', channels: [
      { key: 'partners', emoji: '🤝', name: 'partnerstwa', type: 'partner', counter: 'partners' },
      { key: 'realizatorPanel', emoji: '💼', name: 'panel realizatora', type: 'realizator' },
      { key: 'realizatorChat', emoji: '💬', name: 'chat realizatorów', type: 'realizatorWrite' },
    ] },
    { key: 'catTeam', name: 'Zespół', type: 'staff', channels: [
      { key: 'teamNews', emoji: '📢', name: 'info zespołu', type: 'staff' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'staff' },
      { key: 'sellerPanel', emoji: '💰', name: 'panel sprzedawcy', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'teamChat', emoji: '💬', name: 'chat zespołu', type: 'staffWrite' },
    ] },
    { key: 'catAdmin', name: 'Administracja', type: 'admin', channels: [
      { key: 'adminChat', emoji: '💬', name: 'czat admin', type: 'adminWrite' },
      { key: 'adminPanel', emoji: '⚙️', name: 'panel admina', type: 'admin' },
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'transcripts', emoji: '📜', name: 'transkrypty', type: 'admin' },
      { key: 'settleAcc', emoji: '🧾', name: 'rozliczenia acc', type: 'admin' },
      { key: 'payouts', emoji: '💸', name: 'wypłaty', type: 'admin' },
      { key: 'vacations', emoji: '🌴', name: 'urlopy', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'proofy', type: 'admin' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'logGeneral', emoji: '🚨', name: 'logi ogólne', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💰', name: 'logi finansów', type: 'admin' },
      { key: 'logPartners', emoji: '🤝', name: 'logi partnerstw', type: 'admin' },
      { key: 'logPunish', emoji: '⚠️', name: 'logi kar', type: 'admin' },
      { key: 'logInvites', emoji: '📨', name: 'logi zaproszeń', type: 'admin' },
      { key: 'logMembers', emoji: '👋', name: 'logi wejść', type: 'admin' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'admin' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
      { key: 'logTeam', emoji: '🚀', name: 'logi zespołu', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup
  ticketCategories: [
    { key: 'tkBot', name: 'Boty' }, { key: 'tkStrona', name: 'Strony' }, { key: 'tkGrafika', name: 'Grafika' }, { key: 'tkInne', name: 'Inne Zlecenia' },
    { key: 'tkPomoc', name: 'Pomoc' }, { key: 'tkWspolpraca', name: 'Współpraca' }, { key: 'tkOszust', name: 'Zgłoszenia' },
  ],
  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', site: 'site', pings: 'pings', payments: 'payments', tickets: 'tickets', portfolio: 'portfolio', client: 'clientPanel',
    lcInfo: 'lc', reviews: 'reviews', invites: 'invites', inviteTop: 'inviteTop', blacklist: 'blacklist', scam: 'scam',
    realizator: 'realizatorPanel', seller: 'sellerPanel', settlements: 'settlements', admin: 'adminPanel', owner: 'ownerPanel',
  },

  // ───────────── RANGI KLIENTÓW (za wydaną kaskę, od najniższej) ─────────────
  // min = ile zł trzeba wydać łącznie (zrealizowane zlecenia). Bot daje najwyższą zdobytą, niższe zdejmuje (Klient zostaje).
  clientRanks: [
    { key: 'client', min: 0 },
    { key: 'client50', min: 50 },
    { key: 'client150', min: 150 },
    { key: 'client500', min: 500 },
    { key: 'client1000', min: 1000 },
  ],

  // ───────────── ZESPÓŁ, AWANSE, RANGI ─────────────
  team: {
    ladder: ['support', 'seller', 'seniorSeller', 'mod', 'admin'], // „Awansuj” daje kolejną rangę, „Zdegraduj” poprzednią
    extra: ['developer', 'grafik', 'realizator'], // rangi obok drabinki – nadajesz je przez „Nadaj Rangę”
    assignable: ['support', 'seller', 'seniorSeller', 'mod', 'developer', 'grafik', 'realizator', 'client', 'client50', 'client150', 'client500', 'client1000', 'member', 'inv5', 'inv15', 'inv30'],
    ownerOnly: ['admin', 'owner'],
    sellerRanks: ['seller', 'seniorSeller', 'developer', 'grafik'], // te rangi robią zlecenia: mają limit, rozliczenia i Panel Sprzedawcy
    defaultLimit: 40, // limit w zł dla nowej osoby (widać go w nicku i na #rozliczenia)
    warnLimit: 3, // po tylu ostrzeżeniach zespołu osoba sama wylatuje („3 warny”)
    warnDays: 60, // po tylu dniach ostrzeżenie zespołu znika samo
  },
  // ───────────── URLOPY SPRZEDAWCÓW ─────────────
  vacation: { daysPerMonth: 7, minAheadDays: 0, maxAheadDays: 60 }, // ile dni urlopu ma sprzedawca w miesiącu

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 2, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 kłódka po przejęciu: piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    notifyAfterMin: 5, // po ilu min od otwarcia działa „Powiadom Zespół”
    notifyCooldownMin: 30, // jak często można klikać „Powiadom”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – zlecenia w realizacji się nie zamykają
    autoLcH: 12, // po „Zrealizowano” – po tylu h bez +rep bot sam wystawia Auto LC
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Zrealizowano” screen jest obowiązkowy (trafia na #proofy)
    stages: ['Wycena', 'Czeka Na Wpłatę', 'W Realizacji', 'Poprawki', 'Gotowe'], // etapy zlecenia (Ustawienia Ticketa → Etap Zlecenia)
    types: [
      { id: 'bot', label: 'Bot Discord', emoji: 'bot', chEmoji: '🤖', category: 'tkBot', banner: 'tkZlecenie', footer: 'Zlecenie', order: true, notify: 'Zespół',
        modalTitle: 'Bot Discord',
        questions: [
          pytania.opis('Co Ma Robić Bot?', 'np. tickety z transkryptami, legit checki, panel klienta, konkursy...'),
          { id: 'serwer', label: 'Pod Jaki Serwer?', placeholder: 'np. sklep, community, RP + link', max: 100 },
          pytania.budzet, pytania.termin, pytania.metoda,
        ] },
      { id: 'strona', label: 'Strona WWW', emoji: 'site', chEmoji: '💻', category: 'tkStrona', banner: 'tkZlecenie', footer: 'Zlecenie', order: true, notify: 'Zespół',
        modalTitle: 'Strona WWW',
        questions: [
          { id: 'rodzaj', label: 'Jaka Strona?', type: 'select', options: ['Portfolio', 'Sklep', 'Landing Page', 'Strona Serwera', 'Panel / Dashboard', 'Inna'] },
          pytania.opis('Opisz Swój Pomysł', 'np. ciemna strona z animacjami, 5 podstron, panel admina...'),
          pytania.budzet, pytania.termin, pytania.metoda,
        ] },
      { id: 'grafika', label: 'Grafika', emoji: 'brush', chEmoji: '🎨', category: 'tkGrafika', banner: 'tkZlecenie', footer: 'Zlecenie', order: true, notify: 'Zespół',
        modalTitle: 'Grafika',
        questions: [
          { id: 'rodzaj', label: 'Jaka Grafika?', type: 'select', options: ['Baner', 'Logo', 'Avatar', 'Banery Do Bota', 'Miniatura', 'Emotki', 'Inna'] },
          pytania.opis('Opisz, Co Mamy Zrobić', 'np. baner 1100x300, niebieski, z logo po lewej...'),
          pytania.budzet, pytania.termin, pytania.metoda,
        ] },
      { id: 'inne', label: 'Inne Zlecenie', emoji: 'puzzle', chEmoji: '🧩', category: 'tkInne', banner: 'tkZlecenie', footer: 'Zlecenie', order: true, notify: 'Zespół',
        modalTitle: 'Inne Zlecenie',
        questions: [
          pytania.opis('Co Mamy Zakodować?', 'np. poprawki w bocie, skrypt, integracja z API, hosting...'),
          pytania.budzet, pytania.termin, pytania.metoda,
        ] },
      { id: 'pomoc', label: 'Potrzebuję Pomocy', emoji: 'question', chEmoji: '❓', category: 'tkPomoc', banner: 'tkPomoc', footer: 'Pomoc', notify: 'Support',
        modalTitle: 'Pomoc',
        questions: [
          { id: 'tresc', label: 'Opisz Problem', style: 'paragraph', placeholder: 'np. bot nie odpisuje po restarcie, w konsoli mam błąd...' },
          { id: 'kod', label: 'ID Ticketa Zlecenia (opcjonalnie)', placeholder: 'np. Kq7TzR2mWx', required: false, max: 20 },
        ] },
      { id: 'wspolpraca', label: 'Współpraca', emoji: 'handshake', chEmoji: '🤝', category: 'tkWspolpraca', banner: 'tkWspolpraca', footer: 'Współpraca', notify: 'Administrację',
        modalTitle: 'Współpraca',
        questions: [
          { id: 'rodzaj', label: 'Jaka Współpraca?', type: 'select', options: ['Partnerstwo Serwerów', 'Reklama / Sponsoring', 'Realizator Partnerstw', 'Dołączam Do Zespołu', 'Inna'] },
          { id: 'tresc', label: 'Co Proponujesz?', style: 'paragraph', placeholder: 'np. mam serwer 500 osób i chcę zrobić partnerstwo...' },
          { id: 'link', label: 'Link (serwer, portfolio, opcjonalnie)', placeholder: 'np. https://discord.gg/...', required: false, max: 200 },
        ] },
      // formularz zgłoszenia (ze screenami) jest w modules/scam.js – po przyjęciu oszust ląduje na #oszusci
      { id: 'oszust', label: 'Zgłoś Oszusta', emoji: 'warn', chEmoji: '🚨', category: 'tkOszust', banner: 'tkOszust', footer: 'Zgłoszenie Oszusta', notify: 'Administrację' },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    // wzór: +rep @sprzedawca [Co zamówiłeś] [Kwota PLN] [Metoda Płatności]  (sprzedawca: wzmianka albo nazwa użytkownika)
    pattern: '+rep @sprzedawca [Co Zamówiłeś] [Kwota PLN] [Metoda Płatności]',
    example: '+rep @kxnto.dev Bot Discord [150.00 PLN] [BLIK]',
    reaction: '✅', // reakcja bota pod poprawnym LC
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // sprzedawca dostaje PV „Nowy Legit Check” przy każdym LC na siebie
  },
  daily: { hour: 0, minute: 5 }, // o której wysłać podsumowanie poprzedniego dnia (na #logi-lc)

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko osoba z rangą Klient (albo z zrealizowanym zleceniem)
    cooldownH: 24,
    reaction: '💙',
  },

  // ───────────── PORTFOLIO ─────────────
  portfolio: {
    categories: [
      { id: 'bot', label: 'Boty Discord', emoji: 'bot', ticket: 'bot' },
      { id: 'strona', label: 'Strony WWW', emoji: 'site', ticket: 'strona' },
      { id: 'grafika', label: 'Grafika', emoji: 'brush', ticket: 'grafika' },
      { id: 'inne', label: 'Inne Projekty', emoji: 'puzzle', ticket: 'inne' },
    ],
    maxImages: 10,
  },

  // ───────────── PINGI (#wybierz-pinga) ─────────────
  pings: [
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'bell' },
    { role: 'pingPortfolio', label: 'Nowe Projekty', emoji: 'brush' },
    { role: 'pingPromo', label: 'Promocje', emoji: 'gift' },
    { role: 'pingTerminy', label: 'Wolne Terminy', emoji: 'calendar' },
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'party' },
    { role: 'pingPartner', label: 'Partnerstwa', emoji: 'handshake' },
  ],

  // ───────────── PARTNERSTWA ─────────────
  // Realizator wkleja reklamę na #partnerstwa → bot sprawdza zaproszenie, daje ✓ i wysyła kartę „Nawiązano Partnerstwo”.
  partners: {
    rates: [{ min: 0, rate: 0.5 }, { min: 100, rate: 0.75 }, { min: 300, rate: 1 }, { min: 1000, rate: 1.5 }, { min: 3000, rate: 2.5 }], // stawka (zł) wg liczby osób na serwerze partnera
    minPayout: 10, // minimalna wypłata (zł)
    repeatDays: 14, // z tym samym serwerem partnerstwo można zrobić znowu po tylu dniach
    payoutMethods: ['BLIK', 'PayPal', 'LTC', 'Przelew'],
    reaction: '✅',
    ping: false, // true = bot pinguje rangę Ping Partnerstwa przy każdym partnerstwie
    ad: '💙 **kxnto™** – boty Discord, strony i grafiki na zamówienie!\n🤖 Boty pod sklepy, tickety, legit checki, panele\n💻 Strony WWW z animacjami i panelem admina\n🎨 Banery, loga i całe zestawy grafik\n✅ Legit checki, portfolio i szybki kontakt\n👉 {link}',
  },

  // ───────────── KONKURSY (/konkurs albo Panel Admina) ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── METODY PŁATNOŚCI ─────────────
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'przelew', name: 'Przelew', emoji: 'card', fee: 0 },
    { id: 'paypal', name: 'PayPal F&F', emoji: 'paypal', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'crypto', name: 'Inne Crypto', emoji: 'crypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15 },
    { id: 'revolut', name: 'Revolut', emoji: 'money', fee: 0 },
  ],

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    captcha: true, // okienko z prostym działaniem (anty-boty)
    minAccountDays: 3, // młodsze konta nie przejdą weryfikacji (0 = wyłączone)
    maxTries: 3,
    cooldownMin: 5,
  },
  // ───────────── POWITALNIA ─────────────
  welcome: { dm: true, goodbye: true },
  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    fakeDays: 7, // konto młodsze niż tyle dni = fałszywe zaproszenie
    top: 10, // ile osób na #topka-zaproszeń
    rewards: [{ at: 5, role: 'inv5' }, { at: 15, role: 'inv15' }, { at: 30, role: 'inv30' }], // rangi za zaproszenia – bot daje je sam
  },

  // ───────────── SPRZEDAWCY I ROZLICZENIA ─────────────
  sellers: {
    nickFormat: '{nick} [Limit {limit}PLN]', // nick sprzedawcy – {limit} = limit w zł bez groszy
    // opłata dla studia = X% z ZAROBKU sprzedawcy, ale nie mniej niż minFee zł na jedno rozliczenie.
    // To wartości startowe – zmieniasz je w Panelu Ownera → Ustawienia Rozliczeń, a pojedynczej osobie w Panelu Admina.
    feePct: 20,
    minFee: 5,
    blockOverLimit: true, // sprzedawca z pełnym limitem nie przejmie zlecenia, dopóki się nie rozliczy
    remindDay: 1, // co tydzień w ten dzień (0 = niedziela, 1 = poniedziałek…) bot przypomina o rozliczeniu na PV
    remindHour: 18,
    payMethods: ['BLIK', 'Przelew', 'PayPal', 'PSC', 'Revolut'], // ręczna wpłata (akceptuje administracja na #rozliczenia-acc)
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
  // ───────────── OSTRZEŻENIA (członkowie serwera) ─────────────
  warns: {
    expireDays: 30,
    punish: [
      { at: 3, action: 'timeout', minutes: 60 },
      { at: 5, action: 'timeout', minutes: 1440 },
      { at: 7, action: 'kick' },
    ],
  },
  // ───────────── BLACK LISTA I OSZUŚCI ─────────────
  blacklist: { onJoin: 'role' }, // co robi bot z osobą z Black Listy (przy dodaniu i przy wejściu): ban | kick | role (ranga „Black Lista” – nie widzi serwera) | nic
  scam: { role: true }, // oszust dostaje rangę „Oszust” (widać ją przy nicku)
  // ───────────── LOGI SERWEROWE ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'Zlecenia', lines: ['Zlecenie składasz tylko przez ticket - opisz pomysł jak najdokładniej.', 'Cenę i termin ustalasz ze sprzedawcą, zanim zaczniemy kodować.', 'Startujemy po wpłacie albo zaliczce - kwotę podaje sprzedawca na tickecie.'] },
    { title: 'Kod i poprawki', lines: ['Drobne poprawki do ustalonego zakresu robimy za darmo.', 'Nowe funkcje, których nie było w wycenie, liczymy osobno.', 'Tokenów i haseł nigdy nie wrzucasz na publiczne kanały.'] },
    { title: 'Prawa i zwroty', lines: ['Odsprzedaż naszego kodu bez zgody jest zakazana.', 'Projekt możemy pokazać w portfolio - nie chcesz? Napisz na tickecie.', 'Zwrot tylko za pracę, której jeszcze nie zaczęliśmy.'] },
    { title: 'Zachowanie', lines: ['Szanuj innych - zero wyzwisk, spamu i reklam.', 'Ustalenia poza ticketem robisz na własne ryzyko.', 'Oszustwo = Black Lista na zawsze.'] },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body) + szare „Wybierz…” na dole (cta).
  texts: {
    errors: {
      generic: 'Ups, **coś się wysypało**! Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      noDb: 'Baza danych **chwilowo nie odpowiada**! Spróbuj __za minutę__.',
      noAdmin: 'Hola hola! To **tylko dla __administracji__**.',
      noOwner: 'Hola hola! To **tylko dla __właściciela__**.',
      noStaff: 'Hola hola! To **tylko dla __zespołu__**.',
      noSeller: 'Hola hola! To **tylko dla __sprzedawców__**.',
      noRealizator: 'Hola hola! To **tylko dla __realizatorów partnerstw__**.',
      cooldown: 'Wolniej, wolniej! Możesz znowu {kiedy}.',
      blacklisted: 'Jesteś na **__Black Liście__** - ta opcja jest dla Ciebie **zablokowana**.',
      notSetup: 'Ten kanał **nie jest jeszcze ustawiony**! Administracja musi wpisać __/setup__.',
      closed: '**Chwilowo** nie bierzemy nowych __zleceń__ - złap rolę **Wolne Terminy** na {pings}, a damy Ci znać!',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Hej!** Zanim odpalimy __Twój projekt__, sprawdzamy, czy **nie jesteś __botem__**! Jedno proste działanie i **masz dostęp** do **__wszystkich__** kanałów!',
      psst: '**pssst!** Tu boty tylko __kodujemy__ - Ciebie **nigdzie** nie __dodamy__!',
      button: 'Kliknij, aby zweryfikować się na naszym serwerze!',
    },
    rules: {
      title: 'Regulamin',
      lines: [
        '**Bycie** na __naszym serwerze__ oznacza **automatyczną** akceptację **naszego** __regulaminu__.',
        '**Coś jest** niejasne albo masz __pytanie__ o zlecenie? **Od razu** pisz do nas na __tickecie__.',
      ],
      read: 'Kliknij, aby zapoznać się z regulaminem',
      report: 'Kliknij, aby zgłosić problem',
    },
    site: {
      title: 'Nasza Strona',
      body: '**Chcesz zobaczyć**, co potrafimy __zakodować__? **Na naszej stronie** czeka **__całe portfolio__**, oferta i **projekty** z bliska!',
      cta: '**Kliknij** przycisk __**poniżej**__ i **wbijaj** na stronę!',
      button: 'Kliknij, aby wejść na naszą stronę!',
      soon: 'Strona już niedługo!',
    },
    pings: {
      title: 'Wybierz Pinga',
      body: '**Nie chcesz** przegapić __nowych projektów__ i **wolnych terminów**? A może **interesują Cię** tylko __konkursy__ i **promocje**?',
      cta: '**Wybierz** powiadomienia, **które __Cię interesują__**, poniżej!',
      placeholder: 'Wybierz powiadomienia, które Cię interesują...',
    },
    tickets: {
      title: 'Stwórz Ticket',
      body: '**Masz pomysł** na __bota__, **stronę** albo __grafikę__? A może **potrzebujesz pomocy** z kodem lub __coś nie działa__?',
      cta: '**Skorzystaj** z menu __**poniżej**__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
      placeholder: 'Wybierz Interesującą Cię Kategorię...',
    },
    portfolio: {
      title: 'Portfolio',
      body: '**Zastanawiasz się**, czy ogarniemy __Twój pomysł__? **Zerknij** na nasze **__boty, strony__** i **grafiki** - kod mówi sam za siebie!',
      cta: '**Wybierz** kategorię projektów, **która __Cię interesuje__**, poniżej!',
      placeholder: 'Wybierz kategorię projektów, która Cię interesuje...',
      similar: 'Chcę Podobny Projekt',
    },
    lc: {
      title: 'Legit Check',
      done: 'Dzięki za **__Legit Checka__**! To dla nas **serio dużo** znaczy.',
      bad: 'Coś się **nie zgadza** we wzorze! Zerknij na __przykład__ i spróbuj jeszcze raz.',
    },
    payments: { title: 'Metody Płatności' },
    reviews: {
      title: 'Wystaw Opinię',
      lines: [
        '**Wystawiając** nam __opinię__ dajesz **innym** znać, jak wyszedł **__Twój projekt__**.',
        '**Będziemy super** __wdzięczni__ za każdą **__wystawioną__ opinię** - to dla nas najlepszy __commit__!',
        '**Opinię** możesz napisać __klikając__ w przycisk **poniżej**.',
      ],
      button: 'Kliknij, aby wystawić opinię!',
    },
    client: {
      title: 'Panel Klienta',
      body: '**Jesteś ciekaw** na jakim __etapie__ jest **Twój projekt**? Albo ile **__wydałeś__** u nas **swojej** __kaski__ i kto jest w **topce**?',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany...',
    },
    invites: {
      title: 'Zaproszenia',
      body: '**Ciekawi Cię**, ilu __znajomych__ już zaprosiłeś? Albo **kto __zaprosił__** Ciebie na **nasz** serwer?',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany...',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** ściągnął na serwer __najwięcej osób__? **Zapraszaj** znajomych i **wskakuj** do **__topki__**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź, **które miejsce** zajmujesz!',
      button: 'Kliknij, aby sprawdzić swoje miejsce!',
    },
    realizator: {
      title: 'Panel Realizatora',
      body: '**Ciekawi Cię** ile __partnerstw__ już zrobiłeś? Albo **chcesz wypłacić** swoją **__kaskę__**?',
      cta: '**Wybierz** opcję z listy __**poniżej**__ i **zajmiemy się tym**!',
      placeholder: 'Wybierz opcję z listy, a zajmiemy się tym...',
    },
    seller: {
      title: 'Panel Sprzedawcy',
      body: '**Chcesz dodać** lub **zaktualizować __swoje dane__**? Albo chcesz **przejrzeć** swoje __statystyki__?',
      cta: '**Wybierz** kategorię z listy __**poniżej**__ i **zajmiemy się tym**!',
      placeholder: 'Wybierz kategorię z listy, a zajmiemy się tym...',
    },
    settlements: { title: 'Rozliczenia' },
  },
};
