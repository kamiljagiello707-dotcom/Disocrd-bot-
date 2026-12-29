// 🌴 BeachShop︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (produkty ze zdjęciami, tickety, LC, opinie, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🌴 złote emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🌴', strzalki: '»', powrot: '↩️', dalej: '▶️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '💛', kciuk: '👍', kciuk_dol: '👎', kadra: '💼', gwiazda: '⭐', wspolpraca: '🤝',
  koszyk: '🛒', metka: '🏷️', pudelko: '📦', gwarancja: '♻️', pieniadze: '💵', portfel: '👛', procent: '💯', zwrot: '↩️', karta: '💳', restock: '🚚',
  blik: '📱', ltc: '🪙', krypto: '🪙', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', skrill: '👛', zen: '💳', revolut: '💳', bank: '🏦',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', wyjscie: '🚪', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  megafon: '📢', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', prezent: '🎁', konfetti: '🎉', kostka: '🎲', ogien: '🔥', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷', film: '🎬',
  // ikonki produktów (Panel Ownera → Ceny I Produkty → do wyboru przy kategorii i ofercie)
  p_nitro: '🚀', p_boost: '💎', p_discord: '💬', p_dekoracje: '🎨', p_stream: '📺', p_muzyka: '🎧', p_vpn: '🌐', p_konta: '🎮', p_monety: '🪙', p_social: '📈', p_klucze: '🔑', p_gry: '🕹️', p_minecraft: '⛏️', p_uslugi: '🛠️', p_ai: '✨', p_inne: '🧩',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'BeachShop',
  dbName: 'beachshop', // nazwa bazy – link w MONGODB_URI może być ten sam co w innym bocie, dane i tak trafią tutaj
  slogan: 'Na Fali Najlepszych Cen',
  brandText: 'BeachShop', // marka w tekście i stopce („© 2026 BeachShop™”)
  brandMark: '™', // znak za nazwą w nagłówku i stopce ('' = bez)
  brandEmoji: '🌴', // emotka marki: nagłówki, kategorie, nazwa serwera, status
  serverName: '🌴ヽBεɑchShop™ヽNa Fali Najlepszych Cen', // nazwa serwera, dokładnie taka. Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  letters: 'nazwy', // ozdobne litery ɑ ε ι: 'nazwy' = nagłówki, tytuły działów i nazwy danych („Mεtodɑ Płɑtnoścι:”), a zdania zwykłe • 'zawsze' = każde a, e, i • false = zwykłe wszędzie. Przyciski, menu, linki i kody zawsze zwykłe
  headerWidth: { big: 54, small: 64 }, // ile znaków mieści nagłówek na komputerze – z tego bot liczy, ile spacji dać, żeby stał na środku (0 = od lewej)
  menuEmoji: '🌴', // emotka przy „Wybierz…” w menu
  color: 0xffc928, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: 'ヽ', // „🎫ヽstwórz·tιckεtɑ”
  channelJoin: '·', // zamiast spacji w nazwach kanałów
  categoryStyle: '〜 {emoji}︲BεɑchShop • {name} 〜', // nazwa kategorii
  roleStyle: 'ヽBεɑchShop™ • {name}', // nazwa rangi; na końcu ikonka z ikony-rang/ (serwer od 2. poziomu boostów), a niżej zwykłe emoji
  roleIcons: true, // false = bot nie rusza ikonek rang i zawsze daje emoji
  counterStyle: '➔{n}', // licznik w nazwie kanału: „🌊ヽlεgιt·chεckι➔165”
  ticketSep: '︲', // kanały ticketów „🛒︲zakup-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, w której liczą się kwoty
  botNick: 'BεɑchShop™ヽBot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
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
    prefix: 'be_', // nazwy emotek aplikacji: be_ticket_3f9a… (podmieniasz plik w emotki/ → bot sam wgra nową)
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1500×500) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('powitania'), rules: baner('regulamin'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), giveaway: baner('konkursy'), scam: baner('oszusci'), blacklist: baner('blacklista'), pings: baner('wybierz-pingi'), kadra: baner('nasza-kadra'), recruit: baner('rekrutacja'),
    products: baner('nasze-produkty'), search: baner('wyszukaj-produkt'), payments: baner('metody-platnosci'), tickets: baner('stworz-ticket'), summary: baner('podsumowanie-ticketa'), transcript: baner('transkrypt'), restock: baner('restock'), promo: baner('promocje'),
    lc: baner('legit-check'), reviews: baner('opinie'), legit: baner('zaznacz-reakcje'), trust: baner('czy-legit'), dzienne: baner('dzienne-statystyki'), stats: baner('statystyki'),
    media: baner('panel-media'), partners: baner('partnerstwa'), faq: baner('faq'), donate: baner('wplaty-na-projekt'),
    client: baner('panel-klienta'), drop: baner('wylosuj-znizke'), proposals: baner('propozycje'),
    seller: baner('panel-sprzedawcy'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'), backup: baner('kopia-serwera'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🌴 {name} × {slogan}', '🛒 Zamówienia: {sold}', '🌊 Legit checki: {lc}', '🏄 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // Ikonka rangi = plik ikony-rang/<key>.png (podmień i zrób /setup), emoji = zapas dla serwera bez 2. poziomu boostów.
  // team = zespół (widzi komendy ekipy) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = sama nazwa, bez marki i emoji
  // booster = ranga, którą Discord sam daje za boosta (bot zmienia jej tylko nazwę i ikonkę) • old = poprzednie nazwy, po których bot ją pozna
  roles: [
    { key: 'owner', emoji: '👑', name: 'Właściciel', color: 0xffc928, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '🌴', name: 'Współwłaściciel', color: 0xffdb5c, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '🛡️', name: 'Administrator', color: 0xf2a900, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '🔨', name: 'Moderator', color: 0xe08a00, hoist: true, team: true, mod: true },
    { key: 'support', emoji: '🛟', name: 'Support', color: 0x35c2e8, hoist: true, team: true },
    { key: 'helper', emoji: '🐚', name: 'Pomocnik', color: 0x7fdcf0, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0x8fe388, hoist: true, team: true },
    { key: 'seller', emoji: '🐙', name: 'Sprzedawca', color: 0x1fd655, hoist: true, team: true },
    { key: 'media', emoji: '🎬', name: 'Media', color: 0xff7a59, hoist: true }, // nagrywa filmy o sklepie: widzi Strefę Media, ale nie tickety i kanały ekipy
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot daje je sam po zakupie
    { key: 'legend', emoji: '🏆', name: 'Legenda', color: 0x19d3c5, hoist: true },
    { key: 'vip', emoji: '🍹', name: 'VIP', color: 0xff5e78, hoist: true },
    { key: 'booster', emoji: '💎', name: 'Booster', booster: true },
    { key: 'donor', emoji: '💛', name: 'Wspierający', color: 0xffe45e, hoist: true }, // podziękowanie za wpłatę na projekt (niczego nie odblokowuje)
    { key: 'regular', emoji: '🥥', name: 'Stały Klient', color: 0xc9e265, hoist: true },
    { key: 'client', emoji: '🏄', name: 'Klient', color: 0xfff0b3, hoist: true },
    { key: 'member', emoji: '🌊', name: 'Zweryfikowany', old: ['Użytkownik'], color: 0x8fb8c9 },
    // pingi – każdy wybiera sam na #wybierz·pingi
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'pingRestock', name: 'ping.restock', color: 0, raw: true },
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'pingFilms', name: 'ping.filmy', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x8b93a1 },
    { key: 'scammer', emoji: '🦈', name: 'Oszust', color: 0xd63c3c },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      seller / sellerWrite = sprzedawcy czytają / piszą • team / teamWrite = cała ekipa czyta / pisze
  //      media / mediaWrite = ranga Media czyta / pisze • vip / vipWrite / vipVoice = rangi z config.vipZone czytają / piszą / gadają
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele • voice, teamVoice = głosowe dla wszystkich i dla ekipy
  // counter = żywa liczba w nazwie: „🌊ヽlεgιt·chεckι➔165”, a przy typie stat w miejscu {n}; emotka kategorii: emoji (brak = 🌴)
  categories: [
    { key: 'catStats', name: 'Statystyki', type: 'stat', channels: [
      { key: 'statMembers', emoji: '🏄', name: 'Osoby: {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statClients', emoji: '💛', name: 'Klienci: {n}', type: 'stat', voice: true, counter: 'clients' },
      { key: 'statSpent', emoji: '💸', name: 'Wydano: {n}', type: 'stat', voice: true, counter: 'spent' },
    ] },
    { key: 'catStart', name: 'Wejście', type: 'start', channels: [
      { key: 'verify', emoji: '🐚', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'start' },
      { key: 'faq', emoji: '❓', name: 'faq', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Ogłoszenia', type: 'public', channels: [
      { key: 'news', emoji: '📣', name: 'ogłoszenia', type: 'public' },
      { key: 'giveaways', emoji: '🎉', name: 'konkursy', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'wybierz pingi', type: 'public' },
      { key: 'kadra', emoji: '🤿', name: 'nasza kadra', type: 'public' },
      { key: 'recruit', emoji: '💼', name: 'rekrutacja', type: 'public' },
      { key: 'partners', emoji: '🤝', name: 'partnerstwa', type: 'public' },
      { key: 'backup', emoji: '🛟', name: 'serwer zapasowy', type: 'public' },
      { key: 'donate', emoji: '🪙', name: 'wpłaty na projekt', type: 'public' },
    ] },
    { key: 'catShop', name: 'Zakupy', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'products', emoji: '🛒', name: 'nasze produkty', type: 'public' },
      { key: 'search', emoji: '🔎', name: 'wyszukaj produkt', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
      { key: 'deals', emoji: '🔥', name: 'promocje', type: 'public' },
      { key: 'restock', emoji: '🚤', name: 'restock', type: 'public' },
    ] },
    { key: 'catClient', name: 'Strefa Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🥥', name: 'panel klienta', type: 'public' },
      { key: 'drop', emoji: '🎲', name: 'wylosuj zniżkę', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
      { key: 'proposals', emoji: '💡', name: 'propozycje', type: 'public' },
    ] },
    { key: 'catTrust', name: 'Legitność', type: 'public', channels: [
      { key: 'lc', emoji: '🌊', name: 'legit checki', type: 'public', counter: 'lc' },
      { key: 'reviews', emoji: '⭐', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'trust', emoji: '🐬', name: 'czy legit', type: 'public' },
      { key: 'legit', emoji: '📌', name: 'zaznacz reakcje', type: 'public', counter: 'legit' },
      { key: 'dailyStats', emoji: '🌞', name: 'dzienne statystyki', type: 'public' },
      { key: 'stats', emoji: '📊', name: 'statystyki', type: 'public' },
    ] },
    { key: 'catSafe', name: 'Uważaj Na Nich', type: 'public', channels: [
      { key: 'blacklist', emoji: '⛔', name: 'blacklista', type: 'list' },
      { key: 'scam', emoji: '🦈', name: 'oszuści', type: 'list' },
    ] },
    { key: 'catMedia', name: 'Strefa Media', type: 'public', channels: [
      { key: 'films', emoji: '🎬', name: 'nasze filmy', type: 'public', counter: 'films' },
      { key: 'mediaPanel', emoji: '🎥', name: 'panel media', type: 'media' },
      { key: 'mediaChat', emoji: '🎤', name: 'czat media', type: 'mediaWrite' },
    ] },
    { key: 'catVip', name: 'Strefa VIP', type: 'vip', channels: [
      { key: 'vipNews', emoji: '🍹', name: 'oferty vip', type: 'vip' },
      { key: 'vipChat', emoji: '🦩', name: 'czat vip', type: 'vipWrite' },
      { key: 'vipVoice', emoji: '🍍', name: 'bar vip', type: 'vipVoice', voice: true },
    ] },
    { key: 'catChat', name: 'Społeczność', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'media', emoji: '📸', name: 'wasze zdjęcia', type: 'write' },
      { key: 'memes', emoji: '🤣', name: 'memy', type: 'write' },
      { key: 'lfg', emoji: '🎮', name: 'szukam do gry', type: 'write' },
      { key: 'voice1', emoji: '🌴', name: 'pod palmą', type: 'voice', voice: true },
      { key: 'voice2', emoji: '😎', name: 'na leżaku', type: 'voice', voice: true },
      { key: 'voice3', emoji: '🐠', name: 'pod wodą', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', name: 'Strefa Sprzedawców', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '🐙', name: 'panel sprzedawcy', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '🦀', name: 'czat sprzedawców', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', name: 'Ekipa', type: 'team', channels: [
      { key: 'teamNews', emoji: '📯', name: 'ogłoszenia ekipy', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🚀', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '🐢', name: 'czat ekipy', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'narada ekipy', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', name: 'Zarząd', type: 'admin', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'settlePanel', emoji: '🧮', name: 'panel rozliczeń', type: 'admin' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'trOrder', emoji: '📦', name: 'transkrypty zamówień', type: 'admin' },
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
    { key: 'tkOrder', emoji: '🛒', name: 'Zamówienia', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkHelp', emoji: '🛟', name: 'Pomoc', roles: ['admin', 'mod', 'support', 'helper', 'trial'] },
    { key: 'tkReport', emoji: '🦈', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkRecruit', emoji: '💼', name: 'Rekrutacja', roles: ['admin'] }, // podania czyta tylko administracja
    { key: 'tkDonate', emoji: '🪙', name: 'Wpłaty', roles: ['admin'] }, // wpłaty na projekt – sprzedawcy i reszta ekipy ich nie widzą
    { key: 'tkClaimed', emoji: '🔒', name: 'Przejęte', roles: ['admin'] }, // przejęte przez resztę ekipy (sprzedawcy mają swoje kategorie – tickets.ownCategory)
  ],
  // „Usuń Stare Kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'giveaways', 'settlements', 'proposals', 'films', 'partners', 'donate', 'trOrder', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', faq: 'faq', pings: 'pings', kadra: 'kadra', recruit: 'recruit', blacklist: 'blacklist', scam: 'scam', tickets: 'tickets', products: 'products', search: 'search', payments: 'payments', reviews: 'reviews', trust: 'trust', legit: 'legit', dailyStats: 'dailyStats', stats: 'stats',
    media: 'mediaPanel', partners: 'partners', backup: 'backup', donate: 'donate', client: 'clientPanel', drop: 'drop', inviteTop: 'inviteTop', proposals: 'proposals', seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── NASZE PRODUKTY ─────────────
  // Ceny i produkty zmieniasz na Discordzie: Panel Ownera → Ceny I Produkty. To, co jest w „start”, bot wrzuca tylko raz – przy pierwszym /setup (ceny są przykładowe).
  katalog: {
    maxOrder: 10000, // największe zamówienie w PLN
    maxSztuk: 1000, // tyle sztuk jednego produktu na raz
    naStrone: 4, // ile produktów na jednej stronie oferty (najwyżej 4, a ze zdjęciami 3 – więcej Discord nie zmieści)
    wyniki: 5, // ile produktów pokazuje „Wyszukaj Produkt” (najwyżej 6, a ze zdjęciami 4)
    photos: 5, // ile zdjęć może mieć produkt
    photoMb: 5, // największe zdjęcie w MB
    // skróty, które rozumie wyszukiwarka
    alias: { dc: 'discord', yt: 'youtube', ig: 'instagram', insta: 'instagram', tt: 'tiktok', mc: 'minecraft', sub: 'subskrypcja', gpt: 'chatgpt', chat: 'chatgpt', office: 'office', win: 'windows', msc: 'miesiac', mies: 'miesiac', followersy: 'obserwujacy', followers: 'obserwujacy', like: 'polubienia', lajki: 'polubienia' },
    // ikonki do wyboru przy nowej kategorii i ofercie (max 25)
    icons: [
      ['p_nitro', 'Rakieta'], ['p_boost', 'Diament'], ['p_discord', 'Dymek'], ['p_dekoracje', 'Paleta'], ['p_stream', 'Telewizor'], ['p_muzyka', 'Słuchawki'], ['p_vpn', 'Globus'], ['p_konta', 'Pad'], ['p_gry', 'Joystick'], ['p_minecraft', 'Kilof'], ['p_monety', 'Monety'],
      ['p_social', 'Wykres'], ['p_klucze', 'Klucz'], ['p_ai', 'Iskry'], ['p_uslugi', 'Narzędzia'], ['p_inne', 'Puzzle'], ['konto', 'Konto'], ['prezent', 'Prezent'], ['gwiazda', 'Gwiazda'], ['ogien', 'Ogień'], ['pudelko', 'Paczka'], ['karta', 'Karta'], ['logo', 'Palma'],
    ],
    // [kategoria, ikonka, [[oferta, ikonka, [[produkt, czas trwania i co zawiera (po przecinku), cena, sztuki (brak = bez limitu)]…]]…]]
    start: [
      ['Nitro', 'p_nitro', [
        ['Nitro Gift', 'p_nitro', [['Nitro Gift 1 Miesiąc', '1 miesiąc, Link z prezentem', 30], ['Nitro Gift 1 Rok', '1 rok, Link z prezentem', 260]]],
        ['Nitro Basic', 'p_nitro', [['Nitro Basic 1 Miesiąc', '1 miesiąc, Link z prezentem', 12], ['Nitro Basic 1 Rok', '1 rok, Link z prezentem', 110]]],
        ['Server Boosty', 'p_boost', [['14 Boostów', '1 miesiąc, 3 poziom serwera', 35], ['14 Boostów Na 3 Miesiące', '3 miesiące, 3 poziom serwera', 90]]],
      ]],
      ['Robux', 'p_monety', [
        ['Doładowania Robux', 'p_monety', [['400 Robux', 'Doładowanie Twojego konta', 18], ['1000 Robux', 'Doładowanie Twojego konta', 40], ['2000 Robux', 'Doładowanie Twojego konta', 75]]],
        ['Karty Robux', 'karta', [['Karta Roblox 50 PLN', 'Na zawsze, Kod do wpisania', 47], ['Karta Roblox 100 PLN', 'Na zawsze, Kod do wpisania', 93]]],
      ]],
      ['Discord', 'p_discord', [
        ['Dekoracje Profilu', 'p_dekoracje', [['Dekoracja Awatara', 'Na zawsze, Wysłana jako prezent', 20], ['Efekt Profilu', 'Na zawsze, Wysłany jako prezent', 25]]],
        ['Boty I Serwery', 'p_uslugi', [['Bot Pod Sklep', 'Tickety, Produkty, Legit checki', 80], ['Ustawienie Serwera', 'Kanały, Role, Uprawnienia', 40]]],
      ]],
      ['Streamingi', 'p_stream', [
        ['Filmy I Seriale', 'p_stream', [['Netflix Premium', '1 miesiąc, Osobny profil', 18], ['Disney+', '1 miesiąc, Osobny profil', 12], ['HBO Max', '1 miesiąc, Osobny profil', 14], ['Prime Video', '1 miesiąc, Osobny profil', 10]]],
        ['Muzyka', 'p_muzyka', [['Spotify Premium', '1 miesiąc, Na Twoim koncie', 12], ['Spotify Premium 1 Rok', '1 rok, Na Twoim koncie', 90], ['YouTube Premium', '1 miesiąc, Na Twoim koncie', 12]]],
      ]],
      ['VPN', 'p_vpn', [
        ['Subskrypcje VPN', 'p_vpn', [['NordVPN', '1 rok, Dane do konta', 25], ['Surfshark', '1 rok, Dane do konta', 25], ['CyberGhost', '1 rok, Dane do konta', 20]]],
      ]],
      ['Konta', 'p_konta', [
        ['Konta Do Gier', 'p_konta', [['Konto Minecraft Premium', 'Na zawsze, Java i Bedrock, Zmiana maila', 60], ['Konto Steam Z Grą', 'Na zawsze, Gra do wyboru', 35], ['Konto Fortnite Ze Skinami', 'Na zawsze, Od 50 skinów', 90]]],
        ['Konta Discord', 'p_discord', [['Konto Discord 1 Rok+', 'Na zawsze, Zmiana maila', 10], ['Konto Discord 3 Lata+', 'Na zawsze, Zmiana maila', 20]]],
      ]],
      ['Gry', 'p_gry', [
        ['V-Bucksy', 'p_monety', [['1000 V-Bucks', 'Doładowanie Twojego konta', 25], ['2800 V-Bucks', 'Doładowanie Twojego konta', 60]]],
        ['Gry Na PC', 'p_gry', [['Losowy Klucz Do Gry', 'Na zawsze, Klucz na Steam', 8], ['Losowy Klucz Premium', 'Na zawsze, Klucz na Steam', 20]]],
      ]],
      ['Social Boosty', 'p_social', [
        ['TikTok', 'p_social', [['1000 Obserwujących TikTok', 'Uzupełniamy ubytki', 20], ['1000 Polubień TikTok', '', 8], ['10 000 Wyświetleń TikTok', '', 5]]],
        ['Instagram', 'p_social', [['1000 Obserwujących Instagram', 'Uzupełniamy ubytki', 18], ['1000 Polubień Instagram', '', 8]]],
        ['YouTube', 'p_social', [['100 Subskrypcji YouTube', 'Uzupełniamy ubytki', 25], ['1000 Wyświetleń YouTube', '', 12]]],
      ]],
      ['Klucze', 'p_klucze', [
        ['Windows I Office', 'p_klucze', [['Windows 11 Pro', 'Na zawsze, Klucz na 1 komputer', 25], ['Windows 10 Pro', 'Na zawsze, Klucz na 1 komputer', 20], ['Office 2021 Pro Plus', 'Na zawsze, Klucz na 1 komputer', 35]]],
      ]],
      ['AI I Programy', 'p_ai', [
        ['Subskrypcje AI', 'p_ai', [['ChatGPT Plus', '1 miesiąc, Osobne konto', 45], ['Canva Pro', '1 rok, Na Twoim koncie', 20], ['CapCut Pro', '1 miesiąc, Osobne konto', 18]]],
      ]],
    ],
  },

  // ───────────── METODY PŁATNOŚCI ─────────────
  // To wartości startowe – na Discordzie włączasz je, wyłączasz i zmieniasz prowizję: Panel Ownera → Metody Płatności.
  // fee = prowizja w % (dolicza się sama do „Do Zapłaty”) • min = najmniejsza kwota zamówienia (PLN) przy tej metodzie
  // off: true = na start wyłączona • how = co klient ma zrobić (wtedy bot nie potrzebuje danych sprzedawcy)
  payments: [
    { id: 'blik', name: 'Blik', emoji: 'blik', fee: 0 },
    { id: 'kodblik', name: 'Kod Blik', emoji: 'blik', fee: 0, off: true, how: 'Wyślij kod BLIK na tym tickecie.' },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'krypto', name: 'Inne Crypto', emoji: 'krypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15, how: 'Wyślij na tym tickecie kod PSC i zdjęcie paragonu.' },
    { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 20, min: 30 },
    { id: 'skrill', name: 'Skrill', emoji: 'skrill', fee: 0 },
    { id: 'zen', name: 'Zen', emoji: 'zen', fee: 0 },
    { id: 'revolut', name: 'Revolut', emoji: 'revolut', fee: 0 },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0, off: true },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    ownCategory: true, // ticket przejęty przez sprzedawcę idzie do jego kategorii („〜 🐙︲BεɑchShop • Fala 〜”) – bot tworzy ją sam
    claimedCategory: 'tkClaimed', // a przejęty przez resztę ekipy – tutaj ('' = zostaje, gdzie był); po „Odprzejmij” każdy wraca do swojej
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – nie działa, gdy klient kliknął „Ping” pod danymi do płatności
    pingCooldownMin: 5, // jak często klient może kliknąć „Ping” pod danymi do płatności
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Zrealizowano” screen jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Zweryfikowany nigdy, a sprzedawca tylko swój, i to dopiero po „Zrealizowano”.
    closeBy: ['mod', 'support'],
    askProfit: true, // sprzedawca musi przy zamykaniu wpisać, ile zarabia (Panel Ownera → Zarobki Sprzedawców); false = ticket po legitce zamyka się sam
    profitRemindH: 6, // sprzedawca nie zamyka ticketa → co tyle h dostaje przypomnienie na PV (0 = bez)
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („🛒︲zakup-nick”) • own: true = formularz jest w osobnym module • hidden: true = nie ma jej w menu na #stwórz·ticketa (ma swój przycisk)
    // sellers: false = sprzedawcy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj Sprzedawców”
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zamowienie', label: 'Zamówienie', menu: 'Chcę Coś Kupić', text: 'Nitro, Robuxy i cała reszta', short: 'zakup', emoji: 'koszyk', chEmoji: '🛒', category: 'tkOrder', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', menu: 'Potrzebuję Pomocy', text: 'Masz pytanie? Rzucimy Ci koło!', short: 'pomoc', emoji: 'support', chEmoji: '🛟', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        questions: [{ id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie wiem, który pakiet Robux wybrać', max: 900 }] },
      { id: 'reklamacja', label: 'Reklamacja', menu: 'Produkt Nie Działa', text: 'Padł za szybko? Wymienimy!', short: 'reklamacja', emoji: 'gwarancja', chEmoji: '♻️', category: 'tkHelp', notify: ['support', 'seller'],
        questions: [
          { id: 'co', label: 'Co Nie Działa?', short: 'Produkt', placeholder: 'np. Spotify Premium', max: 120 },
          { id: 'kiedy', label: 'Kiedy Kupione?', placeholder: 'np. 3 dni temu', max: 100 },
          { id: 'opis', label: 'Co Się Dzieje?', short: 'Opis', style: 'paragraph', placeholder: 'np. hasło przestało pasować', max: 900 },
        ] },
      { id: 'wspolpraca', label: 'Współpraca', menu: 'Chcę Współpracować', text: 'Masz pomysł? Popłyńmy razem!', short: 'wspolpraca', emoji: 'wspolpraca', chEmoji: '🤝', category: 'tkHelp', notify: ['admin'], sellers: false,
        questions: [
          { id: 'co', label: 'Co Proponujesz?', short: 'Propozycja', style: 'paragraph', placeholder: 'np. reklama za reklamę albo wspólny konkurs', max: 900 },
          { id: 'gdzie', label: 'Gdzie Działasz?', placeholder: 'np. link do serwera albo kanału', max: 200 },
        ] },
      { id: 'nagroda', label: 'Odbiór Nagrody', menu: 'Odbieram Nagrodę', text: 'Wygrana czeka na odbiór!', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkHelp', notify: ['support'],
        questions: [
          { id: 'co', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. Nitro na miesiąc', max: 120 },
          { id: 'skad', label: 'Skąd Jest?', placeholder: 'np. konkurs albo nagroda za zaproszenia', max: 100 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', menu: 'Zgłaszam Oszusta', text: 'Trafił Ci się rekin? Pisz!', short: 'oszust', emoji: 'oszust', chEmoji: '🦈', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', label: 'Kto Oszukał? (Nick Albo ID)', short: 'Oszust', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Co Się Stało?', short: 'Opis', style: 'paragraph', placeholder: 'np. wziął wpłatę i zniknął', max: 900 },
        ] },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '⛔', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', label: 'Dlaczego Mamy Zdjąć Wpis?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '💼', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true },
      // wpłata z #wpłaty·na·projekt (modules/wplaty.js); project: true = kaska idzie na „Dane Do Wpłat” z Panelu Ownera, a nie na dane osoby z ekipy
      { id: 'wplata', label: 'Wpłata Na Projekt', short: 'wplata', emoji: 'serce', chEmoji: '🪙', category: 'tkDonate', notify: ['owner', 'coowner'], notifyAfterMin: 60, own: true, hidden: true, project: true },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  // Po „Zrealizowano” na tickecie ląduje „Potwierdź Odbiór”. Klient klika → na #legit·checki leci karta „Zakup został potwierdzony”.
  // Nie kliknie na czas → karta i tak leci, ale z dopiskiem „Zakup nie został potwierdzony”, a ticket się zamyka (chyba że klient coś jeszcze napisał).
  lc: {
    confirmH: 2, // tyle godzin ma klient na „Potwierdzam Odebranie Produktu”
    remindMin: 60, // po tylu minutach bez kliknięcia bot raz przypomina (0 = bez przypomnienia)
    closeAfterSec: 60, // po tylu sekundach od potwierdzenia ticket zamyka się sam
    reaction: '💛', // reakcja bota pod kartą na #legit·checki (bot daje swoją emotkę „serce”, a jak jej brak – tę; '' = bez reakcji)
    notifySeller: true, // sprzedawca dostaje PV przy każdym LC na siebie
  },
  // ───────────── ZAZNACZ REAKCJE (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 7, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: {
    everyMin: 5, // co ile minut odświeżają się liczby na panelach, #dzienne·statystyki, #statystyki i liczniki na górze serwera
    minReplies: 3, // „Zwykle Odpisujemy Po” pojawia się na panelach od tylu ticketów z odpowiedzią
  },

  // ───────────── AUTO PING (zaraz po „Zrealizowano”) ─────────────
  // Klient dostaje ping na kilku kanałach naraz, a po chwili pingi znikają – od razu widzi, gdzie potwierdzić zakup, wystawić opinię i zostawić reakcję.
  // on i channels to ustawienia na start – na Discordzie zmienia je Panel Ownera → Auto Ping
  autoPing: {
    on: true,
    seconds: 1, // po tylu sekundach ping znika
    channels: ['lc', 'reviews', 'legit', 'trust'],
    pick: { // kanały do wyboru w Panelu Ownera i ich ikonki (max 25)
      lc: 'legit', reviews: 'gwiazda', legit: 'kciuk', trust: 'tarcza', clientPanel: 'portfel', drop: 'procent', proposals: 'zarowka', pings: 'dzwonek', deals: 'ogien', products: 'koszyk',
      restock: 'restock', giveaways: 'prezent', news: 'megafon', donate: 'serce', inviteTop: 'topka', films: 'film', recruit: 'kadra', chat: 'czat',
    },
  },

  // ───────────── OPINIE ─────────────
  reviews: {
    cooldownH: 12, // przerwa między opiniami jednej osoby
    reactions: ['logo', 'serce', 'ogien'], // reakcje bota pod każdą opinią (klucze emotek z góry pliku)
  },

  // ───────────── NASZA KADRA ─────────────
  kadra: {
    lastLc: 5, // ile ostatnich legitek pokazuje karta
    lastReviews: 3, // ile ostatnich opinii widać pod „Opinie Klientów”
    // czym handluje sprzedawca – wybiera sam w Panelu Sprzedawcy → „Co Sprzedaję”
    skills: [
      { id: 'nitro', label: 'Nitro I Boosty', emoji: 'p_nitro' },
      { id: 'robux', label: 'Robux', emoji: 'p_monety' },
      { id: 'discord', label: 'Discord', emoji: 'p_discord' },
      { id: 'streaming', label: 'Streamingi', emoji: 'p_stream' },
      { id: 'vpn', label: 'VPN', emoji: 'p_vpn' },
      { id: 'konta', label: 'Konta', emoji: 'p_konta' },
      { id: 'gry', label: 'Gry', emoji: 'p_gry' },
      { id: 'social', label: 'Social Boosty', emoji: 'p_social' },
      { id: 'klucze', label: 'Klucze', emoji: 'p_klucze' },
      { id: 'ai', label: 'AI I Programy', emoji: 'p_ai' },
    ],
  },

  // ───────────── RESTOCK ─────────────
  // Wyprzedany produkt znowu ma sztuki (Panel Ownera albo /restock) → ogłoszenie z pingiem na #restock.
  restock: {
    cooldownMin: 30, // ten sam produkt nie pinguje częściej
    maxWaiting: 10, // na tyle wyprzedanych produktów naraz jedna osoba może kliknąć „Powiadom Mnie”
  },

  // ───────────── PROMOCJE (Panel Ownera → Promocje, ogłoszenia na #promocje) ─────────────
  promo: {
    maxPct: 90, // największa zniżka w %
    minMinutes: 10, // najkrótsza promocja
    maxDays: 30, // najdłuższa
    examples: 5, // ile produktów z nową ceną pokazuje ogłoszenie
    withCodes: true, // true = przy promocji działa też wylosowana zniżka, false = tylko jedno z dwóch
  },

  // ───────────── RAPORT DNIA ─────────────
  // zaraz po północy: sprzedaż, zamówienia, legitki i nowe osoby z wczoraj → #logi·finansów i PV do właściciela serwera (pv: false = bez PV)
  raport: { on: true, pv: true },

  // ───────────── WYLOSUJ ZNIŻKĘ ─────────────
  // chance = szansa w % (razem 100) • pct = zniżka z wylosowanego kodu (0 = pudło)
  drop: {
    codePrefix: 'BEACH-', // początek wylosowanych kodów („BEACH-7KQ2XM”)
    cooldownH: 24,
    minAccountDays: 7, // młodsze konta nie losują
    codeValidH: 72, // tyle godzin ważny jest wylosowany kod
    rewards: [
      { id: 'pusto', pct: 0, chance: 50 },
      { id: 'kod3', pct: 3, chance: 25 },
      { id: 'kod5', pct: 5, chance: 15 },
      { id: 'kod10', pct: 10, chance: 8 },
      { id: 'kod15', pct: 15, chance: 2 },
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

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba łącznie wydać) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 1 }, // po pierwszym zakupie
    { key: 'regular', min: 150 },
    { key: 'vip', min: 400 },
    { key: 'legend', min: 1000 },
  ],

  vipZone: ['regular', 'vip', 'legend'], // te rangi klientów widzą Strefę VIP

  // ───────────── MEDIA (filmy o sklepie: #panel·media → #nasze·filmy) ─────────────
  media: {
    cooldownMin: 30, // tyle minut przerwy między filmami jednej osoby
    top: 10, // ile osób na topce
    // z tych stron można wrzucić film (nazwa: adresy), te same są do wyboru w podaniu na Media
    sites: { TikTok: ['tiktok.com'], YouTube: ['youtube.com', 'youtu.be'], Instagram: ['instagram.com'], Twitch: ['twitch.tv'], Kick: ['kick.com'] },
  },

  // ───────────── WPŁATY NA PROJEKT ─────────────
  // Cel zbiórki i dane do wpłat ustawia na Discordzie Panel Ownera → Wpłaty Na Projekt. Wpłaty nie liczą się do zakupów, rang za wydatki ani statystyk sklepu.
  donate: {
    min: 5, // najmniejsza wpłata w PLN
    max: 10000, // największa (literówka nie wpadnie do zbiórki)
    top: 10, // ile osób na topce
    closeAfterSec: 60, // po tylu sekundach od potwierdzenia ticket zamyka się sam
    reaction: '💛', // reakcja bota pod każdą wpłatą (bot daje swoją emotkę „serce”, a jak jej brak – tę; '' = bez reakcji)
  },

  // ───────────── EKIPA ─────────────
  team: {
    ladder: ['owner', 'coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi od najwyższej (kto kogo może awansować)
    manage: ['coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi, które dają /awans i /degradacja (sprzedawców dodaje Panel Ownera)
  },

  // ───────────── REKRUTACJA ─────────────
  // Stanowiska z panelu na #rekrutacja. open, slots, minAge, minLc i accountDays to wartości startowe – na Discordzie zmienia je Panel Ownera → Rekrutacja.
  // role = ranga po przyjęciu • ranks = rangi do wyboru przy przyjmowaniu • slots = ile osób szukasz (0 = bez limitu; po każdej przyjętej robi się o jedno mniej)
  // text = opis w menu • questions = okienko dla kandydata, najwyżej 5 pytań („wiek” i „lc” bot sprawdza sam)
  recruit: {
    cooldownDays: 7, // tyle dni po odrzuceniu można wysłać następne podanie
    closeAfterMin: 10, // po decyzji ticket zamyka się sam po tylu minutach
    // limit na start zależnie od liczby legit checków – bot podpowiada go przy przyjmowaniu, a Ty możesz wpisać inny (limit 0 = bez limitu)
    limits: [{ lc: 0, limit: 50 }, { lc: 50, limit: 100 }, { lc: 100, limit: 250 }, { lc: 250, limit: 500 }, { lc: 500, limit: 0 }],
    positions: [
      { id: 'pomocnik', name: 'Pomocnik', role: 'helper', ranks: ['helper', 'trial'], icon: 'support', text: 'Ratujesz ludzi na ticketach', open: true, slots: 0, minAge: 14, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 17', max: 3 },
          { id: 'czas', label: 'Ile Czasu Dziennie Masz Dla Nas?', short: 'Czas Dziennie', type: 'select', options: ['Do 2 h', 'Od 2 h do 4 h', 'Od 4 h do 6 h', 'Ponad 6 h'] },
          { id: 'doswiadczenie', label: 'Twoje Doświadczenie', style: 'paragraph', placeholder: 'np. 3 miesiące na supporcie, serwer na 500 osób', max: 500 },
          { id: 'sytuacja', label: 'Klient Pisze, Że Nitro Nie Działa. I Co?', short: 'Klientowi Nie Działa Nitro', style: 'paragraph', placeholder: 'np. proszę o screen i sprawdzam zamówienie', max: 500 },
          { id: 'dlaczego', label: 'Dlaczego Właśnie Ty?', style: 'paragraph', placeholder: 'np. szybko odpisuję i znam się na Discordzie', max: 500 },
        ] },
      { id: 'sprzedawca', name: 'Sprzedawca', role: 'seller', icon: 'koszyk', text: 'Wystawiasz u nas swoje produkty', open: true, slots: 0, minAge: 16, minLc: 50, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'lc', label: 'Ile Masz Legit Checków?', short: 'Legit Checki', placeholder: 'np. 80', max: 8 },
          { id: 'link', label: 'Gdzie Są Twoje Legitki?', short: 'Gdzie Są Legitki', placeholder: 'np. https://discord.gg/...', max: 200 },
          { id: 'screeny', label: 'Screeny Legitek', type: 'file', maxValues: 5 },
          { id: 'produkty', label: 'Co Chcesz Sprzedawać?', short: 'Co Sprzedaje', placeholder: 'np. Nitro, boosty i konta Netflix', max: 200 },
        ] },
      { id: 'media', name: 'Media', role: 'media', icon: 'film', text: 'Kręcisz filmy o naszym sklepie', open: true, slots: 0, minAge: 14, minFollow: 100, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 16', max: 3 },
          { id: 'platforma', label: 'Gdzie Nagrywasz?', short: 'Platforma', type: 'select', maxValues: 5, options: ['TikTok', 'YouTube', 'Instagram', 'Twitch', 'Kick'] },
          { id: 'profil', label: 'Link Do Twojego Profilu', short: 'Profil', placeholder: 'np. https://tiktok.com/@nick', max: 200 },
          { id: 'obserwujacy', label: 'Ile Osób Cię Obserwuje?', short: 'Obserwujący', placeholder: 'np. 1500', max: 12 },
          { id: 'pomysl', label: 'Co Chcesz U Nas Nagrywać?', short: 'Pomysł', style: 'paragraph', placeholder: 'np. rozpakowanie Nitro i pokazanie zakupu krok po kroku', max: 500 },
        ] },
    ],
  },

  // ───────────── SPRZEDAWCY ─────────────
  // Limit = największe zamówienie, jakie sprzedawca może wziąć (Panel Ownera → Zmień Limit Sprzedawcy). Bot dopisuje go do nicku: „Fala [LIMIT 100]”.
  sellers: {
    nick: ' [LIMIT {limit}]', // dopisek w nicku ('' = bot nie rusza nicków)
    noLimit: '∞', // co wpisać, gdy sprzedawca nie ma limitu
  },

  // ───────────── ROZLICZENIA (każdy sprzedawca płaci tyle samo co X dni) ─────────────
  // Kwotę, termin, adres LTC i osoby bez opłat zmienisz na Discordzie: Panel Rozliczeń.
  settlements: {
    amount: 5, // ile PLN płaci każda osoba
    everyDays: 5, // co ile dni
    minDays: 1, // kto sprzedaje krócej, płaci dopiero przy następnym rozliczeniu
    remindDays: [0, 1, 3], // po tylu dniach bez wpłaty leci PV w południe (0 = w dniu rozliczenia)
  },
  ltc: {
    address: env.LTC_ADDRESS || '', // adres, na który sprzedawcy wysyłają opłatę (.env albo Panel Rozliczeń)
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
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: '**Darmowe** nagrody prosto na Twój __ręcznik__!' },
    { role: 'pingRestock', label: 'Restocki', emoji: 'restock', text: '**Nowa** dostawa? Bierzesz ją __przed resztą__!' },
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Promki** i nowości, zanim __odpłyną__!' },
    { role: 'pingFilms', label: 'Filmy', emoji: 'film', text: '**Wpadł** nowy film? Dowiesz się __od razu__!' },
  ],

  // ───────────── KONKURSY ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── BLACKLISTA ─────────────
  blacklist: { onJoin: 'role' }, // osoba z listy na serwerze: role = traci dostęp i dostaje rangę Blacklista • kick • ban • nic

  // ───────────── LOGI SERWERA (false = wyłączone) ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  // Każdy regulamin to osobna opcja w menu, a każdy dział (pages) to jedna strona. Punkty krótko: 3–8 słów.
  // {maxOpen} = ile ticketów naraz, {breakDays} = przerwa za reakcję bez dowodu, {confirmH} = czas na potwierdzenie odbioru
  rules: [
    { id: 'ogolny', title: 'Regulamin Ogólny', text: 'Zasady na całym serwerze', icon: 'regulamin', pages: [
      { title: 'Serwer', lines: ['Szanuj __każdego__ - zero wyzwisk.', 'Bez __spamu__, floodu i reklam.', 'Reklama na PV = __ban__.', 'Nie udawaj nikogo z __naszej ekipy__.'] },
      { title: 'Czat', lines: ['Czat to __nie rynek__ - kupujesz na tickecie.', 'Bez __linków__ i pingowania wszystkich.', 'Masz problem? Pisz na __tickecie__.'] },
      { title: 'Tickety', lines: ['Najwyżej `{maxOpen}` __naraz__.', 'Ticket dla żartu = __przerwa__.', 'Ticket zamyka tylko __ekipa__.'] },
      { title: 'Konkursy I Reakcje', lines: ['Jedna osoba = __jedno konto__.', 'Fałszywe zaproszenia się __nie liczą__.', '„Nie legit” bez dowodu = __przerwa__ `{breakDays}`.'] },
    ] },
    { id: 'zakupy', title: 'Regulamin Zakupów', text: 'Płatność, odbiór i reklamacje', icon: 'koszyk', pages: [
      { title: 'Przed Zakupem', lines: ['Kupujesz tylko przez __ticket__.', 'Cenę znasz __przed wpłatą__.', 'Przeczytaj, co produkt __zawiera__.', 'Nie wiesz? Zapytaj __przed zakupem__.'] },
      { title: 'Płatność', lines: ['Płacisz tylko na dane z __ticketa__.', 'Najpierw __wpłata__, potem produkt.', 'Wyślij dokładnie __ustaloną kwotę__.', 'Cofnięta wpłata = __blacklista__.'] },
      { title: 'Po Zakupie', lines: ['Sprawdź produkt __od razu__.', 'Potwierdź __odbiór__ w ciągu `{confirmH}`.', 'Na __współdzielonych__ kontach nic nie zmieniaj.', 'Produkt jest tylko __dla Ciebie__.'] },
      { title: 'Reklamacje', lines: ['Zgłaszasz je na __tickecie__.', 'Dodaj __screen__ albo nagranie.', 'Nie dostarczymy? Oddajemy __całą wpłatę__.', 'Ban za __Twoje działania__ to nie reklamacja.'] },
    ] },
  ],

  // ───────────── FAQ ─────────────
  // Pytania na start. Na Discordzie dodajesz, zmieniasz i usuwasz je w Panel Ownera → FAQ (od pierwszej zmiany bot bierze je z bazy, a nie stąd).
  // a = odpowiedź, każda linia osobno • channel = przycisk do kanału pod odpowiedzią • icon = ikonka w menu
  // {confirmH} = czas na potwierdzenie odbioru, {dropH} i {dropMax} = losowanie zniżek, {regular} i {vip} = od ilu PLN wpada ranga
  faq: [
    { id: 'kupno', q: 'Jak Coś Kupić?', icon: 'koszyk', channel: 'products', a: '**Znajdź** coś dla siebie w __ofercie__ i kliknij **Kup Teraz**.\nReszta **dzieje się** na __Twoim tickecie__.' },
    { id: 'platnosc', q: 'Czym Mogę Zapłacić?', icon: 'karta', channel: 'payments', a: '**Wszystkie metody** i prowizje są na __kanale z płatnościami__.\nWpłacasz **tylko** na dane z __ticketa__!' },
    { id: 'czas', q: 'Kiedy Dostanę Produkt?', icon: 'zegar', a: '**Zaraz** po __wpłacie__, prosto na Twój **ticket**.\nCisza? Kliknij tam __Powiadom Zespół__.' },
    { id: 'odbior', q: 'Produkt Jest, Co Dalej?', icon: 'tak', a: '**Sprawdź** go __od razu__ i kliknij **Potwierdzam Odebranie Produktu**.\nMasz na to {confirmH}.' },
    { id: 'reklamacja', q: 'Coś Nie Działa, Pomożecie?', icon: 'gwarancja', channel: 'tickets', a: '**Jasne!** Otwórz ticket __Produkt Nie Działa__ i wrzuć **screen** albo nagranie.' },
    { id: 'zwrot', q: 'Czy Dostanę Zwrot?', icon: 'zwrot', channel: 'rules', a: '**Nie dostarczymy** produktu? Oddajemy __całą wpłatę__.\nBan za **Twoje działania** to __nie reklamacja__.' },
    { id: 'legit', q: 'Skąd Wiem, Że Jesteście Legit?', icon: 'legit', channel: 'trust', a: '**Zobacz** legitki i opinie __innych klientów__.\nI pamiętaj: **nigdy** nie bierzemy wpłat na __PV__!' },
    { id: 'znizka', q: 'Jak Zgarnąć Zniżkę?', icon: 'procent', channel: 'drop', a: '**Losujesz** raz na {dropH}, a wyłowić możesz nawet __{dropMax}__!' },
    { id: 'ranga', q: 'Jak Zdobyć Wyższą Rangę?', icon: 'medal', channel: 'clientPanel', a: '**Rangi** wpadają same za __łączne zakupy__.\n**Stały Klient** jest od {regular}, a **VIP** od {vip}.' },
    { id: 'ekipa', q: 'Jak Dołączyć Do Ekipy?', icon: 'kadra', channel: 'recruit', a: '**Wybierz** stanowisko na __rekrutacji__ i wyślij **podanie**.' },
    { id: 'oszust', q: 'Jak Zgłosić Oszusta?', icon: 'oszust', channel: 'tickets', a: '**Otwórz** ticket __Zgłaszam Oszusta__ i napisz, **co się stało**.' },
    { id: 'zapas', q: 'Co, Jak Serwer Zniknie?', icon: 'tarcza', channel: 'backup', a: '**Spokojnie**, mamy __serwer zapasowy__. Dołącz do niego **już teraz**!' },
    { id: 'wplaty', q: 'Po Co Są Wpłaty Na Projekt?', icon: 'serce', channel: 'donate', a: '**Dobrowolnie** wspierasz __rozwój serwera__.\nTo **nie jest** zakup, więc nie dostajesz za to __produktu__.' },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body) + 1 szare zdanie na dole (cta).
  texts: {
    errors: {
      generic: 'Ups, **fala** coś nam __zmyła__! Spróbuj **za chwilę**.',
      noDb: 'Baza **nie odpowiada**. Spróbuj __za minutę__.',
      noAdmin: 'To jest **tylko dla __administracji__**.',
      noOwner: 'To jest **tylko dla __właściciela__**.',
      noStaff: 'To jest **tylko dla __obsługi__**.',
      noMod: 'To jest **tylko dla __moderacji__**.',
      noSeller: 'To jest **tylko dla __sprzedawców__**.',
      noTeam: 'To jest **tylko dla __naszej ekipy__**.',
      noClose: 'Ticket zamyka **tylko __nasza ekipa__**.',
      blacklisted: 'Jesteś na naszej **__blackliście__**.',
      self: 'Na **swoim koncie** tego __nie zrobisz__.',
      cooldown: '**Spokojnie!** Możesz znowu {when}.',
      closed: '**Nowe zamówienia** są na chwilę __wstrzymane__.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
      old: 'To jest już **nieaktualne**. Zajrzyj na __nowy panel__!',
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
      body: '**Słońce**, __promki__ i **najlepsze ceny** czekają już na __naszej plaży__! Została Ci tylko **weryfikacja** - policzysz jedno __proste działanie__ i od razu widzisz **wszystkie kanały**.',
      info: 'Przed Wejściem', // tytuł działu z danymi na panelu (na każdym panelu tak samo)
      cta: '**Kliknij** przycisk **__poniżej__** i wskakuj do nas!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin Serwera',
      body: '**Zanim** rozłożysz u nas __ręcznik__, rzuć okiem na **zasady**. To tylko __minutka__, a dzięki temu każdy ma tu **pełny luz** i __spokojne zakupy__!',
      info: 'Najważniejsze',
      top: [ // trzy zasady widoczne od razu na panelu
        { icon: 'osoby', text: '**Szanuj** innych - zero __wyzwisk__.' },
        { icon: 'ticket', text: '**Kupujesz** tylko przez __ticket__.' },
        { icon: 'zakaz', text: '**Reklama** na PV = __ban__.' },
      ],
      cta: '**Wybierz** regulamin z listy **__poniżej__**!',
      placeholder: 'Wybierz Regulamin Z Listy!',
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #witamy i #zaproszenia
      check: 'Zerknij na __nasz__ regulamin',
      open: 'Otwórz',
      note: 'Zanim coś __zgarniesz__ - sprawdź __nasz__ **regulamin**.',
    },
    welcome: {
      title: 'Witamy',
      body: '**Cześć {user}**! Super, że **wpadasz** na __naszą plażę__!',
      body2: '**Zanurkuj** w {channel} - __najlepsze ceny__ już na Ciebie **czekają**!',
      remind: '**Pamiętaj**, że za __łamanie__ **regulaminu** leci __ban__.',
      count: 'Witamy na plaży! Osoba nr {n}', // wyłączony przycisk pod powitaniem
    },
    invites: {
      title: 'Zaproszenie',
      known: '{user} **wpada do nas** z __zaproszenia__ od **{inviter}**, a na koncie jest tam już {n}!',
      unknown: '{user} **wpada do nas**, ale __nie wiadomo__, z czyjego **zaproszenia**.',
      fake: '{user} **wpada do nas** od **{inviter}**, ale to __świeże konto__, więc **zaproszenie** się **__nie liczy__**.',
      hope: '**Rozgość się**, Twój leżak już **__czeka__**!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** sprowadza na naszą plażę __najwięcej osób__? Może to właśnie **Ty** jesteś teraz na __fali__? Wyślij znajomym swoje **zaproszenie** i wskakuj na __podium__!',
      info: 'Najlepsi',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź swoje __miejsce__!',
      button: 'Kliknij, aby sprawdzić zaproszenia!',
    },
    products: {
      title: 'Nasze Produkty',
      offer: 'Oferta {name}', // nagłówek po wybraniu kategorii
      body: '**Brakuje Ci** __Nitro__ albo **Robuxów**? A może szukasz __serialu__ na **leniwy wieczór**? U nas **__złowisz wszystko__**, a zakupy robisz w __jednym miejscu__ i prosto z **leżaka**!',
      info: 'Nasza Oferta',
      cta: '**Wybierz** kategorię, która Cię **__interesuje__**!',
      placeholder: 'Wybierz Kategorię Produktu!',
      placeholderOffer: 'Wybierz Ofertę Dla Siebie!', // menu po wybraniu kategorii
      placeholderOther: 'Zobacz Inną Ofertę!', // menu pod produktami
      ctaOffer: '**Wybierz** ofertę z listy __**poniżej**__!',
      ctaBuy: '**Wybierz** produkt i **kliknij** __Kup Teraz__!',
      under: { // dopisek pod panelem
        search: '**Nie widzisz** czegoś w ofercie? Wpisz to na {channel}!',
        restock: '**Nowe dostawy** przypływają na {channel}!',
      },
      // widoki po kliknięciu (prywatne)
      buy: 'Kup Teraz',
      reserved: 'Rezerwacja', // ostatnie sztuki są właśnie na czyimś tickecie
      sold: 'Wyprzedane',
      notify: 'Powiadom Mnie', // przycisk przy wyprzedanym produkcie
      best: 'Bestsellery',
      bestBody: '**Te produkty** schodzą u nas __najszybciej__ w ostatnich **30 dniach**!',
      photos: 'Zobacz Zdjęcia',
      back: 'Powrót Do Kategorii',
      backOffer: 'Powrót Do Oferty',
      gone: '**Tego** już __nie ma__ w ofercie.',
      none: '**Na razie** są tu same __muszelki__. Zajrzyj __za chwilę__!',
      reservedLong: '**Ostatnie sztuki** są właśnie na __czyimś tickecie__. Zajrzyj **za chwilę**!',
      soldLong: '**Wyprzedane!** Gdy przypłynie __nowa dostawa__, napiszemy na {channel}.',
    },
    search: {
      title: 'Wyszukaj Produkt',
      body: '**Nie chce Ci się** nurkować przez __całą ofertę__? **Wpisz** nazwę albo samo jedno __słowo__, a my od razu **__wyłowimy__** dla Ciebie to, co **pasuje**!',
      info: 'Co Znajdziesz',
      cta: '**Kliknij** przycisk **__poniżej__** i podaj, czego __szukasz__!',
      button: 'Kliknij, aby wyszukać produkt!',
      none: '**Nie mamy** nic takiego jak {q}. **Zapytaj** na __tickecie__ - może uda się to __wyłowić__!',
    },
    payments: {
      title: 'Metody Płatności',
      body: '**BLIK, PayPal** czy __krypto__? Płacisz tak, jak Ci **__wygodnie__**, nawet prosto z __leżaka__! Dane do wpłaty dostajesz **tylko** na swoim __tickecie__.',
      cta: '**Wybierz** coś na {channel} i __płyń__ na **ticket**!',
      fees: 'Prowizje', // nagłówek listy metod
      calc: 'Policz Kwotę', // przycisk kalkulatora
      min: '(min. {min})',
      // karta z danymi sprzedawcy na tickecie
      data: 'Dane Do Płatności',
      seller: 'Dane **sprzedawcy**: {seller}',
      copy: 'Kopiuj',
      ping: 'Ping',
    },
    tickets: {
      title: 'Stwórz Ticketa',
      body: '**Kusi Cię** coś z naszej __oferty__? A może **zakup** __nie działa__ i **przyda się** __pomoc__? Napisz, o co chodzi, a **ekipa** do Ciebie __podpłynie__!',
      info: 'Nasza Pomoc',
      cta: '**Wybierz** kategorię **__poniżej__**, a my **ogarniemy __resztę__**!',
      placeholder: 'Wybierz Kategorię Ticketa!',
    },
    lc: {
      title: 'Legit Check',
      yes: 'Zakup został potwierdzony.',
      no: 'Zakup nie został potwierdzony.',
      // „Potwierdź Odbiór” na tickecie po „Zrealizowano”
      confirmTitle: 'Potwierdź Odbiór',
      done: '{user}, Twoje zamówienie jest już **__gotowe__**!',
      time: 'Masz **{h}** (do {time}), żeby __kliknąć__ przycisk **poniżej**.',
      after: 'Bez tego **legit check** poleci jako __niepotwierdzony__.',
      wrong: 'Coś **nie gra**? __Napisz tutaj__, zanim potwierdzisz!',
      button: 'Potwierdzam Odebranie Produktu',
      clicked: 'Odbiór Potwierdzony',
      onlyClient: 'Odbiór potwierdza **tylko __osoba kupująca__**.',
      // po kliknięciu
      thanksTitle: 'Odbiór Potwierdzony',
      thanks: 'Dzięki {user}! Odbiór **__potwierdzony__**.',
      link: 'Twój **legit check** czeka tutaj: {channel}',
      closing: 'Ticket **zamknie się** {when}.',
      // przypomnienie po godzinie i PV
      remind: '{user}, produkt **działa**? Na __potwierdzenie__ masz jeszcze czas - do końca {when}!',
      dm: '**Produkt** czeka na __odbiór__! Sprawdź go i **potwierdź** na tickecie do {time}!',
      expired: '**Legit check** poleciał jako __niepotwierdzony__.',
    },
    // „Ticket Rozliczony” (leci na ticket zaraz po „Zrealizowano”) i zamykanie przez sprzedawcę
    settled: {
      title: 'Ticket Rozliczony',
      body: '{user}, wszystko **__rozliczone__**. Dzięki za **zakupy** na __naszej plaży__!',
      points: [
        { icon: 'zakaz', text: '**Niepotwierdzony** legit check = __blacklista__.' },
        { icon: 'zwrot', text: '**Cofnięta** wpłata = __blacklista__.' },
        { icon: 'support', text: '**Produkt** padnie? Zgłoś to na {channel}.' },
      ],
      close: '{user}, możesz już **zamknąć** ten __ticket__!', // do sprzedawcy, gdy legitka już wisi
      dmCta: '**Zamknij** ticket i wpisz, __ile zarabiasz__!', // dopisek pod „Nowy Legit Check” na PV
      dm: '**Legitka** już wisi. Zamknij ticket i wpisz, __ile zarabiasz__!', // przypomnienie na PV sprzedawcy
      first: '**Najpierw** oznacz zamówienie jako __zrealizowane__!',
      bad: '**Zarobek** wpisz jako liczbę, np. __12.50__.',
      tooMuch: '**Zarobek** nie może być większy niż kwota od klienta, czyli {amount}.',
      saved: '**Zarobek zapisany:** {amount}. Ticket zamknie się __sam__ po **potwierdzeniu odbioru** albo gdy minie czas.',
      waiting: '**Zarobek zapisany:** {amount}. Klient czeka na __odpowiedź__ - odpisz mu i zamknij ticket **jeszcze raz**.',
    },
    reviews: {
      title: 'Wystaw Opinię',
      body: '**Zakupy** poszły jak po __spokojnej wodzie__? **Napisz** innym, czy **__warto__** do nas wpaść! Każda __opinia__ pomaga nam robić **jeszcze lepszy** sklep.',
      info: 'Nasze Oceny',
      cta: '**Kliknij** przycisk **__poniżej__** i oceń swoje __zakupy__!',
      button: 'Kliknij, aby wystawić opinię!',
      none: '**Opinię** wystawisz po swoim __pierwszym zakupie__!',
      pick: '**Wybierz** sprzedawcę, u którego były __zakupy__!',
      placeholder: 'Wybierz Sprzedawcę Z Listy!',
    },
    kadra: {
      title: 'Nasza Kadra',
      body: '**Chcesz wiedzieć**, kto stoi za __barem__ i wydaje Twoje **zamówienia**? Każda osoba z ekipy ma swoją __kartę__, a na niej **legitki**, __opinie__ i to, **co sprzedaje**!',
      info: 'Nasza Ekipa',
      cta: '**Kliknij** przycisk **__poniżej__** i wybierz osobę z __listy__!',
      button: 'Kliknij, aby poznać naszą kadrę!',
      pick: '**Wybierz** sprzedawcę z listy **__poniżej__**!',
      placeholder: 'Wybierz Sprzedawcę Z Listy!',
      gone: 'Ta osoba **już** u nas __nie sprzedaje__.',
      fresh: '**Nowa** osoba w ekipie, __pierwsze zamówienie__ jeszcze **przed nami**!',
      reviews: 'Opinie Klientów',
      card: 'Karta Sprzedawcy',
      back: 'Cała Kadra',
    },
    recruit: {
      title: 'Rekrutacja',
      body: '**Lubisz** __pomagać__, **sprzedajesz** albo **kręcisz** __filmiki__? W ekipie czeka na Ciebie wolny **__leżak__**! Wypełnij krótkie __podanie__, a my damy Ci znać na **tickecie**.',
      info: 'Kogo Szukamy',
      cta: '**Wybierz** stanowisko z listy **__poniżej__**!',
      placeholder: 'Wybierz Stanowisko Dla Siebie!',
      open: 'Szukamy',
      closed: 'Mamy Komplet',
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
      badLc: '**Ilość legitek** wpisz jako liczbę, np. __80__.',
      badFile: '**Screeny** dodaj jako __zdjęcia__.',
      minFollow: '**Na to stanowisko** potrzebujesz min. {n}.',
      badFollow: '**Liczbę obserwujących** wpisz jako liczbę, np. __1500__.',
      badProfile: '**Link** wklej w całości, np. __https://tiktok.com/@nick__.',
      // decyzja
      accepted: '**Gratulacje!** Witamy na pokładzie __naszej ekipy__ jako **{name}**!',
      sellerCta: '**Dodaj** swoje dane do płatności na {channel}, a klienci będą mieli __gdzie płacić__!',
      mediaCta: '**Wrzucaj** swoje filmy na {channel}!',
      rejected: '**Dzięki** za podanie, ale tym razem __się nie udało__.',
    },
    restock: {
      title: 'Restock',
      body: '**Nowa dostawa** właśnie do nas __przypłynęła__! Bierz, zanim **__odpłynie__**!',
      info: 'Co Doszło',
      button: 'Złóż Zamówienie',
      pings: 'Otrzymuj Pingi',
    },
    // Panel Ownera → Auto Ping
    autoPing: {
      title: 'Auto Ping',
      body: '**Po** „Zrealizowano” klient dostaje __ping__ na tych kanałach, a po {time} **znika**.',
      cta: '**Zaznacz** kanały na liście **__poniżej__**!',
      placeholder: 'Wybierz Kanały Do Pingu!',
      sent: '**Poszło!** Ping był na {n}.',
      none: '**Nie udało się** wysłać pingu. Sprawdź, czy bot __widzi__ te kanały.',
    },
    promo: {
      title: 'Promocja',
      body: '**Fala zniżek** właśnie do nas __dopłynęła__! Ceny są już **niższe**, więc bierz, zanim __odpłynie__!',
      cta: '**Kliknij** przycisk **__poniżej__** i łap, póki __trwa__!',
      what: 'Co Jest Taniej',
      prices: 'Nowe Ceny',
      show: 'Zobacz Ofertę',
      all: 'Cała Oferta',
      ended: 'Promocja Zakończona',
      endedBody: '**Ta fala** już __odpłynęła__. Następna wpadnie na **ten kanał**!',
      // Panel Ownera → Promocje
      empty: '**Nie ma** teraz żadnej __promocji__.',
      double: '**Na to** trwa już __promocja__. Najpierw ją **zakończ**.',
      code: '**Przy promocji** wylosowana zniżka __nie działa__. Usuń kod i **spróbuj jeszcze raz**.', // tylko gdy promo.withCodes = false
    },
    // „Powiadom Mnie” przy wyprzedanym produkcie
    notify: {
      title: 'Powiadom Mnie',
      on: '**Mamy to!** Gdy {name} znowu __przypłynie__, od razu piszemy do Ciebie na **PV**.',
      off: '**Gotowe!** O {name} już __nie napiszemy__.',
      already: '**Dobra wiadomość!** {name} jest już __dostępny__.',
      max: '**Czekasz** już na {n} produktów. Wypisz się z któregoś, żeby __dodać__ następny.',
      dmTitle: 'Dostawa Dopłynęła',
      dm: '**Dobra wiadomość!** {name} znowu jest __u nas__. Bierz, zanim ktoś Cię **wyprzedzi**!',
      dmCta: '**Kliknij** przycisk **__poniżej__** i złóż __zamówienie__!',
      dmButton: 'Zobacz Produkt',
    },
    calculator: {
      title: 'Kalkulator',
      bad: '**Kwotę** wpisz jako liczbę do {max}, np. __50__.',
      again: 'Policz Jeszcze Raz',
    },
    raport: { title: 'Raport Dnia' },
    client: {
      title: 'Panel Klienta',
      body: '**Ile kaski** popłynęło już u nas na __zakupy__? A może **ciekawi Cię**, kto siedzi na __szczycie__ **topki**? Tu masz całą swoją __historię__ i **rangi**, które wpadają __same__!',
      info: 'Rangi Za Zakupy',
      again: 'Kup Ponownie',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __sprawdzić__!',
      placeholder: 'Wybierz, Co Chcesz Sprawdzić!',
      pickOrder: 'Wybierz Zakup, Żeby Zobaczyć Więcej!',
      back: 'Wszystkie Zakupy',
      lc: 'Zobacz Legitkę',
    },
    drop: {
      title: 'Wylosuj Zniżkę',
      body: '**Płynie** do Ciebie dziś __szczęście__? Raz na **`{h}h`** otwierasz muszlę i **wyławiasz** zniżkę na __dowolny__ **produkt**! Kod wpisujesz potem przy __zakupie__.',
      info: 'Co Możesz Wyłowić',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź, co __jest w środku__!',
      button: 'Kliknij, aby wylosować zniżkę!',
      count: 'Losuje z nami już {n}!',
    },
    media: {
      title: 'Panel Media',
      body: '**Masz** nowy film o __BeachShop__? **Puść go** na fali i pokaż **__całemu serwerowi__**! Wystarczy sam __link__, a karta filmu zrobi się **od razu**.',
      info: 'Nasze Filmy',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
      films: 'Nasze Filmy',
      noMedia: 'To jest **tylko dla rangi __Media__**.',
      badLink: '**Wklej** cały link do filmu z: {sites}.',
      badTitle: '**Wpisz** __tytuł__ filmu.',
      badImage: '**Miniaturkę** dodaj jako __zdjęcie__.',
      double: '**Ten film** już u nas __wisi__.',
      sent: '**Film** jest już na {channel}!',
      empty: '**Nie ma** tu jeszcze żadnego __filmu__.',
      noTeam: '**Nikt** nie ma jeszcze rangi __Media__.',
    },
    partners: {
      title: 'Partnerstwa',
      body: '**Masz** swój serwer i brakuje na nim __ludzi__? **Zróbmy** razem **__większą falę__**! Wymieniamy się __reklamami__ i rośniemy **obok siebie**.',
      info: 'Na Czym To Polega',
      points: [
        { icon: 'megafon', text: '**Twoja** reklama ląduje na __tym kanale__.' },
        { icon: 'wspolpraca', text: '**Nasza** ląduje na __Twoim serwerze__.' },
        { icon: 'osoby', text: '**Resztę** ustalamy na __tickecie__.' },
      ],
      cta: '**Kliknij** przycisk **__poniżej__** i opowiedz o __swoim serwerze__!',
      button: 'Kliknij, aby zgłosić partnerstwo!',
    },
    backup: {
      title: 'Serwer Zapasowy',
      body: '**A co**, jeśli ten serwer kiedyś __zatonie__? **Spokojnie**, mamy już gotową **__drugą plażę__**!',
      cta: '**Kliknij** przycisk **__poniżej__** i dołącz __już teraz__!',
      button: 'Dołącz Na Serwer Zapasowy',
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
    faq: {
      title: 'FAQ',
      body: '**Coś** Cię __nurtuje__? Spokojnie, na **najczęstsze pytania** mamy już __gotowe odpowiedzi__! Nie ma tam Twojego? **Napisz** do nas na __tickecie__.',
      info: 'Szybka Pomoc',
      cta: '**Wybierz** pytanie z listy **__poniżej__**!',
      placeholder: 'Wybierz Pytanie Z Listy!',
      other: 'Mam Inne Pytanie', // otwiera ticket „Pomoc”
      open: 'Zobacz Kanał',
      gone: '**Tego pytania** już __nie ma__.',
      empty: '**Nie ma** jeszcze żadnych __pytań__.',
      full: '**Więcej** niż `25` pytań __się nie zmieści__.',
    },
    donate: {
      title: 'Wpłaty Na Projekt',
      body: '**Podoba Ci się** na __naszej plaży__? **Dorzuć** coś do skarbonki i pomóż nam **__rosnąć__**! Każda wpłata to wsparcie na __rozwój__ **serwera**.',
      info: 'Skarbonka',
      cta: '**Kliknij** przycisk **__poniżej__** i wesprzyj __projekt__!',
      button: 'Wesprzyj Projekt',
      top: 'Topka Wspierających',
      goal: 'Zbieramy Na',
      raised: 'Zebrane',
      note: 'To dobrowolne wsparcie, a nie zakup produktu',
      anon: 'Anonimowo',
      data: 'Dane do **wpłaty** na __projekt__:',
      badAmount: '**Kwotę** wpisz jako liczbę od {min} do {max}.',
      noLinks: 'Wpisz wiadomość **bez** __linków__.',
      thanks: '**Dzięki!** Z takim wsparciem __płyniemy__ jeszcze **szybciej**!', // pod kartą na kanale
      ticket: '**Wielkie dzięki** <@{user}>! Twoje wsparcie {amount} jest już __na liście__: {channel}',
      closing: 'Ticket **zamknie się** {when}.',
      reached: '**Mamy to!** Zebraliśmy {amount} na {goal}. Dzięki **__wszystkim__** za wsparcie!',
      empty: '**Lista** jest jeszcze __pusta__. **Zacznij** ją jako __pierwsza osoba__!',
      double: '**Ta wpłata** jest już __potwierdzona__.',
      noData: '**Dodaj** dane do wpłat, a bot sam __wyśle__ je na **ticket**.',
      noField: '**Brakuje** danych do {method}. Uzupełnisz je w __Panelu Ownera__.',
    },
    proposals: {
      title: 'Propozycje',
      body: '**Czegoś** Ci u nas __brakuje__? **Rzuć** pomysł na wodę, a reszta serwera na niego **__zagłosuje__**! Te z największą liczbą __głosów__ bierzemy **pod uwagę**.',
      info: 'Wasze Pomysły',
      cta: '**Kliknij** przycisk **__poniżej__** i opisz swój __pomysł__!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    pings: {
      title: 'Wybierz Pingi',
      body: '**Nie chcesz**, żeby __restock__ albo darmowe **Nitro** odpłynęło bez Ciebie? Weź swoje __pingi__ i miej **pierwszeństwo**!',
      cta: '**Wybierz** pingi z listy **__poniżej__**, a drugim wyborem je __wyłączysz__!',
      info: 'Do Wyboru',
      placeholder: 'Wybierz Swoje Pingi!',
    },
    trust: {
      title: 'Czy Legit',
      body: '**Pierwszy raz** u nas i __nie wiesz__, czy **woda** jest ciepła? Nie musisz wierzyć nam na __słowo__ - zerknij na **liczby** i zobacz, co mówią __inni__!',
      info: 'Fakty O Nas',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź __dowody__!',
      lc: 'Legit Checki',
      reviews: 'Opinie Klientów',
      votes: 'Zaznacz Reakcję',
    },
    legit: {
      title: 'Zaznacz Reakcje',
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
    stats: { title: 'Statystyki', people: 'Społeczność', shop: 'Sklep', trust: 'Zaufanie', thanks: '**Dzięki**, że __płyniecie__ **z nami**!' },
    dailyStats: { title: 'Dzienne Statystyki', people: 'Ruch Na Plaży', shop: 'Zakupy', best: 'Rekordy', thanks: '**Dzięki**, że __wpadacie__ **na plażę**!' },
    // title = nagłówek karty osoby, panel = wiadomość na dole kanału
    blacklist: {
      title: 'Blacklista',
      panel: {
        title: 'Blacklista',
        body: '**Ktoś** kusi Cię __super dealem__, a Ty **masz** __wątpliwości__? Sprawdź, czy nie siedzi na **naszej liście**, zanim wyślesz mu __kasę__!',
        info: 'Nasza Lista',
        cta: '**Kliknij** przycisk **__poniżej__** i sprawdź tę __osobę__!',
      },
    },
    scam: {
      title: 'Oszust',
      panel: {
        title: 'Oszuści',
        body: '**Rekin** wziął Twoją __kasę__ i **odpłynął**? Zgłoś go, zanim __ugryzie__ **następną osobę**! Wystarczy __nick__ albo **ID** i krótki opis.',
        info: 'Nasza Lista',
        cta: '**Kliknij** przycisk **__poniżej__** i sprawdź albo __zgłoś__ osobę!',
      },
    },
    check: {
      title: 'Sprawdź Osobę',
      button: 'Sprawdź Osobę',
      report: 'Zgłoś Oszusta',
      clean: '{user} **nie ma** na żadnej __liście__.',
      empty: '**Wybierz** osobę albo wpisz jej __ID__.',
      badId: '**ID** to same cyfry, np. `123456789012345678`.',
    },
    rynek: {
      title: 'Czat To Nie Rynek',
      body: '**Na plaży __nie handlujemy__ - ani kupno, ani sprzedaż na czacie**',
      points: [
        '**Oferty kupna i sprzedaży** na czacie od razu **znikają**, a na **PV** nikt Ci __nie pomoże__.',
        'Za **reklamę**, **podbieranie klientów** i **pośrednictwo** bez zgody administracji leci **przerwa albo ban**.',
        '__Chcesz__ **coś zgarnąć**? Wpadaj na {channel}!',
      ],
    },
    automod: {
      link: '{user}, **linków** tu __nie wrzucamy__!',
      reklama: '{user}, **reklamy** innych miejsc tu __nie przejdą__!',
      everyone: '{user}, **nie pingujemy** tu __wszystkich__!',
      handel: '{user}, **czat** to __nie rynek__! Zakupy robisz na **tickecie**.',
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
      title: 'Panel Sprzedawcy',
      body: '**Ciekawi Cię**, ile już __wpadło do sieci__? A może **czas odświeżyć** __dane__ do płatności? Zerknij też, czy ktoś nie czeka na __ticket__!',
      info: 'Co Się Dzieje',
      top: 'Topka Sprzedawców',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
      start: '**Dodaj** swoje dane do płatności na {channel}, a klienci będą mieli __gdzie płacić__!', // PV dla nowej osoby
    },
    settlements: {
      title: 'Rozliczenia',
      pay: 'Zapłać LTC',
      txid: 'Podaj TXID',
      empty: '**Nie ma** jeszcze żadnych __sprzedawców__.',
    },
    settlePanel: {
      title: 'Panel Rozliczeń',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
    owner: {
      title: 'Panel Ownera',
      body: '**Przypłynęła** nowa __dostawa__ do oferty? A może **bierzesz** kogoś na pokład **__naszej ekipy__**? Cały __sklep__ ustawisz **stąd**, bez grzebania w plikach!',
      info: 'Dzisiaj W Sklepie',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
  },
};
