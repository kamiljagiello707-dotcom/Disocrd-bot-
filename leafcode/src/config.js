// 🍂 LeafCode︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (cennik ze zdjęciami, tickety, LC, opinie, portfolio, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam. Ton tekstów: firmowy – krótko, konkretnie i bez slangu.

const env = process.env;

// 🍂 pomarańczowe emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🍂', strzalki: '»', powrot: '↩️', dalej: '▶️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '🧡', kciuk: '👍', kciuk_dol: '👎', kadra: '💼', gwiazda: '⭐', wspolpraca: '🤝',
  koszyk: '🛒', metka: '🏷️', pudelko: '📦', gwarancja: '♻️', pieniadze: '💵', portfel: '👛', procent: '💯', zwrot: '↩️', karta: '💳', restock: '📅',
  kod: '💻', klawiatura: '⌨️', kalkulator: '🧮', portfolio: '🗂️', kolejka: '📋',
  blik: '📱', ltc: '🪙', krypto: '🪙', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', skrill: '👛', zen: '💳', revolut: '💳', bank: '🏦',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', wyjscie: '🚪', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  megafon: '📢', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', prezent: '🎁', konfetti: '🎉', kostka: '🎲', ogien: '🔥', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷',
  // ikonki usług (Panel ownera → Cennik i usługi → do wyboru przy kategorii i ofercie)
  p_bot: '🤖', p_strona: '🌐', p_grafika: '🎨', p_serwer: '🗄️', p_dodatki: '🧩', p_pakiety: '📦', p_custom: '✨', p_panel: '🖥️', p_emotki: '🙂', p_setup: '🛠️', p_hosting: '☁️', p_sklep: '🏪', p_wymiana: '💱',
  p_rakieta: '🚀', p_domena: '🔗', p_wsparcie: '🛟', p_baza: '🗃️', p_api: '🔌', p_animacja: '🎞️', p_wizytowka: '🪪', p_gra: '🎮', p_ai: '🧠', p_jezyk: '🔤', p_ekspres: '⚡', p_inne: '🧩',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'LeafCode',
  dbName: 'leafcode', // nazwa bazy – link w MONGODB_URI może być ten sam co w innym bocie, dane i tak trafią tutaj
  slogan: 'Boty, strony i grafika',
  brandText: 'LeafCode', // marka w tekście i stopce („LeafCode™ © 2026”)
  brandMark: '™', // znak za nazwą ('' = bez)
  brandEmoji: '🍂', // emotka marki: kategorie, nazwa serwera, status
  serverName: '🍂ヽLeafCode™ヽBoty, strony i grafika', // nazwa serwera, dokładnie taka. Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy

  // ───────────── WYGLĄD PANELI ─────────────
  // 'ikona' = tytuł z ikonką działu, a pod nim szara linijka z marką  •  'ramka' = tytuł w ramce: „LeafCode™ × Stwórz ticket”
  headerStyle: 'ikona',
  headerLine: '{marka}︲{slogan}', // szara linijka pod tytułem na panelach z banerem ('' = bez)
  headerWidth: { big: 54, small: 64 }, // tylko przy 'ramka': ile znaków mieści nagłówek na komputerze – z tego bot liczy, ile spacji dać, żeby stał na środku (0 = od lewej)
  letters: false, // ozdobne litery ɑ ε ι w wiadomościach: false = zwykłe (tak jak teraz) • 'nazwy' = tytuły działów i nazwy danych • 'zawsze' = każde a, e, i
  nameLetters: false, // to samo w nazwach kanałów i kategorii
  menuEmoji: '', // emotka przed „Wybierz…” w menu ('' = bez)
  color: 0xff7a00, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu

  // ───────────── NAZWY NA SERWERZE ─────────────
  channelSep: '│', // „🎫│stwórz-ticket”
  channelJoin: '-', // zamiast spacji w nazwach kanałów
  categoryStyle: '{emoji} LeafCode™ ︱ {name}', // nazwa kategorii
  roleStyle: 'LeafCode ︱ {name}', // nazwa rangi; na końcu ikonka z ikony-rang/ (serwer od 2. poziomu boostów), a niżej zwykłe emoji
  roleIcons: true, // false = bot nie rusza ikonek rang i zawsze daje emoji
  counterStyle: '→{n}', // licznik w nazwie kanału: „✅│legit-checki→165”
  ticketSep: '│', // kanały ticketów „💻│zamowienie-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, w której liczą się kwoty
  botNick: '🍂ヽLeafCode™ヽStudio', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  autoAvatar: true, // bot sam ustawia sobie avatar z assets/avatar.gif (animowany) albo avatar.png (false = zostaje ten z Developer Portal)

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
    prefix: 'lc_', // nazwy emotek aplikacji: lc_ticket_3f9a… (podmieniasz plik w emotki/ → bot sam wgra nową)
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },
  // ikonka przy tytule panelu: pierwsza pasująca linia (początek słowa z tytułu → klucz emotki), a gdy nic nie pasuje – logo
  headerIcons: [
    ['weryfikac', 'weryfikacja'], ['witamy|powitan', 'osoby'], ['regulamin', 'regulamin'], ['faq|pytan', 'pytajnik'], ['zaprosze', 'zaproszenie'], ['zmian', 'zmiana'],
    ['wycen|kalkulator|koszt', 'kalkulator'], ['portfolio|realizacj|projekt klienta', 'portfolio'], ['kolejk|zleceni', 'kolejka'], ['terminy|termin', 'kalendarz'], ['promocj', 'ogien'], ['rabat|kod', 'procent'],
    ['wyszuk|wynik|sprawdź', 'lupa'], ['cennik|usług|cen', 'metka'], ['płatno|wpłat|przelew', 'karta'], ['rozlicze|zarob|raport|obrót|zwrot', 'pieniadze'],
    ['transkrypt|podsumow|zamknię|zamykan', 'folder'], ['legit|odbi|potwierdz', 'legit'], ['zaufan', 'tarcza'], ['ocen|opini', 'gwiazda'], ['reakcj', 'kciuk'], ['statyst|dzienn', 'statystyki'],
    ['oszu', 'oszust'], ['blacklist|zawiesz|kwarantann', 'zakaz'], ['ochron|raid|atak|napraw|kopia|zapasow|link|bot|webhook|podszyw|konto', 'tarcza'],
    ['ranking|top', 'topka'], ['ranga|awans|gratul', 'medal'], ['degradac', 'degradacja'], ['rekrutac|podani|zesp|współprac|partner', 'kadra'], ['konkurs|nagrod|wygran', 'prezent'],
    ['ogłosz|informacje vip', 'megafon'], ['powiadom|przypomn|wezwan|ping|odpowied', 'dzwonek'], ['propozycj', 'zarowka'], ['panel klienta|profil', 'portfel'], ['panel developera', 'kod'], ['panel ownera', 'korona'],
    ['zamówien', 'koszyk'], ['ticket|zgłosz|przejęci', 'ticket'], ['czat', 'czat'], ['gotowe', 'tak'], ['setup|ustawie', 'ustawienia'], ['uwaga', 'uwaga'], ['informacj', 'info'],
  ],

  // ───────────── BANERY (1500×500) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('powitania'), rules: baner('regulamin'), faq: baner('faq'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), giveaway: baner('konkursy'), pings: baner('powiadomienia'), kadra: baner('zespol'), recruit: baner('rekrutacja'), partners: baner('partnerstwa'), backup: baner('serwer-zapasowy'),
    products: baner('cennik-uslug'), search: baner('wyszukaj-usluge'), portfolio: baner('portfolio'), queue: baner('kolejka-projektow'), calculator: baner('kalkulator'), payments: baner('metody-platnosci'), restock: baner('wolne-terminy'), promo: baner('promocje'),
    tickets: baner('stworz-ticket'), transcript: baner('transkrypt'),
    // podsumowanie w tickecie: tk_<id typu> (config.tickets.types)
    tk_zamowienie: baner('ticket-zamowienie'), tk_wycena: baner('ticket-wycena'), tk_pomoc: baner('ticket-pomoc'), tk_reklamacja: baner('ticket-reklamacja'), tk_wspolpraca: baner('ticket-wspolpraca'), tk_nagroda: baner('ticket-nagroda'),
    tk_oszust: baner('ticket-zgloszenie'), tk_odwolanie: baner('ticket-odwolanie'), tk_rekrutacja: baner('ticket-podanie'),
    lc: baner('legit-check'), reviews: baner('opinie'), legit: baner('zaznacz-reakcje'), trust: baner('zaufanie'), dzienne: baner('dzienne-statystyki'), stats: baner('statystyki'),
    client: baner('panel-klienta'), drop: baner('wylosuj-rabat'), proposals: baner('propozycje'), blacklist: baner('blacklista'), scam: baner('oszusci'),
    seller: baner('panel-developera'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🍂 {name} | {slogan}', '💻 Zrealizowane projekty: {sold}', '✅ Legit checki: {lc}', '👥 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // Ikonka rangi = plik ikony-rang/<key>.png (podmień i zrób /setup), emoji = zapas dla serwera bez 2. poziomu boostów.
  // team = zespół (widzi komendy zespołu) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = sama nazwa, bez marki i emoji
  // booster = ranga, którą Discord sam daje za boosta (bot zmienia jej tylko nazwę i ikonkę) • old = poprzednie nazwy, po których bot ją pozna
  roles: [
    { key: 'owner', emoji: '👑', name: 'Właściciel', color: 0xff7a00, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '🍁', name: 'Współwłaściciel', color: 0xff9130, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '🛡️', name: 'Administrator', color: 0xf25c05, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '🔨', name: 'Moderator', color: 0xd9480f, hoist: true, team: true, mod: true },
    { key: 'support', emoji: '🛟', name: 'Support', color: 0xffb347, hoist: true, team: true },
    { key: 'helper', emoji: '💬', name: 'Młodszy Support', color: 0xffc97a, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0x9bd770, hoist: true, team: true },
    { key: 'designer', emoji: '🎨', name: 'Grafik', color: 0xe879a6, hoist: true, team: true }, // dodatek do rangi Developer (stanowisko „Grafik” w rekrutacji)
    { key: 'seller', emoji: '💻', name: 'Developer', color: 0x4cc38a, hoist: true, team: true }, // realizuje projekty: boty, strony, grafiki i serwery
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot daje je sam po zamówieniu
    { key: 'legend', emoji: '🏆', name: 'Klient Premium', color: 0xf5b700, hoist: true },
    { key: 'vip', emoji: '⭐', name: 'Klient VIP', color: 0xffd447, hoist: true },
    { key: 'booster', emoji: '💎', name: 'Booster', booster: true },
    { key: 'regular', emoji: '🤝', name: 'Stały Klient', color: 0xe8a15c, hoist: true },
    { key: 'client', emoji: '💼', name: 'Klient', color: 0xf2d0a9, hoist: true },
    { key: 'member', emoji: '✅', name: 'Zweryfikowany', color: 0xa9b1bd },
    // powiadomienia – każdy wybiera sam na #powiadomienia
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'pingRestock', name: 'ping.terminy', color: 0, raw: true },
    { key: 'pingPortfolio', name: 'ping.realizacje', color: 0, raw: true },
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x8b93a1 },
    { key: 'scammer', emoji: '🚨', name: 'Oszust', color: 0xd63c3c },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      seller / sellerWrite = developerzy czytają / piszą • team / teamWrite = cały zespół czyta / pisze
  //      vip / vipWrite / vipVoice = rangi z config.vipZone czytają / piszą / rozmawiają
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele • voice, teamVoice = głosowe dla wszystkich i dla zespołu
  // counter = żywa liczba w nazwie: „✅│legit-checki→165”, a przy typie stat w miejscu {n}; emotka kategorii: emoji (brak = 🍂)
  categories: [
    { key: 'catStats', emoji: '📊', name: 'Statystyki', type: 'stat', channels: [
      { key: 'statMembers', emoji: '👥', name: 'Osoby: {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statClients', emoji: '💼', name: 'Klienci: {n}', type: 'stat', voice: true, counter: 'clients' },
      { key: 'statProjects', emoji: '💻', name: 'Projekty: {n}', type: 'stat', voice: true, counter: 'sold' },
    ] },
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '🔐', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'start' },
      { key: 'faq', emoji: '❓', name: 'faq', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Informacje', type: 'public', channels: [
      { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      { key: 'giveaways', emoji: '🎁', name: 'konkursy', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'powiadomienia', type: 'public' },
      { key: 'kadra', emoji: '👔', name: 'nasz zespół', type: 'public' },
      { key: 'recruit', emoji: '📑', name: 'rekrutacja', type: 'public' },
      { key: 'partners', emoji: '🤝', name: 'partnerstwa', type: 'public' },
      { key: 'backup', emoji: '🛟', name: 'serwer zapasowy', type: 'public' },
    ] },
    { key: 'catShop', name: 'Usługi', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
      { key: 'products', emoji: '💻', name: 'cennik usług', type: 'public' },
      { key: 'search', emoji: '🔎', name: 'wyszukaj usługę', type: 'public' },
      { key: 'portfolio', emoji: '🎨', name: 'portfolio', type: 'public', counter: 'portfolio' },
      { key: 'queue', emoji: '📋', name: 'kolejka projektów', type: 'public' },
      { key: 'calculator', emoji: '🧮', name: 'kalkulator kosztów', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
      { key: 'restock', emoji: '📅', name: 'wolne terminy', type: 'public' },
      { key: 'deals', emoji: '🔥', name: 'promocje', type: 'public' },
    ] },
    { key: 'catClient', name: 'Strefa klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '👤', name: 'panel klienta', type: 'public' },
      { key: 'drop', emoji: '🎲', name: 'wylosuj rabat', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'ranking zaproszeń', type: 'public' },
      { key: 'proposals', emoji: '💡', name: 'propozycje', type: 'public' },
    ] },
    { key: 'catTrust', name: 'Zaufanie', type: 'public', channels: [
      { key: 'lc', emoji: '✅', name: 'legit checki', type: 'public', counter: 'lc' },
      { key: 'reviews', emoji: '⭐', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'trust', emoji: '🛡️', name: 'czy legit', type: 'public' },
      { key: 'legit', emoji: '📌', name: 'zaznacz reakcję', type: 'public', counter: 'legit' },
      { key: 'dailyStats', emoji: '📈', name: 'dzienne statystyki', type: 'public' },
      { key: 'stats', emoji: '📊', name: 'statystyki', type: 'public' },
    ] },
    { key: 'catSafe', name: 'Bezpieczeństwo', type: 'public', channels: [
      { key: 'blacklist', emoji: '⛔', name: 'blacklista', type: 'list' },
      { key: 'scam', emoji: '🚨', name: 'oszuści', type: 'list' },
    ] },
    { key: 'catVip', name: 'Strefa VIP', type: 'vip', channels: [
      { key: 'vipNews', emoji: '🌟', name: 'informacje vip', type: 'vip' },
      { key: 'vipChat', emoji: '💬', name: 'czat vip', type: 'vipWrite' },
      { key: 'vipVoice', emoji: '🎧', name: 'rozmowy vip', type: 'vipVoice', voice: true },
    ] },
    { key: 'catChat', name: 'Społeczność', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'showcase', emoji: '🧑‍💻', name: 'wasze projekty', type: 'write' },
      { key: 'codeHelp', emoji: '⌨️', name: 'pytania o kod', type: 'write' },
      { key: 'photos', emoji: '📷', name: 'zdjęcia', type: 'write' },
      { key: 'voice1', emoji: '🔊', name: 'Rozmowa 1', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🔊', name: 'Rozmowa 2', type: 'voice', voice: true },
      { key: 'voice3', emoji: '🎙️', name: 'Konsultacje', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', name: 'Developerzy', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '💻', name: 'panel developera', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '💬', name: 'czat developerów', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', name: 'Zespół', type: 'team', channels: [
      { key: 'teamNews', emoji: '📣', name: 'ogłoszenia zespołu', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '📈', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '💬', name: 'czat zespołu', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🎙️', name: 'Spotkania zespołu', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', emoji: '👑', name: 'Zarząd', type: 'admin', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'settlePanel', emoji: '🧮', name: 'panel rozliczeń', type: 'admin' },
    ] },
    { key: 'catLogs', emoji: '🗂️', name: 'Logi', type: 'admin', channels: [
      { key: 'trOrder', emoji: '📦', name: 'transkrypty zamówień', type: 'admin' },
      { key: 'transcripts', emoji: '📄', name: 'transkrypty pomocy', type: 'admin' },
      { key: 'proofs', emoji: '📎', name: 'dowody', type: 'admin' },
      { key: 'logTickets', emoji: '📨', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '🏅', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💵', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi zespołu', type: 'admin' },
      { key: 'logGuard', emoji: '🚨', name: 'logi ochrony', type: 'admin' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '📝', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🧰', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  ticketsAfter: 'catChat', // kategorie ticketów stoją zaraz pod tą kategorią, a niżej już tylko kanały zespołu
  // kategorie na tickety (każda ma swoje typy) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkOrder', emoji: '💻', name: 'Zamówienia', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkQuote', emoji: '📐', name: 'Wyceny', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkHelp', emoji: '🛟', name: 'Pomoc', roles: ['admin', 'mod', 'support', 'helper', 'trial'] },
    { key: 'tkReport', emoji: '🚨', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkRecruit', emoji: '📑', name: 'Rekrutacja', roles: ['admin'] }, // podania czyta tylko administracja
    { key: 'tkClaimed', emoji: '🔒', name: 'Przejęte', roles: ['admin'] }, // przejęte przez resztę zespołu (developerzy mają swoje kategorie – tickets.ownCategory)
  ],
  // „Usuń stare kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'giveaways', 'settlements', 'proposals', 'portfolio', 'partners', 'trOrder', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', faq: 'faq', pings: 'pings', kadra: 'kadra', recruit: 'recruit', partners: 'partners', backup: 'backup', blacklist: 'blacklist', scam: 'scam',
    tickets: 'tickets', products: 'products', search: 'search', portfolio: 'portfolio', queue: 'queue', calculator: 'calculator', payments: 'payments',
    reviews: 'reviews', trust: 'trust', legit: 'legit', dailyStats: 'dailyStats', stats: 'stats', client: 'clientPanel', drop: 'drop', inviteTop: 'inviteTop', proposals: 'proposals',
    seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── CENNIK USŁUG ─────────────
  // Ceny i usługi zmieniasz na Discordzie: Panel ownera → Cennik i usługi. To, co jest w „start”, bot wrzuca tylko raz – przy pierwszym /setup (ceny są przykładowe).
  katalog: {
    maxOrder: 10000, // największe zamówienie w PLN
    naStrone: 4, // ile usług na jednej stronie oferty (najwyżej 4, a ze zdjęciami 3 – więcej Discord nie zmieści)
    wyniki: 5, // ile usług pokazuje „Wyszukaj usługę” (najwyżej 6, a ze zdjęciami 4)
    photos: 5, // ile zdjęć może mieć usługa (np. podgląd bota)
    photoMb: 5, // największe zdjęcie w MB
    // skróty, które rozumie wyszukiwarka
    alias: { bocik: 'bot', bota: 'bot', boty: 'bot', dc: 'discord', www: 'strona', strone: 'strona', strony: 'strona', web: 'strona', website: 'strona', shop: 'sklep', kantor: 'exchange', wymiana: 'exchange', emoji: 'emotki', emotek: 'emotki', emotka: 'emotki', baner: 'banery', bannery: 'banery', logo: 'branding', host: 'hosting', hosta: 'hosting', serw: 'serwera', serwer: 'serwera', angielski: 'en', szybko: 'ekspres' },
    // ikonki do wyboru przy nowej kategorii i ofercie (max 25)
    icons: [
      ['p_bot', 'Bot'], ['p_strona', 'Strona'], ['p_grafika', 'Grafika'], ['p_serwer', 'Serwer'], ['p_dodatki', 'Dodatki'], ['p_pakiety', 'Pakiet'], ['p_custom', 'Na zamówienie'], ['p_panel', 'Panel'], ['p_emotki', 'Emotki'], ['p_setup', 'Narzędzia'],
      ['p_hosting', 'Hosting'], ['p_sklep', 'Sklep'], ['p_wymiana', 'Wymiana'], ['p_rakieta', 'Rakieta'], ['p_domena', 'Domena'], ['p_wsparcie', 'Wsparcie'], ['p_baza', 'Baza danych'], ['p_api', 'Integracja'], ['p_animacja', 'Animacja'], ['p_wizytowka', 'Wizytówka'],
      ['p_gra', 'Gry'], ['p_ai', 'AI'], ['p_jezyk', 'Języki'], ['p_ekspres', 'Ekspres'], ['p_inne', 'Inne'],
    ],
    // pytania w okienku zamówienia – zależą od IKONKI kategorii (inna ikonka = „inne”); max 3, bo zostają jeszcze metoda płatności i kod rabatowy
    // short = etykieta w podsumowaniu ticketu
    pytania: {
      p_bot: [
        { id: 'nazwa', label: 'Nazwa serwera', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Funkcje i wymagania', style: 'paragraph', placeholder: 'np. tickety, cennik, legit checki, kolor fioletowy', max: 900 },
        { id: 'termin', label: 'Oczekiwany termin (opcjonalnie)', placeholder: 'np. do piątku', max: 80, required: false },
      ],
      p_strona: [
        { id: 'nazwa', label: 'Nazwa strony lub marki', short: 'Nazwa strony', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Zawartość i wygląd strony', style: 'paragraph', placeholder: 'np. cennik, zespół, regulamin, ciemny motyw', max: 900 },
        { id: 'termin', label: 'Oczekiwany termin (opcjonalnie)', placeholder: 'np. do końca miesiąca', max: 80, required: false },
      ],
      p_grafika: [
        { id: 'nazwa', label: 'Nazwa marki', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Zakres i styl grafiki', style: 'paragraph', placeholder: 'np. 20 emotek i banery, kolor niebieski', max: 900 },
        { id: 'termin', label: 'Oczekiwany termin (opcjonalnie)', placeholder: 'np. w ciągu tygodnia', max: 80, required: false },
      ],
      p_serwer: [
        { id: 'nazwa', label: 'Nazwa serwera', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Układ i przeznaczenie serwera', style: 'paragraph', placeholder: 'np. sklep, około 40 kanałów, role w kolorach marki', max: 900 },
        { id: 'termin', label: 'Oczekiwany termin (opcjonalnie)', placeholder: 'np. do weekendu', max: 80, required: false },
      ],
      inne: [
        { id: 'nazwa', label: 'Projekt, którego dotyczy usługa', short: 'Projekt', placeholder: 'np. bot PixelShop', max: 80 },
        { id: 'opis', label: 'Dodatkowe informacje (opcjonalnie)', style: 'paragraph', placeholder: 'np. domena jest już wykupiona', max: 900, required: false },
      ],
    },
    // [kategoria, ikonka, [[oferta, ikonka, [[usługa, czas realizacji albo okres i zakres (po przecinku), cena (0 = wycena indywidualna), ile projektów naraz (brak = bez limitu)]…]]…]]
    start: [
      ['Boty Discord', 'p_bot', [
        ['Gotowe pakiety', 'p_pakiety', [
          ['Bot Community', 'do 2 dni, Weryfikacja, Powitania, Tickety, Zaproszenia, Logi, Konkursy', 20, 5],
          ['Bot Shop', 'do 3 dni, Pakiet Community, Cennik, Legit checki, Opinie, Panel klienta', 30, 5],
          ['Bot Exchange', 'do 5 dni, Pakiet Shop, Kalkulator, Middleman, Rozliczenia, Limity', 50, 3],
        ]],
        ['Bot na zamówienie', 'p_custom', [['Bot Custom', 'Indywidualny projekt, Dowolne funkcje, Baza MongoDB', 0, 3]]],
      ]],
      ['Strony WWW', 'p_strona', [
        ['Gotowe pakiety', 'p_panel', [
          ['Strona Wizytówka', 'do 3 dni, Jedna strona, Animacje, Przycisk Discorda, Wdrożenie', 40, 3],
          ['Strona Serwera', 'do 5 dni, Do 5 podstron, Cennik, Zespół, Regulamin', 60, 3],
          ['Strona Ze Sklepem', 'do 10 dni, Zamówienia, Panel administratora, Baza danych, Kody rabatowe', 90, 2],
        ]],
        ['Strona na zamówienie', 'p_custom', [['Strona Custom', 'Indywidualny projekt, Dowolne funkcje, Logowanie Discordem', 0, 2]]],
      ]],
      ['Grafika', 'p_grafika', [
        ['Pakiety graficzne', 'p_emotki', [
          ['Zestaw Emotek', 'do 2 dni, Do 20 emotek, Kolor marki', 15, 5],
          ['Zestaw Banerów', 'do 2 dni, Do 8 banerów, Logo i nazwy sekcji', 15, 5],
          ['Pełny Branding', 'do 4 dni, Logo, Ikona serwera, Emotki, Banery', 35, 3],
        ]],
        ['Grafika na zamówienie', 'p_custom', [['Grafika Custom', 'Indywidualny projekt, Animowane emotki, Social media', 0, 3]]],
      ]],
      ['Serwery Discord', 'p_serwer', [
        ['Gotowe konfiguracje', 'p_setup', [
          ['Konfiguracja Basic', 'do 1 dnia, Kanały, Role, Uprawnienia, Regulamin', 20],
          ['Konfiguracja Pro', 'do 2 dni, Zakres Basic, Nazwy w stylu marki, Boty, Liczniki', 40],
        ]],
        ['Przebudowa serwera', 'p_custom', [['Konfiguracja Custom', 'Przebudowa, Przeniesienie ról i kanałów, Dowolny układ', 0]]],
      ]],
      ['Usługi dodatkowe', 'p_dodatki', [
        ['Hosting', 'p_hosting', [['Hosting 1 Miesiąc', '1 miesiąc, Bot lub strona, Praca 24/7', 10], ['Hosting 3 Miesiące', '3 miesiące, Bot lub strona, Praca 24/7', 27], ['Hosting 12 Miesięcy', '12 miesięcy, Bot lub strona, Praca 24/7', 100]]],
        ['Rozszerzenia projektu', 'p_rakieta', [
          ['Panel Webowy Bota', 'Ustawienia bota w przeglądarce', 25],
          ['Wersja PL i EN', 'Wszystkie teksty w dwóch językach', 10],
          ['Domena i SSL', 'Podpięcie domeny, Certyfikat HTTPS', 10],
          ['Realizacja Ekspresowa', 'do 48 h, Pierwszeństwo w kolejce', 15],
          ['Wsparcie 30 Dni', '30 dni, Poprawki i pomoc techniczna', 10],
        ]],
      ]],
    ],
  },

  // ───────────── KOLEJKA PROJEKTÓW ─────────────
  // Otwarty, niezrealizowany ticket z zamówieniem albo wyceną = projekt w kolejce. Limit zmienisz w Panelu ownera → Kolejka projektów.
  queue: {
    max: 12, // ile projektów zespół prowadzi naraz (0 = bez limitu) – od tego zależy „Dostępność” na panelu
    low: 0.75, // od tylu zajętych miejsc (75%) dostępność jest ograniczona
  },

  // ───────────── KALKULATOR KOSZTÓW ─────────────
  calculator: { max: 10 }, // ile usług można zaznaczyć naraz (najwyżej 25)

  // ───────────── PORTFOLIO ─────────────
  // Realizacje dodaje Panel developera. Usunięta wiadomość na #portfolio = realizacja znika też z bazy.
  portfolio: {
    photos: 5, // ile zdjęć w jednej realizacji
    photoMb: 8, // największe zdjęcie w MB
    kinds: [ // rodzaje projektów (portfolio i okienko wyceny); icon = klucz emotki
      { id: 'bot', name: 'Bot Discord', icon: 'p_bot' },
      { id: 'strona', name: 'Strona WWW', icon: 'p_strona' },
      { id: 'grafika', name: 'Grafika', icon: 'p_grafika' },
      { id: 'serwer', name: 'Serwer Discord', icon: 'p_serwer' },
      { id: 'inne', name: 'Inny projekt', icon: 'p_inne' },
    ],
  },

  // ───────────── METODY PŁATNOŚCI ─────────────
  // To wartości startowe – na Discordzie włączasz je, wyłączasz i zmieniasz prowizję: Panel ownera → Metody płatności.
  // fee = prowizja w % (dolicza się sama do „Do zapłaty”) • min = najmniejsza kwota zamówienia (PLN) przy tej metodzie
  // off: true = na start wyłączona • how = instrukcja dla klienta (wtedy bot nie potrzebuje danych developera)
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'kodblik', name: 'Kod BLIK', emoji: 'blik', fee: 0, off: true, how: 'Prześlij kod BLIK w tym tickecie.' },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'revolut', name: 'Revolut', emoji: 'revolut', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'krypto', name: 'Inne krypto', emoji: 'krypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15, how: 'Prześlij w tym tickecie kod PSC i zdjęcie paragonu.' },
    { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 20, min: 30, off: true },
    { id: 'skrill', name: 'Skrill', emoji: 'skrill', fee: 0, off: true },
    { id: 'zen', name: 'ZEN', emoji: 'zen', fee: 0, off: true },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba prowadząca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    ownCategory: true, // ticket przejęty przez developera idzie do jego kategorii („💻 LeafCode™ ︱ Nick”) – bot tworzy ją sam
    claimedCategory: 'tkClaimed', // a przejęty przez resztę zespołu – tutaj ('' = zostaje, gdzie był); po oddaniu ticketu każdy wraca do swojej
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → wiadomość z przyciskiem „Powiadom zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom zespół”
    clientRemindH: [24, 48], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 72, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – nie działa, gdy klient zgłosił wpłatę
    pingCooldownMin: 5, // jak często klient może zgłosić wpłatę
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Zrealizowano” screen wpłaty jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Zweryfikowany nigdy, a developer tylko swój, i to dopiero po „Zrealizowano”.
    closeBy: ['mod', 'support'],
    problemEveryMin: 10, // co ile minut klient może zgłosić uwagi na jednym tickecie
    askProfit: true, // developer musi przy zamykaniu wpisać, ile zarabia (Panel ownera → Zarobki developerów); false = ticket po legit checku zamyka się sam
    profitRemindH: 6, // developer nie zamyka ticketu → co tyle h dostaje przypomnienie na PV (0 = bez)
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („💻│zamowienie-nick”) • own: true = formularz jest w osobnym module • hidden: true = nie ma jej w menu na #stwórz-ticket (ma swój przycisk)
    // sellers: false = developerzy nie widzą ticketu, dopóki ktoś nie kliknie „Dodaj developerów”
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zamowienie', label: 'Zamówienie', menu: 'Zamówienie usługi', text: 'Bot, strona, grafika lub serwer z cennika', short: 'zamowienie', emoji: 'koszyk', chEmoji: '💻', category: 'tkOrder', notify: ['seller'], order: true, own: true },
      { id: 'wycena', label: 'Wycena', menu: 'Wycena projektu', text: 'Indywidualny projekt spoza cennika', short: 'wycena', emoji: 'kalkulator', chEmoji: '📐', category: 'tkQuote', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', menu: 'Pomoc', text: 'Pytania o ofertę i działanie serwera', short: 'pomoc', emoji: 'support', chEmoji: '🛟', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        questions: [{ id: 'text', label: 'Treść zgłoszenia', style: 'paragraph', placeholder: 'np. jaki pakiet bota wybrać dla sklepu', max: 900 }] },
      { id: 'reklamacja', label: 'Poprawki', menu: 'Poprawki i reklamacje', text: 'Uwagi do zrealizowanego projektu', short: 'poprawki', emoji: 'gwarancja', chEmoji: '🔧', category: 'tkHelp', notify: ['support', 'seller'],
        questions: [
          { id: 'co', label: 'Projekt', placeholder: 'np. Bot Shop', max: 120 },
          { id: 'kiedy', label: 'Data realizacji', placeholder: 'np. 3 dni temu', max: 100 },
          { id: 'opis', label: 'Opis uwag lub błędu', style: 'paragraph', placeholder: 'np. przycisk zamówienia nie otwiera ticketu', max: 900 },
        ] },
      { id: 'wspolpraca', label: 'Współpraca', menu: 'Współpraca', text: 'Partnerstwa i wspólne projekty', short: 'wspolpraca', emoji: 'wspolpraca', chEmoji: '🤝', category: 'tkHelp', notify: ['admin'], sellers: false,
        questions: [
          { id: 'co', label: 'Propozycja współpracy', style: 'paragraph', placeholder: 'np. wzajemna promocja serwerów', max: 900 },
          { id: 'gdzie', label: 'Link do serwera lub strony', placeholder: 'np. https://discord.gg/...', max: 200 },
        ] },
      { id: 'nagroda', label: 'Odbiór nagrody', menu: 'Odbiór nagrody', text: 'Wygrane w konkursach', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkHelp', notify: ['support'],
        questions: [
          { id: 'co', label: 'Nagroda', placeholder: 'np. Zestaw Emotek', max: 120 },
          { id: 'skad', label: 'Źródło nagrody', placeholder: 'np. konkurs z 20 grudnia', max: 100 },
        ] },
      { id: 'oszust', label: 'Zgłoszenie', menu: 'Zgłoszenie oszustwa', text: 'Osoba podszywająca się lub nieuczciwa', short: 'zgloszenie', emoji: 'oszust', chEmoji: '🚨', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', label: 'Nick lub ID zgłaszanej osoby', short: 'Zgłaszana osoba', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Opis sytuacji', style: 'paragraph', placeholder: 'np. osoba podaje się za członka zespołu i prosi o wpłatę', max: 900 },
        ] },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '⚖️', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', label: 'Uzasadnienie odwołania', style: 'paragraph', placeholder: 'np. wpis dotyczy innej osoby, załączam potwierdzenie', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '📑', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  // Po „Zrealizowano” w tickecie ląduje „Potwierdź odbiór”. Klient klika → na #legit-checki leci karta „Odbiór potwierdzony przez klienta”.
  // Nie kliknie na czas → karta i tak leci, ale jako niepotwierdzona, a ticket się zamyka (chyba że klient coś jeszcze napisał).
  lc: {
    confirmH: 24, // tyle godzin ma klient na sprawdzenie projektu i „Potwierdzam odbiór projektu”
    remindMin: 12 * 60, // po tylu minutach bez kliknięcia bot raz przypomina (0 = bez przypomnienia)
    closeAfterSec: 60, // po tylu sekundach od potwierdzenia ticket zamyka się sam
    reaction: '🧡', // reakcja bota pod kartą na #legit-checki (bot daje swoją emotkę „serce”, a jak jej brak – tę; '' = bez reakcji)
    notifySeller: true, // developer dostaje PV przy każdym LC na siebie
  },
  // ───────────── ZAZNACZ REAKCJĘ (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 7, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: { everyMin: 5 }, // co ile minut odświeżają się #dzienne-statystyki, #statystyki, #czy-legit i liczniki na górze serwera

  // ───────────── AUTO PING (zaraz po „Zrealizowano”) ─────────────
  // Klient dostaje ping na kilku kanałach naraz, a po chwili pingi znikają – od razu widzi, gdzie potwierdzić odbiór, wystawić opinię i zostawić reakcję.
  // on i channels to ustawienia na start – na Discordzie zmienia je Panel ownera → Auto ping
  autoPing: {
    on: true,
    seconds: 1, // po tylu sekundach ping znika
    channels: ['lc', 'reviews', 'legit', 'trust'],
    pick: { // kanały do wyboru w Panelu ownera i ich ikonki (max 25)
      lc: 'legit', reviews: 'gwiazda', legit: 'kciuk', trust: 'tarcza', clientPanel: 'portfel', drop: 'procent', proposals: 'zarowka', pings: 'dzwonek', deals: 'ogien', products: 'metka',
      portfolio: 'portfolio', restock: 'kalendarz', giveaways: 'prezent', news: 'megafon', inviteTop: 'topka', recruit: 'kadra', chat: 'czat',
    },
  },

  // ───────────── OPINIE ─────────────
  reviews: {
    cooldownH: 12, // przerwa między opiniami jednej osoby
    reactions: ['logo', 'serce'], // reakcje bota pod każdą opinią (klucze emotek z góry pliku)
    // rabat za opinię (jeden na zamówienie), na start wyłączony – włącza go Panel ownera → Rabat za opinię
    reward: { pct: 0, days: 30 }, // pct = ile % (0 = bez nagrody), days = tyle dni ważny jest kod
  },

  // ───────────── NASZ ZESPÓŁ ─────────────
  kadra: {
    lastLc: 5, // ile ostatnich legit checków pokazuje karta
    lastReviews: 3, // ile ostatnich opinii widać pod „Opinie klientów”
    // specjalizacje – developer wybiera je sam w Panelu developera
    skills: [
      { id: 'boty', label: 'Boty Discord', emoji: 'p_bot' },
      { id: 'strony', label: 'Strony WWW', emoji: 'p_strona' },
      { id: 'grafika', label: 'Grafika', emoji: 'p_grafika' },
      { id: 'serwery', label: 'Serwery Discord', emoji: 'p_serwer' },
      { id: 'hosting', label: 'Hosting', emoji: 'p_hosting' },
      { id: 'integracje', label: 'Integracje i API', emoji: 'p_api' },
      { id: 'animacje', label: 'Animacje', emoji: 'p_animacja' },
      { id: 'ai', label: 'Rozwiązania AI', emoji: 'p_ai' },
    ],
  },

  // ───────────── WOLNE TERMINY ─────────────
  // Usługa z limitem projektów była zajęta i znowu ma miejsce (ticket zrealizowany albo zamknięty, zmiana w Panelu ownera, /termin) → ogłoszenie na #wolne-terminy.
  restock: {
    cooldownMin: 60, // ta sama usługa nie pojawia się tam częściej
    maxWaiting: 10, // na tyle zajętych usług naraz jedna osoba może kliknąć „Powiadom mnie”
  },

  // ───────────── PROMOCJE (Panel ownera → Promocje, ogłoszenia na #promocje) ─────────────
  promo: {
    maxPct: 90, // największy rabat w %
    minMinutes: 10, // najkrótsza promocja
    maxDays: 30, // najdłuższa
    examples: 5, // ile usług z nową ceną pokazuje ogłoszenie
    withCodes: true, // true = przy promocji działa też kod rabatowy, false = tylko jedno z dwóch
  },

  // ───────────── RAPORT DNIA ─────────────
  // zaraz po północy: obrót, zamówienia, legit checki i nowe osoby z wczoraj → #logi-finansów i PV do właściciela serwera (pv: false = bez PV)
  raport: { on: true, pv: true },

  // ───────────── WYLOSUJ RABAT ─────────────
  // chance = szansa w % (razem 100) • pct = rabat z wylosowanego kodu (0 = bez wygranej)
  drop: {
    codePrefix: 'LEAF-', // początek wylosowanych kodów („LEAF-7KQ2XM”)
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
  rynek: { everyMin: 60 }, // co ile minut bot przypomina zasady czatu (tylko gdy ktoś w tym czasie pisał; poprzednia wiadomość znika). 0 = wyłączone

  // ───────────── OCHRONA SERWERA ─────────────
  // co jest włączone na start – na Discordzie zmienia to Panel ownera → Ochrona serwera
  ochrona: {
    links: true, // Anty Link: strony spoza „allow” znikają
    ads: true, // Anty Reklama: zaproszenia na inne serwery, zachęty i @everyone
    raid: true, // Anty RAID: fala wejść i spam
    rynek: true, // Zasady czatu: karta na czacie i znikające oferty kupna / sprzedaży
    scam: true, // Anty Scam: fałszywe Nitro i Steam, groźne pliki, przejęte konta (na każdym kanale, także na ticketach)
    podszywanie: true, // Anty Podszywanie: nick taki sam jak w zespole
    nuke: true, // Anty Nuke: ktoś masowo usuwa kanały, rangi albo ludzi → kwarantanna
    naprawa: true, // Auto Naprawa: po takim ataku bot sam stawia wszystko z powrotem
    boty: true, // Anty Bot: bota może dodać tylko założyciel i Zaufani
    straz: true, // Straż Serwera: groźne uprawnienia, wysokie rangi, webhooki, nazwa i ikona serwera
    // te strony wolno wrzucać: GIF-y, zdjęcia i strony z kodem
    allow: ['tenor.com', 'giphy.com', 'klipy.com', 'discordapp.net', 'cdn.discordapp.com', 'github.com', 'gitlab.com', 'npmjs.com', 'stackoverflow.com', 'developer.mozilla.org', 'discord.js.org', 'codepen.io'],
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
  // Założyciela serwera i Zaufanych (Panel ownera → Ochrona serwera → Zaufani) bot nigdy nie zatrzymuje. Reszta, także administracja, ma limity.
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
    impersonate: { min: 5, common: 8, nick: 'Zmień nick' }, // nicki krótsze niż min liter bot pomija; zwykłe imię krótsze niż common (np. „Kacper”) tylko trafia do logów, a reszta dostaje nick od bota
    files: ['exe', 'scr', 'bat', 'cmd', 'com', 'msi', 'vbs', 'vbe', 'jse', 'wsf', 'ps1', 'jar', 'lnk', 'pif', 'hta', 'reg', 'cpl', 'iso', 'img', 'dll', 'apk'], // takich plików klient nie wrzuci (.js wolno – to serwer o kodzie)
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
    top: 10, // ile osób na #ranking-zaproszeń
  },

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba łącznie wydać) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 1 }, // po pierwszym zamówieniu
    { key: 'regular', min: 150 },
    { key: 'vip', min: 400 },
    { key: 'legend', min: 1000 },
  ],
  vipZone: ['regular', 'vip', 'legend'], // te rangi klientów widzą Strefę VIP

  // ───────────── ZESPÓŁ ─────────────
  team: {
    ladder: ['owner', 'coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi od najwyższej (kto kogo może awansować)
    manage: ['coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi, które dają /awans i /degradacja (developerów dodaje Panel ownera)
  },

  // ───────────── REKRUTACJA ─────────────
  // Stanowiska z panelu na #rekrutacja. open, slots, minAge i accountDays to wartości startowe – na Discordzie zmienia je Panel ownera → Rekrutacja.
  // role = ranga po przyjęciu • extra = dodatkowe rangi • ranks = rangi do wyboru przy przyjmowaniu • slots = ile osób szukasz (0 = bez limitu; po każdej przyjętej robi się o jedno mniej)
  // text = opis w menu • questions = okienko dla kandydata, najwyżej 5 pytań („wiek” bot sprawdza sam)
  recruit: {
    cooldownDays: 7, // tyle dni po odrzuceniu można wysłać następne podanie
    closeAfterMin: 10, // po decyzji ticket zamyka się sam po tylu minutach
    // limit na start zależnie od liczby legit checków kandydata (gdy stanowisko o nie pyta) – bot podpowiada go przy przyjmowaniu, a administracja może wpisać inny (limit 0 = bez limitu)
    limits: [{ lc: 0, limit: 100 }, { lc: 50, limit: 250 }, { lc: 100, limit: 500 }, { lc: 250, limit: 0 }],
    positions: [
      { id: 'developer', name: 'Developer', role: 'seller', icon: 'kod', text: 'Boty Discord, strony WWW i integracje', open: true, slots: 0, minAge: 16, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'technologie', label: 'Technologie', type: 'select', maxValues: 8, options: ['Node.js', 'Python', 'TypeScript', 'HTML i CSS', 'React', 'PHP', 'Java', 'Bazy danych'] },
          { id: 'portfolio', label: 'Link do portfolio lub GitHuba', short: 'Portfolio', placeholder: 'np. https://github.com/nick', max: 200 },
          { id: 'realizacje', label: 'Zrzuty ekranu realizacji', short: 'Realizacje', type: 'file', maxValues: 5 },
          { id: 'doswiadczenie', label: 'Doświadczenie i dostępność', short: 'Doświadczenie', style: 'paragraph', placeholder: 'np. 2 lata z discord.js, około 3 h dziennie', max: 500 },
        ] },
      { id: 'grafik', name: 'Grafik', role: 'seller', extra: ['designer'], icon: 'p_grafika', text: 'Banery, logo, emotki i identyfikacja marki', open: true, slots: 0, minAge: 16, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'programy', label: 'Programy', type: 'select', maxValues: 7, options: ['Photoshop', 'Illustrator', 'Figma', 'After Effects', 'Blender', 'Canva', 'Inny'] },
          { id: 'portfolio', label: 'Link do portfolio', short: 'Portfolio', placeholder: 'np. https://behance.net/nick', max: 200 },
          { id: 'realizacje', label: 'Przykładowe prace', short: 'Prace', type: 'file', maxValues: 5 },
          { id: 'doswiadczenie', label: 'Doświadczenie i dostępność', short: 'Doświadczenie', style: 'paragraph', placeholder: 'np. rok pracy z markami na Discordzie, weekendy', max: 500 },
        ] },
      { id: 'support', name: 'Support', role: 'helper', ranks: ['helper', 'trial'], icon: 'support', text: 'Obsługa klientów w ticketach', open: true, slots: 0, minAge: 15, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 17', max: 3 },
          { id: 'czas', label: 'Dostępność w ciągu dnia', short: 'Dostępność', type: 'select', options: ['Do 2 h', 'Od 2 h do 4 h', 'Od 4 h do 6 h', 'Ponad 6 h'] },
          { id: 'doswiadczenie', label: 'Doświadczenie', style: 'paragraph', placeholder: 'np. 3 miesiące w obsłudze serwera na 500 osób', max: 500 },
          { id: 'sytuacja', label: 'Bot klienta nie działa. Opisz swoje kroki', short: 'Niedziałający bot', style: 'paragraph', placeholder: 'np. proszę o opis błędu i przekazuję zgłoszenie do developera', max: 500 },
          { id: 'dlaczego', label: 'Motywacja', style: 'paragraph', placeholder: 'np. znam Discorda i odpisuję w ciągu kilku minut', max: 500 },
        ] },
    ],
  },

  // ───────────── DEVELOPERZY ─────────────
  // Limit = największe zamówienie, jakie developer może wziąć (Panel ownera → Limit developera). Bot dopisuje go do nicku: „Nick [LIMIT 100]”.
  sellers: {
    nick: ' [LIMIT {limit}]', // dopisek w nicku ('' = bot nie rusza nicków)
    noLimit: '', // co wpisać, gdy developer nie ma limitu ('' = wtedy bez dopisku)
  },

  // ───────────── ROZLICZENIA (każdy developer płaci tyle samo co X dni) ─────────────
  // Kwotę, termin, adres LTC i osoby bez opłat zmienisz na Discordzie: Panel rozliczeń.
  settlements: {
    amount: 5, // ile PLN płaci każda osoba
    everyDays: 7, // co ile dni
    minDays: 1, // kto jest w zespole krócej, płaci dopiero przy następnym rozliczeniu
    remindDays: [0, 1, 3], // po tylu dniach bez wpłaty leci PV w południe (0 = w dniu rozliczenia)
  },
  ltc: {
    address: env.LTC_ADDRESS || '', // adres, na który developerzy wysyłają opłatę (.env albo Panel rozliczeń)
    minConfirmations: 1,
    paymentValidMin: 30, // tyle minut trzyma się wyliczona kwota LTC
    tolerancePct: 1, // różnica kursu, którą bot przepuszcza
    recheckMin: 2, // co ile minut bot sam sprawdza transakcję
    maxWaitH: 24,
    blockcypherToken: env.BLOCKCYPHER_TOKEN || '', // opcjonalny
    explorer: 'https://litecoinspace.org/tx/',
  },

  // ───────────── POWIADOMIENIA (kolejność = kolejność na panelu i w menu; text = szare zdanie pod nazwą) ─────────────
  pings: [
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: 'Nowości, promocje i zmiany w ofercie.' },
    { role: 'pingRestock', label: 'Wolne terminy', emoji: 'kalendarz', text: 'Nowe miejsca w kolejce projektów.' },
    { role: 'pingPortfolio', label: 'Nowe realizacje', emoji: 'portfolio', text: 'Projekty dodane do portfolio.' },
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: 'Usługi i rabaty do wygrania.' },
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
    { id: 'ogolny', title: 'Regulamin serwera', text: 'Zasady obowiązujące wszystkich', icon: 'regulamin', pages: [
      { title: 'Zasady ogólne', lines: ['Obowiązuje **kultura wypowiedzi**.', 'Spam i reklamy są **zabronione**.', 'Reklama w wiadomościach prywatnych skutkuje **banem**.', 'Podszywanie się pod zespół skutkuje **banem**.'] },
      { title: 'Kanały tekstowe', lines: ['Zamówienia przyjmujemy **tylko w ticketach**.', 'Linki spoza listy dozwolonych są **usuwane**.', 'Nie oznaczaj **wszystkich** osób.'] },
      { title: 'Tickety', lines: ['Jednocześnie najwyżej `{maxOpen}` **otwarte**.', 'Każdy temat wymaga **osobnego ticketu**.', 'Ticket zamyka **zespół**.'] },
      { title: 'Konkursy i reakcje', lines: ['Udział można wziąć tylko z **jednego konta**.', 'Fałszywe zaproszenia **nie są liczone**.', 'Reakcja „nie legit” bez dowodu: przerwa na `{breakDays}`.'] },
    ] },
    { id: 'zamowienia', title: 'Regulamin zamówień', text: 'Płatność, realizacja i poprawki', icon: 'koszyk', pages: [
      { title: 'Zamówienie', lines: ['Zamówienie składasz przez **ticket**.', 'Cenę i zakres ustalamy **przed startem**.', 'Zmiana zakresu może **zmienić cenę**.', 'Zakres prac pozostaje **zapisany w tickecie**.'] },
      { title: 'Płatność', lines: ['Dane do wpłaty podajemy **tylko w tickecie**.', 'Prace zaczynamy **po wpłacie**.', 'Wpłata musi być zgodna z **ustaloną kwotą**.', 'Cofnięcie wpłaty skutkuje wpisem na **blacklistę**.'] },
      { title: 'Realizacja', lines: ['Termin zależy od **zakresu projektu**.', 'Materiały prześlij **przed rozpoczęciem prac**.', 'Czas na potwierdzenie odbioru: `{confirmH}`.', 'Zabronione są projekty **niezgodne z prawem**.'] },
      { title: 'Poprawki i prawa', lines: ['Uwagi zgłaszasz przez **ticket**.', 'Błędy po naszej stronie **poprawiamy**.', 'Nowe funkcje wyceniamy **osobno**.', 'Odsprzedaż kodu wymaga **naszej zgody**.'] },
    ] },
  ],

  // ───────────── FAQ ─────────────
  // Pytania na start. Na Discordzie dodajesz, zmieniasz i usuwasz je w Panel ownera → FAQ (od pierwszej zmiany bot bierze je z bazy, a nie stąd).
  // a = odpowiedź, każda linia osobno • channel = przycisk do kanału pod odpowiedzią • icon = ikonka w menu
  // {confirmH} = czas na potwierdzenie odbioru, {dropH} i {dropMax} = losowanie rabatów, {regular} i {vip} = od ilu PLN przyznawana jest ranga
  faq: [
    { id: 'zamowienie', q: 'Jak złożyć zamówienie?', icon: 'koszyk', channel: 'products', a: 'Wybierz usługę z **cennika** i kliknij **Zamów**.\nSzczegóły ustalamy w **tickecie**.' },
    { id: 'wycena', q: 'Jak otrzymać indywidualną wycenę?', icon: 'kalkulator', channel: 'tickets', a: 'Otwórz ticket **Wycena projektu** i opisz swoje wymagania.' },
    { id: 'koszt', q: 'Ile kosztuje projekt?', icon: 'pieniadze', channel: 'calculator', a: 'Ceny pakietów znajdziesz w cenniku, a sumę obliczy **kalkulator**.' },
    { id: 'czas', q: 'Jak długo trwa realizacja?', icon: 'zegar', channel: 'queue', a: 'Czas podajemy przy **każdej usłudze**.\nObciążenie zespołu pokazuje **kolejka projektów**.' },
    { id: 'platnosc', q: 'Jakie są metody płatności?', icon: 'karta', channel: 'payments', a: 'Metody i prowizje są na **osobnym kanale**.\nDane do wpłaty podajemy **tylko w tickecie**.' },
    { id: 'odbior', q: 'Jak potwierdzić odbiór projektu?', icon: 'tak', a: 'Sprawdź projekt i kliknij **Potwierdzam odbiór projektu**.\nCzas na potwierdzenie: {confirmH}.' },
    { id: 'poprawki', q: 'Jak zgłosić poprawki?', icon: 'gwarancja', channel: 'tickets', a: 'Otwórz ticket **Poprawki i reklamacje** i dołącz zrzut ekranu.' },
    { id: 'hosting', q: 'Czy oferujecie hosting?', icon: 'p_hosting', channel: 'products', a: 'Tak. Hosting botów i stron znajduje się w **usługach dodatkowych**.' },
    { id: 'legit', q: 'Jak sprawdzić Waszą wiarygodność?', icon: 'legit', channel: 'trust', a: 'Zobacz **legit checki** i **opinie** klientów.\nNigdy nie przyjmujemy wpłat w wiadomościach prywatnych.' },
    { id: 'rabat', q: 'Jak otrzymać rabat?', icon: 'procent', channel: 'drop', a: 'Rabat możesz wylosować raz na {dropH}, nawet **{dropMax}**.' },
    { id: 'ranga', q: 'Jak zdobyć wyższą rangę klienta?', icon: 'medal', channel: 'clientPanel', a: 'Rangi przyznajemy za **łączną wartość zamówień**.\n**Stały Klient** od {regular}, **Klient VIP** od {vip}.' },
    { id: 'zespol', q: 'Jak dołączyć do zespołu?', icon: 'kadra', channel: 'recruit', a: 'Wybierz stanowisko na kanale **rekrutacja** i wyślij podanie.' },
    { id: 'oszust', q: 'Jak zgłosić oszustwo?', icon: 'oszust', channel: 'tickets', a: 'Otwórz ticket **Zgłoszenie oszustwa** i opisz sytuację.' },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: 1 zdanie o tym, do czego służy (body), i 1 szare zdanie na dole (cta). Pogrubienie = najważniejsze słowa, bez podkreśleń.
  texts: {
    errors: {
      generic: 'Wystąpił **nieoczekiwany błąd**. Spróbuj ponownie za chwilę.',
      noDb: '**Baza danych** nie odpowiada. Spróbuj ponownie za minutę.',
      noAdmin: 'Ta opcja jest dostępna **tylko dla administracji**.',
      noOwner: 'Ta opcja jest dostępna **tylko dla właściciela**.',
      noStaff: 'Ta opcja jest dostępna **tylko dla obsługi**.',
      noMod: 'Ta opcja jest dostępna **tylko dla moderacji**.',
      noSeller: 'Ta opcja jest dostępna **tylko dla developerów**.',
      noTeam: 'Ta opcja jest dostępna **tylko dla zespołu**.',
      noClose: 'Ticket może zamknąć **tylko zespół**.',
      blacklisted: 'Twoje konto znajduje się na **blackliście**.',
      self: 'Tej czynności **nie można** wykonać na własnym koncie.',
      cooldown: 'Kolejna próba będzie możliwa {when}.',
      closed: 'Przyjmowanie zamówień jest **chwilowo wstrzymane**.',
      notSetup: '**Brak kanału.** Administrator musi użyć komendy `/setup`.',
      old: 'Ta wiadomość jest **nieaktualna**. Skorzystaj z nowego panelu.',
    },
    oldChannels: {
      title: 'Stare kanały',
      button: 'Usuń stare kanały',
      body: 'Usunąć stare kanały i utworzyć nowe? Wiadomości z nich zostaną **trwale usunięte**.',
      all: 'Usuń i utwórz nowe',
      foreign: 'Usuń tylko spoza bota',
      working: '**Trwa przebudowa.** Potrwa kilka minut, a potwierdzenie otrzymasz na **PV**.',
      done: '**Gotowe.** Stare kanały zostały usunięte, a nowe utworzone.',
      doneOnly: '**Gotowe.** Kanały spoza bota zostały usunięte.',
      none: '**Brak** starych kanałów do usunięcia.',
      busy: '**Trwa** układanie kanałów. Spróbuj ponownie za chwilę.',
    },
    verify: {
      title: 'Weryfikacja',
      body: 'Zweryfikuj konto, aby uzyskać **pełny dostęp** do serwera i oferty.',
      cta: 'Kliknij przycisk **poniżej**, aby rozpocząć.',
      button: 'Zweryfikuj konto',
    },
    rules: {
      title: 'Regulamin',
      body: 'Zapoznaj się z zasadami **serwera** i **zamówień**.',
      cta: 'Wybierz regulamin z listy **poniżej**.',
      placeholder: 'Wybierz regulamin',
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #powitalnia i #zaproszenia
      check: 'Zapoznaj się z regulaminem',
      open: 'Otwórz',
      note: 'Korzystanie z usług oznacza akceptację **regulaminu**.',
    },
    welcome: {
      title: 'Witamy w LeafCode',
      body: '{user}, dziękujemy za dołączenie do **naszego serwera**.',
      body2: 'Pełna oferta: {channel}',
      body3: 'Pytania i wyceny: {tickets}',
      remind: 'Tworzymy boty, strony, grafiki i serwery Discord.',
      count: 'Osoby na serwerze: {n}', // wyłączony przycisk pod powitaniem
    },
    invites: {
      title: 'Nowe zaproszenie',
      known: '{user} dołącza z zaproszenia **{inviter}** (łącznie {n}).',
      unknown: '{user} dołącza do serwera. Źródło zaproszenia: **nieznane**.',
      fake: '{user} dołącza z zaproszenia **{inviter}**. Konto jest zbyt nowe, więc zaproszenie **nie zostało doliczone**.',
      hope: 'Swój wynik sprawdzisz na kanale {channel}.',
    },
    inviteTop: {
      title: 'Ranking zaproszeń',
      body: 'Osoby, które zaprosiły na serwer **najwięcej osób**.',
      cta: 'Kliknij przycisk **poniżej**, aby sprawdzić swój wynik.',
      button: 'Sprawdź swój wynik',
      empty: 'Ranking jest jeszcze **pusty**.',
    },
    products: {
      title: 'Cennik usług',
      offer: '{name}', // nagłówek po wybraniu kategorii
      body: '**Boty Discord**, **strony WWW**, **grafika** i konfiguracja serwerów. Zakres i czas realizacji podajemy przy każdej usłudze.',
      cta: 'Wybierz kategorię z listy **poniżej**.',
      placeholder: 'Wybierz kategorię',
      placeholderOffer: 'Wybierz pakiet', // menu po wybraniu kategorii
      placeholderOther: 'Pozostałe pakiety', // menu pod usługami
      ctaOffer: 'Wybierz pakiet z listy **poniżej**.',
      ctaBuy: 'Kliknij **Zamów** przy wybranej usłudze.',
      under: { // dopisek pod panelem
        search: 'Wyszukiwarka usług: {channel}',
        restock: 'Wolne terminy: {channel}',
      },
      // widoki po kliknięciu (prywatne)
      buy: 'Zamów',
      quote: 'Poproś o wycenę',
      custom: 'Wycena indywidualna', // zamiast ceny, gdy usługa ma cenę 0
      sold: 'Brak terminów',
      notify: 'Powiadom o terminie', // przycisk przy zajętej usłudze
      best: 'Najczęściej wybierane',
      bestBody: 'Usługi, na które decyduje się **najwięcej klientów**.',
      deals: 'Promocje',
      photos: 'Zobacz zdjęcia',
      back: 'Kategorie',
      backOffer: 'Wróć do pakietów',
      gone: 'Ta usługa jest **niedostępna**.',
      none: 'Oferta w tej kategorii jest **w przygotowaniu**.',
      soldLong: 'Wszystkie terminy są obecnie **zajęte**. Nowe pojawią się na {channel}.',
      pickInfo: 'Wybierz usługę z cennika, a następnie kliknij **Zamów**.', // ticket → Zamówienie
    },
    search: {
      title: 'Wyszukaj usługę',
      body: 'Wpisz nazwę lub słowo kluczowe, a pokażemy **pasujące usługi** wraz z ceną.',
      cta: 'Kliknij przycisk **poniżej**, aby rozpocząć.',
      button: 'Wyszukaj usługę',
      none: 'Brak usługi pasującej do {q}. Możesz poprosić o **indywidualną wycenę**.',
    },
    // zamówienie z cennika i wycena (modules/zamowienie.js)
    order: {
      title: 'Zamówienie',
      quoteTitle: 'Wycena projektu',
      fix: 'Popraw dane', // przycisk pod komunikatem o błędzie – wpisane odpowiedzi zostają
      method: 'Metoda płatności',
      code: 'Kod rabatowy (opcjonalnie)',
      minMethod: 'Metoda **{method}** jest dostępna od {min}.',
      noMethod: 'Wybrana metoda płatności jest **niedostępna**.',
      taken: 'Ostatni termin na tę usługę został właśnie **zajęty**.',
      kind: 'Rodzaj projektu',
      desc: 'Zakres i wymagania',
      descPh: 'np. bot do obsługi zamówień z panelem webowym',
      budget: 'Planowany budżet (opcjonalnie)',
      budgetPh: 'np. do 200 PLN',
      deadline: 'Oczekiwany termin (opcjonalnie)',
      deadlinePh: 'np. do końca miesiąca',
      links: 'Przykłady i inspiracje (opcjonalnie)',
      linksPh: 'np. linki do podobnych projektów',
      ready: 'Wycena gotowa',
      accept: 'Wybierz metodę płatności, aby **zaakceptować** wycenę.',
      accepted: 'Wycena zaakceptowana',
    },
    portfolio: {
      title: 'Portfolio',
      body: 'Zrealizowane **boty**, **strony**, **grafiki** i **serwery** naszych klientów.',
      cta: 'Wybierz rodzaj projektu z listy **poniżej**.',
      placeholder: 'Wybierz rodzaj projektu',
      card: 'Nowa realizacja',
      by: 'Wykonanie',
      kind: 'Rodzaj',
      open: 'Zobacz projekt', // przycisk z linkiem
      similar: 'Zamów podobny projekt',
      none: 'W tej kategorii nie ma jeszcze **opublikowanych realizacji**.',
      list: 'Najnowsze realizacje',
      sent: 'Realizacja została opublikowana na {channel}.',
      badLink: '**Link** musi zaczynać się od `https://`.',
      badImage: '**Zdjęcia** dodaj w formacie PNG, JPG, WEBP lub GIF, do {mb} MB każde.',
      noTitle: 'Podaj **nazwę projektu**.',
    },
    queue: {
      title: 'Kolejka projektów',
      body: 'Aktualne **obciążenie zespołu** i dostępność terminów.',
      cta: 'Kliknij przycisk **poniżej**, aby sprawdzić swój projekt.',
      button: 'Sprawdź swój projekt',
      active: 'Projekty w realizacji',
      free: 'Wolne miejsca',
      avg: 'Średni czas realizacji',
      state: 'Dostępność',
      states: { ok: 'Wolne terminy', low: 'Ograniczona', full: 'Brak terminów', closed: 'Zamówienia wstrzymane' },
      mine: 'Twoje projekty',
      none: 'Nie masz obecnie **projektów w realizacji**.',
      place: 'Miejsce w kolejce',
      // Panel ownera → Kolejka projektów
      max: 'Liczba projektów jednocześnie',
      maxHelp: '0 = bez limitu',
      bad: '**Liczbę projektów** podaj w zakresie od `0` do `500`.',
      saved: 'Limit projektów: {n}.',
      full: 'Wszystkie miejsca w kolejce są **zajęte**. Zamówienie zostanie rozpoczęte w pierwszym wolnym terminie.',
    },
    payments: {
      title: 'Metody płatności',
      body: 'Wybierz **najwygodniejszą metodę**. Prowizję doliczamy automatycznie do kwoty zamówienia.',
      cta: 'Dane do wpłaty podajemy **wyłącznie w tickecie**.',
      fees: 'Dostępne metody', // nagłówek listy metod
      min: '(od {min})',
      calc: 'Oblicz kwotę z prowizją', // przycisk kalkulatora
      // karta z danymi developera w tickecie
      data: 'Dane do płatności',
      seller: 'Odbiorca płatności: {seller}',
      copy: 'Kopiuj',
      ping: 'Zgłoś wpłatę',
    },
    tickets: {
      title: 'Stwórz ticket',
      body: 'Zamów **usługę**, poproś o **wycenę** lub skontaktuj się z **zespołem**.',
      cta: 'Wybierz kategorię z listy **poniżej**.',
      placeholder: 'Wybierz kategorię',
    },
    lc: {
      title: 'Legit check',
      yes: 'Odbiór projektu potwierdzony przez klienta.',
      no: 'Odbiór projektu niepotwierdzony.',
      // „Potwierdź odbiór” w tickecie po „Zrealizowano”
      confirmTitle: 'Potwierdź odbiór',
      done: '{user}, Twój projekt jest **gotowy**.',
      time: 'Sprawdź go i **potwierdź odbiór** do {time}.',
      after: 'Po tym czasie legit check zostanie opublikowany jako **niepotwierdzony**.',
      wrong: 'Masz uwagi? Opisz je w tym tickecie **przed potwierdzeniem**.',
      button: 'Potwierdzam odbiór projektu',
      clicked: 'Odbiór potwierdzony',
      onlyClient: 'Odbiór może potwierdzić **tylko klient**.',
      // po kliknięciu
      thanksTitle: 'Odbiór potwierdzony',
      thanks: '{user}, dziękujemy za **potwierdzenie odbioru**.',
      link: 'Legit check: {channel}',
      review: 'Zachęcamy do wystawienia **opinii**: {channel}',
      closing: 'Ticket zostanie zamknięty {when}.',
      // przypomnienie i PV
      remind: '{user}, przypominamy o **potwierdzeniu odbioru**. Termin mija {when}.',
      dm: 'Twój projekt czeka na **odbiór**. Sprawdź go i potwierdź w tickecie do {time}.',
      expired: 'Legit check został opublikowany jako **niepotwierdzony**.',
    },
    // „Projekt zakończony” (leci na ticket zaraz po „Zrealizowano”) i zamykanie przez developera
    settled: {
      title: 'Projekt zakończony',
      body: '{user}, dziękujemy za **współpracę** i zapraszamy ponownie.',
      info: 'Podsumowanie',
      know: 'Ważne informacje',
      points: [
        { icon: 'zwrot', text: 'Cofnięcie wpłaty skutkuje wpisem na **blacklistę**.' },
        { icon: 'klodka', text: 'Tokenów i haseł z projektu **nie udostępniaj** innym osobom.' },
        { icon: 'support', text: 'Uwagi po zakończeniu projektu: {channel}' },
      ],
      reward: 'Za opinię otrzymasz **rabat** {pct} na kolejne zamówienie.', // tylko przy włączonym rabacie za opinię
      cta: 'Wystaw opinię lub zgłoś uwagi **poniżej**.',
      // przyciski klienta
      review: 'Wystaw opinię',
      again: 'Zamów ponownie',
      problem: 'Zgłoś uwagi',
      // „Zgłoś uwagi” → okienko → karta z pingiem do developera
      problemTitle: 'Uwagi do projektu',
      problemCard: '{seller}, klient {user} zgłasza **uwagi do projektu**.',
      problemSent: 'Zgłoszenie otrzymał {seller}. Ticket pozostanie **otwarty** do czasu rozwiązania sprawy.',
      problemTime: 'Czas na potwierdzenie odbioru przedłużony do {time}.',
      problemWait: 'Zgłoszenie zostało już wysłane. Kolejne możesz wysłać {when}.',
      problemOnly: 'Uwagi może zgłosić **tylko klient**.',
      problemClosing: 'Ten ticket jest już **zamykany**. Otwórz nowy: {channel}',
      problemDm: 'Klient zgłasza **uwagi do projektu**. Sprawdź ticket.',
      close: '{user}, możesz już **zamknąć** ten ticket.', // do developera, gdy legit check jest już opublikowany
      dmCta: 'Zamknij ticket i podaj **swój zarobek**.', // dopisek pod „Nowy legit check” na PV
      dm: 'Legit check został opublikowany. Zamknij ticket i podaj **swój zarobek**.', // przypomnienie na PV developera
      first: 'Najpierw oznacz zamówienie jako **zrealizowane**.',
      bad: '**Zarobek** podaj jako liczbę, np. `12.50`.',
      tooMuch: '**Zarobek** nie może przekraczać kwoty zamówienia: {amount}.',
      saved: 'Zapisany zarobek: {amount}. Ticket zamknie się automatycznie po **potwierdzeniu odbioru** lub upływie terminu.',
      waiting: 'Zapisany zarobek: {amount}. Klient czeka na **odpowiedź** - odpisz i zamknij ticket ponownie.',
    },
    reviews: {
      title: 'Opinie klientów',
      body: 'Oceń współpracę z zespołem **LeafCode**. Twoja opinia pomaga nam **podnosić jakość** usług.',
      cta: 'Kliknij przycisk **poniżej**, aby wystawić opinię.',
      button: 'Wystaw opinię',
      none: 'Opinię możesz wystawić **po zrealizowaniu** pierwszego zamówienia.',
      pick: 'Wybierz osobę, która **realizowała** Twój projekt.',
      placeholder: 'Wybierz developera',
      thanks: 'Dziękujemy za **wystawienie opinii**.',
      rewardInfo: 'Za opinię po zamówieniu otrzymasz **rabat** {pct}.', // na panelu, gdy nagroda jest włączona
      reward: 'Dziękujemy za opinię. Twój **rabat na kolejne zamówienie**: -{pct}%',
      rewardTitle: 'Rabat za opinię',
      rewardOff: 'Rabat za opinię został **wyłączony**.',
      rewardOn: 'Rabat za opinię: {pct}, ważny {days}.',
      rewardBad: '**Rabat** podaj jako liczbę od {min} do {max}, a liczbę dni od {dmin} do {dmax}.',
    },
    kadra: {
      title: 'Nasz zespół',
      body: 'Poznaj osoby odpowiedzialne za realizację projektów: ich **specjalizacje**, **legit checki** i **opinie**.',
      cta: 'Kliknij przycisk **poniżej**, aby otworzyć listę.',
      button: 'Zobacz zespół',
      pick: 'Wybierz osobę z listy **poniżej**.',
      placeholder: 'Wybierz osobę',
      gone: 'Ta osoba **nie należy** już do zespołu.',
      fresh: 'Nowa osoba w zespole.',
      reviews: 'Opinie klientów',
      card: 'Profil developera',
      back: 'Cały zespół',
    },
    recruit: {
      title: 'Rekrutacja',
      body: 'Dołącz do zespołu **LeafCode** i realizuj projekty razem z nami.',
      cta: 'Wybierz stanowisko z listy **poniżej**.',
      placeholder: 'Wybierz stanowisko',
      open: 'nabór otwarty',
      closed: 'nabór zamknięty',
      noneLabel: 'Obecnie nie prowadzimy rekrutacji', // zamiast menu, gdy wszystkie stanowiska są zamknięte
      // odpowiedzi dla osoby, która składa podanie
      off: 'Rekrutacja na to stanowisko jest **zakończona**.',
      has: 'Twoje podanie jest już **w trakcie rozpatrywania**: {channel}',
      rank: 'Masz już w zespole rangę {rank}.',
      wait: 'Kolejne podanie możesz wysłać {when}.',
      young: 'Wymagany wiek konta Discord: {days}.',
      minAge: 'Wymagany wiek na tym stanowisku: {age}.',
      minLc: 'Wymagana liczba legit checków: {lc}.',
      badAge: '**Wiek** podaj jako liczbę, np. `17`.',
      badLc: '**Liczbę legit checków** podaj jako liczbę, np. `80`.',
      badFile: 'Załączniki dodaj jako **zdjęcia**.',
      // decyzja
      accepted: 'Podanie zostało **przyjęte**. Witamy w zespole na stanowisku **{name}**.',
      sellerCta: 'Uzupełnij dane do płatności i specjalizacje na kanale {channel}.',
      rejected: 'Dziękujemy za podanie. Tym razem zdecydowaliśmy się na **inną osobę**.',
    },
    restock: {
      title: 'Wolne terminy',
      body: 'Zwolniło się miejsce w realizacji **poniższej usługi**.',
      button: 'Złóż zamówienie',
      pings: 'Włącz powiadomienia',
    },
    // Panel ownera → Auto ping
    autoPing: {
      title: 'Auto ping',
      body: 'Po „Zrealizowano” klient otrzymuje **powiadomienie** na wybranych kanałach. Znika ono po {time}.',
      cta: 'Zaznacz kanały na liście **poniżej**.',
      placeholder: 'Wybierz kanały',
      sent: 'Powiadomienie wysłane na {n}.',
      none: '**Nie udało się** wysłać powiadomienia. Sprawdź uprawnienia bota na tych kanałach.',
    },
    promo: {
      title: 'Promocja',
      body: 'Przez ograniczony czas obowiązują **niższe ceny**.',
      cta: 'Kliknij przycisk **poniżej**, aby zobaczyć ofertę.',
      prices: 'Ceny promocyjne',
      show: 'Zobacz ofertę',
      all: 'Cała oferta',
      ended: 'Promocja zakończona',
      endedBody: 'Ta promocja dobiegła **końca**. Kolejne ogłosimy na tym kanale.',
      // Panel ownera → Promocje
      empty: 'Obecnie nie ma **aktywnych promocji**.',
      double: 'Dla tego zakresu trwa już promocja. Najpierw ją **zakończ**.',
      code: 'Podczas promocji kody rabatowe **nie obowiązują**. Usuń kod i spróbuj ponownie.', // tylko gdy promo.withCodes = false
    },
    // „Powiadom o terminie” przy zajętej usłudze
    notify: {
      title: 'Powiadomienie o terminie',
      on: 'Powiadomimy Cię na PV, gdy zwolni się termin na **{name}**.',
      off: 'Powiadomienie o usłudze **{name}** zostało wyłączone.',
      already: 'Usługa **{name}** ma już wolny termin.',
      max: 'Masz już {n} powiadomień. Wyłącz jedno z nich, aby dodać kolejne.',
      dmTitle: 'Wolny termin',
      dm: 'Usługa **{name}** ma ponownie wolny termin.',
      dmCta: 'Kliknij przycisk **poniżej**, aby złożyć zamówienie.',
      dmButton: 'Zobacz usługę',
    },
    calculator: {
      title: 'Kalkulator kosztów',
      body: 'Zaznacz usługi, a kalkulator obliczy **orientacyjny koszt** całego projektu.',
      cta: 'Kliknij przycisk **poniżej**, aby rozpocząć.',
      button: 'Oblicz koszt projektu',
      pick: 'Zaznacz usługi na listach **poniżej**.',
      placeholder: '{name}',
      sum: 'Koszt projektu',
      custom: 'Do wyceny',
      order: 'Zamów wybrane usługi',
      // „Oblicz kwotę z prowizją” na #metody-płatności
      feeTitle: 'Kwota z prowizją',
      bad: '**Kwotę** podaj jako liczbę do {max}, np. `50`.',
      again: 'Oblicz ponownie',
    },
    raport: { title: 'Raport dnia' },
    client: {
      title: 'Panel klienta',
      body: 'Sprawdź swoje **wydatki**, historię **zamówień** i ranking klientów.',
      cta: 'Wybierz opcję z listy **poniżej**.',
      placeholder: 'Wybierz opcję',
      pickOrder: 'Wybierz zamówienie',
      back: 'Wszystkie zamówienia',
      again: 'Zamów ponownie',
      lc: 'Zobacz legit check',
    },
    drop: {
      title: 'Wylosuj rabat',
      body: 'Raz na **{h} h** możesz wylosować **kod rabatowy** na dowolną usługę.',
      cta: 'Kliknij przycisk **poniżej**, aby wziąć udział.',
      button: 'Wylosuj rabat',
      count: 'Liczba losowań: {n}',
    },
    partners: {
      title: 'Partnerstwa',
      body: 'Nawiązujemy współpracę z **serwerami** i **twórcami** o podobnym profilu.',
      cta: 'Kliknij przycisk **poniżej**, aby przesłać propozycję.',
      button: 'Zgłoś partnerstwo',
    },
    backup: {
      title: 'Serwer zapasowy',
      body: 'Dołącz do serwera zapasowego, aby zachować **kontakt z zespołem** w razie awarii.',
      cta: 'Kliknij przycisk **poniżej**, aby dołączyć.',
      button: 'Dołącz do serwera',
      soon: 'Link zostanie udostępniony wkrótce', // wyłączony przycisk, dopóki nie ma linku
      members: 'Osoby na serwerze: {n}', // wyłączony licznik obok przycisku
      // Panel ownera → Serwer zapasowy
      label: 'Zaproszenie na serwer zapasowy',
      badLink: 'Wklej **aktywne zaproszenie**, np. `https://discord.gg/abc123`.',
      same: 'To zaproszenie prowadzi na **ten serwer**. Wklej link do drugiego.',
      saved: 'Link został opublikowany na {channel}.',
      expires: '**Uwaga:** to zaproszenie wygaśnie {when}. Zalecamy zaproszenie bezterminowe.',
      removed: 'Link został **usunięty** z panelu.',
      dead: 'Link do serwera zapasowego **wygasł**. Wklej nowy w Panelu ownera.', // log, gdy zaproszenie wygaśnie
    },
    faq: {
      title: 'FAQ',
      body: 'Odpowiedzi na **najczęściej zadawane pytania** o zamówienia, płatności i realizację.',
      cta: 'Wybierz pytanie z listy **poniżej**.',
      placeholder: 'Wybierz pytanie',
      other: 'Zadaj inne pytanie', // otwiera ticket „Pomoc”
      open: 'Przejdź do kanału',
      gone: 'To pytanie zostało **usunięte**.',
      empty: 'Lista pytań jest **pusta**.',
      full: 'Lista może zawierać najwyżej `25` pytań.',
    },
    proposals: {
      title: 'Propozycje',
      body: 'Zaproponuj **nową usługę** lub usprawnienie serwera. Społeczność oceni pomysł w głosowaniu.',
      cta: 'Kliknij przycisk **poniżej**, aby dodać propozycję.',
      button: 'Dodaj propozycję',
    },
    pings: {
      title: 'Powiadomienia',
      body: 'Wybierz tematy, o których chcesz otrzymywać **powiadomienia**.',
      placeholder: 'Wybierz powiadomienia',
    },
    trust: {
      title: 'Czy legit',
      body: 'Każde zamówienie potwierdzamy **legit checkiem**, a opinie wystawiają wyłącznie **klienci**.',
      cta: 'Kliknij przycisk **poniżej**, aby sprawdzić dowody.',
      lc: 'Legit checki',
      reviews: 'Opinie klientów',
      votes: 'Reakcje',
    },
    legit: {
      title: 'Zaznacz reakcję',
      yes: 'Zaznacz {yes}, jeśli uważasz nasz zespół za **wiarygodny**.',
      no: 'Zaznacz {no}, jeśli masz **zastrzeżenia**.',
      rule: 'Reakcja {no} wymaga **dowodu** w ciągu `{min} min`. Brak dowodu oznacza przerwę na {days}.',
      ruleSoft: 'Reakcja {no} bez **dowodu** zostanie usunięta po `{min} min`.', // gdy breakDays = 0
      // wiadomość dla osoby, która zaznaczyła ✖
      ask: 'Prosimy o **dowód** potwierdzający zastrzeżenia. Administracja go zweryfikuje.',
      askCta: 'Termin mija {when}. Brak dowodu oznacza **przerwę**.',
      askCtaSoft: 'Termin mija {when}. Po tym czasie reakcja zostanie **usunięta**.',
      button: 'Dodaj dowód',
    },
    stats: { title: 'Statystyki', thanks: 'Dziękujemy za **zaufanie**.' },
    dailyStats: { title: 'Dzienne statystyki', thanks: 'Dane odświeżają się **automatycznie**.' },
    // title = nagłówek karty osoby, panel = wiadomość na dole kanału
    blacklist: {
      title: 'Blacklista',
      panel: {
        title: 'Blacklista',
        body: 'Osoby, z którymi **nie prowadzimy współpracy**.',
        cta: 'Kliknij przycisk **poniżej**, aby sprawdzić osobę.',
      },
    },
    scam: {
      title: 'Oszust',
      panel: {
        title: 'Oszuści',
        body: 'Rejestr **zgłoszonych i potwierdzonych** oszustów.',
        cta: 'Sprawdź osobę lub wyślij zgłoszenie **poniżej**.',
      },
    },
    check: {
      title: 'Sprawdź osobę',
      button: 'Sprawdź osobę',
      report: 'Zgłoś oszustwo',
      clean: '{user} **nie figuruje** na żadnej liście.',
      empty: 'Wybierz osobę lub podaj jej **ID**.',
      badId: '**ID** składa się wyłącznie z cyfr, np. `123456789012345678`.',
    },
    rynek: {
      title: 'Zasady czatu',
      body: '**Zamówienia i oferty przyjmujemy wyłącznie w ticketach.**',
      points: [
        'Oferty kupna i sprzedaży na czacie są **usuwane**.',
        'Pomoc i wyceny: {channel}',
      ],
    },
    automod: {
      link: '{user}, publikowanie **linków** jest tutaj zabronione.',
      reklama: '{user}, **reklamy** innych serwerów są zabronione.',
      everyone: '{user}, oznaczanie **wszystkich osób** jest zabronione.',
      handel: '{user}, oferty składamy wyłącznie w **ticketach**.',
      spam: '{user}, prosimy o **niewysyłanie spamu**.',
      plik: '{user}, ten **typ pliku** jest zablokowany.',
      names: { link: 'Anty link', reklama: 'Anty reklama', everyone: 'Oznaczenie wszystkich', handel: 'Handel na czacie', spam: 'Spam', plik: 'Niebezpieczny plik' }, // tytuły na #logi-kar
    },
    raid: {
      on: 'Tryb RAID włączony',
      off: 'Tryb RAID wyłączony',
      offButton: 'Wyłącz tryb RAID',
      offDone: '**Tryb RAID** został wyłączony.',
      offAlready: '**Tryb RAID** jest już wyłączony.',
      verify: 'Weryfikacja jest **chwilowo wstrzymana**. Wznowienie: {when}.',
    },
    ochrona: {
      title: 'Ochrona serwera',
      placeholder: 'Wybierz ustawienia',
      items: {
        links: { name: 'Anty link', text: 'usuwa niedozwolone strony' },
        ads: { name: 'Anty reklama', text: 'usuwa zaproszenia i @everyone' },
        raid: { name: 'Anty RAID', text: 'zatrzymuje masowe wejścia i spam' },
        rynek: { name: 'Zasady czatu', text: 'usuwa oferty z czatu' },
        scam: { name: 'Anty scam', text: 'blokuje fałszywe linki i przejęte konta' },
        podszywanie: { name: 'Anty podszywanie', text: 'chroni nazwy członków zespołu' },
        nuke: { name: 'Anty nuke', text: 'zatrzymuje masowe usuwanie i bany' },
        naprawa: { name: 'Auto naprawa', text: 'przywraca usunięte kanały i rangi' },
        boty: { name: 'Anty bot', text: 'usuwa boty dodane bez zgody' },
        straz: { name: 'Straż serwera', text: 'pilnuje uprawnień i webhooków' },
      },
      on: 'Włączone',
      off: 'Wyłączone',
      sites: 'Dozwolone strony',
      raidOn: 'Włącz tryb RAID',
      raidOff: 'Wyłącz tryb RAID',
      onlyTrusted: 'Ta opcja jest dostępna tylko dla **założyciela** i **zaufanych**.',
      // Zaufani
      trusted: 'Zaufani',
      trustedBody: 'Zabezpieczenia **nie obejmują** zaufanych. Dodaj tylko sprawdzone osoby.',
      trustedEdit: 'Zmień listę',
      onlyFounder: 'Listę zaufanych ustawia tylko **założyciel** serwera.',
      // Kopia serwera
      copy: 'Kopia serwera',
      copyBody: 'Kopia **kanałów, rang i uprawnień** tworzona jest automatycznie.',
      copyPick: 'Wybierz kopię',
      copyNow: 'Utwórz kopię',
      copyNone: 'Serwer jest **zgodny** z tą kopią.',
      copyAsk: 'Przywrócić brakujące elementy? Wiadomości z usuniętych kanałów **nie zostaną odzyskane**.',
      copyGo: 'Przywróć',
      copyWork: 'Trwa przywracanie. Wynik pojawi się na {channel}.',
      copyDone: 'Przywrócone',
      copyGone: 'Ta kopia **nie istnieje**.',
      // Sprawdź serwer
      check: 'Sprawdź serwer',
      checkOk: 'Serwer jest **prawidłowo zabezpieczony**.',
      checkFix: 'Napraw',
      // Kwarantanna
      jail: 'Kwarantanna',
      jailBody: 'Osoby pozbawione rang przez zabezpieczenia serwera.',
      jailPick: 'Wybierz osobę',
      jailBack: 'Przywróć rangi',
      jailBan: 'Zbanuj',
      jailDone: '<@{user}> ma ponownie **swoje rangi**.',
      jailBanned: '<@{user}> otrzymuje **bana**.',
      jailNone: 'Ta osoba nie jest już w **kwarantannie**.',
      jailGiven: '<@{user}> trafia do **kwarantanny**.',
      jailMissing: 'Tej osoby **nie ma** na serwerze.',
      jailHigher: 'Ta osoba ma rangę **równą lub wyższą** od Twojej.',
      jailFail: '**Brak uprawnień.** Przenieś rolę bota na samą górę listy ról.',
      jailVerify: 'Twoje konto jest **zablokowane**. Skontaktuj się z administracją.',
      // Zamknij serwer
      lock: 'Zamknij serwer',
      unlock: 'Otwórz serwer',
      lockChat: 'Czat jest **chwilowo zamknięty**.',
      lockVerify: 'Weryfikacja jest **chwilowo wstrzymana**.',
      // Anty bot
      botAllow: 'Zezwól na bota',
      botAllowed: 'Bot został **dopuszczony**. Możesz dodać go ponownie.',
    },
    // alarmy na #logi-ochrony i PV do założyciela
    guard: {
      nuke: 'Atak zatrzymany',
      fixed: 'Naprawa zakończona',
      bot: 'Nieautoryzowany bot',
      webhook: 'Nieautoryzowany webhook',
      role: 'Niebezpieczne uprawnienia',
      rank: 'Nadanie wysokiej rangi',
      server: 'Zmiana ustawień serwera',
      hacked: 'Przejęte konto',
      impersonate: 'Podszywanie się',
      similar: 'Podobny nick',
      hackedDm: 'Twoje konto wysyła **podejrzane wiadomości**. Zmień hasło, włącz **2FA** i skontaktuj się z nami.',
      actions: {
        kanalUsun: 'Usunięte kanały', kanalNowy: 'Nowe kanały', kanalNazwa: 'Zmienione kanały', rolaUsun: 'Usunięte rangi', rolaNowa: 'Nowe rangi', rolaNazwa: 'Zmienione rangi',
        ban: 'Bany', kick: 'Wyrzucone osoby', przerwa: 'Przerwy', webhook: 'Webhooki', emotka: 'Usunięte emotki', prawa: 'Zmiany uprawnień',
      },
    },
    seller: {
      title: 'Panel developera',
      top: 'Ranking developerów',
      body: 'Zarządzaj swoimi **projektami**, **portfolio** i danymi do płatności.',
      cta: 'Wybierz opcję z listy **poniżej**.',
      placeholder: 'Wybierz opcję',
      start: 'Uzupełnij dane do płatności i specjalizacje na kanale {channel}.', // PV dla nowej osoby
    },
    settlements: {
      title: 'Rozliczenia',
      pay: 'Zapłać LTC',
      txid: 'Podaj TXID',
      empty: 'W zespole nie ma jeszcze **developerów**.',
    },
    settlePanel: {
      title: 'Panel rozliczeń',
      cta: 'Wybierz opcję z listy **poniżej**.',
      placeholder: 'Wybierz opcję',
    },
    owner: {
      title: 'Panel ownera',
      body: 'Zarządzanie **ofertą**, **zespołem** i ustawieniami serwera.',
      cta: 'Wybierz opcję z listy **poniżej**.',
      placeholder: 'Wybierz opcję',
    },
  },
};
