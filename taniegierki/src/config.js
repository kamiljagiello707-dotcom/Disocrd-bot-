// 🎮 TanieGierki︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik (i .env). Dane (tickety, LC, sprzedawcy, rozliczenia, opinie, promocje…) siedzą w MongoDB – nie w plikach.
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
  headerIndent: 14, // spacje przed emotką w dużym nagłówku – na telefonie emotka ląduje sama w 1. linii po prawej (jak w BearShop)
  color: 0x1a9fff, // kolor paska przy wiadomościach (niebieski jak w launcherze)
  year: 2026, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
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
  // Zwykłe emoji to tylko zapas – bot przy starcie wgrywa NIEBIESKIE emotki z folderu emotki/ jako emotki aplikacji
  // i podmienia nimi te poniżej. Chcesz swoje? Wpisz tu "<:nazwa:id>" – bot jej nie ruszy.
  emojis: {
    logo: '🎮', arrow: '»', ok: '✅', no: '❌', info: 'ℹ️', user: '👤', users: '👥', cart: '🛒', money: '💵', dolar: '💲', time: '⏰', calendar: '📅',
    star: '⭐', chart: '📊', crown: '👑', medal: '🏅', rocket: '🚀', lock: '🔒', unlock: '🔓', pencil: '✏️', settings: '⚙️', search: '🔍', list: '📋',
    scroll: '📜', refresh: '🔁', warn: '⚠️', plus: '➕', gift: '🎁', package: '📦', ticket: '🎫', bell: '🔔', shield: '🛡️', ban: '⛔', hammer: '🔨',
    invite: '📨', leave: '🚪', legit: '✅', like: '👍', dislike: '👎', heart: '💙', chat: '💬', idea: '💡', question: '❓', puzzle: '🧩', diamond: '💎',
    game: '🕹️', box: '🧰', support: '🎧', bot: '🤖', discord: '💬', server: '🖥️', card: '💳', blik: '📱', paypal: '🅿️', ltc: '🪙', crypto: '🪙',
    psc: '🎟️', party: '🎉', thanks: '💝', folder: '📁', handshake: '🤝', map: '🗺️', anchor: '⚓', pickaxe: '⛏️', bulb: '💡', key: '🔑',
    review: '📝', next: '➡️', person: '👤', gpay: '🅖',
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
      review: 'opinie', next: 'strzalka', person: 'e12', gpay: 'e33',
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
    // nowe
    tkZakup: 'assets/banery/tk-zakup.png', tkPomoc: 'assets/banery/tk-pomoc.png', tkReklamacja: 'assets/banery/tk-reklamacja.png',
    tkPartner: 'assets/banery/tk-wspolpraca.png', tkInne: 'assets/banery/tk-inne.png', transcript: 'assets/banery/transcript.png',
    opinie: 'assets/banery/opinie.png', promocje: 'assets/banery/promocje.png', restock: 'assets/banery/restock.png', pingi: 'assets/banery/pingi.png',
    awanse: 'assets/banery/awanse.png', regulamin: 'assets/banery/regulamin.png', owner: 'assets/banery/owner.png', zespol: 'assets/banery/zespol.png',
    panel: 'assets/banery/panel-klienta.png', kadra: 'assets/banery/kadra.png', statystyki: 'assets/banery/statystyki.png',
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🎮 {nazwa} × tanie gierki', '✅ {lc} Legit Checków', '🛒 {dzis} LC dzisiaj', '👥 {czlonkowie} graczy'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup) ─────────────
  roles: [
    { key: 'owner', name: 'Właściciel', color: 0xffc312, hoist: true },
    { key: 'admin', name: 'Administracja', color: 0xff4757, hoist: true },
    { key: 'mod', name: 'Moderator', color: 0xff7f50, hoist: true },
    { key: 'seniorSeller', name: 'Starszy Sprzedawca', color: 0x0a7cd6, hoist: true },
    { key: 'seller', name: 'Sprzedawca', color: 0x1a9fff, hoist: true },
    { key: 'support', name: 'Pomocnik', color: 0x66c0f4, hoist: true },
    { key: 'mm', name: 'Middleman', color: 0x2ed573, hoist: true },
    { key: 'realizator', name: 'Realizator', color: 0xa3e1ff, hoist: true },
    { key: 'client', name: 'Klient', color: 0x7fd3ff, hoist: true },
    // rangi klientów za wydaną kaskę (config.clientRanks) – bot nadaje je sam po zrealizowanym zamówieniu
    { key: 'clientStaly', name: 'Stały Klient', color: 0x4fb8ff, hoist: true },
    { key: 'clientVip', name: 'Klient VIP', color: 0x2a8bff, hoist: true },
    { key: 'clientLegenda', name: 'Legenda Sklepu', color: 0x0a5fd6, hoist: true },
    { key: 'member', name: 'Zweryfikowany', color: 0x99aab5 },
    { key: 'blacklisted', name: 'Black Lista', color: 0x2f3136 },
    { key: 'inv5', name: 'Zapraszający 5+', color: 0xa29bfe },
    { key: 'inv15', name: 'Zapraszający 15+', color: 0x6c5ce7 },
    { key: 'inv30', name: 'Zapraszający 30+', color: 0x4834d4 },
    // pingi (wybiera je sobie każdy na kanale „wybierz pinga”)
    { key: 'pingPromo', name: 'Ping • Promocje', color: 0x5b6eae },
    { key: 'pingRestock', name: 'Ping • Restock', color: 0x5b6eae },
    { key: 'pingNew', name: 'Ping • Nowε Giεrki', color: 0x5b6eae },
    { key: 'pingGiveaway', name: 'Ping • Konkursy', color: 0x5b6eae },
    { key: 'pingNews', name: 'Ping • Ogłoszenia', color: 0x5b6eae },
    { key: 'pingPartner', name: 'Ping • Partnerstwa', color: 0x5b6eae },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      lc = zweryfikowani piszą (legit checki) • react = tylko reakcje • staff = zespół czyta • staffWrite = zespół pisze
  //      realizator = realizatorzy + administracja • admin = administracja • owner = tylko właściciel
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Informacje', type: 'public', channels: [
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'wybierz pinga', type: 'public' },
      { key: 'promos', emoji: '🏷️', name: 'promocje', type: 'public' },
      { key: 'restock', emoji: '📦', name: 'restock', type: 'public' },
      { key: 'promotions', emoji: '🚀', name: 'awanse', type: 'public' },
    ] },
    { key: 'catShop', name: 'Sklep', type: 'public', channels: [
      { key: 'products', emoji: '🎮', name: 'nasze gierki', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'clientPanel', emoji: '💲', name: 'panel klienta', type: 'public' },
      { key: 'lc', emoji: '✅', name: 'legit checks', type: 'lc', counter: 'lc' },
      { key: 'daily', emoji: '📅', name: 'dzienne lc', type: 'public', counter: 'daily' },
      { key: 'legit', emoji: '🤝', name: 'czy legit', type: 'react', counter: 'legit' },
      { key: 'reviews', emoji: '⭐', name: 'opinie', type: 'public', counter: 'reviews' },
      { key: 'dailyStats', emoji: '📊', name: 'dzienne statystyki', type: 'public' },
      { key: 'staff', emoji: '👥', name: 'nasza kadra', type: 'public' },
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
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'staff' },
      { key: 'staffChat', emoji: '💬', name: 'chat zespołu', type: 'staffWrite' },
    ] },
    { key: 'catAdmin', name: 'Administracja', type: 'admin', channels: [
      { key: 'adminPanel', emoji: '⚙️', name: 'panel admina', type: 'admin' },
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'logGeneral', emoji: '🚨', name: 'logi ogólne', type: 'admin' },
      { key: 'logMembers', emoji: '👋', name: 'logi wejść', type: 'admin' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'admin' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'logi lc', type: 'admin' },
      { key: 'logPunish', emoji: '⚠️', name: 'logi kar', type: 'admin' },
      { key: 'logInvites', emoji: '📨', name: 'logi zaproszeń', type: 'admin' },
      { key: 'logMoney', emoji: '💰', name: 'logi finansów', type: 'admin' },
      { key: 'logSellers', emoji: '💸', name: 'logi zarobki sellerów', type: 'admin' },
      { key: 'logTeam', emoji: '🚀', name: 'logi teamu', type: 'admin' },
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
    verify: 'verify', rules: 'rules', pings: 'pings', products: 'products', payments: 'payments', tickets: 'tickets', lcInfo: 'lc', daily: 'daily',
    legit: 'legit', reviews: 'reviews', invites: 'invites', recruitment: 'recruitment', middleman: 'middleman', blacklist: 'blacklist', scam: 'scam',
    partnersInfo: 'partners', rate: 'rate', realizator: 'realizatorPanel', seller: 'sellerPanel', settlements: 'settlements', admin: 'adminPanel',
    owner: 'ownerPanel', client: 'clientPanel', kadra: 'staff', dailyStats: 'dailyStats',
  },

  // ───────────── RANGI KLIENTÓW (za wydaną kaskę, od najniższej) ─────────────
  // min = ile zł trzeba wydać łącznie (zrealizowane zamówienia). Bot daje najwyższą zdobytą, niższe zdejmuje (Klient zostaje).
  clientRanks: [
    { key: 'client', min: 0 },
    { key: 'clientStaly', min: 100 },
    { key: 'clientVip', min: 300 },
    { key: 'clientLegenda', min: 1000 },
  ],
  dailyStatsEveryMin: 5, // co ile min odświeża się panel „Dzienne Statystyki”

  // ───────────── ZESPÓŁ, AWANSE, RANGI ─────────────
  team: {
    // drabinka awansów (od najniższej) – „Awansuj” daje kolejną rangę, „Zdegraduj” poprzednią
    ladder: ['support', 'seller', 'seniorSeller', 'mod', 'admin'],
    extra: ['mm', 'realizator'], // rangi zespołu poza drabinką (zdejmowane przy „Wyrzuć z teamu”)
    // rangi, które administracja może nadać / zabrać ręcznie (Panel Admina → Zespół → Nadaj / Zabierz Rangę)
    assignable: ['support', 'seller', 'seniorSeller', 'mod', 'mm', 'realizator', 'client', 'clientStaly', 'clientVip', 'clientLegenda', 'member', 'inv5', 'inv15', 'inv30'],
    ownerOnly: ['admin', 'owner'], // te rangi nadaje / zabiera tylko właściciel
    sellerRanks: ['seller', 'seniorSeller'], // rangi sprzedawców – awans na nie zakłada limit w nicku
    defaultLimit: 30, // limit (zł) przy awansie na sprzedawcę, gdy admin nie wpisze innego
    announcePromotion: true, // awans → karta na kanale „awanse”
    announceDemotion: false, // degradacja → tylko log + PV
    announceKick: false, // wyrzucenie z teamu → tylko log + PV
  },

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 2, // ile ticketów naraz może mieć jedna osoba
    notifyAfterMin: 5, // po ilu min od otwarcia działa „Powiadom Sprzedawców”
    notifyCooldownMin: 30, // jak często można klikać „Powiadom”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 36, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach)
    autoLcH: 12, // po „Zrealizowano” – po tylu h bez +rep bot sam wystawia Auto LC
    closeDelaySec: 5,
    types: [
      { id: 'zakup', label: 'Zakup Gierki', emoji: 'cart', chEmoji: '🛒', category: 'tkZakup', banner: 'tkZakup', footer: 'Zamówienie', purchase: true, notify: 'Sprzedawców',
        modalTitle: 'Zamówienie',
        questions: [
          { id: 'produkt', label: 'Gierka', placeholder: 'np. Euro Truck Simulator 2 – Konto Steam' },
          { id: 'ilosc', label: 'Ilość', placeholder: '1', value: '1', max: 3 },
          { id: 'metoda', label: 'Jakiej Metody Płatności Użyjesz?', type: 'metoda' },
          { id: 'rabat', label: 'Kod Zniżkowy (opcjonalnie)', type: 'rabat', placeholder: 'Wpisz kod zniżkowy jeśli posiadasz...', required: false, max: 30 },
          { id: 'konto', label: 'Twoje Konto Steam (opcjonalnie)', placeholder: 'Tylko przy kluczach i DLC – nick albo link do profilu', required: false },
        ] },
      { id: 'pomoc', label: 'Potrzebuję Pomocy', emoji: 'question', chEmoji: '❓', category: 'tkPomoc', banner: 'tkPomoc', footer: 'Pomoc', notify: 'Support',
        modalTitle: 'Pomoc',
        questions: [
          { id: 'tresc', label: 'Opisz Problem', style: 'paragraph', placeholder: 'np. Nie umiem odpalić ETS2 na koncie, które kupiłem...' },
          { id: 'kod', label: 'ID Ticketa Zamówienia (opcjonalnie)', placeholder: 'np. Kq7TzR2mWx', required: false, max: 20 },
        ] },
      { id: 'reklamacja', label: 'Reklamacja', emoji: 'hammer', chEmoji: '🔧', category: 'tkReklamacja', banner: 'tkReklamacja', footer: 'Reklamacja', notify: 'Support',
        modalTitle: 'Reklamacja',
        questions: [
          { id: 'zamowienie', label: 'Co Kupiłeś I Kiedy?', placeholder: 'np. GTA V – konto Steam, 12.12.2026' },
          { id: 'problem', label: 'Co Nie Działa?', style: 'paragraph', placeholder: 'np. Steam Guard prosi o kod, a nie mam maila...' },
          { id: 'dowod', label: 'Link Do Screena (opcjonalnie)', placeholder: 'https://...', required: false },
        ] },
      { id: 'partner', label: 'Współpraca', emoji: 'handshake', chEmoji: '🤝', category: 'tkPartner', banner: 'tkPartner', footer: 'Współpraca', notify: 'Realizatorów',
        modalTitle: 'Współpraca',
        questions: [
          { id: 'link', label: 'Link Do Serwera', placeholder: 'https://discord.gg/...' },
          { id: 'osoby', label: 'Ilość Osób', placeholder: 'np. 1200', max: 10 },
          { id: 'propozycja', label: 'Co Proponujesz?', style: 'paragraph', placeholder: 'np. Partnerstwo, reklama, wspólny konkurs...' },
        ] },
      { id: 'inne', label: 'Coś Innego', emoji: 'package', chEmoji: '📦', category: 'tkPomoc', banner: 'tkInne', footer: 'Inna Sprawa', notify: 'Support',
        modalTitle: 'Inna Sprawa',
        questions: [{ id: 'tresc', label: 'Opisz Sprawę', style: 'paragraph', placeholder: 'Napisz, z czym przychodzisz...' }] },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    // wzór: +rep @sprzedawca [Ilość]x [Produkt] [Kwota PLN] [Metoda Płatności]  (sprzedawca: wzmianka albo nazwa użytkownika)
    pattern: '+rep @sprzedawca [Ilość]x [Gierka] [Kwota PLN] [Metoda Płatności]',
    example: '+rep @tanie.gierki 1x Euro Truck Simulator 2 [19.99 PLN] [BLIK]',
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    closeAfterSec: 15, // po +rep ticket zamyka się po tylu s
  },
  // ───────────── DZIENNE LC ─────────────
  daily: { hour: 0, minute: 5 }, // o której wysłać podsumowanie poprzedniego dnia
  // ───────────── CZY JESTEŚMY LEGIT ─────────────
  legit: { yes: '✅', no: '❌', proofHours: 24, timeoutDays: 7 },

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko osoba z rangą Klient (albo z zrealizowanym zamówieniem)
    cooldownH: 24, // jedna opinia na tyle godzin
    reaction: '💙', // reakcja bota pod każdą opinią
  },

  // ───────────── PINGI (kanał „wybierz pinga”) ─────────────
  pings: [
    { role: 'pingPromo', label: 'Promocje', emoji: 'gift', description: 'Gierki taniej na chwilę' },
    { role: 'pingRestock', label: 'Restock', emoji: 'package', description: 'Gierki znowu na stanie' },
    { role: 'pingNew', label: 'Nowe Gierki', emoji: 'game', description: 'Świeżynki w cenniku' },
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'party', description: 'Darmowe gierki do wygrania' },
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'bell', description: 'Ważne info o sklepie' },
    { role: 'pingPartner', label: 'Partnerstwa', emoji: 'handshake', description: 'Nowe serwery partnerskie' },
  ],

  // ───────────── PROMOCJE ─────────────
  promos: {
    maxPercent: 90,
    maxActive: 10,
    roundTo99: true, // cena po rabacie kończy się na ,99
  },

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
    perPage: 20, // ile gierek na jednej stronie listy „OFERTA” (więcej = strony)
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
    commission: 20, // ile % z ZAROBKU sprzedawcy („Ile zarobiłeś” przy LC) idzie do sklepu – jak w BearShop
    blockOverLimit: true, // sprzedawca z pełnym limitem (niezapłacona prowizja) nie przejmie ticketu zakupu, dopóki nie zapłaci
  },
  // ───────────── LTC (rozliczenia sprzedawców) ─────────────
  // Adres możesz też ustawić z Discorda: Panel Ownera → Ustawienia LTC (zapis w bazie ma pierwszeństwo).
  ltc: {
    address: env.LTC_ADDRESS || '',
    minConfirmations: 1, // ile potwierdzeń sieci, zanim bot uzna przelew
    paymentValidMin: 30, // ile minut ważna jest kwota w LTC (kurs się zmienia)
    tolerancePct: 1, // ile % mniej może przyjść (opłaty, zaokrąglenia)
    recheckMin: 2, // co ile minut bot sam sprawdza niepotwierdzone przelewy
    maxWaitH: 24, // po tylu h bez potwierdzenia bot przestaje sprawdzać
    blockcypherToken: env.BLOCKCYPHER_TOKEN || '', // opcjonalny token (większe limity API)
    explorer: 'https://litecoinspace.org/tx/',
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
  // ───────────── LOGI SERWEROWE ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },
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
      { id: 'doswiadczenie', label: 'Twoje doświadczenie', style: 'paragraph', placeholder: 'Gdzie już sprzedawałeś? Co ogarniasz?' },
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
    ad: '🎮 **Tanie Gierki™** – najtańsze gierki na Steam w Polsce!\n🚚 ETS2, GTA V, Minecraft i setki innych nawet do **-80%** taniej\n✅ Setki legit checków • szybka realizacja • middleman\n🎁 Konkursy i nagrody za zaproszenia\n👉 {link}',
  },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'Zakupy', lines: ['Kupując gierkę, akceptujesz ten regulamin.', 'Płacisz dopiero, gdy sprzedawca poda kwotę na tickecie.', 'Konto lub klucz dostajesz na tickecie albo na PV.'] },
    { title: 'Konta Steam', lines: ['Nie zmieniaj maila ani hasła przez pierwsze 48 h.', 'Grasz offline lub online - jak napisano przy gierce.', 'Udostępnianie konta dalej = koniec gwarancji.'] },
    { title: 'Reklamacje', lines: ['Problem zgłaszasz w 24 h od zakupu przez ticket Reklamacja.', 'Bez screena reklamacja może potrwać dłużej.', 'Zwrot albo wymiana - decyduje administracja.'] },
    { title: 'Zachowanie', lines: ['Szanuj innych - zero wyzwisk i spamu.', 'Handel poza sklepem tylko przez middlemana.', 'Oszustwo = Black Lista na zawsze.'] },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body) + szare „Wybierz…” na dole (cta) – jak w BearShop.
  texts: {
    errors: {
      generic: 'Ups, **coś się wysypało**! Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      noDb: 'Baza danych **chwilowo nie odpowiada**! Spróbuj __za minutę__.',
      noAdmin: 'Hola hola! To **tylko dla __administracji__**.',
      noOwner: 'Hola hola! To **tylko dla __właściciela__**.',
      noStaff: 'Hola hola! To **tylko dla __zespołu__** sklepu.',
      cooldown: 'Wolniej, wolniej! Możesz znowu {kiedy}.',
      blacklisted: 'Jesteś na **__Black Liście__** sklepu - ta opcja jest dla Ciebie **zablokowana**.',
      notSetup: 'Ten kanał **nie jest jeszcze ustawiony**! Administracja musi wpisać __/setup__.',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Hej!** Naciśnij przycisk __**poniżej**__, żeby się __zweryfikować__! Dzięki temu **uzyskasz** pełny dostęp **__do wszystkich__** kanałów z gierkami!',
      psst: '**pssst!** Nie __sprzedamy__ Cię jako membera/__nie dodamy__ Cię nigdzie!',
      button: 'Kliknij, aby zweryfikować się na naszym serwerze!',
    },
    rules: {
      title: 'Regulamin',
      lines: [
        '**Bycie** na __naszym serwerze__ oznacza **automatyczną** akceptację **naszego** __regulaminu__.',
        '**W razie jakichkolwiek** problemów lub __pytań__, możesz **od razu** się do nas __zgłosić__.',
      ],
      read: 'Kliknij, aby zapoznać się z regulaminem',
      report: 'Kliknij, aby zgłosić problem',
    },
    pings: {
      title: 'Wybierz Pinga',
      body: '**Nie chcesz przegapić** promki na __ETS2__ albo **restocku** gierek? **Wybierz**, o czym mamy Cię __pingować__!',
      cta: '**Wybierz** pingi z menu __**poniżej**__ - drugi klik **je zdejmuje**!',
      placeholder: 'Wybierz Pingi, Które Chcesz Dostawać...',
    },
    tickets: {
      title: 'Stwórz Ticket',
      body: '**Chcesz kupić gierkę** albo **potrzebujesz pomocy** od __administracji__? A może __Twoja gra przestała działać__? Albo **masz inną sprawę**?',
      cta: '**Skorzystaj** z menu __**poniżej**__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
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
      title: 'Nasze Gierki',
      body: '**Szukasz taniego** __ETS2__, **GTA V** albo **Minecrafta**? A może **klucza** na __swoje konto Steam__?',
      cta: '**Wybierz** kategorię z menu __**poniżej**__ i zgarnij gierkę **taniej**!',
      placeholder: 'Wybierz Kategorię Gierek...',
    },
    payments: {
      title: 'Metody Płatności',
      body: '**Płać tak, jak Ci wygodnie!** Przy kilku metodach __doliczamy__ **prowizję**:',
      cta: '**Nie wiesz**, ile wyjdzie z prowizją? **Kliknij** __**poniżej**__ i policz!',
    },
    reviews: {
      title: 'Wystaw Opinię',
      lines: [
        '**Wystawiając** nam __opinię__ dajesz **innym graczom** znać, co Cię u nas **__zadowoliło__**.',
        '**Będziemy super** __wdzięczni__ za każdą **__wystawioną__ opinię** - to buduje __zaufanie__ do naszego sklepu!',
        '**Opinię** możesz napisać __klikając__ w przycisk **poniżej**.',
      ],
      button: 'Kliknij, aby wystawić opinię!',
    },
    client: {
      title: 'Panel Klienta',
      body: '**Jesteś ciekaw** ile wydałeś **u nas** swojej __kaski__ na gierki? Albo **__interesuje Cię__** topka **naszych** __wspaniałych__ klientów?',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany...',
    },
    kadra: {
      title: 'Nasza Kadra',
      body: 'Poznaj naszych **__sprzedawców__**! Wybierz osobę z listy, aby zobaczyć jej **statystyki** oraz **szczegółowe informacje**.',
      cta: '**Wybierz** interesującego Cię sprzedawcę z listy __**poniżej**__!',
      placeholder: 'Wybierz sprzedawcę z listy...',
    },
  },
};
