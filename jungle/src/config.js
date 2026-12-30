// 🐒 Jungle Exchange︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (prowizje, wymiany, tickety, LC, opinie, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🌿 zielone emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🐒', strzalki: '»', strzalka: '➡️', powrot: '↩️', dalej: '▶️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '💚', kciuk: '👍', kciuk_dol: '👎', partner: '🤝', kadra: '💼', gwiazda: '⭐', wspolpraca: '🤝', boost: '💎',
  wymiana: '💱', pieniadze: '💵', portfel: '👛', procent: '💯', kalkulator: '🧮', wplata: '📥', wyplata: '📤', zwrot: '↩️', karta: '💳',
  blik: '📱', kodblik: '🔢', wplatomat: '🏧', psc: '🎟️', pscbez: '🎟️', mypsc: '🎟️', ltc: '🪙', krypto: '🪙', paypal: '🅿️', revolut: '💳', skrill: '👛', zen: '💳', vinted: '👕', bank: '🏦',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', wyjscie: '🚪', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  megafon: '📢', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', prezent: '🎁', konfetti: '🎉', ogien: '🔥', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'JungleExchange',
  dbName: 'jungleexchange', // nazwa bazy – link w MONGODB_URI może być ten sam co w innym bocie, dane i tak trafią tutaj
  slogan: 'Szybkie I Bezpieczne Wymiany',
  brandText: 'Jungle Exchange', // marka w tekście i stopce („© 2026 Jungle Exchange™”)
  brandMark: '™', // znak za nazwą w nagłówku i stopce ('' = bez)
  brandEmoji: '🐒', // emotka marki: nagłówki, kategorie, nazwa serwera, status
  serverName: '🐒ヽJunglε Exchɑngε™ヽSzybkie Wymiany', // nazwa serwera, dokładnie taka. Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  headerCaps: true, // nagłówek kapitalikami: „🐒︲ᴊᴜɴɢʟᴇ ᴇxᴄʜᴀɴɢᴇ™ × ᴘʀᴏᴡɪᴢᴊᴇ” (false = zwykłe litery)
  headerWidth: { big: 54, small: 64 }, // ile znaków mieści nagłówek na komputerze – z tego bot liczy, ile spacji dać, żeby stał na środku (0 = od lewej)
  letters: 'nazwy', // ozdobne litery ɑ ε ι: 'nazwy' = tytuły działów i nazwy danych („Prowιzjɑ:”), a zdania zwykłe • 'zawsze' = każde a, e, i • false = zwykłe wszędzie. Przyciski, menu, linki i kody zawsze zwykłe
  menuEmoji: '🍌', // emotka przy „Wybierz…” w menu
  color: 0x6fbf2a, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: 'ヽ', // „🐒ヽstwórz·tιckεtɑ”
  channelJoin: '·', // zamiast spacji w nazwach kanałów
  categoryStyle: '{emoji}ヽJunglε Exchɑngε™ • {name}', // nazwa kategorii
  roleStyle: 'ヽJunglεExchɑngε™ • {name}', // nazwa rangi; na końcu ikonka z ikony-rang/ (serwer od 2. poziomu boostów), a niżej zwykłe emoji
  roleIcons: true, // false = bot nie rusza ikonek rang i zawsze daje emoji
  counterStyle: '➔{n}', // licznik w nazwie kanału: „🐯ヽlεgιt·chεckι➔165”
  ticketSep: 'ヽ', // kanały ticketów „💱ヽwymiana-nick”
  ticketType: true, // false = w nazwie jest sam nick („💱ヽnick”)
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, w której liczą się kwoty
  botNick: 'Junglε Exchɑngε™ヽBot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  autoAvatar: true, // bot sam ustawia sobie avatar z assets/avatar.gif (animowany) albo avatar.png (false = zostaje ten z Developer Portal)

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',
  // 🔒 GUILD_ID w .env = jedyny serwer tego bota. Ktoś doda go gdzie indziej? Bot od razu stamtąd wychodzi i daje znać na #logi·serwera.

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'je_', // nazwy emotek aplikacji: je_ticket_3f9a… (podmieniasz plik w emotki/ → bot sam wgra nową)
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1500×450) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('nowe-osoby'), rules: baner('regulamin'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), giveaway: baner('konkursy'), promos: baner('promocje'), boosts: baner('boosty'), pings: baner('wybierz-pingi'), kadra: baner('nasza-kadra'), recruit: baner('rekrutacja'), partners: baner('partnerstwa'), backup: baner('serwer-zapasowy'),
    report: baner('zglos-oszusta'), scam: baner('oszusci'), blacklist: baner('blacklista'),
    tickets: baner('stworz-ticketa'), fees: baner('prowizje'), calc: baner('oblicz-prowizje'), middleman: baner('middleman'),
    // każdy rodzaj ticketa ma swój baner (tk_ + id z tickets.types)
    tk_wymiana: baner('ticket-wymiana'), tk_pomoc: baner('ticket-pomoc'), tk_wspolpraca: baner('partnerstwa'), tk_nagroda: baner('ticket-nagroda'), tk_oszust: baner('zglos-oszusta'), tk_middleman: baner('middleman'), tk_odwolanie: baner('ticket-odwolanie'), tk_rekrutacja: baner('rekrutacja'), transcript: baner('transkrypt'),
    lc: baner('legit-check'), reviews: baner('opinie'), legit: baner('zaznacz-reakcje'), dailyLc: baner('dzienne-lc'),
    client: baner('panel-klienta'), drop: baner('wylosuj-znizke'), proposals: baner('propozycje'),
    seller: baner('panel-exchangera'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🐒 {name} × {slogan}', '🍌 Wymieniono: {exchanged}', '🐯 Legit checki: {lc}', '🌴 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // Ikonka rangi = plik ikony-rang/<key>.png (podmień i zrób /setup), emoji = zapas dla serwera bez 2. poziomu boostów.
  // team = zespół (widzi komendy ekipy) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = sama nazwa, bez marki i emoji
  // booster = ranga, którą Discord sam daje za boosta (bot zmienia jej tylko nazwę i ikonkę) • old = poprzednie nazwy, po których bot ją pozna
  roles: [
    { key: 'owner', emoji: '👑', name: 'Właściciel', color: 0xf6c945, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '🦁', name: 'Współwłaściciel', color: 0xe8a33d, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '🐯', name: 'Administrator', color: 0xff7f3f, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '🐺', name: 'Moderator', color: 0x4fb3a5, hoist: true, team: true, mod: true },
    { key: 'support', emoji: '🦜', name: 'Support', color: 0x35c46a, hoist: true, team: true },
    { key: 'helper', emoji: '🐢', name: 'Pomocnik', color: 0x8fd694, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0xc5e8b7, hoist: true, team: true },
    { key: 'middleman', emoji: '🤝', name: 'Middleman', color: 0x3fa9f5, hoist: true, team: true },
    { key: 'seller', emoji: '🍌', name: 'Exchanger', color: 0x9be15d, hoist: true, team: true },
    // rangi klientów za wymienioną kwotę (config.clientRanks) – bot daje je sam po wymianie
    { key: 'legend', emoji: '🦍', name: 'Król Dżungli', color: 0xb7793b, hoist: true },
    { key: 'vip', emoji: '🐆', name: 'VIP', color: 0xffd166, hoist: true },
    { key: 'booster', emoji: '💎', name: 'Booster', booster: true },
    { key: 'regular', emoji: '🦓', name: 'Stały Klient', color: 0x7fb069, hoist: true },
    { key: 'client', emoji: '🐾', name: 'Klient', color: 0xb5d99c, hoist: true },
    { key: 'member', emoji: '🌿', name: 'Zweryfikowany', old: ['Użytkownik'], color: 0x93a58c },
    // pingi – każdy wybiera sam na #wybierz·pingi
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'pingPromo', name: 'ping.promocje', color: 0, raw: true },
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x6b7280 },
    { key: 'scammer', emoji: '🐍', name: 'Oszust', color: 0xc0392b },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      seller / sellerWrite = exchangerzy czytają / piszą • team / teamWrite = cała ekipa czyta / pisze
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele • voice, teamVoice = głosowe dla wszystkich i dla ekipy
  // counter = żywa liczba w nazwie: „🐯ヽlεgιt·chεckι➔165”, a przy typie stat w miejscu {n}; emotka kategorii: emoji (brak = 🐒)
  // Emotka każdego kanału jest inna i pasuje do dżungli.
  categories: [
    { key: 'catStats', emoji: '🌴', name: 'Statystyki', type: 'stat', channels: [
      { key: 'statMembers', emoji: '🐵', name: 'Osoby: {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statClients', emoji: '🐾', name: 'Klienci: {n}', type: 'stat', voice: true, counter: 'clients' },
      { key: 'statExchanged', emoji: '🍌', name: 'Wymieniono: {n}', type: 'stat', voice: true, counter: 'exchanged' },
    ] },
    { key: 'catStart', emoji: '🌿', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '🌿', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '🦜', name: 'nowe osoby', type: 'start' },
      { key: 'rules', emoji: '🪵', name: 'regulamin', type: 'start' },
      { key: 'invites', emoji: '🐝', name: 'zaproszenia', type: 'public' },
    ] },
    { key: 'catInfo', emoji: '🥁', name: 'Ważne', type: 'public', channels: [
      { key: 'news', emoji: '🥁', name: 'ogłoszenia', type: 'public' },
      { key: 'giveaways', emoji: '🍍', name: 'konkursy', type: 'public' },
      { key: 'promos', emoji: '🌋', name: 'promocje', type: 'public' },
      { key: 'kadra', emoji: '🦍', name: 'nasza kadra', type: 'public' },
      { key: 'pings', emoji: '🦗', name: 'wybierz pingi', type: 'public' },
      { key: 'boosts', emoji: '🦚', name: 'boosty', type: 'public' },
      { key: 'partners', emoji: '🦥', name: 'partnerstwa', type: 'public' },
      { key: 'backup', emoji: '🛶', name: 'serwer zapasowy', type: 'public' },
    ] },
    { key: 'catExchange', emoji: '🐒', name: 'Wymiana', type: 'public', channels: [
      { key: 'tickets', emoji: '🐒', name: 'stwórz ticketa', type: 'public' },
      { key: 'fees', emoji: '🍃', name: 'lista prowizji', type: 'public' },
      { key: 'calc', emoji: '🥥', name: 'oblicz prowizję', type: 'public' },
      { key: 'middleman', emoji: '🦁', name: 'utwórz middlemana', type: 'public' },
      { key: 'recruit', emoji: '🦓', name: 'rekrutacja', type: 'public' },
    ] },
    { key: 'catSafe', emoji: '🐍', name: 'Bezpieczeństwo', type: 'public', channels: [
      { key: 'report', emoji: '🐍', name: 'zgłoś oszusta', type: 'public' },
      { key: 'scam', emoji: '🦂', name: 'oszuści', type: 'list' },
      { key: 'blacklist', emoji: '🐊', name: 'blacklista', type: 'list' },
    ] },
    { key: 'catTrust', emoji: '🐯', name: 'Legitki', type: 'public', channels: [
      { key: 'lc', emoji: '🐯', name: 'legit checki', type: 'write', counter: 'lc' },
      { key: 'reviews', emoji: '🌺', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'legit', emoji: '🐸', name: 'zaznacz reakcje', type: 'public', counter: 'legit' },
      { key: 'dailyLc', emoji: '🌞', name: 'dzienne lc', type: 'public', counter: 'today' },
    ] },
    { key: 'catClient', emoji: '🐘', name: 'Strefa Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🐘', name: 'panel klienta', type: 'public' },
      { key: 'drop', emoji: '🥭', name: 'wylosuj zniżkę', type: 'public' },
      { key: 'inviteTop', emoji: '🦒', name: 'topka zaproszeń', type: 'public' },
      { key: 'proposals', emoji: '🦋', name: 'propozycje', type: 'public' },
    ] },
    { key: 'catChat', emoji: '🌳', name: 'Czat', type: 'write', channels: [
      { key: 'chat', emoji: '🦧', name: 'czat', type: 'write' },
      { key: 'media', emoji: '🦩', name: 'wasze zdjęcia', type: 'write' },
      { key: 'voice1', emoji: '🌳', name: 'Domek Na Drzewie', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🏕️', name: 'Obozowisko', type: 'voice', voice: true },
      { key: 'voice3', emoji: '💧', name: 'Wodospad', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', emoji: '🐆', name: 'Exchangerzy', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '🐆', name: 'panel exchangera', type: 'seller' },
      { key: 'settlements', emoji: '🥜', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '🐗', name: 'czat exchangerów', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', emoji: '🐺', name: 'Ekipa', type: 'team', channels: [
      { key: 'teamNews', emoji: '📯', name: 'ogłoszenia ekipy', type: 'team' },
      { key: 'changes', emoji: '🦎', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🦅', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '🐺', name: 'czat ekipy', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🦉', name: 'Narada Ekipy', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', emoji: '👑', name: 'Zarząd', type: 'admin', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'settlePanel', emoji: '🧮', name: 'panel rozliczeń', type: 'admin' },
    ] },
    { key: 'catLogs', emoji: '🗂️', name: 'Logi', type: 'admin', channels: [
      { key: 'trExchange', emoji: '💱', name: 'transkrypty wymian', type: 'admin' },
      { key: 'transcripts', emoji: '📄', name: 'transkrypty pomocy', type: 'admin' },
      { key: 'proofs', emoji: '📎', name: 'dowody', type: 'admin' },
      { key: 'logTickets', emoji: '📨', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '🏅', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💵', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi ekipy', type: 'admin' },
      { key: 'logGuard', emoji: '🚨', name: 'logi ochrony', type: 'admin' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '📝', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🧰', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  ticketsAfter: 'catChat', // kategorie ticketów stoją zaraz pod tą kategorią, a niżej już tylko kanały ekipy
  // kategorie na tickety (każda ma swoje typy) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkExchange', emoji: '💱', name: 'Wymiany', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkMiddleman', emoji: '🤝', name: 'Middleman', roles: ['admin', 'middleman'] },
    { key: 'tkHelp', emoji: '❓', name: 'Pomoc', roles: ['admin', 'mod', 'support', 'helper', 'trial'] },
    { key: 'tkReport', emoji: '🐍', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkRecruit', emoji: '🦓', name: 'Rekrutacja', roles: ['admin'] }, // podania czyta tylko administracja
    { key: 'tkClaimed', emoji: '🔒', name: 'Przejęte', roles: ['admin'] }, // przejęte przez resztę ekipy (exchangerzy mają swoje kategorie – tickets.ownCategory)
  ],
  // „Usuń Stare Kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'giveaways', 'promos', 'boosts', 'settlements', 'proposals', 'partners', 'dailyLc', 'trExchange', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', kadra: 'kadra', pings: 'pings', partners: 'partners', backup: 'backup', tickets: 'tickets', fees: 'fees', calc: 'calc', middleman: 'middleman', recruit: 'recruit',
    report: 'report', scam: 'scam', blacklist: 'blacklist', lcInfo: 'lc', reviews: 'reviews', legit: 'legit', dailyLc: 'dailyLc',
    client: 'clientPanel', drop: 'drop', inviteTop: 'inviteTop', proposals: 'proposals', seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── WALUTY I PROWIZJE ─────────────
  // To wartości startowe – na Discordzie zmieniasz je w Panelu Ownera („Zmień Prowizje”, „Włącz Albo Wyłącz Walutę”).
  // alias = inne nazwy, które bot rozumie w legit checkach • off: true = na start wyłączona • tylkoZ: true = tę walutę można tylko wysłać, a nie dostać
  // how = co ma zrobić klient (wtedy bot nie potrzebuje danych exchangera)
  waluty: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', alias: ['blik na telefon', 'blik na numer'] },
    { id: 'kodblik', name: 'KOD BLIK', emoji: 'kodblik', alias: ['kod_blik', 'blik kod', 'kodblik'], how: 'Wyślij kod BLIK na tym tickecie i od razu potwierdź go w aplikacji banku.' },
    { id: 'krypto', name: 'CRYPTO', emoji: 'krypto', alias: ['krypto', 'btc', 'bitcoin', 'eth', 'ethereum', 'usdt', 'sol', 'solana'] },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', alias: ['litecoin'] },
    { id: 'mypsc', name: 'MYPSC', emoji: 'mypsc', alias: ['my psc', 'my_psc', 'mypsc link'] },
    { id: 'psc', name: 'PSC Z PARAGONEM', emoji: 'psc', alias: ['psc', 'psc paragon', 'psc_paragon', 'paysafecard'], tylkoZ: true, how: 'Wyślij na tym tickecie kod PSC i zdjęcie paragonu.' },
    { id: 'pscbez', name: 'PSC BEZ PARAGONU', emoji: 'pscbez', alias: ['psc bez', 'psc kod'], tylkoZ: true, how: 'Wyślij na tym tickecie sam kod PSC.' },
    { id: 'paypal', name: 'PAYPAL', emoji: 'paypal', alias: ['pp', 'pay pal'] },
    { id: 'revolut', name: 'REVOLUT', emoji: 'revolut', alias: ['rev'] },
    { id: 'skrill', name: 'SKRILL', emoji: 'skrill' },
    { id: 'zen', name: 'ZEN', emoji: 'zen' },
    { id: 'vinted', name: 'VINTED', emoji: 'vinted', tylkoZ: true, how: 'Poczekaj na link do ogłoszenia - tam zapłacisz z portfela Vinted.' },
    { id: 'wplatomat', name: 'WPŁATOMAT', emoji: 'wplatomat', tylkoZ: true, how: 'Napisz, gdy będziesz przy wpłatomacie - dostaniesz kod do wpłaty.' },
    { id: 'przelew', name: 'PRZELEW', emoji: 'bank', alias: ['przelew bankowy', 'bank'], off: true },
  ],
  // z waluty → na walutę: prowizja w % ('*' = każda, której nie ma na liście • null = takiej wymiany nie robimy • 0 = wymiana 1:1)
  prowizje: {
    blik: { '*': 5, kodblik: 3, ltc: 7, krypto: 8, mypsc: 6, przelew: 3 },
    kodblik: { '*': 6, blik: 4, ltc: 8, krypto: 9, mypsc: 7 },
    krypto: { '*': 4, blik: 2, kodblik: 3, ltc: 2, mypsc: 5 },
    ltc: { '*': 4, blik: 1, kodblik: 2, krypto: 2, mypsc: 5 },
    mypsc: { '*': 13, ltc: 15, krypto: 16 },
    psc: { '*': 15, ltc: 17, krypto: 18, mypsc: 12 },
    pscbez: { '*': 20, ltc: 22, krypto: 23, mypsc: 17 },
    paypal: { '*': 7, blik: 6, ltc: 9, krypto: 10 },
    revolut: { '*': 5, blik: 4, ltc: 7, krypto: 8 },
    skrill: { '*': 5, ltc: 7, krypto: 8 },
    zen: { '*': 5, ltc: 7, krypto: 8 },
    vinted: { '*': 12, ltc: 14, krypto: 15 },
    wplatomat: { '*': 5, blik: 3, ltc: 7, krypto: 8 },
    przelew: { '*': 5, blik: 3, ltc: 7, krypto: 8 },
  },
  wymiana: {
    minProwizja: 4, // najmniejsza prowizja w PLN (nie dotyczy wymian 1:1). Zmienisz ją też w Panelu Ownera
    min: 10, // najmniejsza i największa kwota jednej wymiany w PLN
    max: 10000,
  },
  // Kalkulator prowizji liczy w PLN, a kwotę można też podać w tych walutach (kursy średnie NBP, odświeżane co kilka godzin)
  kalkulator: { waluty: [{ id: 'EUR', name: 'Euro (EUR)' }, { id: 'USD', name: 'Dolar (USD)' }, { id: 'GBP', name: 'Funt (GBP)' }], cacheH: 6 },
  // ───────────── MIDDLEMAN ─────────────
  middleman: { pct: 5, minProwizja: 5, max: 10000 }, // prowizja middlemana: % od kwoty, ale nie mniej niż minProwizja (dolicza się do wpłaty)

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    ownCategory: true, // ticket przejęty przez exchangera idzie do jego kategorii („🍌ヽJunglε Exchɑngε™ • Malina”) – bot tworzy ją sam
    claimedCategory: 'tkClaimed', // a przejęty przez resztę ekipy – tutaj ('' = zostaje, gdzie był); po „Odprzejmij” każdy wraca do swojej
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – nie działa, gdy klient kliknął „Ping” pod danymi do wpłaty
    pingCooldownMin: 5, // jak często klient może kliknąć „Ping” pod danymi do wpłaty
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Wymiana Zrealizowana” screen wypłaty jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Zweryfikowany nigdy. Dopisz 'seller', jeśli exchangerzy też mają zamykać.
    closeBy: ['mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („💱ヽwymiana-nick”) • own: true = formularz jest w osobnym module • hidden: true = nie ma jej w menu na #stwórz·ticketa (ma swój przycisk)
    // sellers: false = exchangerzy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj Exchangerów”
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select | file (screeny – trafiają na ticket i na #dowody) • money: true = kwota („50” → „50.00 PLN”)
    types: [
      { id: 'wymiana', label: 'Wymiana', menu: 'Chcę Coś Wymienić', text: 'BLIK, crypto, PayPal, PSC i inne', short: 'wymiana', emoji: 'wymiana', chEmoji: '💱', category: 'tkExchange', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', menu: 'Potrzebuję Pomocy', text: 'Odpowiemy na każde pytanie', short: 'pomoc', emoji: 'support', chEmoji: '❓', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        questions: [{ id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie wiem, jak wysłać LTC', max: 900 }] },
      { id: 'nagroda', label: 'Odbiór Nagrody', menu: 'Odbieram Nagrodę', text: 'Z konkursu albo za zaproszenia', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkHelp', notify: ['support'],
        questions: [
          { id: 'co', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. 20 PLN na BLIK', max: 120 },
          { id: 'skad', label: 'Skąd Jest?', placeholder: 'np. konkurs albo nagroda za zaproszenia', max: 100 },
        ] },
      { id: 'wspolpraca', label: 'Współpraca', menu: 'Współpraca', text: 'Reklama, partnerstwo, wspólny konkurs', short: 'wspolpraca', emoji: 'wspolpraca', chEmoji: '🤝', category: 'tkHelp', notify: ['admin'], sellers: false,
        questions: [
          { id: 'co', label: 'Co Proponujesz?', short: 'Propozycja', style: 'paragraph', placeholder: 'np. reklama za reklamę albo wspólny konkurs', max: 900 },
          { id: 'gdzie', label: 'Gdzie Działasz?', placeholder: 'np. link do serwera albo kanału', max: 200 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', menu: 'Zgłaszam Oszusta', text: 'Opisz, co się stało, i dodaj dowody', short: 'oszust', emoji: 'oszust', chEmoji: '🐍', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', label: 'Kto Oszukał? (Nick Albo ID)', short: 'Oszust', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'kwota', label: 'Na Jaką Kwotę? (Opcjonalnie)', short: 'Strata', money: true, placeholder: 'np. 50 PLN', required: false, max: 60 },
          { id: 'opis', label: 'Co Się Stało?', short: 'Opis', style: 'paragraph', placeholder: 'np. wziął wpłatę i zniknął', max: 900 },
          { id: 'dowody', label: 'Screeny Albo Nagranie', type: 'file', required: false, maxValues: 5 },
        ] },
      { id: 'middleman', label: 'Middleman', short: 'middleman', emoji: 'partner', chEmoji: '🤝', category: 'tkMiddleman', notify: ['middleman'], own: true, hidden: true },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '⛔', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', label: 'Dlaczego Mamy Zdjąć Wpis?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '🦓', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true },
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
  // ───────────── ZAZNACZ REAKCJE (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 7, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: { everyMin: 5 }, // co ile minut odświeżają się #dzienne·lc i liczniki na górze serwera (o północy wpada nowa karta, a stara zostaje)

  // ───────────── AUTO PING (zaraz po „Wymiana Zrealizowana”) ─────────────
  // Klient dostaje ping na kilku kanałach naraz, a po chwili pingi znikają – od razu widzi, gdzie zostawić legit checka, opinię i reakcję.
  // on i channels to ustawienia na start – na Discordzie zmienia je Panel Ownera → Auto Ping
  autoPing: {
    on: true,
    seconds: 1, // po tylu sekundach ping znika
    channels: ['lc', 'reviews', 'legit'],
    pick: { // kanały do wyboru w Panelu Ownera i ich ikonki (max 25)
      lc: 'legit', reviews: 'gwiazda', legit: 'kciuk', clientPanel: 'portfel', drop: 'procent', proposals: 'zarowka', pings: 'dzwonek', promos: 'ogien', fees: 'wymiana', calc: 'kalkulator', middleman: 'partner',
      giveaways: 'prezent', news: 'megafon', inviteTop: 'topka', recruit: 'kadra', chat: 'czat',
    },
  },

  // ───────────── OPINIE ─────────────
  reviews: {
    cooldownH: 12, // przerwa między opiniami jednej osoby
    reactions: ['logo', 'serce', 'ogien'], // reakcje bota pod każdą opinią (klucze emotek z góry pliku)
    // zniżka za opinię (jedna na wymianę), na start wyłączona – włącza ją Panel Ownera → Zniżka Za Opinię
    reward: { pct: 0, days: 7 }, // pct = o ile % niższa prowizja (0 = bez nagrody), days = tyle dni ważny jest kod
  },

  // ───────────── NASZA KADRA ─────────────
  kadra: {
    lastLc: 5, // ile ostatnich legitek pokazuje karta
    lastReviews: 3, // ile ostatnich opinii widać pod „Opinie Klientów”
    // co wymienia exchanger – wybiera sam w Panelu Exchangera → „Co Wymieniam”
    skills: [
      { id: 'blik', label: 'BLIK', emoji: 'blik' },
      { id: 'krypto', label: 'Crypto', emoji: 'krypto' },
      { id: 'psc', label: 'PSC', emoji: 'psc' },
      { id: 'mypsc', label: 'MyPSC', emoji: 'mypsc' },
      { id: 'paypal', label: 'PayPal', emoji: 'paypal' },
      { id: 'revolut', label: 'Revolut', emoji: 'revolut' },
      { id: 'skrill', label: 'Skrill', emoji: 'skrill' },
      { id: 'zen', label: 'ZEN', emoji: 'zen' },
      { id: 'vinted', label: 'Vinted', emoji: 'vinted' },
      { id: 'wplatomat', label: 'Wpłatomat', emoji: 'wplatomat' },
    ],
  },

  // ───────────── PROMOCJE (% = o tyle niższa prowizja, na wszystko albo na jedną walutę) ─────────────
  promos: { maxPct: 100, minMinutes: 10, maxDays: 30 },

  // ───────────── RAPORT DNIA ─────────────
  // zaraz po północy: obrót, prowizje, wymiany, legitki i nowe osoby z wczoraj → #logi·finansów i PV do właściciela serwera (pv: false = bez PV)
  raport: { on: true, pv: true },

  // ───────────── WYLOSUJ ZNIŻKĘ ─────────────
  // chance = szansa w % (razem 100) • pct = o ile % niższa prowizja z wylosowanego kodu (0 = pudło)
  drop: {
    codePrefix: 'JUNGLE-', // początek wylosowanych kodów („JUNGLE-7KQ2XM”)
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

  // ───────────── CZAT ─────────────
  rynek: { everyMin: 30 }, // co ile minut bot przypomina „Czat to nie rynek” (tylko gdy ktoś w tym czasie pisał; poprzednia wiadomość znika). 0 = wyłączone

  // ───────────── OCHRONA SERWERA ─────────────
  // co jest włączone na start – na Discordzie zmienia to Panel Ownera → Ochrona Serwera
  ochrona: {
    links: true, // Anty Link: strony spoza „allow” znikają
    ads: true, // Anty Reklama: zaproszenia na inne serwery, zachęty i @everyone
    raid: true, // Anty RAID: fala wejść i spam
    rynek: true, // „Czat to nie rynek”: karta na czacie i znikające oferty kupna / sprzedaży
    scam: true, // Anty Scam: fałszywe Nitro i Steam, groźne pliki, przejęte konta (na każdym kanale, także na ticketach)
    podszywanie: true, // Anty Podszywanie: nick taki sam jak u ekipy
    nuke: true, // Anty Nuke: ktoś masowo usuwa kanały, rangi albo ludzi → kwarantanna
    naprawa: true, // Auto Naprawa: po takim ataku bot sam stawia wszystko z powrotem
    boty: true, // Anty Bot: bota może dodać tylko założyciel i Zaufani
    straz: true, // Straż Serwera: groźne uprawnienia, wysokie rangi, webhooki, nazwa i ikona serwera
    allow: ['tenor.com', 'giphy.com', 'klipy.com', 'discordapp.net', 'cdn.discordapp.com'], // te strony wolno wrzucać (GIF-y i zdjęcia)
  },
  automod: {
    noticeSec: 6, // po ilu s znika upomnienie
    memoryH: 24, // tyle godzin bot pamięta wpadki
    points: { link: 1, handel: 1, everyone: 2, reklama: 2, spam: 2, plik: 2, scam: 5 }, // ile punktów za co
    penalties: [{ at: 3, min: 10 }, { at: 5, min: 60 }, { at: 7, min: 24 * 60 }], // od tylu punktów → przerwa na tyle min
    atOnce: { spam: 10, scam: 24 * 60 }, // za to przerwa jest od razu, co najmniej tyle min
    spam: { messages: 6, seconds: 5, same: 4, sameSeconds: 30, mentions: 5 }, // 6 wiadomości w 5 s, 4 takie same w 30 s albo 5 wzmianek
  },
  raid: {
    joins: 8, // tyle wejść…
    seconds: 20, // …w tyle s włącza Tryb RAID
    minutes: 15, // na tyle min
    youngDays: 7, // konta młodsze niż tyle dni bot wtedy wyrzuca (starsze zostają)
    pauseInvites: true, // zaproszenia na serwer stoją
    pauseDms: true, // osoby z serwera nie napiszą do siebie na PV (poza znajomymi) – reklamy na PV odpadają
  },

  // ───────────── ANTY NUKE I STRAŻ ─────────────
  // Założyciela serwera i Zaufanych (Panel Ownera → Ochrona Serwera → Zaufani) bot nigdy nie zatrzymuje. Reszta, także administracja, ma limity.
  guard: {
    // tyle razy [w minutę, w godzinę] = atak: bot zabiera osobie wszystkie rangi, a obcego bota wyrzuca
    limits: {
      kanalUsun: [3, 10], kanalNowy: [6, 25], kanalNazwa: [6, 25],
      rolaUsun: [2, 6], rolaNowa: [5, 15], rolaNazwa: [6, 20],
      ban: [4, 15], kick: [4, 15], przerwa: [8, 30],
      webhook: [3, 6], emotka: [6, 30], prawa: [3, 5], // prawa = próby zmiany groźnych uprawnień i rang
    },
    roles: ['owner', 'coowner', 'admin'], // tych rang nie da się dać ręcznie na Discordzie (robi to tylko założyciel, Zaufani i sam bot)
    backup: { everyH: 6, keep: 10 }, // co ile godzin kopia serwera i ile ich zostaje w bazie
    copies: { seconds: 60, channels: 3, teamChannels: 4 }, // to samo na tylu kanałach w tyle s = przejęte konto
    impersonate: { min: 5, common: 8, nick: 'Zmień Nick' }, // nicki krótsze niż min liter bot pomija; zwykłe imię krótsze niż common (np. „Kacper”) tylko trafia do logów, a reszta dostaje nick od bota
    files: ['exe', 'scr', 'bat', 'cmd', 'com', 'msi', 'vbs', 'vbe', 'js', 'jse', 'wsf', 'ps1', 'jar', 'lnk', 'pif', 'hta', 'reg', 'cpl', 'iso', 'img', 'dll', 'apk'], // takich plików klient nie wrzuci
    // strony, które zbierają IP (podróbki Discorda, Steama i PayPala bot poznaje sam)
    badSites: ['grabify.link', 'iplogger.org', 'iplogger.com', 'iplogger.ru', 'iplogger.co', 'iplis.ru', '2no.co', 'yip.su', 'blasze.com', 'ps3cfw.com', 'maper.info', 'ezstat.ru', 'lovebird.guru', 'bmwforum.co', 'leancoding.co', 'quickmessage.io', 'spottyfly.com', 'stopify.co', 'youshouldclick.us', 'freegiftcards.co', 'joinmy.site', 'curiouscat.club', 'catsnthings.fun'],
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
    top: 10, // ile osób na #topka·zaproszeń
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
  // role = ranga po przyjęciu • ranks = rangi do wyboru przy przyjmowaniu • slots = ile osób szukasz (0 = bez limitu; po każdej przyjętej robi się o jedno mniej)
  // text = opis w menu • questions = okienko dla kandydata, najwyżej 5 pytań („wiek” i „lc” bot sprawdza sam)
  recruit: {
    cooldownDays: 7, // tyle dni po odrzuceniu można wysłać następne podanie
    closeAfterMin: 10, // po decyzji ticket zamyka się sam po tylu minutach
    // limit na start zależnie od liczby legit checków – bot podpowiada go przy przyjmowaniu, a Ty możesz wpisać inny (limit 0 = bez limitu)
    limits: [{ lc: 0, limit: 50 }, { lc: 50, limit: 150 }, { lc: 100, limit: 400 }, { lc: 250, limit: 1000 }, { lc: 500, limit: 0 }],
    positions: [
      { id: 'exchanger', name: 'Exchanger', role: 'seller', icon: 'wymiana', text: 'Wymieniasz kaskę klientów', open: true, slots: 0, minAge: 16, minLc: 20, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'lc', label: 'Ile Masz Legit Checków?', short: 'Legit Checki', placeholder: 'np. 50', max: 8 },
          { id: 'budzet', label: 'Jaki Masz Budżet Na Wymiany?', short: 'Budżet', placeholder: 'np. 500 PLN na BLIK i 300 PLN w LTC', max: 200 },
          { id: 'screeny', label: 'Screeny Legitek', type: 'file', maxValues: 5 },
          { id: 'doswiadczenie', label: 'Doświadczenie I Dostępność', short: 'Doświadczenie', style: 'paragraph', placeholder: 'np. pół roku wymian, codziennie od 15 do 22', max: 500 },
        ] },
      { id: 'pomocnik', name: 'Pomocnik', role: 'helper', ranks: ['helper', 'trial'], icon: 'support', text: 'Ratujesz ludzi na ticketach', open: true, slots: 0, minAge: 14, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 17', max: 3 },
          { id: 'czas', label: 'Ile Czasu Dziennie Masz Dla Nas?', short: 'Czas Dziennie', type: 'select', options: ['Do 2 h', 'Od 2 h do 4 h', 'Od 4 h do 6 h', 'Ponad 6 h'] },
          { id: 'doswiadczenie', label: 'Twoje Doświadczenie', style: 'paragraph', placeholder: 'np. 3 miesiące na supporcie, serwer na 500 osób', max: 500 },
          { id: 'sytuacja', label: 'Klient Pisze, Że Kaska Nie Doszła. I Co?', short: 'Kaska Nie Doszła', style: 'paragraph', placeholder: 'np. proszę o screen i sprawdzam ticket', max: 500 },
          { id: 'dlaczego', label: 'Dlaczego Właśnie Ty?', style: 'paragraph', placeholder: 'np. szybko odpisuję i znam się na Discordzie', max: 500 },
        ] },
    ],
  },

  // ───────────── EXCHANGERZY ─────────────
  // Limit = największa wymiana, jaką exchanger może wziąć (Panel Ownera → Zmień Limit Exchangera). Bot dopisuje go do nicku: „Malina [LIMIT 100]”.
  sellers: {
    nick: ' [LIMIT {limit}]', // dopisek w nicku ('' = bot nie rusza nicków)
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
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: '**Darmowa** kaska i losowania!' },
    { role: 'pingPromo', label: 'Promocje', emoji: 'procent', text: '**Niższe** prowizje na wymiany!' },
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Nowości** prosto z dżungli!' },
  ],

  // ───────────── KONKURSY ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── BLACKLISTA ─────────────
  blacklist: { onJoin: 'role' }, // osoba z listy na serwerze: role = traci dostęp i dostaje rangę Blacklista • kick • ban • nic

  // ───────────── LOGI SERWERA (false = wyłączone) ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  // Jeden regulamin, każdy dział = jedna strona („1. Zasady Ogólne” → 1.1, 1.2…). Punkt = jedno krótkie zdanie.
  // {maxOpen} = ile ticketów naraz, {breakDays} = przerwa za reakcję bez dowodu, {min} = najmniejsza prowizja
  rules: [
    { title: 'Zasady Ogólne', icon: 'info', lines: ['Szanuj **każdą osobę** na serwerze - bez wyzwisk i kłótni.', 'Nie wysyłaj **spamu**, reklam ani podejrzanych linków.', 'Reklama na PV kończy się **banem**.', 'Podszywanie się pod naszą ekipę to **ban na zawsze**.'] },
    { title: 'Czat I Kanały', icon: 'czat', lines: ['Czat to **nie rynek** - wymieniasz tylko przez ticket.', 'Nie pinguj **wszystkich** ani ekipy bez powodu.', 'Pisz na kanałach **zgodnie z ich tematem**.', 'Sprawy z ekipą załatwiasz **na tickecie**, a nie na czacie.'] },
    { title: 'Tickety', icon: 'ticket', lines: ['Naraz możesz mieć najwyżej `{maxOpen}`.', 'Ticket dla żartu to **przerwa** od serwera.', 'Ticket zamyka **tylko nasza ekipa**.', 'Dane do wpłaty bierzesz **wyłącznie z ticketa**, nigdy z PV.'] },
    { title: 'Wymiany', icon: 'wymiana', lines: ['Prowizję znasz **przed wpłatą**, a najmniejsza to `{min}`.', 'Najpierw wysyłasz Ty, **potem my**.', 'Wyślij **dokładnie** ustaloną kwotę.', 'Zły adres albo numer = **bez zwrotu**.', 'Kaska musi być **Twoja** i legalna.'] },
    { title: 'Po Wymianie', icon: 'zwrot', lines: ['Sprawdź kaskę **od razu** i zostaw legit checka.', 'Nie wypłacimy? Oddajemy **całą wpłatę**.', 'Zakończonej wymiany **nie cofamy**.', 'Cofnięta wpłata to **blacklista** bez dyskusji.'] },
    { title: 'Konkursy I Reakcje', icon: 'prezent', lines: ['Jedna osoba to **jedno konto** w konkursie.', 'Fałszywe zaproszenia **się nie liczą**.', 'Nagrodę odbierasz **na tickecie**.', 'Reakcja „nie legit” bez dowodu to **przerwa** na `{breakDays}`.'] },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body) + 1 szare zdanie na dole (cta).
  texts: {
    errors: {
      generic: 'Ups, **coś** nam się __zaplątało w lianach__! Spróbuj **za chwilę**.',
      noDb: 'Baza **nie odpowiada**. Spróbuj __za minutę__.',
      noAdmin: 'To jest **tylko dla __administracji__**.',
      noOwner: 'To jest **tylko dla __właściciela__**.',
      noStaff: 'To jest **tylko dla __obsługi__**.',
      noMod: 'To jest **tylko dla __moderacji__**.',
      noSeller: 'To jest **tylko dla __exchangerów__**.',
      noTeam: 'To jest **tylko dla __naszej ekipy__**.',
      noClose: 'Ticket zamyka **tylko __nasza ekipa__**.',
      blacklisted: 'Jesteś na naszej **__blackliście__**.',
      self: 'Na **swoim koncie** tego __nie zrobisz__.',
      cooldown: '**Spokojnie!** Możesz znowu {when}.',
      closed: '**Nowe wymiany** są na chwilę __wstrzymane__.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
      old: 'To jest już **nieaktualne**. Zajrzyj na __nowy panel__!',
      noPair: 'Wymiany **{from}** na **{to}** na razie __nie robimy__.',
      samePair: '**Wybierz** dwie __różne__ waluty!',
      offCurrency: '**{name}** jest na chwilę __wyłączone__.',
      noRate: '**Kurs** {code} na razie __nie odpowiada__. Wpisz kwotę w **PLN**!',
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
      body: '**Stoisz** na skraju __dżungli__ i chcesz wejść **do środka**? Dzieli Cię od niej tylko **__jeden klik__**!',
      cta: '**Kliknij** przycisk __**poniżej**__, aby się __zweryfikować__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      body: '**Nawet** w __dżungli__ są jakieś zasady. Będąc na serwerze, **akceptujesz** nasz __regulamin__!',
      help: '**Coś** jest niejasne albo masz __problem__? Otwórz ticket!',
      read: 'Przeczytaj Regulamin',
      report: 'Zgłoś Problem', // otwiera ticket „Pomoc”
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #nowe·osoby i #zaproszenia
      check: 'Zerknij na __nasz__ regulamin',
      open: 'Otwórz',
      note: 'Przeczytaj go **przed** pierwszą __wymianą__.',
    },
    welcome: {
      title: 'Nowa Osoba',
      body: '**Hej {user}**! Witamy Cię w __naszej dżungli__!',
      body2: '**Ile** wyjdzie za Twoją __wymianę__? Policz to na {channel}!',
      remind: '**Pamiętaj**, że za łamanie __regulaminu__ leci **ban**.',
      count: 'Jesteś naszą {n} osobą!', // wyłączony przycisk pod powitaniem
    },
    invites: {
      title: 'Zaproszenie',
      known: '{user} **wskakuje** z zaproszenia od {inviter}, a to już {n}!',
      unknown: '{user} **wskakuje**, ale __nie wiadomo__, z czyjego zaproszenia.',
      fake: '{user} **wskakuje** od {inviter}, ale to __świeże konto__, więc się **nie liczy**.',
      hope: '**Rozgość się** i wymień u nas trochę __kaski__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** ściąga do dżungli __najwięcej osób__? Może to właśnie **Ty** siedzisz na czubku drzewa?',
      cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź swoje __zaproszenia__!',
      button: 'Kliknij, aby sprawdzić zaproszenia!',
    },
    fees: {
      title: 'Prowizje',
      body: '**Zastanawiasz się**, ile __kosztuje__ wymiana? Każda **prowizja** jest u nas __na widoku__!',
      cta: '**Wybierz** z listy __**poniżej**__, co chcesz __wymienić__!',
      placeholder: 'Wybierz, Co Chcesz Wymienić!',
      option: 'Zobacz prowizje przy wymianie z {name}', // opis pod walutą w menu
      row: '**{from} → {to}** - prowizja wynosi: {pct}',
      free: '**{from} → {to}** - wymiana **1:1**!',
      min: '**Najmniejsza** prowizja to __{min}__.',
      none: '**Bez** żadnych __ukrytych opłat__!', // gdy nie ma najmniejszej prowizji
      promo: '**Promocja** - prowizje niższe o {pct}, koniec {when}!',
      calc: 'Oblicz Swoją Wymianę',
    },
    calc: {
      title: 'Oblicz Prowizję',
      body: '**Nie chce Ci się** liczyć __prowizji__ na palcach? Nasza **małpa** zrobi to __za Ciebie__!',
      cta: '**Wybierz** z listy __**poniżej**__, co mamy __policzyć__!',
      placeholder: 'Wybierz, Co Mamy Policzyć!',
      modal: 'Kalkulator Prowizji',
      get: 'Ile dostanę po wymianie?',
      getText: 'Wpisujesz kwotę, którą wysyłasz',
      give: 'Ile muszę wysłać, żeby dostać swoją kwotę?',
      giveText: 'Wpisujesz kwotę, którą chcesz dostać',
      amountGet: 'Kwota, Którą Wysyłasz',
      amountGive: 'Kwota, Którą Chcesz Dostać',
      amountHint: 'Najwyżej dwa miejsca po przecinku',
      money: 'W Jakiej Walucie Jest Ta Kwota?',
      moneyHint: 'Zostaw złotówki, jeśli liczysz w PLN',
      pln: 'Złotówki (PLN)',
      result: 'Twoja Wymiana',
      make: 'Wymień Teraz',
    },
    tickets: {
      title: 'Stwórz Ticketa',
      body: '**Masz PSC**, a potrzebna Ci __kaska na BLIKU__? **Crypto** leży i się __kurzy__? A może po prostu masz **pytanie**?',
      cta: '**Skorzystaj** z menu __**poniżej**__ i wybierz kategorię, a __resztę__ zostaw **nam**!',
      placeholder: 'Wybierz Kategorię Ticketa!',
      // sam ticket
      summary: 'Podsumowanie Ticketa',
      user: 'Informacje O Użytkowniku:',
      order: 'Informacje O Wymianie:',
      info: 'Informacje O Tickecie:',
      wait: '**Nikt** z ekipy jeszcze Ci __nie odpisał__?',
      waitCta: '**Kliknij** przycisk __**poniżej**__, a **zawołamy** kogoś z __ekipy__!',
    },
    exchange: {
      title: 'Wymiana',
      done: 'Wymiana Zrealizowana', // przycisk i tytuł po wypłacie
      change: 'Zmień Kwotę', // Ustawienia Ticketa
      newAmount: 'Nowa Kwota', // karta, którą widzi klient po zmianie
      amount: 'Jaka Kwota?',
      from: 'Co Wysyłasz?',
      to: 'Co Chcesz Dostać?',
      code: 'Kod Zniżkowy (Opcjonalnie)',
      // karta z danymi exchangera na tickecie
      data: 'Dane Do Wpłaty',
      seller: 'Dane **exchangera**: {seller}',
      copy: 'Kopiuj',
      ping: 'Ping',
    },
    middleman: {
      title: 'Middleman',
      body: '**Dogadujesz się** z kimś, kogo __nie znasz__? Nasz **middleman** przypilnuje __kaski__ obu stron!',
      cta: '**Kliknij** przycisk __**poniżej**__ i wybierz __drugą osobę__!',
      button: 'Kliknij, aby utworzyć middlemana!',
      terms: 'Warunki Transakcji',
      ask: '**Zgadza się** wszystko, na co się __umówiliście__?',
      askCta: '**Druga strona** potwierdza przyciskiem __**poniżej**__!',
      confirm: 'Kliknij, aby potwierdzić warunki!',
      confirmed: 'Warunki potwierdzone!',
      onlyOther: '**Warunki** potwierdza tylko __druga strona__.',
    },
    lc: { title: 'Legit Check' },
    reviews: {
      title: 'Wystaw Opinię',
      body: '**Wymiana** poszła __gładko__? **Daj znać** innym, czy __warto__ do nas zajrzeć!',
      cta: '**Kliknij** przycisk __**poniżej**__ i zostaw __opinię__!',
      button: 'Kliknij, aby wystawić opinię!',
      none: '**Opinię** wystawisz po swojej __pierwszej wymianie__!',
      pick: '**Wybierz** exchangera, który robił Twoją __wymianę__!',
      placeholder: 'Wybierz Exchangera Z Listy!',
      thanks: '**Dzięki** za __opinię__!',
      rewardInfo: '**Za opinię** po wymianie wpada __prowizja niższa__ o {pct}!', // na panelu, gdy nagroda jest włączona
      reward: '**Dzięki** za __opinię__! Następną wymianę robisz z **prowizją niższą** o __{pct}%__!',
      rewardTitle: 'Zniżka Za Opinię',
      rewardOff: '**Wyłączone.** Za opinię __nic__ już nie wpada.',
      rewardOn: '**Gotowe!** Za opinię po wymianie wpada teraz __zniżka__ {pct}, ważna {days}.',
      rewardBad: '**Zniżkę** wpisz jako liczbę od {min} do {max}, a __dni__ od {dmin} do {dmax}.',
    },
    kadra: {
      title: 'Nasza Kadra',
      body: '**Kto** rządzi w naszej __dżungli__? Sprawdź **legitki** i **opinie** każdej osoby!',
      cta: '**Kliknij** przycisk __**poniżej**__ i wybierz osobę z __listy__!',
      button: 'Kliknij, aby poznać naszą kadrę!',
      pick: '**Wybierz** exchangera z listy __**poniżej**__!',
      placeholder: 'Wybierz Exchangera Z Listy!',
      gone: 'Ta osoba **już** u nas __nie wymienia__.',
      fresh: '**Nowa** osoba w ekipie, __pierwsza wymiana__ jeszcze **przed nami**!',
      reviews: 'Opinie Klientów',
      card: 'Karta Exchangera',
      back: 'Cała Kadra',
      empty: '**Kadra** dopiero się __zbiera__!',
    },
    recruit: {
      title: 'Rekrutacja',
      body: '**Masz** legitki i __budżet__ na wymiany? A może wolisz **pomagać** ludziom? W naszym stadzie jest __miejsce__!',
      cta: '**Wybierz** stanowisko z listy __**poniżej**__!',
      placeholder: 'Wybierz Stanowisko Dla Siebie!',
      open: 'OTWARTA',
      closed: 'ZAMKNIĘTA',
      noneLabel: 'Na razie nikogo nie szukamy.', // zamiast menu, gdy wszystkie stanowiska są zamknięte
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
      accepted: '**Gratulacje!** Witamy w __naszym stadzie__ jako **{name}**!',
      sellerCta: '**Dodaj** swoje dane do wpłat na {channel}, a klienci będą mieli __gdzie wysłać__!',
      rejected: '**Dzięki** za podanie, ale tym razem __się nie udało__.',
    },
    // Panel Ownera → Auto Ping
    autoPing: {
      title: 'Auto Ping',
      body: '**Po** każdej wymianie klient dostaje __ping__ na tych kanałach, a po {time} **znika**.',
      cta: '**Zaznacz** kanały na liście __**poniżej**__!',
      placeholder: 'Wybierz Kanały Do Pingu!',
      sent: '**Poszło!** Ping był na {n}.',
      none: '**Nie udało się** wysłać pingu. Sprawdź, czy bot __widzi__ te kanały.',
    },
    promo: {
      title: 'Promocja',
      body: '**Prowizje** właśnie __spadły z drzewa__! Wymieniaj, póki są **niższe**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź nowe __prowizje__!',
      ended: 'Promocja Zakończona',
      endedBody: '**Ta promocja** już się __skończyła__. Następna wpadnie na **ten kanał**!',
    },
    raport: { title: 'Raport Dnia' },
    client: {
      title: 'Panel Klienta',
      body: '**Ciekawi Cię**, ile __kaski__ już przez nas przeleciało? A może chcesz zobaczyć **topkę** naszych __klientów__?',
      cta: '**Wybierz** opcję, która Cię interesuje, __**poniżej**__!',
      placeholder: 'Wybierz Interesującą Cię Opcję!',
      history: '**Oto** Twoje ostatnie __wymiany__:',
      pickOrder: 'Wybierz Wymianę, Żeby Zobaczyć Więcej!',
      back: 'Wszystkie Wymiany',
      again: 'Wymień Ponownie',
      lc: 'Zobacz Legitkę',
    },
    drop: {
      title: 'Wylosuj Zniżkę',
      body: '**Zerwiesz** dziś __najlepszego banana__? Raz na **`{h}h`** możesz trafić **niższą prowizję**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź, co __spadnie z drzewa__!',
      button: 'Kliknij, aby wylosować zniżkę!',
      count: 'W losowaniu wzięło udział {n}!',
      win: '**Jest banan!** Trafia Ci się __niższa prowizja__!',
      lose: '**Tym razem** spadła tylko __skórka od banana__. Następne losowanie {when}!',
    },
    partners: {
      title: 'Partnerstwa',
      body: '**Masz** swój serwer i brakuje na nim __ludzi__? Zareklamujmy się **nawzajem**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i opowiedz o __swoim serwerze__!',
      button: 'Kliknij, aby zgłosić partnerstwo!',
    },
    backup: {
      title: 'Serwer Zapasowy',
      body: '**A co**, jeśli ten serwer kiedyś __zniknie__? Spokojnie, mamy już **drugi**!',
      cta: '**Kliknij** przycisk **poniżej** i dołącz __już teraz__!',
      button: 'Dołącz Na Serwer Zapasowy',
      empty: '**A co**, jeśli ten serwer kiedyś __zniknie__? Spokojnie, szykujemy już **drugi**!', // dopóki nie ma linku
      soon: 'Link wpadnie niebawem!', // wyłączony przycisk, dopóki nie ma linku
      members: 'Jest tam już {n}!', // wyłączony licznik obok przycisku
      // Panel Ownera → Serwer Zapasowy
      label: 'Zaproszenie Na Serwer Zapasowy',
      badLink: '**Wklej** zaproszenie, które działa, np. __https://discord.gg/abc123__.',
      same: '**To zaproszenie** prowadzi na __ten serwer__. Wklej link do **drugiego**.',
      saved: '**Gotowe!** Link jest już na {channel}.',
      expires: '**Uwaga**, to zaproszenie __wygaśnie__ {when}. Lepiej wklej takie **bez terminu**.',
      removed: '**Gotowe!** Linku już __nie ma__ na panelu.',
      dead: '**Link** na serwer zapasowy __nie działa__. Wklej nowy w **Panelu Ownera**.', // log, gdy zaproszenie wygaśnie
    },
    proposals: {
      title: 'Propozycje',
      body: '**Brakuje Ci** u nas jakiejś __waluty__ albo funkcji? Podrzuć **pomysł**, a stado na niego __zagłosuje__!',
      cta: '**Kliknij** przycisk __**poniżej**__ i opisz swój __pomysł__!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    pings: {
      title: 'Wybierz Pingi',
      body: '**Nie chcesz** przegapić __konkursu__ albo niższych **prowizji**? Wybierz swoje __pingi__ **poniżej**!',
      placeholder: 'Wybierz Swoje Pingi!',
    },
    legit: {
      title: 'Zaznacz Reakcje',
      yes: '**Jesteśmy** __LEGIT__? Zostaw {yes} **pod tą wiadomością**!',
      no: '**Uważasz**, że __nie__? Zostaw {no} i dodaj **dowód**!',
      rule: '**Reakcja** {no} bez __dowodu__ = **przerwa** na {days}!',
      ruleSoft: '**Reakcja** {no} bez __dowodu__ sama **zniknie** po `{min} min`!', // gdy breakDays = 0
      // wiadomość dla osoby, która zaznaczyła ✖
      ask: '**Co** poszło __nie tak__? **Dodaj** dowód, a administracja to **sprawdzi**!',
      askCta: '**Czas** mija {when} - bez dowodu leci __przerwa__!',
      askCtaSoft: '**Czas** mija {when} - potem reakcja __zniknie__!',
      button: 'Dodaj Dowód',
    },
    dailyLc: {
      title: 'Dzienne LC',
      thanks: '**Dzięki**, że __wymieniacie__ z nami!',
      record: '**Dzisiaj** bijemy __rekord__!', // zamiast „Do Rekordu Brakuje”, gdy dzień jest najlepszy
    },
    // title = nagłówek karty osoby, panel = wiadomość na dole kanału
    blacklist: {
      title: 'Blacklista',
      panel: {
        title: 'Blacklista',
        body: '**Nie wiesz**, czy tej osobie można __zaufać__? Sprawdź, czy nie ma jej na **naszej liście**!',
        cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź tę __osobę__!',
      },
    },
    scam: {
      title: 'Oszust',
      panel: {
        title: 'Oszuści',
        body: '**Ktoś** proponuje Ci __podejrzanie dobry__ deal? Zobacz, czy to nie **wąż** z naszej listy!',
        cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź tę __osobę__!',
      },
    },
    // #zgłoś·oszusta
    report: {
      title: 'Zgłoś Oszusta',
      body: '**Ktoś** zabrał Twoją __kaskę__ i **uciekł w krzaki**? Pomóż nam go złapać, zanim __oszuka__ następną osobę!',
      cta: '**Kliknij** przycisk __**poniżej**__, opisz sprawę i dodaj __dowody__!',
      button: 'Kliknij, aby zgłosić oszusta!',
    },
    check: {
      title: 'Sprawdź Osobę',
      button: 'Sprawdź Osobę',
      report: 'Zgłoś Oszusta',
      clean: '{user} **nie ma** na żadnej __liście__.',
      empty: '**Wybierz** osobę albo wpisz jej __ID__.',
      badId: '**ID** to same cyfry, np. `123456789012345678`.',
      add: 'Dodaj Na Listę Oszustów', // przycisk ekipy na tickecie ze zgłoszeniem
      thanks: '**Mamy go!** Dzięki Tobie ta osoba jest już na __liście oszustów__.', // na ticket, gdy wpis już stoi
    },
    boosts: {
      title: 'Nowy Boost',
      body: '**Dzięki** {user} za __boosta__! Serwer ma już **{n}**!',
    },
    rynek: {
      title: 'Czat To Nie Rynek',
      body: '**Czat jest do gadania - wymieniasz __tylko na tickecie__**',
      points: [
        '**Oferty** na czacie od razu __znikają__.',
        '**Reklama** i podbieranie klientów to __ban__.',
        '**Masz** coś do wymiany? Wpadaj na {channel}!',
      ],
    },
    automod: {
      link: '{user}, **linków** tu __nie wrzucamy__!',
      reklama: '{user}, **reklamy** innych miejsc tu __nie przejdą__!',
      everyone: '{user}, **nie pingujemy** tu __wszystkich__!',
      handel: '{user}, **czat** to __nie rynek__! Wymieniasz na **tickecie**.',
      spam: '{user}, **wolniej**! Spam tu __nie przejdzie__.',
      plik: '{user}, **takich plików** tu __nie wrzucamy__!',
      names: { link: 'Anty Link', reklama: 'Anty Reklama', everyone: 'Ping Wszystkich', handel: 'Handel Na Czacie', spam: 'Spam', plik: 'Groźny Plik' }, // tytuły na #logi-kar
    },
    raid: {
      on: 'Tryb RAID',
      off: 'Koniec RAIDu',
      offButton: 'Wyłącz Tryb RAID',
      offDone: '**Tryb RAID** jest __wyłączony__, serwer działa **normalnie**.',
      offAlready: '**Tryb RAID** jest już __wyłączony__.',
      verify: '**Weryfikacja** jest na chwilę __wstrzymana__. Wróć {when}.',
    },
    ochrona: {
      title: 'Ochrona Serwera',
      placeholder: 'Wybierz, Co Zmienić!',
      items: {
        links: { name: 'Anty Link', text: 'obce strony znikają' },
        ads: { name: 'Anty Reklama', text: 'zaproszenia i @everyone znikają' },
        raid: { name: 'Anty RAID', text: 'fala wejść i spam odpadają' },
        rynek: { name: 'Czat To Nie Rynek', text: 'oferty na czacie znikają' },
        scam: { name: 'Anty Scam', text: 'fałszywe Nitro i przejęte konta' },
        podszywanie: { name: 'Anty Podszywanie', text: 'nikt nie udaje naszej ekipy' },
        nuke: { name: 'Anty Nuke', text: 'masowe usuwanie i bany' },
        naprawa: { name: 'Auto Naprawa', text: 'usunięte kanały i rangi wracają' },
        boty: { name: 'Anty Bot', text: 'obce boty od razu wylatują' },
        straz: { name: 'Straż Serwera', text: 'groźne uprawnienia i webhooki' },
      },
      on: 'Włączone',
      off: 'Wyłączone',
      sites: 'Dozwolone Strony',
      raidOn: 'Włącz Tryb RAID',
      raidOff: 'Wyłącz Tryb RAID',
      onlyTrusted: 'To zrobi tylko **założyciel** serwera i __Zaufani__.',
      // Zaufani
      trusted: 'Zaufani',
      trustedBody: '**Zaufanych** bot __nigdy nie zatrzyma__. Dodaj tylko osoby, za które **ręczysz**.',
      trustedEdit: 'Zmień Listę',
      onlyFounder: '**Zaufanych** ustawia tylko __założyciel__ serwera.',
      // Kopia Serwera
      copy: 'Kopia Serwera',
      copyBody: '**Kopia** kanałów, rang i uprawnień robi się __sama__.',
      copyPick: 'Wybierz Kopię Do Przywrócenia!',
      copyNow: 'Zrób Kopię',
      copyNone: '**Nic nie brakuje** - serwer jest taki, jak w tej __kopii__.',
      copyAsk: '**Przywrócić** to, czego brakuje? Wiadomości z tych kanałów __nie wrócą__.',
      copyGo: 'Przywróć',
      copyWork: '**Robi się!** Wynik wpadnie na {channel}.',
      copyDone: 'Przywrócone',
      copyGone: '**Tej kopii** już __nie ma__.',
      // Sprawdź Serwer
      check: 'Sprawdź Serwer',
      checkOk: '**Wszystko gra!** Serwer jest dobrze __zabezpieczony__.',
      checkFix: 'Napraw',
      // Kwarantanna
      jail: 'Kwarantanna',
      jailBody: '**Te osoby** nie mają żadnych rang. Komu je __oddać__?',
      jailPick: 'Wybierz Osobę!',
      jailBack: 'Oddaj Rangi',
      jailBan: 'Zbanuj',
      jailDone: '**Gotowe!** <@{user}> ma z powrotem __swoje rangi__.',
      jailBanned: '**Gotowe!** <@{user}> ma __bana__.',
      jailNone: '**Tej osoby** nie ma już w __kwarantannie__.',
      jailGiven: '**Gotowe!** <@{user}> nie ma już __żadnych rang__.',
      jailMissing: '**Tej osoby** nie ma na __serwerze__.',
      jailHigher: '**Tej osoby** nie możesz __ruszyć__.',
      jailFail: '**Nie wyszło** - przeciągnij rolę bota na __samą górę__ listy ról.',
      jailVerify: '**Twoje konto** jest __zablokowane__. Napisz do naszej administracji.',
      // Zamknij Serwer
      lock: 'Zamknij Serwer',
      unlock: 'Otwórz Serwer',
      lockChat: '**Czat** jest na chwilę __zamknięty__. Zaraz wracamy!',
      lockVerify: '**Weryfikacja** jest na chwilę __wstrzymana__. Zajrzyj później!',
      // Anty Bot
      botAllow: 'Wpuść Bota',
      botAllowed: '**Gotowe!** Teraz możesz __dodać__ tego bota jeszcze raz.',
    },
    // alarmy na #logi-ochrony i PV do założyciela
    guard: {
      nuke: 'Atak Zatrzymany',
      fixed: 'Naprawione',
      bot: 'Obcy Bot',
      webhook: 'Obcy Webhook',
      role: 'Groźna Ranga',
      rank: 'Wysoka Ranga',
      server: 'Zmiana Serwera',
      hacked: 'Przejęte Konto',
      impersonate: 'Podszywanie',
      similar: 'Podobny Nick',
      hackedDm: '**Twoje konto** rozsyła __podejrzane wiadomości__. Zmień hasło, włącz **2FA** i napisz do nas.',
      actions: {
        kanalUsun: 'Usunięte Kanały', kanalNowy: 'Nowe Kanały', kanalNazwa: 'Zmienione Kanały', rolaUsun: 'Usunięte Rangi', rolaNowa: 'Nowe Rangi', rolaNazwa: 'Zmienione Rangi',
        ban: 'Bany', kick: 'Wyrzucone Osoby', przerwa: 'Przerwy', webhook: 'Webhooki', emotka: 'Usunięte Emotki', prawa: 'Zmiany Uprawnień',
      },
    },
    seller: {
      title: 'Panel Exchangera',
      top: 'Topka Exchangerów',
      body: '**Ciekawi Cię**, ile już na Twoim __koncie__? A może czas odświeżyć **dane** do wpłat?',
      cta: '**Wybierz** z listy __**poniżej**__, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
      start: '**Dodaj** swoje dane do wpłat na {channel}, a klienci będą mieli __gdzie wysłać__!', // PV dla nowej osoby
    },
    settlements: {
      title: 'Rozliczenia',
      pay: 'Zapłać LTC',
      txid: 'Podaj TXID',
      empty: '**Nie ma** jeszcze żadnych __exchangerów__.',
    },
    settlePanel: {
      title: 'Panel Rozliczeń',
      cta: '**Wybierz** z listy __**poniżej**__, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
    owner: {
      title: 'Panel Ownera',
      body: '**Chcesz** zmienić __prowizje__ albo wyłączyć **walutę**? A może ktoś dołącza do __naszego stada__?',
      cta: '**Wybierz** z listy __**poniżej**__, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
  },
};
