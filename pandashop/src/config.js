// 🐼 PandaShop︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik (i .env). Dane (tickety, LC, cenniki trybów, sprzedawcy, rozliczenia, dropy, nagrody…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// W tekstach działają wstawki w klamrach, np. {user}, {kwota} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'Panda Shop',
  brandText: 'PandaShop', // marka w tekście i stopce („© 2026 PandaShop™ × Panel Klienta”)
  brandSpaced: 'Panda Shop', // marka w rangach („ヽPanda Shop™ • Klιεnτ 150+”)
  brandHeader: 'PANDASHOP', // marka w nagłówku w ramce
  brandEmoji: '🐼', // emotka w nagłówku (w ramce z kodem działają tylko zwykłe emoji)
  headerIndent: 14, // spacje przed emotką w dużym nagłówku – na telefonie emotka ląduje sama w 1. linii po prawej (jak w BearShop)
  color: 0x2fe0b0, // kolor paska przy wiadomościach (mięta z loga)
  year: 2026, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: 'ヽ', // „💳ヽmετody·płaτnoścι”
  ticketSep: '⠀•⠀', // kanały ticketów „🛒⠀•⠀nick” (⠀ = „spacja”, zwykłą Discord zamienia na „-”)
  channelLetters: { e: 'ε', i: 'ι', t: 'τ' }, // podmiana liter w nazwach kanałów (jak w BearShop)
  roleLetters: { e: 'ε', i: 'ι', t: 'τ' }, // podmiana liter w rangach („Klιεnτ”)
  catLetters: {}, // kategorie zostają zwykłe („PandaShop™ ヽ Sprzedawca”)
  timezone: 'Europe/Warsaw',
  currency: 'PLN',
  botNick: 'PandaShop™ ヽ Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Zwykłe emoji to tylko zapas – bot przy starcie wgrywa MIĘTOWE emotki z folderu emotki/ jako emotki aplikacji
  // i podmienia nimi te poniżej. Chcesz swoje? Wpisz tu "<:nazwa:id>" – bot jej nie ruszy.
  emojis: {
    logo: '🐼', arrow: '»', ok: '✅', no: '❌', info: 'ℹ️', user: '👤', users: '👥', cart: '🛒', money: '💵', dolar: '💲', time: '⏰', calendar: '📅',
    star: '⭐', chart: '📊', crown: '👑', medal: '🏅', rocket: '🚀', lock: '🔒', unlock: '🔓', pencil: '✏️', settings: '⚙️', search: '🔍', list: '📋',
    scroll: '📜', refresh: '🔁', warn: '⚠️', plus: '➕', gift: '🎁', package: '📦', ticket: '🎫', bell: '🔔', shield: '🛡️', ban: '⛔', hammer: '🔨',
    invite: '📨', leave: '🚪', legit: '✅', like: '👍', dislike: '👎', heart: '💚', chat: '💬', idea: '💡', question: '❓', puzzle: '🧩', diamond: '💎',
    pickaxe: '⛏️', box: '🧰', support: '🎧', bot: '🤖', server: '🖥️', card: '💳', blik: '📱', paypal: '🅿️', ltc: '🪙', crypto: '🪙', psc: '🎟️',
    party: '🎉', thanks: '💝', folder: '📁', handshake: '🤝', map: '🗺️', key: '🔑', review: '📝', next: '➡️', person: '👤', visa: '💳', gpay: '🅖',
    calc: '🧮', percent: '💯', dice: '🎲', chest: '🧰', proof: '📸', megaphone: '📢',
  },
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'pd_', // nazwy emotek aplikacji: pd_check, pd_e27…
    files: {
      logo: 'logo', arrow: 'e27', ok: 'check', no: 'x', info: 'info', user: 'osoba', users: 'members', cart: 'koszyk', money: 'kasa', dolar: 'dolar',
      time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', chart: 'statystyki', crown: 'korona', medal: 'medal', rocket: 'rakieta', lock: 'klodka',
      unlock: 'klodka_otwarta', pencil: 'olowek', settings: 'ustawienia', search: 'lupa', list: 'lista', scroll: 'zwoj', refresh: 'odswiez',
      warn: 'ostrzezenie', plus: 'pos_plus', gift: 'prezent', package: 'paczka', ticket: 'ticket', bell: 'dzwonek', shield: 'tarcza', ban: 'zakaz',
      hammer: 'mlotek', invite: 'invite', leave: 'leave', legit: 'legit', like: 'like', dislike: 'dislike', heart: 'serce', chat: 'czat', idea: 'pomysl',
      question: 'pytajnik', puzzle: 'puzzle', diamond: 'diament', pickaxe: 'kilof', box: 'skrzynia', support: 'pos_support', bot: 'pos_bot',
      server: 'serwer', card: 'e32', blik: 'e30', paypal: 'e31', ltc: 'e19', crypto: 'e24', psc: 'e21', party: 'konfetti', thanks: 'dziekujemy',
      folder: 'e29', handshake: 'e8', map: 'mapa', key: 'klodka', review: 'opinie', next: 'strzalka', person: 'e12', visa: 'e32', gpay: 'e33',
      calc: 'kalkulator', percent: 'procent', dice: 'kostka', chest: 'skrzynia', proof: 'lupa', megaphone: 'dzwonek',
    },
  },

  // ───────────── BANERY ─────────────
  // Wrzuć pliki do assets/banery/ (nazwy jak niżej, PNG/GIF ~1100×300) albo wpisz link https://…
  // Brak pliku = panel po prostu bez banera (nic się nie wywala). Po podmianie pliku: /panel odswiez albo restart.
  banners: {
    weryfikacja: 'assets/banery/weryfikacja.png', regulamin: 'assets/banery/regulamin.png', powitalnia: 'assets/banery/powitalnia.png',
    cennik: 'assets/banery/cennik.png', kalkulator: 'assets/banery/kalkulator.png', platnosci: 'assets/banery/metody-platnosci.png',
    tickety: 'assets/banery/tickety.png', skup: 'assets/banery/sprzedaj-itemy.png', panel: 'assets/banery/panel-klienta.png',
    kadra: 'assets/banery/nasza-kadra.png', lc: 'assets/banery/legit-checki.png', dzienne: 'assets/banery/dzienne-lc.png',
    legit: 'assets/banery/czy-legit.png', opinie: 'assets/banery/opinie.png', statystyki: 'assets/banery/dzienne-statystyki.png',
    konkurs: 'assets/banery/konkurs.png', drop: 'assets/banery/drop.png', dropInfo: 'assets/banery/drop-info.png',
    nagrodyZapro: 'assets/banery/nagrody-za-zapro.png', zapro: 'assets/banery/sprawdz-zapro.png', blacklista: 'assets/banery/blacklista.png',
    oszusci: 'assets/banery/oszusci.png', ticket: 'assets/banery/ticket.png', tkZakup: 'assets/banery/ticket-zakup.png',
    tkSkup: 'assets/banery/ticket-skup.png', tkNagroda: 'assets/banery/ticket-nagroda.png', tkPomoc: 'assets/banery/ticket-pomoc.png',
    transcript: 'assets/banery/transcript.png', regSprzedawcy: 'assets/banery/regulamin-sprzedawcy.png', procenty: 'assets/banery/procenty.png',
    rozliczenia: 'assets/banery/rozliczenia.png', sprzedawcy: 'assets/banery/panel-sprzedawcy.png', ogloszenia: 'assets/banery/ogloszenia.png',
    admin: 'assets/banery/panel-admina.png', owner: 'assets/banery/panel-ownera.png',
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🐼 {nazwa} × kaska na serwery MC', '✅ {lc} Legit Checków', '🛒 {dzis} LC dzisiaj', '👥 {czlonkowie} graczy'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup) ─────────────
  roles: [
    { key: 'owner', name: 'Właściciel', color: 0xffc312, hoist: true },
    { key: 'admin', name: 'Administracja', color: 0xff4757, hoist: true },
    { key: 'mod', name: 'Moderator', color: 0xff7f50, hoist: true },
    { key: 'seniorSeller', name: 'Starszy Sprzedawca', color: 0x14b88a, hoist: true },
    { key: 'seller', name: 'Sprzedawca', color: 0x2fe0b0, hoist: true },
    { key: 'support', name: 'Pomocnik', color: 0x7befd0, hoist: true },
    // rangi klientów za wydaną kaskę (config.clientRanks) – bot nadaje je sam po zrealizowanym zamówieniu
    { key: 'client', name: 'Klient', color: 0xa8f5df, hoist: true },
    { key: 'client50', name: 'Klient 50+', color: 0x8ff0d4, hoist: true },
    { key: 'client150', name: 'Klient 150+', color: 0x5fe8c1, hoist: true },
    { key: 'client500', name: 'Klient 500+', color: 0x2fe0b0, hoist: true },
    { key: 'client1000', name: 'Klient 1000+', color: 0x14b88a, hoist: true },
    { key: 'member', name: 'Zweryfikowany', color: 0x99aab5 },
    { key: 'blacklisted', name: 'Black Lista', color: 0x2f3136 },
    { key: 'scammer', name: 'Oszust', color: 0x2f3136 },
    { key: 'inv5', name: 'Zapraszający 5+', color: 0xa29bfe },
    { key: 'inv15', name: 'Zapraszający 15+', color: 0x6c5ce7 },
    { key: 'inv30', name: 'Zapraszający 30+', color: 0x4834d4 },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      lc = zweryfikowani piszą (legit checki) • react = tylko reakcje • seller = sprzedawcy czytają • sellerWrite = sprzedawcy piszą
  //      staff = zespół czyta • admin = administracja • adminWrite = administracja pisze • owner = tylko właściciel
  // Kanały trybów (cenniki) bot dokłada sam do kategorii „Cennik” – lista trybów jest w bazie (Panel Admina → Tryby).
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'start' },
      { key: 'rules', emoji: '📋', name: 'regulamin', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
    ] },
    { key: 'catCennik', name: 'Cennik', type: 'public', channels: [
      { key: 'calc', emoji: '🧮', name: 'kalkulator', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
    ] },
    { key: 'catShop', name: 'Sklep', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'sell', emoji: '💰', name: 'sprzedaj itemy', type: 'public' },
      { key: 'clientPanel', emoji: '💲', name: 'panel klienta', type: 'public' },
      { key: 'staff', emoji: '👨‍💼', name: 'nasza kadra', type: 'public' },
      { key: 'lc', emoji: '✅', name: 'legit checks', type: 'lc', counter: 'lc' },
      { key: 'daily', emoji: '🪔', name: 'dzienne lc', type: 'public', counter: 'daily' },
      { key: 'legit', emoji: '🤝', name: 'czy legit', type: 'react', counter: 'legit' },
      { key: 'reviews', emoji: '⭐', name: 'opinie', type: 'public', counter: 'reviews' },
      { key: 'dailyStats', emoji: '📈', name: 'dzienne statystyki', type: 'public' },
    ] },
    { key: 'catCommunity', name: 'Społeczność', type: 'public', channels: [
      { key: 'chat', emoji: '💬', name: 'chat', type: 'write' },
      { key: 'giveaways', emoji: '🎁', name: 'konkursy', type: 'public' },
      { key: 'drop', emoji: '🎲', name: 'drop', type: 'public' },
      { key: 'dropInfo', emoji: '📜', name: 'drop info', type: 'public' },
      { key: 'inviteRewards', emoji: '🏆', name: 'nagrody za zapro', type: 'public' },
      { key: 'invites', emoji: '📨', name: 'sprawdź zapro', type: 'public' },
      { key: 'blacklist', emoji: '🏴', name: 'blacklista', type: 'public' },
      { key: 'scam', emoji: '🚫', name: 'oszuści', type: 'public' },
    ] },
    { key: 'catSeller', name: 'Sprzedawca', type: 'seller', channels: [
      { key: 'sellerRules', emoji: '📋', name: 'regulamin sprzedawca', type: 'seller' },
      { key: 'sellerNews', emoji: '📢', name: 'ogloszenia sprzedawca', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'percents', emoji: '💯', name: 'procenty', type: 'seller' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'seller' },
      { key: 'sellerPanel', emoji: '💰', name: 'panel sprzedawcy', type: 'seller' },
      { key: 'sellerChat', emoji: '💬', name: 'chat sprzedawca', type: 'sellerWrite' },
    ] },
    { key: 'catAdmin', name: 'Kanały Administracyjne', type: 'admin', channels: [
      { key: 'adminChat', emoji: '💬', name: 'czat admin', type: 'adminWrite' },
      { key: 'adminPanel', emoji: '⚙️', name: 'panel admina', type: 'admin' },
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'transcripts', emoji: '🚨', name: 'transkrypty', type: 'admin' },
      { key: 'dropStats', emoji: '🎲', name: 'drop staty', type: 'admin' },
      { key: 'settleAcc', emoji: '🧾', name: 'rozliczenia acc', type: 'admin' },
      { key: 'logSellers', emoji: '💸', name: 'logi sprzedawcy', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'proofy', type: 'admin' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'logGeneral', emoji: '🚨', name: 'logi ogólne', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💰', name: 'logi finansów', type: 'admin' },
      { key: 'logPunish', emoji: '⚠️', name: 'logi kar', type: 'admin' },
      { key: 'logInvites', emoji: '📨', name: 'logi zaproszeń', type: 'admin' },
      { key: 'logMembers', emoji: '👋', name: 'logi wejść', type: 'admin' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'admin' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
      { key: 'logTeam', emoji: '🚀', name: 'logi teamu', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup
  ticketCategories: [
    { key: 'tkZakup', name: 'Zakup' }, { key: 'tkSkup', name: 'Sprzedaż Itemów' }, { key: 'tkNagroda', name: 'Nagrody' },
    { key: 'tkPomoc', name: 'Pomoc' }, { key: 'tkOszust', name: 'Zgłoszenia' }, { key: 'tkDowod', name: 'Dowody' },
  ],
  // jaki panel na jaki kanał (/setup i /panel) – panele cenników trybów bot wysyła sam (klucz „cennik:tryb”)
  panels: {
    verify: 'verify', rules: 'rules', calc: 'calc', payments: 'payments', tickets: 'tickets', sell: 'sell', client: 'clientPanel', kadra: 'staff',
    lcInfo: 'lc', daily: 'daily', legit: 'legit', reviews: 'reviews', dailyStats: 'dailyStats', drop: 'drop', dropInfo: 'dropInfo',
    inviteRewards: 'inviteRewards', invites: 'invites', blacklist: 'blacklist', scam: 'scam',
    sellerRules: 'sellerRules', settlements: 'settlements', percents: 'percents',
    seller: 'sellerPanel', admin: 'adminPanel', owner: 'ownerPanel',
  },

  // ───────────── CENNIKI TRYBÓW ─────────────
  // To tylko PIERWSZE wartości – /setup wrzuca je do bazy, a potem zmieniasz je przyciskiem „Zmień Cennik” pod panelem
  // (albo Panel Admina → Tryby: dodaj / usuń tryb, wyprzedane). Kursy: { od: od ilu zł, kurs: ile $ za 1 zł }.
  tryby: [
    { key: 'lifesteal', name: 'Anarchia Lifesteal', tag: 'LF', currency: '$', min: 10, tiers: [{ od: 0, kurs: 12000 }, { od: 100, kurs: 12500 }] },
    { key: 'boxpvp', name: 'Anarchia BoxPvP', tag: 'BOX', currency: '$', min: 10, tiers: [{ od: 0, kurs: 9000 }, { od: 100, kurs: 9500 }] },
    { key: 'survival', name: 'Anarchia Survival', tag: 'SV', currency: '$', min: 10, tiers: [{ od: 0, kurs: 15000 }, { od: 50, kurs: 15500 }, { od: 150, kurs: 16000 }] },
  ],
  cennik: {
    maxTryby: 20, // ile trybów (kanałów z cennikiem) można mieć naraz
    plnBare: 5000, // w „Ile chcesz kupić?” sama liczba do tylu = złotówki, większa = kasa w grze (np. „50” = 50 zł, „500000” = 500k$)
    short: { k: 'k', m: 'kk' }, // skróty kasy: 500k$, 1.5kk$
  },

  // ───────────── RANGI KLIENTÓW (za wydaną kaskę, od najniższej) ─────────────
  // min = ile zł trzeba wydać łącznie (zrealizowane zamówienia). Bot daje najwyższą zdobytą, niższe zdejmuje (Klient zostaje).
  clientRanks: [
    { key: 'client', min: 0 },
    { key: 'client50', min: 50 },
    { key: 'client150', min: 150 },
    { key: 'client500', min: 500 },
    { key: 'client1000', min: 1000 },
  ],
  dailyStatsEveryMin: 5, // co ile min odświeża się panel „Dzienne Statystyki”

  // ───────────── ZESPÓŁ, AWANSE, RANGI ─────────────
  team: {
    ladder: ['support', 'seller', 'seniorSeller', 'mod', 'admin'], // „Awansuj” daje kolejną rangę, „Zdegraduj” poprzednią
    extra: [],
    assignable: ['support', 'seller', 'seniorSeller', 'mod', 'client', 'client50', 'client150', 'client500', 'client1000', 'member', 'inv5', 'inv15', 'inv30'],
    ownerOnly: ['admin', 'owner'],
    sellerRanks: ['seller', 'seniorSeller'],
    defaultLimit: 30,
    announcePromotion: false, // awanse lecą na #ogloszenia-sprzedawca
    announceDemotion: false,
    announceKick: false,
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
    proofRequired: true, // przy „Zrealizowano” sprzedawca MUSI dorzucić screena (trafia na #proofy)
    types: [
      { id: 'zakup', label: 'Zakup Kasy', emoji: 'dolar', chEmoji: '🛒', category: 'tkZakup', banner: 'tkZakup', footer: 'Zamówienie', purchase: true, notify: 'Sprzedawców',
        modalTitle: 'Zakup Kasy',
        questions: [
          { id: 'tryb', label: 'Na Jaki Tryb?', type: 'tryb' },
          { id: 'ile', label: 'Ile Chcesz Kupić?', type: 'ile', placeholder: 'np. 50 (zł) albo 500k ($)', max: 20 },
          { id: 'nick', label: 'Twój Nick W Grze', placeholder: 'np. Panda_PvP', max: 16 },
          { id: 'metoda', label: 'Jakiej Metody Płatności Użyjesz?', type: 'metoda' },
          { id: 'rabat', label: 'Kod Rabatowy (opcjonalnie)', type: 'rabat', placeholder: 'Wpisz kod, jeśli masz (np. z dropa)...', required: false, max: 30 },
        ] },
      { id: 'skup', label: 'Sprzedaj Itemy', emoji: 'pickaxe', chEmoji: '💰', category: 'tkSkup', banner: 'tkSkup', footer: 'Sprzedaż Itemów', skup: true, notify: 'Sprzedawców',
        modalTitle: 'Sprzedaj Itemy',
        questions: [
          { id: 'tryb', label: 'Z Jakiego Trybu?', type: 'tryb' },
          { id: 'itemy', label: 'Jakie Itemy Sprzedajesz?', style: 'paragraph', placeholder: 'np. 2x Miecz 6/3/2, 64x Elytra, 3 sety Netherite 4/3...', max: 600 },
          { id: 'cena', label: 'Ile Chcesz Za Nie? (zł, opcjonalnie)', placeholder: 'np. 40 - albo zostaw, wycenimy sami', required: false, max: 10 },
          { id: 'nick', label: 'Twój Nick W Grze', placeholder: 'np. Panda_PvP', max: 16 },
          { id: 'wyplata', label: 'Jak Chcesz Dostać Kasę?', type: 'wyplata' },
        ] },
      { id: 'nagroda', label: 'Odbierz Nagrodę', emoji: 'gift', chEmoji: '🎁', category: 'tkNagroda', banner: 'tkNagroda', footer: 'Odbiór Nagrody', notify: 'Support', reward: true,
        modalTitle: 'Odbierz Nagrodę',
        questions: [
          { id: 'nagroda', label: 'Którą Nagrodę Odbierasz?', type: 'nagroda' },
          { id: 'tryb', label: 'Na Jaki Tryb?', type: 'tryb' },
          { id: 'nick', label: 'Twój Nick W Grze', placeholder: 'np. Panda_PvP', max: 16 },
        ] },
      { id: 'pomoc', label: 'Potrzebuję Pomocy', emoji: 'question', chEmoji: '❓', category: 'tkPomoc', banner: 'tkPomoc', footer: 'Pomoc', notify: 'Support',
        modalTitle: 'Pomoc',
        questions: [
          { id: 'tresc', label: 'Opisz Problem', style: 'paragraph', placeholder: 'np. Kasa nie doszła na mój nick, a zapłaciłem 20 minut temu...' },
          { id: 'kod', label: 'ID Ticketa Zamówienia (opcjonalnie)', placeholder: 'np. Kq7TzR2mWx', required: false, max: 20 },
        ] },
      // formularz zgłoszenia (ze screenami) jest w modules/scam.js – po przyjęciu oszust ląduje na #oszusci
      { id: 'oszust', label: 'Zgłoś Oszusta', emoji: 'warn', chEmoji: '🚨', category: 'tkOszust', banner: 'ticket', footer: 'Zgłoszenie Oszusta', notify: 'Administracji' },
      { id: 'inne', label: 'Coś Innego', emoji: 'package', chEmoji: '📦', category: 'tkPomoc', banner: 'ticket', footer: 'Inna Sprawa', notify: 'Support',
        modalTitle: 'Inna Sprawa',
        questions: [{ id: 'tresc', label: 'Opisz Sprawę', style: 'paragraph', placeholder: 'Napisz, z czym przychodzisz...' }] },
    ],
    // jak klient chce dostać kasę za itemy (ticket „Sprzedaj Itemy”)
    payouts: ['BLIK', 'Przelew', 'PayPal', 'PSC', 'LTC', 'Revolut'],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    // wzór: +rep @sprzedawca [Co kupiłeś] [Kwota PLN] [Metoda Płatności]  (sprzedawca: wzmianka albo nazwa użytkownika)
    pattern: '+rep @sprzedawca [Co Kupiłeś] [Kwota PLN] [Metoda Płatności]',
    example: '+rep @panda.seller 600k$ Anarchia Lifesteal [50.00 PLN] [BLIK]',
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // sprzedawca dostaje PV „Nowy Legit Check” przy każdym LC na siebie
  },
  // ───────────── DZIENNE LC ─────────────
  daily: { hour: 0, minute: 5 }, // o której wysłać podsumowanie poprzedniego dnia (LC + drop)
  // ───────────── CZY JESTEŚMY LEGIT ─────────────
  legit: { yes: '✅', no: '❌', proofHours: 24, timeoutDays: 7 },

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko osoba z rangą Klient (albo z zrealizowanym zamówieniem)
    cooldownH: 24,
    reaction: '💚',
  },

  // ───────────── DROP ─────────────
  // Klik w #drop = losowanie. Rabat → osobisty kod do formularza zakupu. Kasa → nagroda do odebrania na tickecie.
  // chance = waga (nie musi sumować się do 100 – bot liczy procent sam i pokazuje go na #drop-info).
  drop: {
    enabled: true,
    cooldownH: 6, // jeden drop na tyle godzin
    minAccountDays: 7, // młodsze konta nie losują (anty multikonta)
    clientsOnly: false, // true = drop tylko dla osób z rangą Klient
    codeValidH: 72, // ile ważny jest kod rabatowy z dropa
    rewards: [
      { id: 'nic', label: 'Pusto', type: 'nic', chance: 62 },
      { id: 'r5', label: 'Rabat 5%', type: 'rabat', pct: 5, chance: 18 },
      { id: 'r10', label: 'Rabat 10%', type: 'rabat', pct: 10, chance: 7 },
      { id: 'k50', label: '50k$ Na Dowolny Tryb', type: 'kasa', kasa: 50000, chance: 8 },
      { id: 'k250', label: '250k$ Na Dowolny Tryb', type: 'kasa', kasa: 250000, chance: 3.5 },
      { id: 'r25', label: 'Rabat 25%', type: 'rabat', pct: 25, chance: 1 },
      { id: 'k1kk', label: '1kk$ Na Dowolny Tryb', type: 'kasa', kasa: 1000000, chance: 0.5 },
    ],
  },

  // ───────────── KONKURSY (/konkurs) ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── METODY PŁATNOŚCI ─────────────
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'kodblik', name: 'Kod BLIK', emoji: 'blik', fee: 0 },
    { id: 'paypal', name: 'PayPal F&F', emoji: 'paypal', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'crypto', name: 'Inne Crypto', emoji: 'crypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15 },
    { id: 'mypsc', name: 'MyPSC Email', emoji: 'psc', fee: 20, min: 30 },
    { id: 'przelew', name: 'Przelew', emoji: 'card', fee: 0 },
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
    rewards: [{ at: 5, role: 'inv5' }, { at: 15, role: 'inv15' }, { at: 30, role: 'inv30' }], // rangi (liczą wszystkie zaproszenia)
    // NAGRODY ZA ZAPRO (#nagrody-za-zapro): odebranie nagrody zużywa tyle zaproszeń (zbierasz od nowa na kolejną),
    // a kasa czeka na tickecie „Odbierz Nagrodę”. Rangi za zaproszenia liczą WSZYSTKIE zaproszenia (wymiana ich nie zabiera).
    prizes: [
      { id: 'z5', at: 5, label: '100k$ Na Dowolny Tryb', kasa: 100000 },
      { id: 'z10', at: 10, label: '250k$ Na Dowolny Tryb', kasa: 250000 },
      { id: 'z25', at: 25, label: '750k$ Na Dowolny Tryb', kasa: 750000 },
      { id: 'z50', at: 50, label: '2kk$ Na Dowolny Tryb', kasa: 2000000 },
    ],
  },
  // ───────────── NAGRODY (drop, zapro, konkursy) ─────────────
  rewards: { validDays: 14 }, // ile dni masz na odebranie nagrody na tickecie

  // ───────────── SPRZEDAWCY I ROZLICZENIA ─────────────
  sellers: {
    nickFormat: '{nick} [{limit}]', // nick sprzedawcy – {limit} = limit w zł bez groszy
    // prowizja sklepu = X% z ZAROBKU sprzedawcy („Ile zarobiłeś” przy LC). To wartości startowe –
    // zmieniasz je przyciskiem „Zmień Procenty” na #procenty (zapis w bazie), a pojedynczej osobie w Panelu Admina.
    commission: { seller: 20, seniorSeller: 15 },
    blockOverLimit: true, // sprzedawca z pełnym limitem nie przejmie ticketu zakupu, dopóki się nie rozliczy
    payMethods: ['BLIK', 'Przelew', 'PayPal', 'PSC', 'Revolut'], // ręczna wpłata (akceptuje administracja na #rozliczenia-acc)
    rules: [
      { title: 'Obsługa', lines: ['Przejmujesz ticket tylko wtedy, gdy masz kasę na danym trybie.', 'Klient płaci dopiero, gdy podasz mu kwotę na tickecie.', 'Kasę dajesz na nick z ticketa - zawsze rób screena przelewu w grze.'] },
      { title: 'Legit Checki', lines: ['Po realizacji klikasz Zrealizowano i uczciwie wpisujesz, ile zarobiłeś.', 'Screen przelewu dorzucasz w okienku - trafia na #proofy.', 'Nie wystawiasz LC sam sobie i nie prosisz o nie poza ticketem.'] },
      { title: 'Rozliczenia', lines: ['Prowizja sklepu liczy się sama - widzisz ją w Panelu Sprzedawcy.', 'Pełny limit = nie przejmiesz nowego zakupu, dopóki się nie rozliczysz.', 'Wpłatę zgłaszasz na #rozliczenia (LTC z TXID albo ręcznie ze screenem).'] },
      { title: 'Zachowanie', lines: ['Nicku z limitem nie zmieniasz - bot i tak go przywróci.', 'Zero handlu z klientami poza ticketem.', 'Oszustwo = Black Lista na zawsze i koniec współpracy.'] },
    ],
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
  // ───────────── OSTRZEŻENIA ─────────────
  warns: {
    expireDays: 30,
    punish: [
      { at: 3, action: 'timeout', minutes: 60 },
      { at: 5, action: 'timeout', minutes: 1440 },
      { at: 7, action: 'kick' },
    ],
  },
  // ───────────── BLACK LISTA I OSZUŚCI ─────────────
  blacklist: { onJoin: 'role' }, // co robi bot z osobą z Black Listy (przy dodaniu i przy wejściu): ban | kick | role (ranga „Black Lista” – nie widzi sklepu) | nic
  scam: { role: true }, // oszust dostaje rangę „Oszust” (widać ją przy nicku)
  // ───────────── LOGI SERWEROWE ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'Zakupy', lines: ['Kupując kasę, akceptujesz ten regulamin.', 'Płacisz dopiero, gdy sprzedawca poda kwotę na tickecie.', 'Kasę dostajesz na nick wpisany w tickecie - sprawdź go dwa razy.'] },
    { title: 'Kasa i itemy', lines: ['Kursy są na kanałach trybów i mogą się zmienić.', 'Za ban na serwerze MC po zakupie nie odpowiadamy.', 'Itemy przy skupie oddajesz dopiero po potwierdzeniu wypłaty przez sprzedawcę.'] },
    { title: 'Reklamacje', lines: ['Problem zgłaszasz w 24 h przez ticket Pomoc.', 'Bez screena reklamacja może potrwać dłużej.', 'Zwrot albo dosłanie kasy - decyduje administracja.'] },
    { title: 'Zachowanie', lines: ['Szanuj innych - zero wyzwisk i spamu.', 'Handel poza ticketem na własne ryzyko.', 'Oszustwo = Black Lista na zawsze.'] },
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
      noSeller: 'Hola hola! To **tylko dla __sprzedawców__**.',
      cooldown: 'Wolniej, wolniej! Możesz znowu {kiedy}.',
      blacklisted: 'Jesteś na **__Black Liście__** sklepu - ta opcja jest dla Ciebie **zablokowana**.',
      notSetup: 'Ten kanał **nie jest jeszcze ustawiony**! Administracja musi wpisać __/setup__.',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Hej!** Naciśnij przycisk __**poniżej**__, żeby się __zweryfikować__! Dzięki temu **uzyskasz** pełny dostęp **__do wszystkich__** kanałów z kaską!',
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
    tickets: {
      title: 'Stwórz Ticket',
      body: '**Chcesz kupić kaskę** na __swój tryb__ albo **sprzedać itemy**? A może **odbierasz nagrodę** z dropa lub __potrzebujesz pomocy__?',
      cta: '**Skorzystaj** z menu __**poniżej**__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
      placeholder: 'Wybierz Interesującą Cię Kategorię...',
    },
    cennik: {
      min: '__Minimalna kwota zamówienia wynosi__ **{min}**.',
      soldOut: '**Chwilowo** brak kaski na tym __trybie__ - wpadnij **niedługo**!',
      button: 'Zmień Cennik',
    },
    calc: {
      title: 'Kalkulator',
      body: '**Ciekawi Cię**, ile __kaski__ wpadnie za Twoje złotówki? Albo **ile zapłacisz** za konkretną sumkę **na __swoim__ trybie**?',
      cta: '**Wybierz** tryb, który **__Cię interesuje__**, poniżej!',
      placeholder: 'Wybierz tryb, który Cię interesuje...',
    },
    sell: {
      title: 'Sprzedaj Itemy',
      body: '**Masz itemy** na serwerze i __nie wiesz__, co z nimi zrobić? **Odkupimy je** od Ciebie za __prawdziwe złotówki__!',
      cta: '**Kliknij** przycisk __**poniżej**__, wypisz itemy i **czekaj na wycenę**!',
      button: 'Kliknij, aby sprzedać itemy!',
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
    payments: { title: 'Metody Płatności' },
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
      body: '**Jesteś ciekaw** ile wydałeś **u nas** swojej __kaski__? Albo **__interesuje Cię__** topka **naszych** __wspaniałych__ klientów?',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany...',
    },
    kadra: {
      title: 'Nasza Kadra',
      body: '**Poznaj** naszych **__sprzedawców__**! Wybierz osobę z listy, aby zobaczyć jej **statystyki** oraz **szczegółowe informacje**.',
      cta: '**Wybierz** interesującego Cię sprzedawcę z listy __**poniżej**__!',
      placeholder: 'Wybierz sprzedawcę z listy poniżej!',
    },
    drop: {
      title: 'Drop',
      body: '**Masz ochotę** na __darmową kaskę__ albo **rabat** na kolejny zakup? **Losuj** co {h} h i **__zgarniaj__** nagrody!',
      cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź, co Ci **wypadło**!',
      button: 'Kliknij, aby odebrać drop!',
    },
    dropInfo: {
      title: 'Drop Info',
      body: '**Zastanawiasz się**, co może Ci __wypaść__ z dropa? **Zerknij** na nagrody i __szanse__ poniżej!',
      cta: '**Kasę** z dropa odbierasz na __tickecie__ **Odbierz Nagrodę**, a **rabat** wpisujesz w __formularzu zakupu__!',
    },
    inviteRewards: {
      title: 'Nagrody Za Zapro',
      body: '**Zapraszasz** znajomych na __nasz serwer__? **Wymień** zaproszenia na **__darmową kaskę__** na swoim trybie!',
      cta: '**Kliknij** przycisk __**poniżej**__, wybierz nagrodę i **odbierz ją** na tickecie!',
      button: 'Kliknij, aby odebrać nagrodę!',
    },
    invites: {
      title: 'Sprawdź Zapro',
      body: '**Ciekawi Cię**, ilu __znajomych__ już zaprosiłeś? Albo **kto __zaprosił__** Ciebie na **nasz** serwer?',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany...',
    },
    settlements: {
      title: 'Rozliczenia',
      body: '**Sprzedałeś** kaskę? Od każdego __zarobku__ oddajesz **prowizję** sklepu - **rozlicz się** w __LTC__ albo **ręcznie** ze screenem!',
      cta: '**LTC:** najpierw **Zapłać LTC**, potem __Podaj TXID__. **Inna metoda:** kliknij __Zgłoś Wpłatę__ i dorzuć **screen**!',
    },
    percents: {
      title: 'Procenty',
      body: '**Ile** z Twojego __zarobku__ idzie dla **sklepu**? Tu masz **aktualne** procenty dla __każdej__ rangi!',
      cta: '**Procent** liczy się __sam__ przy **Wystaw Legitcheck** - wpisz tam uczciwie, **ile zarobiłeś**!',
      button: 'Zmień Procenty',
    },
    sellerRules: {
      title: 'Regulamin Sprzedawcy',
      lines: [
        '**Bycie** sprzedawcą w __naszym sklepie__ oznacza **automatyczną** akceptację **tego** __regulaminu__.',
        '**Łamiesz** zasady? Najpierw __ostrzeżenie__, potem **zdjęcie** z teamu - **bez dyskusji**.',
      ],
      read: 'Kliknij, aby zapoznać się z regulaminem',
    },
  },
};
