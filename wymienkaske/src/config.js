// 🌊 Wymień Kaskę︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (prowizje, wymiany, tickety, LC, opinie, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 💧 wodne emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🌊', strzalki: '»', strzalka: '➡️', powrot: '↩️', dalej: '▶️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '💙', kciuk: '👍', partner: '🤝', kadra: '💼', gwiazda: '⭐',
  wymiana: '💱', pieniadze: '💵', portfel: '👛', procent: '💯', kalkulator: '🧮', wplata: '📥', wyplata: '📤', zwrot: '↩️', metka: '🏷️', karta: '💳',
  blik: '📱', kodblik: '🔢', ltc: '🪙', krypto: '🪙', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', skrill: '👛', zen: '💳', revolut: '💳', bank: '🏦',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗', pudelko: '📦', oferta: '🛍️',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', przelacz: '🔀', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  megafon: '📢', gazeta: '📰', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', prezent: '🎁', konfetti: '🎉', iskry: '✨', ogien: '🔥', boost: '💎', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷', fala: '🌊',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'Wymień Kaskę',
  slogan: 'Szybko I Bezpiecznie',
  brandText: 'Wymień Kaskę', // marka w tekście i stopce („© 2026 Wymień Kaskę™”)
  brandMark: '™', // znak za nazwą w nagłówku i stopce ('' = bez)
  brandEmoji: '🌊', // emotka marki: nagłówki, nazwa serwera, rangi bez swojej emotki, status
  serverName: 'Wymień Kaskę', // nazwa serwera („🌊︲Wymιεń Kɑskę”). Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  letters: 'czasem', // ozdobne litery ɑ ε ι w panelach: 'czasem' = po 1–2 w wyróżnionych słowach, nagłówkach, przyciskach i menu • 'zawsze' = każde a, e, i • false = zwykłe. Linki, kody i nicki zawsze zwykłe
  headerLetters: 'kapitaliki', // litery w nagłówku: 'kapitaliki' („ᴘɑɴᴇʟ ᴋʟιᴇɴᴛᴀ”) • 'zwykle'
  menuEmoji: '💧', // emotka przy „Wybierz…” w menu
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi niżej
  color: 0x22b8f5, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: '︲', // „🎫︲stwórz·tιckεt”
  ticketSep: '︲', // kanały ticketów „💱︲wymiana-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, w której liczą się kwoty
  botNick: 'Wymιεń Kɑskę™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  autoAvatar: true, // bot sam ustawia sobie avatar z assets/avatar.png (false = zostaje ten z Developer Portal)

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',
  // 🔒 GUILD_ID w .env = jedyny serwer tego bota. Ktoś doda go gdzie indziej? Bot od razu stamtąd wychodzi i daje znać na #logi-serwera.

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'wk_', // nazwy emotek aplikacji: wk_ticket, wk_wymiana…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1600×467) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('powitalnia'), rules: baner('regulamin'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), giveaway: baner('konkursy'), promos: baner('promocje'), scam: baner('oszusci'), blacklist: baner('blacklista'), boosts: baner('boosty'), pings: baner('wybierz-pingi'), kadra: baner('nasza-kadra'),
    lc: baner('legit-check'), reviews: baner('opinie'), legit: baner('zaznacz-reakcje'), dzienne: baner('dzienne-lc'),
    tickets: baner('stworz-ticket'), summary: baner('podsumowanie-ticketa'), middleman: baner('middleman'), recruit: baner('rekrutacja'), transcript: baner('transkrypt'),
    fees: baner('prowizje'), calc: baner('kalkulator'), client: baner('panel-klienta'), drop: baner('znizki'), proposals: baner('propozycje'),
    seller: baner('panel-exchangera'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🌊 {name} × {slogan}', '💸 Wymieniono: {exchanged}', '🐬 Legit checki: {lc}', '🐠 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // team = zespół (widzi komendy ekipy) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = nazwa bez emotki i ozdobnych liter
  roles: [
    { key: 'owner', emoji: '🔱', name: 'Właściciel', color: 0x0ea5e9, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '👑', name: 'Współwłaściciel', color: 0x38bdf8, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '🛡️', name: 'Administrator', color: 0x3b82f6, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '⚓', name: 'Moderator', color: 0x6366f1, hoist: true, team: true, mod: true },
    { key: 'support', emoji: '🛟', name: 'Support', color: 0x2dd4bf, hoist: true, team: true },
    { key: 'helper', emoji: '🐢', name: 'Pomocnik', color: 0x5eead4, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0xa8c4d9, hoist: true, team: true },
    { key: 'middleman', emoji: '🤝', name: 'Middleman', color: 0xfbbf24, hoist: true, team: true },
    { key: 'seller', emoji: '💱', name: 'Exchanger', color: 0x22d3ee, hoist: true, team: true },
    // rangi klientów za wymienioną kwotę (config.clientRanks) – bot daje je sam po wymianie
    { key: 'legend', emoji: '🐳', name: 'Wieloryb', color: 0x1d4ed8, hoist: true },
    { key: 'vip', emoji: '🦈', name: 'VIP', color: 0x60a5fa, hoist: true },
    { key: 'regular', emoji: '🐬', name: 'Stały Klient', color: 0x7dd3fc, hoist: true },
    { key: 'client', emoji: '🐟', name: 'Klient', color: 0xbae6fd, hoist: true },
    { key: 'member', emoji: '🐚', name: 'Użytkownik', color: 0x99aab5 },
    // pingi – każdy wybiera sam na #wybierz-pingi
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'pingPromo', name: 'ping.promocje', color: 0, raw: true },
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x4b5563 },
    { key: 'scammer', emoji: '🥷', name: 'Oszust', color: 0x7f1d1d },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      seller / sellerWrite = exchangerzy czytają / piszą • team / teamWrite = cała ekipa czyta / pisze
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele • voice, teamVoice = głosowe dla wszystkich i dla ekipy
  // counter = żywa liczba w nazwie: „🐬︲lεgιt·chεckι➔165”, a przy typie stat w miejscu {n}
  categories: [
    { key: 'catStats', emoji: '✨', name: 'Statystyki', type: 'stat', channels: [
      { key: 'statMembers', emoji: '🐠', name: 'Osoby: {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statClients', emoji: '🐟', name: 'Klienci: {n}', type: 'stat', voice: true, counter: 'clients' },
      { key: 'statExchanged', emoji: '💸', name: 'Wymieniono: {n}', type: 'stat', voice: true, counter: 'exchanged' },
    ] },
    { key: 'catStart', emoji: '👋', name: 'Nowi', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '🐠', name: 'nowe osoby', type: 'start' },
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'start' },
      { key: 'invites', emoji: '🐚', name: 'zaproszenia', type: 'public' },
    ] },
    { key: 'catInfo', emoji: '🧭', name: 'Ogłoszenia', type: 'public', channels: [
      { key: 'news', emoji: '🧭', name: 'ogłoszenia', type: 'public' },
      { key: 'giveaways', emoji: '🎁', name: 'konkursy', type: 'public' },
      { key: 'promos', emoji: '🔥', name: 'promocje', type: 'public' },
      { key: 'scam', emoji: '🥷', name: 'oszuści', type: 'list' },
      { key: 'blacklist', emoji: '🐙', name: 'blacklista', type: 'list' },
      { key: 'boosts', emoji: '💎', name: 'boosty', type: 'public' },
      { key: 'kadra', emoji: '🐳', name: 'nasza kadra', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'wybierz pingi', type: 'public' },
    ] },
    { key: 'catTrust', emoji: '🐬', name: 'Zaufanie', type: 'public', channels: [
      { key: 'lc', emoji: '🐬', name: 'legit checki', type: 'write', counter: 'lc' },
      { key: 'reviews', emoji: '🌟', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'legit', emoji: '⚓', name: 'zaznacz reakcję', type: 'public', counter: 'legit' },
      { key: 'dailyStats', emoji: '🌅', name: 'dzienne lc', type: 'public', counter: 'today' },
    ] },
    { key: 'catTicket', emoji: '🎫', name: 'Stwórz Ticket', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
      { key: 'middleman', emoji: '🤝', name: 'middleman', type: 'public' },
      { key: 'recruit', emoji: '⛵', name: 'rekrutacja', type: 'public' },
    ] },
    { key: 'catFees', emoji: '💸', name: 'Prowizje', type: 'public', channels: [
      { key: 'fees', emoji: '💸', name: 'prowizje', type: 'public' },
      { key: 'calc', emoji: '🧮', name: 'oblicz prowizję', type: 'public' },
    ] },
    { key: 'catClient', emoji: '🐟', name: 'Strefa Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🐡', name: 'panel klienta', type: 'public' },
      { key: 'drop', emoji: '🎣', name: 'zniżki', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
    ] },
    { key: 'catChat', emoji: '🌴', name: 'Community', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'chat', type: 'write' },
      { key: 'proposals', emoji: '💡', name: 'propozycje', type: 'public' },
      { key: 'media', emoji: '📸', name: 'media', type: 'write' },
    ] },
    { key: 'catVoice', emoji: '📡', name: 'Głosowe', type: 'write', channels: [
      { key: 'voice1', emoji: '🔊', name: 'głosowy 1', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🔊', name: 'głosowy 2', type: 'voice', voice: true },
      { key: 'voice3', emoji: '🔊', name: 'głosowy 3', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', emoji: '💱', name: 'Exchangerzy', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '💾', name: 'panel exchangera', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '💬', name: 'chat exchangerów', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', emoji: '👥', name: 'Ekipa', type: 'team', channels: [
      { key: 'teamNews', emoji: '📣', name: 'ogłoszenia ekipy', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🚀', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '💬', name: 'chat ekipy', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'narada ekipy', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', emoji: '🔱', name: 'Zarząd', type: 'admin', channels: [
      { key: 'ownerPanel', emoji: '🔱', name: 'panel ownera', type: 'owner' },
      { key: 'settlePanel', emoji: '🧾', name: 'panel rozliczeń', type: 'admin' },
    ] },
    { key: 'catLogs', emoji: '🗂️', name: 'Logi', type: 'admin', channels: [
      { key: 'trExchange', emoji: '📜', name: 'transkrypty wymian', type: 'admin' },
      { key: 'transcripts', emoji: '📜', name: 'transkrypty pomocy', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'dowody', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '🐬', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💵', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi ekipy', type: 'admin' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  ticketsAfter: 'catVoice', // kategorie ticketów stoją zaraz pod tą kategorią, a niżej już tylko kanały ekipy
  // kategorie na tickety (każda ma swoje typy) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkExchange', emoji: '💱', name: 'Wymiany', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkMiddleman', emoji: '🤝', name: 'Middleman', roles: ['admin', 'middleman'] },
    { key: 'tkHelp', emoji: '🛟', name: 'Pomoc', roles: ['admin', 'mod', 'support', 'helper', 'trial'] },
    { key: 'tkReport', emoji: '🥷', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkRecruit', emoji: '⛵', name: 'Rekrutacja', roles: ['admin'] }, // podania czyta tylko administracja
    { key: 'tkClaimed', emoji: '🔒', name: 'Przejęte', roles: ['admin'] }, // przejęte przez resztę ekipy (exchangerzy mają swoje kategorie – tickets.ownCategory)
  ],
  // „Usuń Stare Kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'giveaways', 'promos', 'boosts', 'settlements', 'proposals', 'trExchange', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', kadra: 'kadra', pings: 'pings', lcInfo: 'lc', reviews: 'reviews', legit: 'legit', dailyStats: 'dailyStats', tickets: 'tickets', middleman: 'middleman', recruit: 'recruit',
    fees: 'fees', calc: 'calc', client: 'clientPanel', drop: 'drop', inviteTop: 'inviteTop', proposals: 'proposals', seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── WALUTY I PROWIZJE ─────────────
  // To wartości startowe – na Discordzie zmieniasz je w Panelu Ownera („Zmień prowizje”, „Włącz albo wyłącz walutę”).
  // alias = inne nazwy, które bot rozumie w legit checkach • off: true = na start wyłączona
  // how = co ma zrobić klient (wtedy bot nie potrzebuje danych exchangera)
  waluty: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', alias: ['blik na telefon', 'blik na numer'] },
    { id: 'kodblik', name: 'KOD BLIK', emoji: 'kodblik', alias: ['kod_blik', 'blik kod', 'kodblik'], how: 'Wyślij kod BLIK na tym tickecie i od razu potwierdź go w aplikacji banku.' },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', alias: ['litecoin'] },
    { id: 'krypto', name: 'CRYPTO', emoji: 'krypto', alias: ['krypto', 'btc', 'bitcoin', 'eth', 'ethereum', 'usdt', 'sol', 'solana'] },
    { id: 'paypal', name: 'PAYPAL', emoji: 'paypal', alias: ['pp', 'pay pal'] },
    { id: 'psc', name: 'PSC PARAGON', emoji: 'psc', alias: ['psc', 'psc_paragon', 'paysafecard'], how: 'Wyślij na tym tickecie kod PSC i zdjęcie paragonu.' },
    { id: 'mypsc', name: 'MYPSC', emoji: 'mypsc', alias: ['my psc', 'my_psc'] },
    { id: 'skrill', name: 'SKRILL', emoji: 'skrill' },
    { id: 'zen', name: 'ZEN', emoji: 'zen' },
    { id: 'revolut', name: 'REVOLUT', emoji: 'revolut', alias: ['rev'] },
    { id: 'przelew', name: 'PRZELEW', emoji: 'bank', alias: ['przelew bankowy', 'bank'], off: true },
  ],
  // z waluty → na walutę: prowizja w % ('*' = każda, której nie ma na liście • null = takiej wymiany nie robimy • 0 = wymiana 1:1)
  prowizje: {
    blik: { '*': 4, kodblik: 3, ltc: 6, krypto: 6, psc: null, mypsc: 5, przelew: 2 },
    kodblik: { '*': 5, blik: 3, ltc: 7, krypto: 7, psc: null, mypsc: 6 },
    ltc: { '*': 3, blik: 0, kodblik: 0, krypto: 1, psc: null, mypsc: 4 },
    krypto: { '*': 3, blik: 0, kodblik: 0, ltc: 1, psc: null, mypsc: 4 },
    paypal: { '*': 6, blik: 5, ltc: 8, krypto: 8, psc: null },
    psc: { '*': 15, ltc: 17, krypto: 17, mypsc: 12 },
    mypsc: { '*': 12, ltc: 14, krypto: 14, psc: null },
    skrill: { '*': 4, ltc: 6, krypto: 6, psc: null },
    zen: { '*': 4, ltc: 6, krypto: 6, psc: null },
    revolut: { '*': 4, ltc: 6, krypto: 6, psc: null },
    przelew: { '*': 4, ltc: 6, krypto: 6, psc: null },
  },
  wymiana: {
    minProwizja: 1.5, // najmniejsza prowizja w PLN (nie dotyczy wymian 1:1). Zmienisz ją też w Panelu Ownera
    min: 5, // najmniejsza i największa kwota jednej wymiany w PLN
    max: 10000,
  },
  // ───────────── MIDDLEMAN ─────────────
  middleman: { pct: 5, minProwizja: 5, max: 10000 }, // prowizja middlemana: % od kwoty, ale nie mniej niż minProwizja (dolicza się do wpłaty)

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    ownCategory: true, // ticket przejęty przez exchangera idzie do jego kategorii („💱︲Wymιεń Kɑskę × Fala”) – bot tworzy ją sam
    claimedCategory: 'tkClaimed', // a przejęty przez resztę ekipy – tutaj ('' = zostaje, gdzie był); po „Odprzejmij” każdy wraca do swojej
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – opłacone wymiany się nie zamykają
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Wymiana Zrealizowana” screen wypłaty jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Użytkownik nigdy. Dopisz 'seller', jeśli exchangerzy też mają zamykać.
    closeBy: ['mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („💱︲wymiana-nick”) • own: true = formularz jest w osobnym module • hidden: true = nie ma jej w menu na #stwórz-ticket (ma swój przycisk)
    // sellers: false = exchangerzy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj Exchangerów”
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'wymiana', label: 'Wymiana', menu: 'Chcę Wymienić Kaskę', text: 'BLIK, krypto, PayPal, PSC i inne!', short: 'wymiana', emoji: 'wymiana', chEmoji: '💱', category: 'tkExchange', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', menu: 'Potrzebuję Pomocy', text: 'Masz pytanie albo problem? Pisz!', short: 'pomoc', emoji: 'support', chEmoji: '🛟', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        questions: [{ id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie wiem, jak wysłać LTC', max: 900 }] },
      { id: 'nagroda', label: 'Odbiór Nagrody', menu: 'Odbieram Nagrodę', text: 'Konkurs wygrany? Zgarnij swoje!', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkHelp', notify: ['support'],
        questions: [
          { id: 'co', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. 20 PLN BLIK z konkursu', max: 120 },
          { id: 'skad', label: 'Skąd Jest?', placeholder: 'np. konkurs albo nagroda za zaproszenia', max: 100 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', menu: 'Zgłaszam Oszusta', text: 'Ktoś zgarnął Twoją kaskę? Zgłoś to!', short: 'oszust', emoji: 'oszust', chEmoji: '🥷', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', label: 'Kto Oszukał? (Nick Albo ID)', short: 'Oszust', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Co Się Stało?', short: 'Opis', style: 'paragraph', placeholder: 'np. wysłałem 50 PLN i dostałem bana', max: 900 },
        ] },
      { id: 'middleman', label: 'Middleman', short: 'middleman', emoji: 'partner', chEmoji: '🤝', category: 'tkMiddleman', notify: ['middleman'], own: true, hidden: true },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '🐙', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', label: 'Dlaczego Mamy Zdjąć Wpis?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '⛵', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @Exchanger Exchanged (Z CZEGO) to (NA CO) [KWOTA {currency}]',
    example: '+rep @Exchanger Exchanged LTC to BLIK 200.00 {currency}',
    webhook: true, // dobry LC bot wrzuca jeszcze raz z nickiem i awatarem klienta (nikt go już nie zmieni ani nie skasuje); false = zostaje wiadomość klienta
    reaction: '✅', // reakcja bota pod dobrym LC (bot daje swoją emotkę „legit”, a jak jej brak – tę)
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // exchanger dostaje PV przy każdym LC na siebie
    remindH: 12, // po tylu h od wymiany bot przypomina klientowi o legit checku (0 = bez przypomnienia)
    closeH: 24, // …a po tylu h ticket zamyka się sam, nawet bez legit checka
  },
  // ───────────── ZAZNACZ REAKCJĘ (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 1, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: { everyMin: 5 }, // co ile minut odświeżają się #dzienne-lc i liczniki na górze serwera

  // ───────────── OPINIE ─────────────
  reviews: {
    cooldownH: 12, // przerwa między opiniami jednej osoby
    reactions: ['kciuk', 'serce', 'ogien'], // reakcje bota pod każdą opinią (klucze emotek z góry pliku)
  },

  // ───────────── CZAT ─────────────
  rynek: { everyMin: 30 }, // co ile minut bot przypomina „Czat to nie rynek” (tylko gdy ktoś w tym czasie pisał; poprzednia wiadomość znika). 0 = wyłączone
  automod: {
    links: true, // linki od osób spoza ekipy znikają
    everyone: true, // tak samo próby pingowania @everyone i @here
    allow: ['tenor.com', 'giphy.com', 'media.discordapp.net', 'cdn.discordapp.com'], // te strony wolno wrzucać
    noticeSec: 6, // po ilu s znika upomnienie
  },

  // ───────────── PROPOZYCJE ─────────────
  proposals: { cooldownMin: 60 }, // tyle minut przerwy między propozycjami jednej osoby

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
  },

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba łącznie wymienić) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 1 }, // po pierwszej wymianie
    { key: 'regular', min: 500 },
    { key: 'vip', min: 2000 },
    { key: 'legend', min: 10000 },
  ],

  // ───────────── EKIPA ─────────────
  team: {
    ladder: ['owner', 'coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi od najwyższej (kto kogo może awansować)
    manage: ['coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi, które dają /awans i /degradacja (exchangerów i middlemanów dodaje Panel Ownera)
  },

  // ───────────── REKRUTACJA ─────────────
  // Stanowiska z panelu na #rekrutacja. open, slots, minAge, minLc i accountDays to wartości startowe – na Discordzie zmienia je Panel Ownera → Rekrutacja.
  // slots = ile osób szukamy (0 = bez limitu; po przyjęciu ostatniej osoby stanowisko zamyka się samo) • minAge = od ilu lat • minLc = ile legit checków trzeba mieć • accountDays = ile dni ma mieć konto Discord
  // ranks = rangi do wyboru przy „Przyjmij” (pierwsza zaznaczona) • role 'seller' = zamiast rangi bot pyta o limit
  // questions: max 5 na okienko; type: text (domyślnie) | select | file. Pola „wiek” i „lc” muszą być liczbą (bot porównuje je z wymaganiami), a „screeny” trafiają na ticket i na #dowody.
  recruit: {
    cooldownDays: 7, // tyle dni po odrzuceniu można wysłać następne podanie
    closeAfterMin: 10, // po decyzji ticket zamyka się sam po tylu minutach
    // limit na start zależnie od liczby legit checków – bot podpowiada go przy przyjmowaniu, a Ty możesz wpisać inny (limit 0 = bez limitu)
    limits: [{ lc: 0, limit: 50 }, { lc: 50, limit: 150 }, { lc: 100, limit: 400 }, { lc: 250, limit: 0 }],
    positions: [
      { id: 'exchanger', name: 'Exchanger', role: 'seller', icon: 'wymiana', open: true, slots: 0, minAge: 16, minLc: 20, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'lc', label: 'Ile Masz Legit Checków?', short: 'Legit Checki', placeholder: 'np. 50', max: 8 },
          { id: 'budzet', label: 'Jaki Masz Budżet Na Wymiany?', short: 'Budżet', placeholder: 'np. 500 PLN na BLIK i 300 PLN w LTC', max: 200 },
          { id: 'screeny', label: 'Screeny Legitek', type: 'file', maxValues: 5 },
          { id: 'doswiadczenie', label: 'Doświadczenie I Dostępność', short: 'Doświadczenie', style: 'paragraph', placeholder: 'np. pół roku wymian, codziennie od 15 do 22', max: 500 },
        ] },
      { id: 'pomocnik', name: 'Pomocnik', role: 'helper', ranks: ['helper', 'trial'], icon: 'support', open: false, slots: 0, minAge: 14, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 17', max: 3 },
          { id: 'czas', label: 'Ile Czasu Dziennie Masz Dla Nas?', short: 'Czas Dziennie', type: 'select', options: ['Do 2 h', 'Od 2 h do 4 h', 'Od 4 h do 6 h', 'Ponad 6 h'] },
          { id: 'doswiadczenie', label: 'Twoje Doświadczenie', style: 'paragraph', placeholder: 'np. 3 miesiące na supporcie, serwer na 500 osób', max: 500 },
          { id: 'sytuacja', label: 'Klient Pisze, Że Kaska Nie Doszła. Co Robisz?', short: 'Kaska Nie Doszła', style: 'paragraph', placeholder: 'np. najpierw proszę o screen i ID ticketa', max: 500 },
        ] },
    ],
  },

  // ───────────── EXCHANGERZY ─────────────
  // Limit = największa wymiana, jaką exchanger może wziąć (Panel Ownera → Zmień limit exchangera). Bot dopisuje go do nicku: „Fala [ MAX 100 PLN ]”.
  sellers: {
    nick: ' [ MAX {limit} ]', // dopisek w nicku ('' = bot nie rusza nicków)
    noLimit: '∞', // co wpisać, gdy exchanger nie ma limitu
  },

  // ───────────── ROZLICZENIA (każdy exchanger płaci tyle samo co X dni) ─────────────
  // Kwotę, termin, adres LTC i osoby bez opłat zmienisz na Discordzie: Panel Rozliczeń.
  settlements: {
    amount: 5, // ile PLN płaci każda osoba
    everyDays: 5, // co ile dni
    minDays: 1, // kto wymienia krócej, płaci dopiero przy następnym rozliczeniu
    remindDays: [0, 1, 3], // po tylu dniach bez wpłaty leci PV w południe (0 = w dniu rozliczenia)
  },
  ltc: {
    address: env.LTC_ADDRESS || '', // adres, na który exchangerzy wysyłają opłatę (.env albo Panel Rozliczeń)
    minConfirmations: 1,
    paymentValidMin: 30, // tyle minut trzyma się wyliczona kwota LTC
    tolerancePct: 1, // różnica kursu, którą bot przepuszcza
    recheckMin: 2, // co ile minut bot sam sprawdza transakcję
    maxWaitH: 24,
    blockcypherToken: env.BLOCKCYPHER_TOKEN || '', // opcjonalny
    explorer: 'https://litecoinspace.org/tx/',
  },

  // ───────────── PINGI (kolejność = kolejność na panelu i w menu; text = szare zdanie pod nazwą) ─────────────
  pings: [
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: '**Zgarniaj** darmową __kaskę__, zanim zrobi to **ktoś inny**!' },
    { role: 'pingPromo', label: 'Promocje', emoji: 'procent', text: '**Łap** niższe __prowizje__ jako **pierwsza osoba**!' },
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Bądź na bieżąco** z tym, co u nas __nowego__!' },
  ],

  // ───────────── PROMOCJE (% = o tyle niższa prowizja, na wszystko albo na jedną walutę) ─────────────
  promos: { maxPct: 100, minMinutes: 10, maxDays: 30 },

  // ───────────── KONKURSY ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── ZNIŻKI (losowanie; pct = o ile % niższa prowizja, chance = szansa w %) ─────────────
  drop: {
    codePrefix: 'WK-', // początek wylosowanych kodów („WK-7KQ2XM”)
    cooldownH: 24,
    minAccountDays: 7, // młodsze konta nie losują
    codeValidH: 72, // tyle godzin ważny jest wylosowany kod
    rewards: [
      { id: 'pusto', pct: 0, chance: 50 },
      { id: 'kod10', pct: 10, chance: 25 },
      { id: 'kod20', pct: 20, chance: 15 },
      { id: 'kod35', pct: 35, chance: 8 },
      { id: 'kod50', pct: 50, chance: 2 },
    ],
  },

  // ───────────── BLACKLISTA ─────────────
  blacklist: { onJoin: 'role' }, // osoba z listy na serwerze: role = traci dostęp i dostaje rangę Blacklista • kick • ban • nic

  // ───────────── LOGI SERWERA (false = wyłączone) ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  // Każdy regulamin to osobna opcja w menu, a każdy dział (pages) to jedna strona. Punkty krótko: 3–8 słów.
  // {maxOpen} = ile ticketów naraz, {breakDays} = przerwa za reakcję bez dowodu, {min} = najmniejsza prowizja
  rules: [
    { id: 'ogolny', title: 'Regulamin Ogólny', text: 'Zasady na całym serwerze', icon: 'regulamin', pages: [
      { title: 'Serwer', lines: ['Szanuj __innych__ - bez wyzwisk i prowokacji.', 'Bez __spamu__, floodu i reklam.', 'Reklama na PV = __ban__.', 'Nie podszywaj się pod __naszą kadrę__.'] },
      { title: 'Czat', lines: ['Czat to __nie rynek__ - wymiany tylko na ticketach.', 'Bez __linków__ i pingowania wszystkich.', 'Problem? Pisz na __tickecie__, nie na PV.'] },
      { title: 'Tickety', lines: ['Najwyżej `{maxOpen}` __naraz__.', 'Pusty ticket dla żartu = __przerwa__.', 'Ticket zamyka tylko __administracja__.'] },
      { title: 'Konkursy I Zniżki', lines: ['Jedna osoba = __jedno konto__.', 'Fałszywe zaproszenia się __nie liczą__.', '„Nie legit” bez dowodu = __przerwa__ `{breakDays}`.'] },
    ] },
    { id: 'wymian', title: 'Regulamin Wymian', text: 'Zasady wymian i odpowiedzialności', icon: 'wymiana', pages: [
      { title: 'Przed Wymianą', lines: ['Wymieniasz tylko przez __ticket__.', 'Prowizję widzisz __przed wpłatą__.', 'Najmniejsza prowizja to `{min}`.', 'Kaska musi być __Twoja__ i legalna.'] },
      { title: 'Wpłata', lines: ['Płacisz tylko na dane z __ticketa__.', 'Najpierw Ty __wysyłasz__, potem my.', 'Wyślij dokładnie __ustaloną kwotę__.', 'Zły adres albo numer = __bez zwrotu__.', 'Cofnięta wpłata = __blacklista__.'] },
      { title: 'Po Wymianie', lines: ['Sprawdź kaskę __od razu__.', 'Zostaw __legit checka__.', 'Nie wypłacimy? Oddajemy __całą wpłatę__.', 'Zakończonej wymiany __nie cofamy__.'] },
    ] },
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
      noMod: 'To jest **tylko dla __moderacji__**.',
      noSeller: 'To jest **tylko dla __exchangerów__**.',
      noTeam: 'To jest **tylko dla __naszej ekipy__**.',
      noClose: 'Ticket zamyka **tylko __administracja__**.',
      blacklisted: 'Jesteś na naszej **__blackliście__**.',
      self: 'Na **swoim koncie** tego __nie zrobisz__.',
      cooldown: '**Wolniej!** Możesz znowu {when}.',
      closed: '**Nowe wymiany** są na chwilę __wstrzymane__.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
      old: 'To jest już **nieaktualne**. Zajrzyj na __nowy panel__!',
      noPair: 'Wymiany **{from}** na **{to}** na razie __nie robimy__.',
      samePair: '**Wybierz** dwie __różne__ waluty!',
      offCurrency: '**{name}** jest na chwilę __wyłączone__.',
    },
    oldChannels: {
      title: 'Stare Kanały',
      button: 'Usuń Stare Kanały',
      body: '**Usunąć** stare kanały i __postawić nowe__? Wiadomości z nich **przepadną**!',
      all: 'Usuń I Postaw Nowe',
      foreign: 'Usuń Tylko Te Spoza Bota',
      working: '**Robi się!** To potrwa __kilka minut__, a jak skończę, napiszę Ci na **PV**.',
      done: '**Gotowe!** Stare kanały __zniknęły__, a **nowe** już stoją.',
      doneOnly: '**Gotowe!** Kanały spoza bota __zniknęły__.',
      none: '**Nie ma** tu żadnych __starych kanałów__.',
      busy: '**Chwila!** Właśnie układam __kanały__.',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Chcesz wpłynąć** na __serwer__ i zobaczyć nasze **prowizje**? Wystarczy szybka **__weryfikacja__**!',
      cta: '**Kliknij** przycisk **__poniżej__** - to __kilka sekund__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      body: '**Będąc** u nas na __serwerze__, **akceptujesz** nasz __regulamin__. **Zerknij**, zanim zaczniesz __wymieniać__!',
      cta: '**Wybierz** regulamin z listy **__poniżej__**!',
      placeholder: 'Wybierz rodzaj regulaminu!',
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #nowe-osoby i #zaproszenia
      check: 'Sprawdź __nasz__ regulamin',
      open: 'Sprawdź',
      note: 'Zanim __zaczniesz__ wymieniać **kaskę** - obczaj __nasz__ **regulamin**.',
    },
    welcome: {
      title: 'Nowa Osoba',
      body: '**Hejka {user}**! Super, że **wpływasz** na __nasz serwer__!',
      body2: '**Rozgość się** i sprawdź nasze __prowizje__, zanim coś **wymienisz**!',
      remind: '**Pamiętaj**, że __łamanie__ **regulaminu** może skończyć się __lotą__.',
    },
    invites: {
      title: 'Zaproszenie',
      known: '{user} **dołącza na serwer**, a __zaprasza__ **{inviter}**, na koncie ma już {n}!',
      unknown: '{user} **dołącza na serwer**, ale __nie wiadomo__, z czyjego **zaproszenia**.',
      fake: '{user} **dołącza na serwer** od **{inviter}**, ale to __świeże konto__, więc **zaproszenie** się **__nie liczy__**.',
      hope: '**Mamy nadzieję**, że **__wymienisz__** u nas trochę __kaski__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** zaprosił do nas __najwięcej osób__? A może **chcesz sprawdzić** __swoje__ **zaproszenia**?',
      cta: '**Kliknij** przycisk **__poniżej__** i zobacz swoje __miejsce__!',
      button: 'Kliknij, aby sprawdzić swoje zaproszenia!',
    },
    fees: {
      title: 'Prowizje',
      body: '**Zastanawiasz się**, ile __zostaje__ dla Ciebie **po wymianie**? Nasze __prowizje__ masz **czarno na białym**!',
      cta: '**Wybierz** walutę, którą chcesz **__wymienić__**, poniżej!',
      placeholder: 'Wybierz, z czego chcesz wymienić!',
      row: '**{from} ➜ {to}** - Prowizja wynosi: {pct}',
      free: '**{from} ➜ {to}** to wymiana **1:1**!',
      min: '**Minimalna** prowizja wynosi __{min}__.',
      promo: '**Promocja** - prowizje niższe o {pct}, koniec {when}!',
      calc: 'Kliknij, aby obliczyć!',
    },
    calc: {
      title: 'Oblicz Prowizję',
      body: '**Chcesz wiedzieć**, ile __kaski__ wpadnie Ci **po wymianie**? Policzymy to za __Ciebie__!',
      cta: '**Wybierz** jedną z opcji **__poniżej__**!',
      placeholder: 'Wybierz, co chcesz obliczyć!',
      get: 'Ile Dostanę?',
      getText: 'Wpisz, ile wysyłasz',
      give: 'Ile Muszę Wysłać?',
      giveText: 'Wpisz, ile chcesz dostać',
      result: 'Twoje Obliczenie',
      make: 'Kliknij, aby wymienić!',
    },
    tickets: {
      title: 'Tickety',
      body: '**Masz PSC**, a potrzebujesz __BLIKA__? A może **coś nie gra** i szukasz __pomocy__?',
      cta: '**Wybierz** kategorię **__poniżej__**, a my **zajmiemy się __resztą__**!',
      placeholder: 'Wybierz interesującą Cię kategorię!',
    },
    exchange: {
      title: 'Wymiana',
      done: 'Wymiana Zrealizowana', // przycisk i tytuł po wypłacie
      amount: 'Jaka Kwota?',
      from: 'Z Jakiej Waluty?',
      to: 'Na Jaką Walutę?',
      code: 'Kod Zniżkowy (Opcjonalnie)',
      // karta z danymi exchangera na tickecie
      data: 'Dane Do Wpłaty',
      seller: 'Dane **exchangera**: {seller}',
      copy: 'Kopiuj',
      ping: 'Ping',
    },
    middleman: {
      title: 'Middleman',
      body: '**Robisz deal** z kimś, kogo __nie znasz__? Nasz **middleman** przypilnuje __kaski__ obu stron!',
      cta: '**Kliknij** przycisk **__poniżej__** i wybierz __drugą osobę__!',
      button: 'Kliknij, aby wezwać middlemana!',
      terms: 'Warunki Transakcji',
      ask: '**Zgadza się** wszystko z tym, na co się __umówiliście__?',
      askCta: '**Potwierdza** druga strona - przyciskiem **__poniżej__**!',
      confirm: 'Kliknij, aby potwierdzić warunki!',
      confirmed: 'Warunki potwierdzone!',
      onlyOther: '**Warunki** potwierdza tylko __druga strona__.',
    },
    lc: { title: 'Legit Check' },
    reviews: {
      title: 'Wystaw Opinię',
      body: '**Wymiana** poszła __gładko__? **Powiedz** innym, jak **__Ci się u nas__** podobało!',
      cta: '**Kliknij** przycisk **__poniżej__** i oceń swojego __exchangera__!',
      button: 'Kliknij, aby wystawić opinię!',
      none: '**Opinię** wystawisz po swojej __pierwszej wymianie__!',
      pick: '**Wybierz** exchangera, który robił Twoją __wymianę__!',
      placeholder: 'Wybierz exchangera z listy!',
    },
    client: {
      title: 'Panel Klienta',
      body: '**Ile kaski** już przez nas __przepłynęło__? A może **ciekawi Cię**, kto jest w __topce__ **klientów**?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
    drop: {
      title: 'Zniżki',
      body: '**Złapiesz** dziś __grubą rybę__? Raz na **`{h}h`** możesz **wyłowić** niższą __prowizję__!',
      cta: '**Kliknij** przycisk **__poniżej__** i zarzuć __wędkę__!',
      button: 'Kliknij, aby wylosować zniżkę!',
      count: 'Zniżki losowało już: {n}!',
    },
    proposals: {
      title: 'Propozycje',
      body: '**Masz pomysł**, co u nas __dodać__ albo **zmienić**? Może **brakuje Ci** jakiejś __waluty__?',
      cta: '**Kliknij** przycisk **__poniżej__** i daj innym **__zagłosować__**!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    pings: {
      title: 'Wybierz Pingi',
      body: '**Nie chcesz** przegapić __konkursu__ albo niższych **prowizji**? Zgarnij swoje __pingi__ **poniżej**!',
      placeholder: 'Wybierz pingi, które Cię interesują!',
    },
    kadra: {
      title: 'Nasza Kadra',
      body: '**Ciekawi Cię**, kto stoi za __naszymi wymianami__? Zobacz **obroty** każdego __exchangera__!',
      cta: '**Kliknij** przycisk **__poniżej__** i wybierz osobę z __listy__!',
      button: 'Kliknij, aby zobaczyć wszystkich exchangerów!',
      pick: '**Wybierz** exchangera z listy **__poniżej__**!',
      placeholder: 'Wybierz exchangera z listy!',
      empty: '**Kadra** dopiero się __zbiera__!',
    },
    legit: {
      title: 'Czy Jesteśmy Legit?',
      footer: 'Zaznacz Reakcję',
      yes: '**Uważasz**, że **jesteśmy __LEGIT__**? Zostaw reakcję {yes} __pod__ **tą wiadomością**!',
      no: '**Twierdzisz**, że __nie__ **jesteśmy __LEGIT__**? Zareaguj {no} __pod__ **tą wiadomością**!',
      rule: '**Reakcja** {no} __bez dowodu__ przez `{min} min` = **przerwa na {days}**!',
      ruleSoft: '**Reakcja** {no} __bez dowodu__ po `{min} min` **sama zniknie**!', // gdy breakDays = 0
      // wiadomość dla osoby, która zaznaczyła ✖
      ask: '**Co** poszło __nie tak__? **Dodaj** dowód, a administracja to **sprawdzi**!',
      askCta: '**Czas** mija {when} - bez dowodu leci __przerwa__!',
      askCtaSoft: '**Czas** mija {when} - potem reakcja __zniknie__!',
      button: 'Dodaj Dowód',
    },
    dailyStats: { title: 'Dzienne LC', thanks: '**Dzięki**, że __wymieniacie__ **z nami**!' },
    blacklist: { title: 'Blacklista' },
    scam: { title: 'Oszust' },
    boosts: {
      title: 'Nowy Boost',
      body: '**Dzięki** {user} za __boosta__! Serwer ma już **{n}**!',
    },
    rynek: {
      title: 'Czat To Nie Rynek',
      body: '**Nie wymieniaj** się na __czacie__ ani na **PV** - tam nikt Ci __nie pomoże__!',
      cta: '**Kaskę** wymienisz bezpiecznie na {channel}!',
    },
    automod: {
      links: '{user}, **linków** tu __nie wrzucamy__!',
      everyone: '{user}, **nie pingujemy** tu __wszystkich__!',
    },
    seller: {
      title: 'Panel Exchangera',
      body: '**Ciekawi Cię**, ile już __zarobione__? A może **trzeba zmienić** __dane__ do wpłat?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
    recruit: {
      title: 'Rekrutacja',
      body: '**Masz legitki** i __budżet__ na wymiany? **Dołącz** do naszych __exchangerów__!',
      cta: '**Kliknij** przycisk **__poniżej__** i złóż __podanie__!',
      button: 'Kliknij, aby złożyć podanie!',
      pick: '**Na jakie** stanowisko składasz __podanie__?',
      placeholder: 'Wybierz stanowisko z listy!',
      open: 'Szukamy',
      closed: 'Mamy Komplet',
      none: '**Na razie** nikogo __nie szukamy__ - zaglądaj tu **częściej**!',
      // odpowiedzi dla osoby, która składa podanie
      off: '**Na to stanowisko** już nikogo __nie szukamy__.',
      has: '**Masz już** podanie {channel} - __tam__ na Ciebie czekamy!',
      rank: '**Masz już** u nas rangę {rank}.',
      wait: '**Następne** podanie możesz wysłać {when}.',
      young: '**Twoje konto** Discord jest za świeże - potrzebujesz {days}.',
      minAge: '**Na to stanowisko** przyjmujemy od {age}.',
      minLc: '**Na to stanowisko** potrzebujesz min. {lc}.',
      badAge: '**Wiek** wpisz jako liczbę, np. __17__.',
      badLc: '**Ilość legitek** wpisz jako liczbę, np. __50__.',
      badFile: '**Screeny** dodaj jako __zdjęcia__.',
      // decyzja
      accepted: '**Gratulacje!** Od teraz jesteś w __naszej ekipie__ jako **{name}**!',
      sellerCta: '**Dodaj** swoje dane do wpłat na {channel}, a klienci będą mieli __gdzie wysłać__!',
      rejected: '**Dzięki** za podanie, ale tym razem __się nie udało__.',
    },
    settlements: {
      title: 'Rozliczenia',
      pay: 'Zapłać LTC',
      txid: 'Podaj TXID',
      empty: '**Nie ma** jeszcze żadnych __exchangerów__.',
    },
    settlePanel: {
      title: 'Panel Rozliczeń',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
    owner: {
      title: 'Panel Ownera',
      body: '**Chcesz zmienić** __prowizje__ albo wyłączyć **walutę**? A może **dodać** kogoś do **__naszej ekipy__**?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
  },
};
