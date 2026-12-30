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
  slogan: 'Boty, Strony I Grafika',
  brandText: 'LeafCode', // marka w tekście i stopce („© 2026 LeafCode™”)
  brandMark: '™', // znak za nazwą ('' = bez)
  brandEmoji: '🍂', // emotka marki: nagłówki, kategorie, nazwa serwera, status
  serverName: '🍂ヽLεɑfCodε™ヽBoty, Strony I Grafika', // nazwa serwera, dokładnie taka. Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy

  // ───────────── WYGLĄD PANELI ─────────────
  // Kolejność w każdym panelu: nagłówek ─ zaczepka i szare „Wybierz…” ─ baner ─ menu albo przycisk ─ stopka
  letters: 'nazwy', // ozdobne litery ɑ ε ι w wiadomościach: 'nazwy' = nagłówki, tytuły działów i nazwy danych, a zdania zwykłymi literami • 'zawsze' = każde a, e, i • false = nigdzie
  headerWidth: { big: 54, small: 64 }, // ile znaków mieści nagłówek na komputerze – z tego bot liczy, ile spacji dać, żeby stał na środku (0 = od lewej)
  headerIndentMax: { big: 11, small: 14 }, // najwięcej spacji przed nagłówkiem – więcej nie zmieści się na telefonie
  menuEmoji: '🍂', // emotka przed „Wybierz…” w menu ('' = bez)
  color: 0xff7a00, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu

  // ───────────── NAZWY NA SERWERZE ─────────────
  // Zmienisz tu styl albo nazwę kanału → bot po restarcie sam zmieni ją na serwerze (nazw poprawionych ręcznie na Discordzie nie cofa).
  nameLetters: true, // ozdobne litery ɑ ε ι w nazwach kanałów i kategorii
  channelSep: 'ヽ', // „🍁ヽstwórz·tιckεt”
  channelJoin: '·', // zamiast spacji w nazwach kanałów
  categoryStyle: '〜 {emoji}︲LεɑfCodε • {name} 〜', // nazwa kategorii
  roleStyle: 'ヽLεɑfCodε™ • {name}', // nazwa rangi; na końcu ikonka z ikony-rang/ (serwer od 2. poziomu boostów), a niżej zwykłe emoji
  oldRoleStyles: ['LeafCode ︱ {name}'], // poprzednie style – po nich bot poznaje swoje rangi
  roleIcons: true, // false = bot nie rusza ikonek rang i zawsze daje emoji
  counterStyle: '➔{n}', // licznik w nazwie kanału: „✅ヽlεgιt·chεckι➔165”
  ticketSep: '︲', // kanały ticketów „💻︲zamowienie-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, w której liczą się kwoty
  botNick: '🍂ヽLεɑfCodε™ヽStudio', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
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
  // ───────────── BANERY (1500×500) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('powitania'), rules: baner('regulamin'), faq: baner('faq'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), giveaway: baner('konkursy'), pings: baner('powiadomienia'), kadra: baner('zespol'), recruit: baner('rekrutacja'), partners: baner('partnerstwa'), backup: baner('serwer-zapasowy'),
    products: baner('cennik-uslug'), search: baner('wyszukaj-usluge'), portfolio: baner('portfolio'), queue: baner('kolejka-projektow'), calculator: baner('kalkulator'), payments: baner('metody-platnosci'), restock: baner('wolne-terminy'), promo: baner('promocje'),
    tickets: baner('stworz-ticket'), hosting: baner('hosting'), middleman: baner('middleman'), transcript: baner('transkrypt'),
    // podsumowanie w tickecie: tk_<id typu> (config.tickets.types)
    tk_zamowienie: baner('ticket-zamowienie'), tk_wycena: baner('ticket-wycena'), tk_pomoc: baner('ticket-pomoc'), tk_reklamacja: baner('ticket-reklamacja'), tk_wspolpraca: baner('ticket-wspolpraca'), tk_nagroda: baner('ticket-nagroda'),
    tk_oszust: baner('ticket-zgloszenie'), tk_middleman: baner('ticket-middleman'), tk_hosting: baner('ticket-hosting'), tk_odwolanie: baner('ticket-odwolanie'), tk_rekrutacja: baner('ticket-podanie'),
    lc: baner('legit-check'), reviews: baner('opinie'), legit: baner('zaznacz-reakcje'), trust: baner('zaufanie'), dzienne: baner('dzienne-statystyki'), stats: baner('statystyki'),
    client: baner('panel-klienta'), drop: baner('wylosuj-rabat'), proposals: baner('propozycje'), blacklist: baner('blacklista'), scam: baner('oszusci'),
    seller: baner('panel-developera'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🍂 {name} × {slogan}', '💻 Zrealizowane projekty: {sold}', '✅ Legit checki: {lc}', '🦊 Osoby na serwerze: {members}'],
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
    { key: 'helper', emoji: '🦔', name: 'Młodszy Support', color: 0xffc97a, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0x9bd770, hoist: true, team: true },
    { key: 'designer', emoji: '🎨', name: 'Grafik', color: 0xe879a6, hoist: true, team: true }, // dodatek do rangi Developer (stanowisko „Grafik” w rekrutacji)
    { key: 'middleman', emoji: '🤝', name: 'Middleman', color: 0x2fbfa8, hoist: true, team: true }, // pilnuje transakcji z #utwórz-middlemana
    { key: 'seller', emoji: '💻', name: 'Developer', color: 0x4cc38a, hoist: true, team: true }, // realizuje projekty: boty, strony, grafiki i serwery
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot daje je sam po zamówieniu
    { key: 'legend', emoji: '🏆', name: 'Klient Premium', color: 0xf5b700, hoist: true },
    { key: 'vip', emoji: '⭐', name: 'Klient VIP', color: 0xffd447, hoist: true },
    { key: 'booster', emoji: '💎', name: 'Booster', booster: true },
    { key: 'regular', emoji: '🍯', name: 'Stały Klient', color: 0xe8a15c, hoist: true },
    { key: 'client', emoji: '🧡', name: 'Klient', color: 0xf2d0a9, hoist: true },
    { key: 'member', emoji: '🍃', name: 'Zweryfikowany', color: 0xa9b1bd },
    // powiadomienia – każdy wybiera sam na #powiadomienia
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'pingRestock', name: 'ping.terminy', color: 0, raw: true },
    { key: 'pingPortfolio', name: 'ping.realizacje', color: 0, raw: true },
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x8b93a1 },
    { key: 'scammer', emoji: '🕸️', name: 'Oszust', color: 0xd63c3c },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      seller / sellerWrite = developerzy czytają / piszą • team / teamWrite = cały zespół czyta / pisze
  //      vip / vipWrite / vipVoice = rangi z config.vipZone czytają / piszą / rozmawiają
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele • voice, teamVoice = głosowe dla wszystkich i dla zespołu
  // counter = żywa liczba w nazwie: „✅ヽlεgιt·chεckι➔165”, a przy typie stat w miejscu {n}; emotka kategorii: emoji (brak = 🍂)
  categories: [
    { key: 'catStats', name: 'Statystyki', type: 'stat', channels: [
      { key: 'statMembers', emoji: '🦊', name: 'Osoby: {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statClients', emoji: '🧡', name: 'Klienci: {n}', type: 'stat', voice: true, counter: 'clients' },
      { key: 'statProjects', emoji: '🚀', name: 'Projekty: {n}', type: 'stat', voice: true, counter: 'sold' },
    ] },
    { key: 'catStart', name: 'Wejście', type: 'start', channels: [
      { key: 'verify', emoji: '🔐', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'start' },
      { key: 'faq', emoji: '❓', name: 'faq', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Ważne', type: 'public', channels: [
      { key: 'news', emoji: '📣', name: 'ogłoszenia', type: 'public' },
      { key: 'giveaways', emoji: '🎃', name: 'konkursy', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'powiadomienia', type: 'public' },
      { key: 'blacklist', emoji: '⛔', name: 'blacklista', type: 'list' },
      { key: 'scam', emoji: '🕸️', name: 'oszuści', type: 'list' },
      { key: 'backup', emoji: '🪵', name: 'serwer zapasowy', type: 'public' },
    ] },
    { key: 'catShop', name: 'Strefa Zamówień', type: 'public', channels: [
      { key: 'tickets', emoji: '🍁', name: 'stwórz ticket', type: 'public' },
      { key: 'middleman', emoji: '🛡️', name: 'utwórz middlemana', type: 'public' },
      { key: 'products', emoji: '💻', name: 'cennik usług', type: 'public' },
      { key: 'search', emoji: '🔎', name: 'wyszukaj usługę', type: 'public' },
      { key: 'calculator', emoji: '🧮', name: 'kalkulator kosztów', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
      { key: 'queue', emoji: '⏳', name: 'kolejka projektów', type: 'public' },
      { key: 'restock', emoji: '📅', name: 'wolne terminy', type: 'public' },
      { key: 'deals', emoji: '🔥', name: 'promocje', type: 'public' },
    ] },
    { key: 'catHosting', name: 'Hosting', type: 'public', channels: [
      { key: 'hosting', emoji: '🌐', name: 'hosting', type: 'public' },
      { key: 'hostingSoon', emoji: '⚠️', name: 'hosting wygasa', type: 'public' },
      { key: 'hostingEnd', emoji: '🚨', name: 'hosting wygasł', type: 'public' },
      { key: 'hostingGone', emoji: '🗑️', name: 'hosting usunięto', type: 'public' },
    ] },
    { key: 'catTrust', name: 'Legitność', type: 'public', channels: [
      { key: 'lc', emoji: '✅', name: 'legit checki', type: 'public', counter: 'lc' },
      { key: 'reviews', emoji: '⭐', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'portfolio', emoji: '🎨', name: 'portfolio', type: 'public', counter: 'portfolio' },
      { key: 'trust', emoji: '🦉', name: 'czy legit', type: 'public' },
      { key: 'legit', emoji: '📌', name: 'zaznacz reakcję', type: 'public', counter: 'legit' },
      { key: 'dailyStats', emoji: '📈', name: 'dzienne statystyki', type: 'public' },
      { key: 'stats', emoji: '📊', name: 'statystyki', type: 'public' },
    ] },
    { key: 'catClient', name: 'Strefa Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🐿️', name: 'panel klienta', type: 'public' },
      { key: 'drop', emoji: '🌰', name: 'wylosuj rabat', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'ranking zaproszeń', type: 'public' },
      { key: 'proposals', emoji: '💡', name: 'propozycje', type: 'public' },
    ] },
    { key: 'catAbout', name: 'O Nas', type: 'public', channels: [
      { key: 'kadra', emoji: '🍄', name: 'nasz zespół', type: 'public' },
      { key: 'recruit', emoji: '💼', name: 'rekrutacja', type: 'public' },
      { key: 'partners', emoji: '🤝', name: 'partnerstwa', type: 'public' },
    ] },
    { key: 'catVip', name: 'Strefa VIP', type: 'vip', channels: [
      { key: 'vipNews', emoji: '🍯', name: 'oferty vip', type: 'vip' },
      { key: 'vipChat', emoji: '🦌', name: 'czat vip', type: 'vipWrite' },
      { key: 'vipVoice', emoji: '🥧', name: 'salon vip', type: 'vipVoice', voice: true },
    ] },
    { key: 'catChat', name: 'Społeczność', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'showcase', emoji: '🧩', name: 'wasze projekty', type: 'write' },
      { key: 'codeHelp', emoji: '⌨️', name: 'pytania o kod', type: 'write' },
      { key: 'photos', emoji: '📸', name: 'wasze zdjęcia', type: 'write' },
      { key: 'voice1', emoji: '🌳', name: 'Pod Dębem', type: 'voice', voice: true },
      { key: 'voice2', emoji: '☕', name: 'Przy Kawie', type: 'voice', voice: true },
      { key: 'voice3', emoji: '🎧', name: 'Konsultacje', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', name: 'Strefa Developerów', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '⚙️', name: 'panel developera', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '🐝', name: 'czat developerów', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', name: 'Zespół', type: 'team', channels: [
      { key: 'teamNews', emoji: '📯', name: 'ogłoszenia zespołu', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🎖️', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '🐻', name: 'czat zespołu', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'Narada Zespołu', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', name: 'Zarząd', type: 'admin', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'settlePanel', emoji: '🪙', name: 'panel rozliczeń', type: 'admin' },
      { key: 'hostingTasks', emoji: '🖥️', name: 'hosting zadania', type: 'admin' }, // co zespół ma zrobić w panelu hostingu (uruchom, zawieś, wznów, usuń)
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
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
    { key: 'tkMiddleman', emoji: '🛡️', name: 'Middleman', roles: ['admin', 'middleman'] },
    { key: 'tkReport', emoji: '🕸️', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkRecruit', emoji: '💼', name: 'Rekrutacja', roles: ['admin'] }, // podania czyta tylko administracja
    { key: 'tkClaimed', emoji: '🔒', name: 'Przejęte', roles: ['admin'] }, // przejęte przez resztę zespołu (developerzy mają swoje kategorie – tickets.ownCategory)
  ],
  // „Usuń stare kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'giveaways', 'settlements', 'proposals', 'portfolio', 'partners', 'trOrder', 'transcripts', 'proofs', 'hostingSoon', 'hostingEnd', 'hostingGone', 'hostingTasks'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', faq: 'faq', pings: 'pings', kadra: 'kadra', recruit: 'recruit', partners: 'partners', backup: 'backup', blacklist: 'blacklist', scam: 'scam',
    tickets: 'tickets', hosting: 'hosting', middleman: 'middleman', products: 'products', search: 'search', portfolio: 'portfolio', queue: 'queue', calculator: 'calculator', payments: 'payments',
    reviews: 'reviews', trust: 'trust', legit: 'legit', dailyStats: 'dailyStats', stats: 'stats', client: 'clientPanel', drop: 'drop', inviteTop: 'inviteTop', proposals: 'proposals',
    seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── CENNIK USŁUG ─────────────
  // Ceny i usługi zmieniasz na Discordzie: Panel ownera → Cennik i usługi. To, co jest w „start”, bot wrzuca tylko raz – przy pierwszym /setup (ceny są przykładowe).
  katalog: {
    maxOrder: 10000, // największe zamówienie w PLN
    iconStyle: '[{icon}] ', // emotki w cenniku i kalkulatorze: „[🛒] Bot Shop: 30.00 PLN”; wolisz dwukropek? wpisz '{icon}: '
    wyniki: 5, // ile usług pokazuje „Wyszukaj usługę” (najwyżej 25)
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
    // pytania w okienku zamówienia, zaraz pod menu z usługą; najwyżej 2, bo zostają jeszcze metoda płatności i kod rabatowy
    // short = etykieta w podsumowaniu ticketa
    pytania: [
      { id: 'opis', label: 'Opis projektu', style: 'paragraph', placeholder: 'np. PixelShop, tickety, cennik i legit checki, kolor fioletowy', max: 900 },
      { id: 'termin', label: 'Oczekiwany termin (opcjonalnie)', placeholder: 'np. do piątku', max: 80, required: false },
    ],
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
    { id: 'kodblik', name: 'Kod BLIK', emoji: 'blik', fee: 0, off: true, how: '**Wyślij** kod BLIK __na tym tickecie__!' },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'revolut', name: 'Revolut', emoji: 'revolut', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'krypto', name: 'Inne krypto', emoji: 'krypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15, how: '**Wyślij** na tym tickecie __kod PSC__ i **zdjęcie paragonu**!' },
    { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 20, min: 30, off: true },
    { id: 'skrill', name: 'Skrill', emoji: 'skrill', fee: 0, off: true },
    { id: 'zen', name: 'ZEN', emoji: 'zen', fee: 0, off: true },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba prowadząca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    ownCategory: true, // ticket przejęty przez developera idzie do jego kategorii („〜 💻︲LεɑfCodε • Nick 〜”) – bot tworzy ją sam
    claimedCategory: 'tkClaimed', // a przejęty przez resztę zespołu – tutaj ('' = zostaje, gdzie był); po oddaniu ticketa każdy wraca do swojej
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
    profitRemindH: 6, // developer nie zamyka ticketa → co tyle h dostaje przypomnienie na PV (0 = bez)
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („💻︲zamowienie-nick”) • own: true = formularz jest w osobnym module • hidden: true = nie ma jej w menu na #stwórz-ticket (ma swój przycisk)
    // sellers: false = developerzy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj developerów”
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
          { id: 'opis', label: 'Opis uwag lub błędu', style: 'paragraph', placeholder: 'np. przycisk zamówienia nie otwiera ticketa', max: 900 },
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
      { id: 'oszust', label: 'Zgłoszenie', menu: 'Zgłoszenie oszustwa', text: 'Osoba podszywająca się lub nieuczciwa', short: 'zgloszenie', emoji: 'oszust', chEmoji: '🕸️', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', label: 'Nick lub ID zgłaszanej osoby', short: 'Zgłaszana osoba', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Opis sytuacji', style: 'paragraph', placeholder: 'np. osoba podaje się za członka zespołu i prosi o wpłatę', max: 900 },
        ] },
      // transakcja dwóch osób z #utwórz-middlemana (modules/middleman.js)
      { id: 'middleman', label: 'Middleman', short: 'middleman', emoji: 'tarcza', chEmoji: '🛡️', category: 'tkMiddleman', notify: ['middleman', 'admin'], own: true, hidden: true },
      // zakup i przedłużenie hostingu z #hosting (modules/hosting.js)
      { id: 'hosting', label: 'Hosting', short: 'hosting', emoji: 'p_hosting', chEmoji: '🌐', category: 'tkOrder', notify: ['seller'], order: true, own: true, hidden: true },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '⚖️', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', label: 'Uzasadnienie odwołania', style: 'paragraph', placeholder: 'np. wpis dotyczy innej osoby, załączam potwierdzenie', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '💼', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true },
    ],
  },

  // ───────────── MIDDLEMAN (#utwórz-middlemana) ─────────────
  // prowizja middlemana = pct % od kwoty, ale nie mniej niż min PLN; kupujący dopłaca ją do swojej wpłaty (0 i 0 = bez prowizji)
  middleman: { pct: 5, min: 5, max: 10000, closeAfterMin: 10 }, // max = największa transakcja w PLN • closeAfterMin = po tylu min od „Transakcja zakończona” ticket znika

  // ───────────── HOSTING (#hosting) ─────────────
  // Pakiety i ceny bierze z cennika: usługi z ofert, które mają ikonkę „icon”. Liczbę dni czyta z nazwy albo opisu usługi („Hosting 1 Miesiąc”, „90 dni”).
  hosting: {
    icon: 'p_hosting',
    remindDays: [7, 3, 1], // tyle dni przed końcem leci przypomnienie na #hosting-wygasa i PV
    graceDays: 7, // tyle dni po końcu klient może jeszcze przedłużyć, potem hosting jest usuwany
    staff: ['admin'], // kogo oznacza zadanie na #hosting-zadania i kto (oprócz administracji) może je odhaczyć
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
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Nowości**, promocje i __zmiany__ w ofercie.' },
    { role: 'pingRestock', label: 'Wolne terminy', emoji: 'kalendarz', text: '**Nowe miejsca** w __kolejce projektów__.' },
    { role: 'pingPortfolio', label: 'Nowe realizacje', emoji: 'portfolio', text: '**Świeże projekty** w naszym __portfolio__.' },
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: '**Usługi i rabaty** do __wygrania__.' },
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
      { title: 'Zasady ogólne', lines: ['**Szanuj** innych i pisz __kulturalnie__.', '**Nie spamuj** i nie wrzucaj __reklam__.', '**Reklama** na PV = __ban__.', '**Podszywanie się** pod nasz zespół = __ban__.'] },
      { title: 'Kanały tekstowe', lines: ['**Zamawiasz** tylko na __tickecie__.', '**Obce linki** bot od razu __usuwa__.', '**Nie oznaczaj** __wszystkich__ osób.'] },
      { title: 'Tickety', lines: ['**Otwarte** możesz mieć najwyżej `{maxOpen}`.', '**Każdy temat** to __osobny ticket__.', '**Ticket** zamyka tylko __nasz zespół__.'] },
      { title: 'Konkursy i reakcje', lines: ['**Udział** bierzesz z __jednego konta__.', '**Fałszywe** zaproszenia się __nie liczą__.', '**Reakcja** „nie legit” bez __dowodu__ = przerwa na `{breakDays}`.'] },
    ] },
    { id: 'zamowienia', title: 'Regulamin zamówień', text: 'Płatność, realizacja i poprawki', icon: 'koszyk', pages: [
      { title: 'Zamówienie', lines: ['**Zamówienie** składasz przez __ticket__.', '**Cenę i zakres** ustalamy __przed startem__.', '**Zmiana** zakresu może zmienić __cenę__.', '**Ustalenia** zostają zapisane na __tickecie__.'] },
      { title: 'Płatność', lines: ['**Dane do wpłaty** dostaniesz tylko na __tickecie__.', '**Pracę** zaczynamy __po wpłacie__.', '**Wpłacasz** dokładnie __ustaloną kwotę__.', '**Cofnięta** wpłata = __blacklista__.'] },
      { title: 'Realizacja', lines: ['**Termin** zależy od __wielkości projektu__.', '**Materiały** wyślij __przed startem__.', '**Na odbiór** projektu masz `{confirmH}`.', '**Nie robimy** projektów __niezgodnych z prawem__.'] },
      { title: 'Poprawki i prawa', lines: ['**Uwagi** zgłaszasz przez __ticket__.', '**Nasze błędy** poprawiamy __za darmo__.', '**Nowe funkcje** wyceniamy __osobno__.', '**Odsprzedaż** kodu tylko za naszą __zgodą__.'] },
    ] },
  ],

  // ───────────── FAQ ─────────────
  // Pytania na start. Na Discordzie dodajesz, zmieniasz i usuwasz je w Panel ownera → FAQ (od pierwszej zmiany bot bierze je z bazy, a nie stąd).
  // a = odpowiedź, każda linia osobno • channel = przycisk do kanału pod odpowiedzią • icon = ikonka w menu
  // {confirmH} = czas na potwierdzenie odbioru, {dropH} i {dropMax} = losowanie rabatów, {regular} i {vip} = od ilu PLN przyznawana jest ranga
  faq: [
    { id: 'zamowienie', q: 'Jak złożyć zamówienie?', icon: 'koszyk', channel: 'products', a: '**Wybierz** usługę z __cennika__ i kliknij **Zamów**.\n**Szczegóły** ustalimy na __tickecie__.' },
    { id: 'wycena', q: 'Jak otrzymać indywidualną wycenę?', icon: 'kalkulator', channel: 'tickets', a: '**Otwórz** ticket __Wycena projektu__ i opisz swój **pomysł**.' },
    { id: 'koszt', q: 'Ile kosztuje projekt?', icon: 'pieniadze', channel: 'calculator', a: '**Ceny** masz w __cenniku__, a całość policzy **kalkulator**.' },
    { id: 'czas', q: 'Jak długo trwa realizacja?', icon: 'zegar', channel: 'queue', a: '**Czas** masz przy __każdej usłudze__.\n**Wolne miejsca** pokazuje __kolejka projektów__.' },
    { id: 'platnosc', q: 'Jakie są metody płatności?', icon: 'karta', channel: 'payments', a: '**Metody i prowizje** mają swój __kanał__.\n**Dane do wpłaty** dostaniesz tylko na __tickecie__.' },
    { id: 'odbior', q: 'Jak potwierdzić odbiór projektu?', icon: 'tak', a: '**Sprawdź** projekt i kliknij __Potwierdzam odbiór projektu__.\n**Masz** na to {confirmH}.' },
    { id: 'poprawki', q: 'Jak zgłosić poprawki?', icon: 'gwarancja', channel: 'tickets', a: '**Otwórz** ticket __Poprawki i reklamacje__ i dodaj **zrzut ekranu**.' },
    { id: 'hosting', q: 'Czy oferujecie hosting?', icon: 'p_hosting', channel: 'hosting', a: '**Tak!** Kupisz go i __przedłużysz__ na kanale hosting.' },
    { id: 'legit', q: 'Jak sprawdzić Waszą wiarygodność?', icon: 'legit', channel: 'trust', a: '**Zobacz** nasze __legit checki__ i **opinie** klientów.\n**Nigdy** nie bierzemy wpłat na __PV__.' },
    { id: 'rabat', q: 'Jak otrzymać rabat?', icon: 'procent', channel: 'drop', a: '**Rabat** wylosujesz raz na {dropH}, nawet __{dropMax}__.' },
    { id: 'ranga', q: 'Jak zdobyć wyższą rangę klienta?', icon: 'medal', channel: 'clientPanel', a: '**Rangi** dostajesz za __łączną kwotę__ zamówień.\n**Stały Klient** od {regular}, **Klient VIP** od {vip}.' },
    { id: 'zespol', q: 'Jak dołączyć do zespołu?', icon: 'kadra', channel: 'recruit', a: '**Wybierz** stanowisko na kanale __rekrutacja__ i wyślij **podanie**.' },
    { id: 'oszust', q: 'Jak zgłosić oszustwo?', icon: 'oszust', channel: 'tickets', a: '**Otwórz** ticket __Zgłoszenie oszustwa__ i opisz **sytuację**.' },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka z pytaniem (body) i 1 szare „Wybierz… / Kliknij…” (cta). **Pogrubienie** i __podkreślenie__ na zmianę, na najważniejszych słowach.
  texts: {
    errors: {
      generic: '**Coś poszło** __nie tak__! Spróbuj **za chwilę**.',
      noDb: '**Baza** nie odpowiada. Spróbuj __za minutę__.',
      noAdmin: 'To jest **tylko dla __administracji__**.',
      noOwner: 'To jest **tylko dla __właściciela__**.',
      noStaff: 'To jest **tylko dla __obsługi__**.',
      noMod: 'To jest **tylko dla __moderacji__**.',
      noSeller: 'To jest **tylko dla __developerów__**.',
      noTeam: 'To jest **tylko dla __naszego zespołu__**.',
      noClose: 'Ticket zamyka **tylko __nasz zespół__**.',
      blacklisted: 'Twoje konto jest na naszej **__blackliście__**.',
      self: 'Na **swoim koncie** tego __nie zrobisz__.',
      cooldown: '**Chwila!** Możesz spróbować ponownie {when}.',
      closed: '**Nowe zamówienia** są na chwilę __wstrzymane__.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
      old: 'To jest już **nieaktualne**. Skorzystaj z __nowego panelu__!',
    },
    oldChannels: {
      title: 'Stare kanały',
      button: 'Usuń stare kanały',
      body: '**Usunąć** stare kanały i __postawić nowe__? Wiadomości z nich **przepadną**!',
      all: 'Usuń i utwórz nowe',
      foreign: 'Usuń tylko spoza bota',
      working: '**Pracuję nad tym!** To potrwa __kilka minut__, a potem dostaniesz wiadomość na **PV**.',
      done: '**Gotowe!** Stare kanały __zniknęły__, a **nowe** już stoją.',
      doneOnly: '**Gotowe!** Kanały spoza bota __zniknęły__.',
      none: '**Nie ma** tu żadnych __starych kanałów__.',
      busy: '**Chwila!** Właśnie układam __kanały__.',
    },
    verify: {
      title: 'Weryfikacja',
      body: '**Bot**, __strona__, a może **nowa grafika**? Cała oferta czeka już __w środku__, została Ci tylko **weryfikacja**!',
      cta: '**Kliknij** przycisk **__poniżej__** i dołącz do nas!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      body: '**Planujesz** u nas __zamówienie__? Poznaj wcześniej nasze **zasady** - to tylko __minuta__ czytania!',
      cta: '**Wybierz** regulamin z listy **__poniżej__**!',
      placeholder: 'Wybierz Regulamin Z Listy!',
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #powitalnia i #zaproszenia
      check: 'Sprawdź __nasz__ regulamin',
      open: 'Otwórz',
      note: 'Zanim złożysz __zamówienie__ - przeczytaj __nasz__ **regulamin**.',
    },
    welcome: {
      title: 'Witamy',
      body: '**Cześć {user}**! Miło Cię widzieć na __naszym serwerze__!',
      body2: '**Szukasz** bota albo strony? Zajrzyj na {channel}!',
      body3: '**Masz** już __pomysł__? Opisz go na {tickets}!',
      remind: '**Tworzymy** boty, __strony__, **grafikę** i serwery Discord.',
      count: 'Witamy w LeafCode! Osoba nr {n}', // wyłączony przycisk pod powitaniem
    },
    invites: {
      title: 'Zaproszenie',
      known: '{user} **dołącza do nas** z __zaproszenia__ od **{inviter}**, a na koncie jest tam już {n}!',
      unknown: '{user} **dołącza do nas**, ale __nie wiadomo__, z czyjego **zaproszenia**.',
      fake: '{user} **dołącza do nas** od **{inviter}**, ale to __nowe konto__, więc **zaproszenie** się **__nie liczy__**.',
      hope: '**Zapraszasz** znajomych? Swój wynik sprawdzisz na {channel}!',
    },
    inviteTop: {
      title: 'Ranking zaproszeń',
      body: '**Kto** zaprasza do nas __najwięcej osób__? Może to właśnie **Ty** jesteś teraz na __szczycie__?',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź swoje __miejsce__!',
      button: 'Kliknij, aby sprawdzić zaproszenia!',
      empty: '**Nie ma** tu jeszcze __żadnych zaproszeń__.',
    },
    products: {
      title: 'Cennik usług',
      offer: 'Oferta {name}', // nagłówek po wybraniu kategorii
      body: '**Potrzebujesz** __bota__ na swój serwer? A może **strony** albo nowej __grafiki__? U nas **__zamówisz wszystko__**!',
      cta: '**Wybierz** kategorię, która Cię **__interesuje__**!',
      placeholder: 'Wybierz Kategorię Usług!',
      placeholderOffer: 'Wybierz Ofertę Dla Siebie!', // menu po wybraniu kategorii
      placeholderService: 'Wybierz Usługę Dla Siebie!', // menu z usługami
      ctaOffer: '**Wybierz** ofertę z listy **__poniżej__**!',
      ctaService: '**Wybierz** usługę z listy **__poniżej__**!',
      ctaBuy: '**Kliknij** przycisk **__poniżej__** i złóż __zamówienie__!',
      ctaQuote: '**Kliknij** przycisk **__poniżej__** i opisz __swój projekt__!',
      ctaNotify: '**Kliknij** przycisk **__poniżej__**, a damy znać o __wolnym terminie__!',
      under: { // dopisek pod panelem
        search: '**Nie widzisz** czegoś w ofercie? Wpisz to na {channel}!',
        restock: '**Nowe terminy** pojawiają się na {channel}!',
      },
      // widoki po kliknięciu (prywatne)
      buy: 'Zamów',
      quote: 'Poproś o wycenę',
      custom: 'Wycena indywidualna', // zamiast ceny, gdy usługa ma cenę 0
      sold: 'Brak terminów',
      notify: 'Powiadom Mnie', // przycisk przy zajętej usłudze
      best: 'Najczęściej wybierane',
      bestBody: '**Te usługi** nasi klienci wybierają __najczęściej__!',
      back: 'Wróć',
      otherCategory: 'Inna kategoria', // ostatnia opcja w menu
      otherOffer: 'Inne oferty',
      gone: '**Tej usługi** już __nie ma__ w ofercie.',
      none: '**Ta oferta** jest jeszcze __w przygotowaniu__. Zajrzyj **niebawem**!',
      soldLong: '**Wszystkie terminy** są teraz __zajęte__. Gdy zwolni się miejsce, napiszemy na {channel}.',
    },
    search: {
      title: 'Wyszukaj usługę',
      body: '**Nie chcesz** przeglądać __całej oferty__? **Wpisz** nazwę, a my od razu **__znajdziemy__** Twoją usługę!',
      cta: '**Kliknij** przycisk **__poniżej__** i podaj, czego __szukasz__!',
      button: 'Kliknij, aby wyszukać usługę!',
      results: 'Wyniki wyszukiwania',
      again: 'Wyszukaj ponownie',
      none: '**Nie mamy** w cenniku nic takiego jak {q}. **Zapytaj** o __wycenę__ - możliwe, że to dla Ciebie **zrobimy**!',
    },
    // zamówienie z cennika i wycena (modules/zamowienie.js)
    order: {
      title: 'Zamówienie',
      service: 'Co chcesz zamówić?', // menu z usługami w okienku
      servicePh: 'Wybierz usługę',
      quoteTitle: 'Wycena projektu',
      fix: 'Popraw dane', // przycisk pod komunikatem o błędzie – wpisane odpowiedzi zostają
      method: 'Metoda płatności',
      code: 'Kod rabatowy (opcjonalnie)',
      minMethod: '**Metoda** {method} działa od {min}.',
      noMethod: '**Ta metoda** płatności jest teraz __niedostępna__.',
      taken: '**Ostatni termin** na tę usługę został właśnie __zajęty__.',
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
      accept: '**Pasuje** Ci ta cena? Wybierz __metodę płatności__, a my **zaczynamy**!',
      accepted: 'Wycena zaakceptowana',
    },
    portfolio: {
      title: 'Portfolio',
      body: '**Chcesz zobaczyć**, co już dla innych __zrobiliśmy__? Sprawdź nasze **boty**, __strony__ i **grafiki**!',
      cta: '**Wybierz** rodzaj projektu z listy **__poniżej__**!',
      placeholder: 'Wybierz Rodzaj Projektu!',
      card: 'Nowa realizacja',
      by: 'Wykonanie',
      kind: 'Rodzaj',
      open: 'Zobacz projekt', // przycisk z linkiem
      similar: 'Zamów podobny projekt',
      none: '**Nie ma** tu jeszcze żadnych __realizacji__. Zajrzyj **niebawem**!',
      list: 'Najnowsze realizacje',
      sent: '**Realizacja** jest już na {channel}!',
      badLink: '**Link** musi zaczynać się od `https://`.',
      badImage: '**Zdjęcia** dodaj jako PNG, JPG, WEBP albo GIF, do {mb} MB każde.',
      noTitle: '**Wpisz** __nazwę__ projektu.',
    },
    queue: {
      title: 'Kolejka projektów',
      body: '**Ciekawi Cię**, ile __projektów__ mamy teraz na warsztacie? A może **sprawdzisz**, kiedy przyjdzie czas na __Twój__?',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź swój __projekt__!',
      button: 'Kliknij, aby sprawdzić swój projekt!',
      active: 'Projekty w realizacji',
      free: 'Wolne miejsca',
      avg: 'Średni czas realizacji',
      state: 'Dostępność',
      states: { ok: 'Wolne terminy', low: 'Ograniczona', full: 'Brak terminów', closed: 'Zamówienia wstrzymane' },
      mine: 'Twoje projekty',
      none: '**Nie masz** teraz żadnych __projektów w realizacji__.',
      place: 'Miejsce w kolejce',
      // Panel ownera → Kolejka projektów
      max: 'Liczba projektów jednocześnie',
      maxHelp: '0 = bez limitu',
      bad: '**Liczbę projektów** wpisz od `0` do `500`.',
      saved: '**Gotowe!** Limit projektów: {n}.',
      full: '**Wszystkie miejsca** w kolejce są zajęte. Zaczniemy w __pierwszym wolnym terminie__!',
    },
    payments: {
      title: 'Metody płatności',
      body: '**BLIK**, __PayPal__, a może **krypto**? Płacisz tak, jak Ci **__wygodnie__**, a prowizja dolicza się __sama__!',
      cta: '**Dane** do wpłaty dostaniesz **tylko** na __tickecie__!',
      fees: 'Prowizje', // nagłówek listy metod
      min: '(min. {min})',
      calc: 'Policz Kwotę', // przycisk kalkulatora
      // karta z danymi developera w tickecie
      data: 'Dane do płatności',
      seller: 'Dane **developera**: {seller}',
      copy: 'Kopiuj',
      ping: 'Zgłoś wpłatę',
    },
    tickets: {
      title: 'Stwórz ticket',
      body: '**Masz pomysł** na __bota__ albo **stronę**? A może **potrzebujesz** __pomocy__ z gotowym projektem?',
      cta: '**Wybierz** kategorię **__poniżej__**, a my **zajmiemy się __resztą__**!',
      placeholder: 'Wybierz Kategorię Ticketa!',
    },
    lc: {
      title: 'Legit check',
      yes: 'Odbiór projektu został potwierdzony.',
      no: 'Odbiór projektu nie został potwierdzony.',
      // „Potwierdź odbiór” w tickecie po „Zrealizowano”
      confirmTitle: 'Potwierdź odbiór',
      done: '{user}, Twój projekt jest już **__gotowy__**!',
      time: '**Sprawdź** go i kliknij przycisk **__poniżej__** do {time}.',
      after: 'Bez tego **legit check** pojawi się jako __niepotwierdzony__.',
      wrong: 'Coś **nie działa**? __Napisz tutaj__, zanim potwierdzisz!',
      button: 'Potwierdzam odbiór projektu',
      clicked: 'Odbiór potwierdzony',
      onlyClient: 'Odbiór potwierdza **tylko __klient__**.',
      // po kliknięciu
      thanksTitle: 'Odbiór potwierdzony',
      thanks: 'Dziękujemy {user}! Odbiór **__potwierdzony__**.',
      link: 'Twój **legit check** czeka tutaj: {channel}',
      review: '**Zadowala** Cię efekt? Zostaw __opinię__ na {channel}!',
      closing: 'Ticket **zamknie się** {when}.',
      // przypomnienie i PV
      remind: '{user}, wszystko **działa**? Na __potwierdzenie__ masz jeszcze czas - do końca {when}!',
      dm: '**Projekt** czeka na __odbiór__! Sprawdź go i **potwierdź** na tickecie do {time}!',
      expired: '**Legit check** pojawił się jako __niepotwierdzony__.',
    },
    // „Projekt zakończony” (leci na ticket zaraz po „Zrealizowano”) i zamykanie przez developera
    settled: {
      title: 'Projekt zakończony',
      body: '{user}, projekt **__zakończony__**. Dziękujemy za **współpracę** i do zobaczenia przy __następnym pomyśle__!',
      info: 'Twoje Zamówienie',
      know: 'Warto Wiedzieć',
      points: [
        { icon: 'zwrot', text: '**Cofnięta** wpłata = __blacklista__.' },
        { icon: 'klodka', text: '**Token i hasła** z projektu są __tylko Twoje__. Nie wysyłaj ich **nikomu**.' },
        { icon: 'support', text: '**Coś przestanie** działać? Zgłoś to na {channel}.' },
      ],
      reward: '**Za opinię** dostaniesz __rabat__ {pct} na następne zamówienie!', // tylko przy włączonym rabacie za opinię
      cta: '**Oceń** projekt albo zgłoś __uwagi__ - przyciski masz **__poniżej__**!',
      // przyciski klienta
      review: 'Wystaw opinię',
      again: 'Zamów ponownie',
      problem: 'Zgłoś uwagi',
      // „Zgłoś uwagi” → okienko → karta z pingiem do developera
      problemTitle: 'Uwagi do projektu',
      problemCard: '{seller}, {user} zgłasza **__uwagi__** do projektu. Sprawdź, co trzeba **poprawić**!',
      problemSent: '**Zgłoszenie** ma już {seller}. Ticket __zostaje otwarty__, dopóki tego **nie naprawimy**!',
      problemTime: 'Na **potwierdzenie odbioru** masz teraz czas do {time}.',
      problemWait: '**Zgłoszenie** już wysłane. Następne możesz wysłać {when}, a na razie __napisz tutaj__!',
      problemOnly: 'Uwagi zgłasza **tylko __klient__**.',
      problemClosing: 'Ten ticket już się __zamyka__. Zgłoś to **na nowym**: {channel}',
      problemDm: '**Klient** zgłasza __uwagi__ do projektu. Zajrzyj na **ticket**!',
      close: '{user}, możesz już **zamknąć** ten __ticket__!', // do developera, gdy legit check jest już opublikowany
      dmCta: '**Zamknij** ticket i wpisz __swój zarobek__!', // dopisek pod „Nowy legit check” na PV
      dm: '**Legit check** już jest. Zamknij ticket i wpisz __swój zarobek__!', // przypomnienie na PV developera
      first: '**Najpierw** oznacz zamówienie jako __zrealizowane__!',
      bad: '**Zarobek** wpisz jako liczbę, np. __12.50__.',
      tooMuch: '**Zarobek** nie może być większy niż kwota od klienta, czyli {amount}.',
      saved: '**Zarobek zapisany:** {amount}. Ticket zamknie się __sam__ po **potwierdzeniu odbioru** albo gdy minie czas.',
      waiting: '**Zarobek zapisany:** {amount}. Klient czeka na __odpowiedź__ - odpisz i zamknij ticket **jeszcze raz**.',
    },
    reviews: {
      title: 'Opinie klientów',
      body: '**Projekt** działa tak, jak miał __działać__? **Napisz** innym, czy **__warto__** z nami pracować!',
      cta: '**Kliknij** przycisk **__poniżej__** i oceń naszą __pracę__!',
      button: 'Kliknij, aby wystawić opinię!',
      none: '**Opinię** wystawisz po swoim __pierwszym zamówieniu__!',
      pick: '**Wybierz** osobę, która robiła Twój __projekt__!',
      placeholder: 'Wybierz Developera Z Listy!',
      thanks: '**Dziękujemy** za __opinię__!',
      rewardInfo: '**Za opinię** po zamówieniu dostaniesz __rabat__ {pct}!', // na panelu, gdy nagroda jest włączona
      reward: '**Dziękujemy** za __opinię__! Twój **rabat** na następne zamówienie: __-{pct}%__',
      rewardTitle: 'Rabat za opinię',
      rewardOff: '**Wyłączone.** Za opinię __nie ma__ już rabatu.',
      rewardOn: '**Gotowe!** Za opinię po zamówieniu jest teraz __rabat__ {pct}, ważny {days}.',
      rewardBad: '**Rabat** wpisz jako liczbę od {min} do {max}, a __dni__ od {dmin} do {dmax}.',
    },
    kadra: {
      title: 'Nasz zespół',
      body: '**Chcesz wiedzieć**, kto __zrobi__ Twój projekt? Sprawdź **specjalizacje**, __legit checki__ i **opinie** każdej osoby!',
      cta: '**Kliknij** przycisk **__poniżej__** i wybierz osobę z __listy__!',
      button: 'Kliknij, aby poznać nasz zespół!',
      pick: '**Wybierz** osobę z listy **__poniżej__**!',
      placeholder: 'Wybierz Osobę Z Listy!',
      gone: 'Ta osoba **już** z nami __nie pracuje__.',
      fresh: '**Nowa** osoba w zespole, __pierwszy projekt__ jeszcze **przed nami**!',
      reviews: 'Opinie klientów',
      card: 'Profil developera',
      back: 'Cały zespół',
    },
    recruit: {
      title: 'Rekrutacja',
      body: '**Programujesz**, robisz __grafiki__ albo **lubisz** __pomagać__ innym? Szukamy właśnie **__Ciebie__**!',
      cta: '**Wybierz** stanowisko z listy **__poniżej__**!',
      placeholder: 'Wybierz Stanowisko Dla Siebie!',
      open: 'Szukamy',
      closed: 'Mamy Komplet',
      noneLabel: 'Na razie nikogo nie szukamy.', // zamiast menu, gdy wszystkie stanowiska są zamknięte
      // odpowiedzi dla osoby, która składa podanie
      off: '**Na to stanowisko** już nikogo __nie szukamy__.',
      has: '**Masz już** podanie {channel} - __tam__ czekamy na Ciebie!',
      rank: '**Masz już** u nas rangę {rank}.',
      wait: '**Następne** podanie możesz wysłać {when}.',
      young: '**Twoje konto** Discord jest za nowe - potrzebujesz {days}.',
      minAge: '**Na to stanowisko** przyjmujemy od {age}.',
      minLc: '**Na to stanowisko** potrzebujesz min. {lc}.',
      badAge: '**Wiek** wpisz jako liczbę, np. __17__.',
      badLc: '**Liczbę legit checków** wpisz jako liczbę, np. __80__.',
      badFile: '**Prace** dodaj jako __zdjęcia__.',
      // decyzja
      accepted: '**Gratulacje!** Witamy w __naszym zespole__ jako **{name}**!',
      sellerCta: '**Dodaj** dane do płatności i __specjalizacje__ na {channel}!',
      rejected: '**Dziękujemy** za podanie, ale tym razem __się nie udało__.',
    },
    restock: {
      title: 'Wolne terminy',
      body: '**Zwolniło się** miejsce na __ten projekt__! Zamów, zanim ktoś Cię **__wyprzedzi__**!',
      button: 'Złóż Zamówienie',
      pings: 'Otrzymuj Powiadomienia',
    },
    // Panel ownera → Auto ping
    autoPing: {
      title: 'Auto ping',
      body: '**Po** „Zrealizowano” klient dostaje __ping__ na tych kanałach, a po {time} **znika**.',
      cta: '**Zaznacz** kanały na liście **__poniżej__**!',
      placeholder: 'Wybierz Kanały Do Pingu!',
      sent: '**Gotowe!** Ping był na {n}.',
      none: '**Nie udało się** wysłać pingu. Sprawdź, czy bot __widzi__ te kanały.',
    },
    promo: {
      title: 'Promocja',
      body: '**Planujesz** nowy projekt? Właśnie teraz zrobisz go **__taniej__**!',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź __nowe ceny__!',
      prices: 'Nowe Ceny',
      show: 'Zobacz ofertę',
      all: 'Cała oferta',
      ended: 'Promocja zakończona',
      endedBody: '**Ta promocja** już się __skończyła__. Następna pojawi się na **tym kanale**!',
      // Panel ownera → Promocje
      empty: '**Nie ma** teraz żadnej __promocji__.',
      double: '**Na to** trwa już __promocja__. Najpierw ją **zakończ**.',
      code: '**Przy promocji** kod rabatowy __nie działa__. Usuń go i **spróbuj jeszcze raz**.', // tylko gdy promo.withCodes = false
    },
    // „Powiadom o terminie” przy zajętej usłudze
    notify: {
      title: 'Powiadom Mnie',
      on: '**Gotowe!** Gdy zwolni się termin na {name}, napiszemy do Ciebie na **PV**.',
      off: '**Gotowe!** O {name} już __nie napiszemy__.',
      already: '**Dobra wiadomość!** {name} ma już __wolny termin__.',
      max: '**Czekasz** już na {n} usług. Wypisz się z którejś, żeby __dodać__ następną.',
      dmTitle: 'Wolny termin',
      dm: '{name} ma znowu __wolny termin__. Zamów, zanim ktoś Cię **wyprzedzi**!',
      dmCta: '**Kliknij** przycisk **__poniżej__** i złóż __zamówienie__!',
      dmButton: 'Zobacz usługę',
    },
    calculator: {
      title: 'Kalkulator kosztów',
      body: '**Bot**, __hosting__ i jeszcze **grafika**? Zaznacz, czego potrzebujesz, a my **policzymy** __całość__!',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź __koszt__ projektu!',
      button: 'Kliknij, aby policzyć koszt!',
      pick: '**Zaznacz** usługi na listach **__poniżej__**!',
      placeholder: '{name}',
      sum: 'Koszt projektu',
      custom: 'Do wyceny',
      order: 'Zamów Te Usługi',
      // „Oblicz kwotę z prowizją” na #metody-płatności
      feeTitle: 'Kwota z prowizją',
      bad: '**Kwotę** wpisz jako liczbę do {max}, np. __50__.',
      again: 'Policz Jeszcze Raz',
    },
    raport: { title: 'Raport dnia' },
    client: {
      title: 'Panel klienta',
      body: '**Ciekawi Cię**, ile już u nas __wydajesz__? A może **chcesz zobaczyć** topkę naszych __najlepszych__ **klientów**?',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __sprawdzić__!',
      placeholder: 'Wybierz, Co Chcesz Sprawdzić!',
      pickOrder: 'Wybierz Zamówienie, Żeby Zobaczyć Więcej!',
      back: 'Wszystkie zamówienia',
      again: 'Zamów ponownie',
      lc: 'Zobacz legit check',
    },
    drop: {
      title: 'Wylosuj rabat',
      body: '**Sprzyja** Ci dziś __szczęście__? Raz na **`{h}h`** losujesz **rabat** na __dowolną__ **usługę**!',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź, co __wylosujesz__!',
      button: 'Kliknij, aby wylosować rabat!',
      count: 'Losuje z nami już {n}!',
    },
    middleman: {
      title: 'Utwórz middlemana',
      body: '**Kupujesz** coś od osoby, której __nie znasz__? A może **sprzedajesz** swój __projekt__? Nasz **middleman** **__dopilnuje__** całej transakcji!',
      cta: '**Kliknij** przycisk **__poniżej__** i wskaż __drugą osobę__!',
      button: 'Kliknij, aby utworzyć middlemana!',
      terms: 'Warunki transakcji',
      ask: '**Czy wszystkie** dane transakcji __się zgadzają__?',
      askCta: '**Druga strona** potwierdza warunki przyciskiem **__poniżej__**!',
      confirm: 'Potwierdzam warunki',
      confirmed: 'Warunki potwierdzone',
      agreed: '{user} **potwierdza** warunki __transakcji__!',
      agreedCta: '**Środki** wpłacaj wyłącznie __middlemanowi__ na tym tickecie!',
      onlyOther: '**Warunki** potwierdza tylko __druga strona__.',
      notYet: '**Druga strona** nie potwierdziła jeszcze __warunków__.',
      done: 'Transakcja zakończona',
      start: '**Tickety** z kategorii __Middleman__ są teraz **dla Ciebie**!', // na PV nowego middlemana
    },
    hosting: {
      title: 'Hosting',
      prices: 'Cennik Pakietów:',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Cię Interesuje!',
      none: '**Pakiety** hostingu pojawią się __niebawem__!',
      buy: 'Zakup Hosting',
      extend: 'Przedłuż Hosting',
      mine: 'Twój hosting',
      empty: '**Nie masz** jeszcze __hostingu__.',
      gone: '**Tego hostingu** już __nie ma__.',
      notYours: 'Przedłuża go **tylko __właściciel__**.',
      details: 'Szczegóły Serwera:',
      suspended: 'Zawieszony',
      form: {
        plan: 'Pakiet',
        host: 'Hosting do przedłużenia',
        which: 'Który hosting?',
        new: 'Nowy hosting',
        name: 'Nazwa bota lub strony',
        newName: 'Nazwa (tylko przy nowym hostingu)',
        noName: '**Wpisz** __nazwę__ bota lub strony.',
      },
      ltc: {
        title: 'Płatność LTC',
        body: '**Bez ticketa** - wpłata sprawdza się __sama__!',
        button: 'Opłać',
        form: 'Opłać LTC', // tytuł okienka
        other: 'Inny Pakiet',
        none: '**Najpierw** kliknij __Opłać__ i wybierz pakiet.',
        paid: 'Hosting opłacony LTC',
      },
      // PV do klienta
      bought: { title: 'Hosting opłacony', body: '**Gotowe!** Damy znać, gdy serwer __ruszy__.' },
      started: { title: 'Hosting działa', body: '**Twój serwer** już __działa__!' },
      extended: { title: 'Hosting przedłużony', body: '**Gotowe!** Hosting jest __przedłużony__.' },
      // karty na #hosting-wygasa, #hosting-wygasł i #hosting-usunięto
      soon: { title: 'Hosting wygasa', body: '**Hosting** niedługo się __skończy__!', cta: '**Przedłuż** go przyciskiem **__poniżej__**!' },
      ended: { title: 'Hosting wygasł', body: '**Hosting** został __zawieszony__!', cta: '**Bez opłacenia** serwer i dane __znikną__ {when}!' },
      removed: { title: 'Hosting usunięty', body: '**Serwer** i dane bota zostały __usunięte__.' },
      // dla zespołu
      tasks: { uruchom: 'Uruchom hosting', zawies: 'Zawieś hosting', wznow: 'Wznów hosting', usun: 'Usuń hosting' },
      done: 'Zrobione',
      server: 'Dane serwera',
      saved: '**Gotowe!** Dane są __zapisane__.',
      manage: 'Hostingi klientów',
      add: 'Dodaj hosting',
      changed: 'Zmiana terminu hostingu',
      badDays: '**Dni** wpisz jako liczbę, np. __30__.',
      sure: '**Na pewno** usunąć ten __hosting__?',
    },
    partners: {
      title: 'Partnerstwa',
      body: '**Masz** swój serwer i chcesz, żeby __urósł__? **Zróbmy** to **__razem__**!',
      cta: '**Kliknij** przycisk **__poniżej__** i opowiedz o __swoim serwerze__!',
      button: 'Kliknij, aby zgłosić partnerstwo!',
    },
    backup: {
      title: 'Serwer zapasowy',
      body: '**A co**, jeśli ten serwer kiedyś __zniknie__? **Spokojnie**, mamy już gotowy **__drugi__**!',
      cta: '**Kliknij** przycisk **__poniżej__** i dołącz __już teraz__!',
      button: 'Dołącz Na Serwer Zapasowy',
      soon: 'Link pojawi się niebawem!', // wyłączony przycisk, dopóki nie ma linku
      members: 'Jest tam już {n}!', // wyłączony licznik obok przycisku
      // Panel ownera → Serwer zapasowy
      label: 'Zaproszenie na serwer zapasowy',
      badLink: '**Wklej** zaproszenie, które działa, np. __https://discord.gg/abc123__.',
      same: '**To zaproszenie** prowadzi na __ten serwer__. Wklej link do **drugiego**.',
      saved: '**Gotowe!** Link jest już na {channel}.',
      expires: '**Uwaga**, to zaproszenie __wygaśnie__ {when}. Lepiej wklej takie **bez terminu**.',
      removed: '**Gotowe!** Linku już __nie ma__ na panelu.',
      dead: '**Link** na serwer zapasowy __nie działa__. Wklej nowy w **Panelu Ownera**.', // log, gdy zaproszenie wygaśnie
    },
    faq: {
      title: 'FAQ',
      body: '**Masz** pytanie o __zamówienie__ albo **płatność**? Na te najczęstsze mamy już __gotowe odpowiedzi__!',
      cta: '**Wybierz** pytanie z listy **__poniżej__**!',
      placeholder: 'Wybierz Pytanie Z Listy!',
      other: 'Mam Inne Pytanie', // otwiera ticket „Pomoc”
      open: 'Zobacz Kanał',
      gone: '**Tego pytania** już __nie ma__.',
      empty: '**Nie ma** jeszcze żadnych __pytań__.',
      full: '**Więcej** niż `25` pytań __się nie zmieści__.',
    },
    proposals: {
      title: 'Propozycje',
      body: '**Brakuje** Ci u nas jakiejś __usługi__? **Napisz**, co dodać, a reszta serwera na to **__zagłosuje__**!',
      cta: '**Kliknij** przycisk **__poniżej__** i opisz swój __pomysł__!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    pings: {
      title: 'Powiadomienia',
      body: '**Nie chcesz** przegapić __promocji__ ani **wolnego terminu**? Wybierz swoje __powiadomienia__ **poniżej**!',
      placeholder: 'Wybierz Swoje Powiadomienia!',
    },
    trust: {
      title: 'Czy legit',
      body: '**Pierwszy raz** u nas i __nie wiesz__, czy można nam **zaufać**? Sprawdź, co mówią __inni klienci__!',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź __dowody__!',
      lc: 'Legit checki',
      reviews: 'Opinie klientów',
      votes: 'Reakcje',
    },
    legit: {
      title: 'Zaznacz reakcję',
      yes: '**Uważasz**, że **jesteśmy __LEGIT__**? Zostaw reakcję {yes} __pod__ **tą wiadomością**!',
      no: '**Twierdzisz**, że __nie__ **jesteśmy __LEGIT__**? Zareaguj {no} __pod__ **tą wiadomością**!',
      rule: '**Reakcja** {no} __bez dowodu__ przez `{min} min` = **przerwa na {days}**!',
      ruleSoft: '**Reakcja** {no} __bez dowodu__ po `{min} min` **sama zniknie**!', // gdy breakDays = 0
      // wiadomość dla osoby, która zaznaczyła ✖
      ask: '**Co** poszło __nie tak__? **Dodaj** dowód, a administracja to **sprawdzi**!',
      askCta: '**Czas** mija {when} - bez dowodu dostaniesz __przerwę__!',
      askCtaSoft: '**Czas** mija {when} - potem reakcja __zniknie__!',
      button: 'Dodaj dowód',
    },
    stats: { title: 'Statystyki', thanks: '**Dziękujemy** za __zaufanie__!' },
    dailyStats: { title: 'Dzienne statystyki', thanks: '**Dziękujemy**, że __jesteście__ **z nami**!' },
    // title = nagłówek karty osoby, panel = wiadomość na dole kanału
    blacklist: {
      title: 'Blacklista',
      panel: {
        title: 'Blacklista',
        body: '**Ktoś** składa Ci __podejrzaną ofertę__? Sprawdź, czy nie ma tej osoby na **naszej liście**!',
        cta: '**Kliknij** przycisk **__poniżej__** i sprawdź tę __osobę__!',
      },
    },
    scam: {
      title: 'Oszust',
      panel: {
        title: 'Oszuści',
        body: '**Ktoś** wziął __pieniądze__ i **zniknął**? Zgłoś to, zanim oszuka __następną__ **osobę**!',
        cta: '**Kliknij** przycisk **__poniżej__** i sprawdź albo __zgłoś__ osobę!',
      },
    },
    check: {
      title: 'Sprawdź osobę',
      button: 'Sprawdź osobę',
      report: 'Zgłoś Oszusta',
      clean: '{user} **nie ma** na żadnej __liście__.',
      empty: '**Wybierz** osobę albo wpisz jej __ID__.',
      badId: '**ID** to same cyfry, np. `123456789012345678`.',
    },
    rynek: {
      title: 'Czat To Nie Rynek',
      body: '**Zamówienia i oferty __tylko na tickecie__ - nie na czacie**',
      points: [
        '**Oferty kupna i sprzedaży** na czacie od razu __znikają__.',
        '**Reklama** i podbieranie klientów kończy się __przerwą__ albo **banem**.',
        '__Chcesz__ **coś zamówić**? Zapraszamy na {channel}!',
      ],
    },
    automod: {
      link: '{user}, **linków** tu __nie wysyłamy__!',
      reklama: '{user}, **reklamy** innych serwerów są tu __zabronione__!',
      everyone: '{user}, **nie oznaczamy** tu __wszystkich__!',
      handel: '{user}, **czat** to __nie rynek__! Zamówienia składasz na **tickecie**.',
      spam: '{user}, **wolniej**! Spam jest tu __zabroniony__.',
      plik: '{user}, **takich plików** tu __nie wysyłamy__!',
      names: { link: 'Anty link', reklama: 'Anty reklama', everyone: 'Oznaczenie wszystkich', handel: 'Handel na czacie', spam: 'Spam', plik: 'Niebezpieczny plik' }, // tytuły na #logi-kar
    },
    raid: {
      on: 'Tryb RAID włączony',
      off: 'Tryb RAID wyłączony',
      offButton: 'Wyłącz tryb RAID',
      offDone: '**Tryb RAID** jest __wyłączony__, serwer działa **normalnie**.',
      offAlready: '**Tryb RAID** jest już __wyłączony__.',
      verify: '**Weryfikacja** jest na chwilę __wstrzymana__. Wróć {when}.',
    },
    ochrona: {
      title: 'Ochrona serwera',
      placeholder: 'Wybierz, Co Zmienić!',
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
      onlyTrusted: 'To zrobi tylko **założyciel** serwera i __Zaufani__.',
      // Zaufani
      trusted: 'Zaufani',
      trustedBody: '**Zaufanych** bot __nigdy nie zatrzyma__. Dodaj tylko **sprawdzone** osoby.',
      trustedEdit: 'Zmień listę',
      onlyFounder: '**Zaufanych** ustawia tylko __założyciel__ serwera.',
      // Kopia serwera
      copy: 'Kopia serwera',
      copyBody: '**Kopia** kanałów, rang i uprawnień robi się __sama__.',
      copyPick: 'Wybierz Kopię Do Przywrócenia!',
      copyNow: 'Zrób Kopię',
      copyNone: '**Nic nie brakuje** - serwer jest taki, jak w tej __kopii__.',
      copyAsk: '**Przywrócić** to, czego brakuje? Wiadomości z tych kanałów __nie wrócą__.',
      copyGo: 'Przywróć',
      copyWork: '**Przywracam!** Wynik pojawi się na {channel}.',
      copyDone: 'Przywrócone',
      copyGone: '**Tej kopii** już __nie ma__.',
      // Sprawdź serwer
      check: 'Sprawdź serwer',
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
      jailHigher: 'Ta osoba ma rangę **równą lub __wyższą__** od Twojej.',
      jailFail: '**Nie wyszło** - przeciągnij rolę bota na __samą górę__ listy ról.',
      jailVerify: '**Twoje konto** jest __zablokowane__. Napisz do naszej administracji.',
      // Zamknij serwer
      lock: 'Zamknij serwer',
      unlock: 'Otwórz serwer',
      lockChat: '**Czat** jest na chwilę __zamknięty__. Zaraz wracamy!',
      lockVerify: '**Weryfikacja** jest na chwilę __wstrzymana__. Zajrzyj później!',
      // Anty bot
      botAllow: 'Zezwól na bota',
      botAllowed: '**Gotowe!** Ten bot jest __dopuszczony__. Możesz dodać go **ponownie**.',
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
      hackedDm: '**Twoje konto** wysyła __podejrzane wiadomości__! Zmień hasło, włącz **2FA** i napisz do nas.',
      actions: {
        kanalUsun: 'Usunięte kanały', kanalNowy: 'Nowe kanały', kanalNazwa: 'Zmienione kanały', rolaUsun: 'Usunięte rangi', rolaNowa: 'Nowe rangi', rolaNazwa: 'Zmienione rangi',
        ban: 'Bany', kick: 'Wyrzucone osoby', przerwa: 'Przerwy', webhook: 'Webhooki', emotka: 'Usunięte emotki', prawa: 'Zmiany uprawnień',
      },
    },
    seller: {
      title: 'Panel developera',
      top: 'Ranking developerów',
      body: '**Ciekawi Cię**, ile już __zarabiasz__? A może **czas dodać** nowy projekt do __portfolio__?',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
      start: '**Dodaj** dane do płatności i __specjalizacje__ na {channel}!', // PV dla nowej osoby
    },
    settlements: {
      title: 'Rozliczenia',
      pay: 'Zapłać LTC',
      txid: 'Podaj TXID',
      empty: '**Nie ma** jeszcze żadnych __developerów__.',
    },
    settlePanel: {
      title: 'Panel rozliczeń',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
    owner: {
      title: 'Panel ownera',
      body: '**Zmieniasz** __cennik__, dodajesz **developera** albo ustawiasz __ochronę__? Wszystko masz **__tutaj__**!',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
  },
};
