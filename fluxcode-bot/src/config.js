// 🤖 FluxCode︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (cennik, tickety, LC, opinie, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🤖 chromowe emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🤖', strzalki: '»', powrot: '↩️', dalej: '▶️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '🤍', kciuk: '👍', kciuk_dol: '👎', kadra: '🧑‍💻', gwiazda: '⭐', partner: '🤝',
  koszyk: '🛒', metka: '🏷️', pudelko: '📦', pieniadze: '💵', portfel: '👛', procent: '💯', zwrot: '↩️', karta: '💳',
  blik: '📱', ltc: '🪙', krypto: '🪙', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', skrill: '👛', zen: '💳', revolut: '💳', bank: '🏦',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗', kod: '💻', blad: '🐞', restock: '⚡',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  megafon: '📢', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', prezent: '🎁', konfetti: '🎉', ogien: '🔥', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷',
  // ikonki cennika (Panel Ownera → Ceny I Produkty → do wyboru przy kategorii i ofercie)
  p_bot: '🤖', p_strona: '🌐', p_grafika: '🎨', p_serwer: '🗄️', p_dodatki: '🧩', p_pakiety: '📦', p_custom: '✨', p_panel: '🖥️', p_emotki: '🙂', p_setup: '🔧', p_przebudowa: '🏗️', p_hosting: '☁️', p_sklep: '🏪', p_wymiana: '💱', p_rakieta: '🚀', p_domena: '🔐',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'FluxCode',
  slogan: 'Boty I Strony Na Zamówienie',
  brandText: 'FluxCode', // marka w tekście i stopce („© 2026 FluxCode™”)
  brandMark: '™', // znak za nazwą w nagłówku i stopce ('' = bez)
  brandEmoji: '🤖', // emotka marki: nagłówki, nazwa serwera, rangi bez swojej emotki, status
  serverName: 'FluxCode', // nazwa serwera („🤖︲<FluxCodε/>”). Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  letters: 'czasem', // ozdobne litery ɑ ε ι w panelach: 'czasem' = po 1–2 w wyróżnionych słowach, nagłówkach, przyciskach i menu • 'zawsze' = każde a, e, i • false = zwykłe. Linki, kody i nicki zawsze zwykłe
  headerLetters: 'kapitaliki', // litery w nagłówku: 'kapitaliki' („ᴘɑɴᴇʟ ᴋʟιᴇɴᴛᴀ”) • 'zwykle'
  menuEmoji: '🤖', // emotka przy „Wybierz…” w menu
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi niżej
  color: 0xffffff, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  // ───────────── STYL SERWERA: jak projekt w edytorze kodu, ikonki srebrne pod chromowe logo „F_” ─────────────
  channelSep: '︲', // „🎫︲stwórz_tιckεt”
  ticketSep: '︲', // kanały ticketów „🤖︲projekt-nick”
  channelJoin: '_', // zamiast spacji w nazwach kanałów (jak w kodzie i w logo „F_”)
  categoryStyle: '<{name}/>', // kategorie, kategorie developerów i nazwa serwera: „🛒︲<Zɑmów/>”
  counterStyle: '「{n}」', // żywa liczba przy kanale: „🤍︲lεgιt_chεckι「142」”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, w której liczą się kwoty
  botNick: 'FluxCodε™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  autoAvatar: true, // bot sam ustawia sobie avatar z assets/avatar.png (false = zostaje ten z Developer Portal)

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',
  // 🔒 GUILD_ID w .env = jedyny serwer tego bota. Ktoś doda go gdzie indziej? Bot od razu stamtąd wychodzi i daje znać na #logi_serwera.

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'fx_', // nazwy emotek aplikacji: fx_ticket, fx_koszyk…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1600×467) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('powitania'), rules: baner('regulamin'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), restock: baner('restock'), giveaway: baner('konkursy'), scam: baner('oszusci'), blacklist: baner('blacklista'), pings: baner('wybierz-pingi'),
    products: baner('cennik'), payments: baner('metody-platnosci'), tickets: baner('stworz-ticket'), summary: baner('podsumowanie-ticketa'), transcript: baner('transkrypt'),
    lc: baner('legit-check'), reviews: baner('opinie'), legit: baner('czy-legit'), dzienne: baner('dzienne-lc'), stats: baner('statystyki'), kadra: baner('nasza-kadra'),
    client: baner('panel-klienta'), proposals: baner('propozycje'),
    seller: baner('panel-developera'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🤖 {name} × {slogan}', '🏁 Oddane projekty: {sold}', '🤍 Legit checki: {lc}', '👻 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // ekipa ma figury szachowe (♔ król = właściciel), klienci srebrne ikonki
  // team = zespół (widzi komendy ekipy) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = nazwa bez emotki i ozdobnych liter
  roles: [
    { key: 'owner', emoji: '♔', name: 'Właściciel', color: 0xffffff, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '♕', name: 'Współwłaściciel', color: 0xededf0, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '♖', name: 'Administrator', color: 0xd8d8de, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '♗', name: 'Moderator', color: 0xc2c2ca, hoist: true, team: true, mod: true },
    { key: 'support', emoji: '♘', name: 'Support', color: 0xb0b0ba, hoist: true, team: true },
    { key: 'helper', emoji: '♙', name: 'Pomocnik', color: 0xa1a1ab, hoist: true, team: true },
    { key: 'trial', emoji: '⚪', name: 'Okres Próbny', color: 0x8e8e99, hoist: true, team: true },
    { key: 'seller', emoji: '🦾', name: 'Developer', color: 0xe4ecff, hoist: true, team: true },
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot daje je sam po projekcie
    { key: 'legend', emoji: '🪩', name: 'Legenda', color: 0xf4f4f6, hoist: true },
    { key: 'vip', emoji: '🥈', name: 'VIP', color: 0xcfd3dc, hoist: true },
    { key: 'regular', emoji: '🤍', name: 'Stały Klient', color: 0xaeb3bf, hoist: true },
    { key: 'client', emoji: '👽', name: 'Klient', color: 0x9298a5, hoist: true },
    { key: 'member', emoji: '👻', name: 'Użytkownik', color: 0x7b808c },
    // pingi – każdy wybiera sam na #wybierz_pingi
    { key: 'pingRestock', name: 'ping.restock', color: 0, raw: true },
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'blacklisted', emoji: '💀', name: 'Blacklista', color: 0x4b5563 },
    { key: 'scammer', emoji: '🦈', name: 'Oszust', color: 0x7f1d1d },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      seller / sellerWrite = developerzy czytają / piszą • team / teamWrite = cała ekipa czyta / pisze
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele • voice, teamVoice = głosowe dla wszystkich i dla ekipy
  // counter = żywa liczba w nazwie: „🤍︲lεgιt_chεckι「165」”, a przy typie stat w miejscu {n}
  // Kolejność to droga klienta: wejście → zamówienie → dowody → nowości → jego konto → uwaga na oszustów → czat. Niżej tickety i ekipa.
  categories: [
    { key: 'catStats', emoji: '📡', name: 'Status', type: 'stat', channels: [
      { key: 'statMembers', emoji: '👻', name: 'osoby = {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statClients', emoji: '👽', name: 'klienci = {n}', type: 'stat', voice: true, counter: 'clients' },
      { key: 'statSold', emoji: '🏁', name: 'projekty = {n}', type: 'stat', voice: true, counter: 'sold' },
    ] },
    { key: 'catStart', emoji: '💿', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '🪪', name: 'weryfikacja', type: 'gate' },
      { key: 'rules', emoji: '📃', name: 'regulamin', type: 'start' },
      { key: 'welcome', emoji: '👀', name: 'powitania', type: 'start' },
      { key: 'kadra', emoji: '🐺', name: 'nasza kadra', type: 'public' },
    ] },
    { key: 'catShop', emoji: '🛒', name: 'Zamów', type: 'public', channels: [
      { key: 'products', emoji: '⌨️', name: 'cennik', type: 'public' },
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
      { key: 'restock', emoji: '⏱️', name: 'restock', type: 'public' },
      { key: 'payments', emoji: '🏦', name: 'metody płatności', type: 'public' },
    ] },
    { key: 'catTrust', emoji: '🔬', name: 'Legit', type: 'public', channels: [
      { key: 'lc', emoji: '🤍', name: 'legit checki', type: 'write', counter: 'lc' },
      { key: 'reviews', emoji: '🩶', name: 'opinie', type: 'public', counter: 'reviews' },
      { key: 'legit', emoji: '🔎', name: 'czy legit', type: 'public', counter: 'legit' },
      { key: 'dailyStats', emoji: '⌚', name: 'dzienne lc', type: 'public', counter: 'today' },
      { key: 'stats', emoji: '🎚️', name: 'statystyki', type: 'public' },
    ] },
    { key: 'catInfo', emoji: '📻', name: 'Nowości', type: 'public', channels: [
      { key: 'news', emoji: '🗞️', name: 'ogłoszenia', type: 'public' },
      { key: 'giveaways', emoji: '🎱', name: 'konkursy', type: 'public' },
      { key: 'proposals', emoji: '🖋️', name: 'propozycje', type: 'public' },
      { key: 'pings', emoji: '🔈', name: 'wybierz pingi', type: 'public' },
    ] },
    { key: 'catClient', emoji: '🖱️', name: 'Konto', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🎛️', name: 'panel klienta', type: 'public' },
      { key: 'invites', emoji: '✉️', name: 'zaproszenia', type: 'public' },
      { key: 'inviteTop', emoji: '🥈', name: 'topka zaproszeń', type: 'public' },
    ] },
    { key: 'catWarn', emoji: '🕸️', name: 'Uwaga', type: 'public', channels: [
      { key: 'scam', emoji: '🦈', name: 'oszuści', type: 'list' },
      { key: 'blacklist', emoji: '💀', name: 'blacklista', type: 'list' },
    ] },
    { key: 'catChat', emoji: '☁️', name: 'Czat', type: 'write', channels: [
      { key: 'chat', emoji: '🗯️', name: 'czat', type: 'write' },
      { key: 'media', emoji: '🎥', name: 'media', type: 'write' },
      { key: 'voice1', emoji: '🎧', name: 'kodzenie', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🎙️', name: 'pogaduchy', type: 'voice', voice: true },
      { key: 'voice3', emoji: '🎹', name: 'muzyka', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', emoji: '🦾', name: 'Dev', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '💾', name: 'panel developera', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '🖇️', name: 'czat developerów', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', emoji: '🗿', name: 'Ekipa', type: 'team', channels: [
      { key: 'teamNews', emoji: '📎', name: 'ogłoszenia ekipy', type: 'team' },
      { key: 'changes', emoji: '📓', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🤺', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '☕', name: 'czat ekipy', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'narada ekipy', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', emoji: '🏛️', name: 'Zarząd', type: 'admin', channels: [
      { key: 'ownerPanel', emoji: '♔', name: 'panel ownera', type: 'owner' },
      { key: 'settlePanel', emoji: '📠', name: 'panel rozliczeń', type: 'admin' },
    ] },
    { key: 'catLogs', emoji: '🗄️', name: 'Logi', type: 'admin', channels: [
      { key: 'trOrder', emoji: '📄', name: 'transkrypty projektów', type: 'admin' },
      { key: 'transcripts', emoji: '🗒️', name: 'transkrypty pomocy', type: 'admin' },
      { key: 'proofs', emoji: '📷', name: 'dowody', type: 'admin' },
      { key: 'logTickets', emoji: '🧷', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '🔍', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '🗃️', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '🧤', name: 'logi ekipy', type: 'admin' },
      { key: 'logPunish', emoji: '⚔️', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '🗑️', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🕐', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🖥️', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  ticketsAfter: 'catChat', // kategorie ticketów stoją zaraz pod tą kategorią, a niżej już tylko kanały ekipy
  // kategorie na tickety (każda ma swoje typy) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkOrder', emoji: '🤖', name: 'Projekty', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkHelp', emoji: '🪽', name: 'Pomoc', roles: ['admin', 'mod', 'support', 'helper', 'trial'] },
    { key: 'tkReport', emoji: '🦈', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkClaimed', emoji: '🔗', name: 'Przejęte', roles: ['admin'] }, // przejęte przez resztę ekipy (developerzy mają swoje kategorie – tickets.ownCategory)
  ],
  // „Usuń Stare Kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'giveaways', 'settlements', 'proposals', 'trOrder', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', pings: 'pings', products: 'products', payments: 'payments', tickets: 'tickets', lcInfo: 'lc', reviews: 'reviews', legit: 'legit', dailyStats: 'dailyStats', stats: 'stats', kadra: 'kadra',
    client: 'clientPanel', inviteTop: 'inviteTop', proposals: 'proposals', seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── CENNIK ─────────────
  // Ceny i produkty zmieniasz na Discordzie: Panel Ownera → Ceny I Produkty. To, co jest w „start”, bot wrzuca tylko raz – przy pierwszym /setup (ceny takie jak na stronce FluxCode).
  // CENA 0 = „Do Ustalenia”: klient składa zamówienie bez kwoty, a developer wpisuje ją na tickecie (Ustawienia Ticketa → Ustal Cenę).
  katalog: {
    maxOrder: 10000, // największe zamówienie w PLN
    naStrone: 4, // ile produktów na jednej stronie oferty (więcej nie wejdzie w limit wiadomości Discorda)
    wyniki: 4, // ile produktów pokazuje „Szukaj Produktu”
    photos: 5, // ile zdjęć może mieć produkt (np. podgląd bota)
    photoMb: 5, // największe zdjęcie w MB
    // skróty, które rozumie wyszukiwarka
    alias: { bocik: 'bot', bota: 'bot', boty: 'bot', dc: 'discord', www: 'strona', strone: 'strona', strony: 'strona', web: 'strona', website: 'strona', shop: 'sklep', shopa: 'shop', kantor: 'exchange', wymiana: 'exchange', emoji: 'emotki', emotek: 'emotki', emotka: 'emotki', baner: 'banery', bannery: 'banery', logo: 'branding', host: 'hosting', hosta: 'hosting', mc: 'minecraft', serw: 'serwera', ang: 'en', angielski: 'en' },
    // ikonki do wyboru przy nowej kategorii i ofercie (max 25)
    icons: [
      ['p_bot', 'Bot'], ['p_strona', 'Strona'], ['p_grafika', 'Grafika'], ['p_serwer', 'Serwer'], ['p_dodatki', 'Dodatki'], ['p_pakiety', 'Paczka'], ['p_custom', 'Custom'], ['p_panel', 'Panel'], ['p_emotki', 'Emotka'], ['p_setup', 'Klucz'], ['p_przebudowa', 'Budowa'],
      ['p_hosting', 'Hosting'], ['p_sklep', 'Sklep'], ['p_wymiana', 'Wymiana'], ['p_rakieta', 'Rakieta'], ['p_domena', 'Domena'], ['kod', 'Kod'], ['obraz', 'Obraz'], ['prezent', 'Prezent'], ['gwiazda', 'Gwiazda'], ['ogien', 'Ogień'], ['zarowka', 'Pomysł'], ['logo', 'FluxCode'],
    ],
    // pytania w okienku zamówienia – zależą od IKONKI kategorii (inna ikonka = „inne”); max 4, bo ostatnie pole to metoda płatności
    // short = etykieta w podsumowaniu ticketa
    pytania: {
      p_bot: [
        { id: 'nazwa', label: 'Nazwa Twojego Serwera', short: 'Serwer', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Co Ma Robić Bot?', short: 'Funkcje', style: 'paragraph', placeholder: 'np. tickety, cennik, legit checki, konkursy', max: 900 },
        { id: 'styl', label: 'Kolor I Styl (Opcjonalnie)', placeholder: 'np. fioletowy, logo mam swoje', max: 150, required: false },
        { id: 'termin', label: 'Na Kiedy? (Opcjonalnie)', placeholder: 'np. do piątku', max: 80, required: false },
      ],
      p_strona: [
        { id: 'nazwa', label: 'Nazwa Twojej Strony', short: 'Strona', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Co Ma Być Na Stronie?', short: 'Na Stronie', style: 'paragraph', placeholder: 'np. cennik, kadra, regulamin, przycisk Discorda', max: 900 },
        { id: 'styl', label: 'Kolor I Styl (Opcjonalnie)', placeholder: 'np. ciemna z animacjami', max: 150, required: false },
        { id: 'termin', label: 'Na Kiedy? (Opcjonalnie)', placeholder: 'np. do końca miesiąca', max: 80, required: false },
      ],
      p_grafika: [
        { id: 'nazwa', label: 'Dla Jakiej Marki?', short: 'Marka', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Co Mamy Zrobić?', short: 'Do Zrobienia', style: 'paragraph', placeholder: 'np. 20 emotek i banery do paneli', max: 900 },
        { id: 'styl', label: 'Kolor I Styl (Opcjonalnie)', placeholder: 'np. neonowy niebieski', max: 150, required: false },
        { id: 'termin', label: 'Na Kiedy? (Opcjonalnie)', placeholder: 'np. jak najszybciej', max: 80, required: false },
      ],
      p_serwer: [
        { id: 'nazwa', label: 'Nazwa Twojego Serwera', short: 'Serwer', placeholder: 'np. PixelShop', max: 80 },
        { id: 'opis', label: 'Jaki Ma Być Serwer?', short: 'Opis', style: 'paragraph', placeholder: 'np. sklep, 40 kanałów, role z kolorami', max: 900 },
        { id: 'styl', label: 'Kolor I Styl (Opcjonalnie)', placeholder: 'np. czarno-biały', max: 150, required: false },
        { id: 'termin', label: 'Na Kiedy? (Opcjonalnie)', placeholder: 'np. na weekend', max: 80, required: false },
      ],
      inne: [
        { id: 'nazwa', label: 'Do Jakiego Projektu?', short: 'Projekt', placeholder: 'np. bot PixelShop', max: 80 },
        { id: 'opis', label: 'Coś Jeszcze? (Opcjonalnie)', short: 'Opis', style: 'paragraph', placeholder: 'np. domena jest już kupiona', max: 900, required: false },
      ],
    },
    // [kategoria, ikonka, [[oferta, ikonka, [[produkt, co zawiera, cena (0 = do ustalenia), wolne miejsca (brak = bez limitu)]…]]…]]
    start: [
      ['Boty Discord', 'p_bot', [
        ['Gotowe Pakiety', 'p_pakiety', [
          ['Bot Community', 'Weryfikacja, Powitalnia, Tickety, Zaproszenia, Logi, Konkursy', 20],
          ['Bot Shop', 'Całe Community, Cennik, Legit Checki, Opinie, Panel Klienta', 30],
          ['Bot Exchange', 'Cały Shop, Kalkulator, Middleman, Rozliczenia, Limity', 50],
        ]],
        ['Bot Na Zamówienie', 'p_custom', [['Bot Custom', 'Twój Pomysł 1:1, Dowolne Funkcje, Baza MongoDB', 0]]],
      ]],
      ['Strony WWW', 'p_strona', [
        ['Gotowe Strony', 'p_panel', [
          ['Strona Wizytówka', '1 Strona, Animacje, Przycisk Discorda, Wdrożenie', 40],
          ['Strona Serwera', 'Do 5 Podstron, Cennik, Kadra, Regulamin, Animacje 3D', 60],
          ['Strona Ze Sklepem', 'Zamówienia, Panel Admina, Baza MongoDB, Kody Rabatowe', 90],
        ]],
        ['Strona Na Zamówienie', 'p_custom', [['Strona Custom', 'Projekt Od Zera, Dowolne Funkcje, Logowanie Discordem', 0]]],
      ]],
      ['Grafiki', 'p_grafika', [
        ['Paczki Grafik', 'p_emotki', [
          ['Pack Emotek', 'Do 20 Emotek, Kolor Twojej Marki', 15],
          ['Banery', 'Do 8 Banerów, Logo I Nazwa Sekcji', 15],
          ['Pełny Branding', 'Logo, Ikona Serwera, Emotki, Banery', 35],
        ]],
        ['Grafika Na Zamówienie', 'p_custom', [['Grafika Custom', 'Animowane Emotki, Social Media, Dowolny Styl', 0]]],
      ]],
      ['Setup Serwera', 'p_serwer', [
        ['Gotowe Setupy', 'p_setup', [
          ['Setup Basic', 'Kanały, Role, Uprawnienia, Regulamin', 20],
          ['Setup Pro', 'Cały Basic, Stylowe Nazwy, Boty, Liczniki', 40],
        ]],
        ['Przebudowa Serwera', 'p_przebudowa', [['Setup Custom', 'Przebudowa, Migracja Ról I Kanałów, Dowolny Układ', 0]]],
      ]],
      ['Dodatki', 'p_dodatki', [
        ['Hosting 24/7', 'p_hosting', [['Hosting 1 Miesiąc', 'Bot Albo Strona Online Non Stop', 10], ['Hosting 3 Miesiące', 'Bot Albo Strona Online Non Stop', 30], ['Hosting 12 Miesięcy', 'Bot Albo Strona Online Non Stop', 120]]],
        ['Dodatki Do Projektu', 'p_rakieta', [
          ['Panel Webowy Do Bota', 'Ustawiasz Bota Z Przeglądarki', 25],
          ['Emotki I Banery Do Bota', 'Komplet W Kolorze Serwera', 10],
          ['Wersja PL + EN', 'Wszystkie Teksty W 2 Językach', 10],
          ['Domena + SSL', 'Podpięcie Domeny I Kłódka HTTPS', 10],
          ['Ekspres 24-48h', 'Wskakujesz Na Początek Kolejki', 15],
          ['Wsparcie 30 Dni', 'Poprawki I Pomoc Przez Miesiąc', 10],
        ]],
      ]],
    ],
  },

  // ───────────── METODY PŁATNOŚCI ─────────────
  // To wartości startowe – na Discordzie włączasz je, wyłączasz i zmieniasz prowizję: Panel Ownera → Metody Płatności.
  // fee = prowizja w % (dolicza się sama do „Do Zapłaty”) • min = najmniejsza kwota zamówienia (PLN) przy tej metodzie
  // off: true = na start wyłączona • how = co klient ma zrobić (wtedy bot nie potrzebuje danych developera)
  payments: [
    { id: 'blik', name: 'Blik', emoji: 'blik', fee: 0 },
    { id: 'kodblik', name: 'Kod Blik', emoji: 'blik', fee: 0, off: true, how: 'Wyślij kod BLIK na tym tickecie.' },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 0, how: 'Wyślij na tym tickecie kod PSC i zdjęcie paragonu.' },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0 },
    { id: 'krypto', name: 'Inne Crypto', emoji: 'krypto', fee: 0, off: true },
    { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 0, off: true },
    { id: 'skrill', name: 'Skrill', emoji: 'skrill', fee: 0, off: true },
    { id: 'zen', name: 'Zen', emoji: 'zen', fee: 0, off: true },
    { id: 'revolut', name: 'Revolut', emoji: 'revolut', fee: 0, off: true },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔗 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔗', // emotka w nazwie kanału po przejęciu
    ownCategory: true, // projekt przejęty przez developera idzie do jego kategorii („🦾︲<Fala/>”) – bot tworzy ją sam
    claimedCategory: 'tkClaimed', // a przejęty przez resztę ekipy – tutaj ('' = zostaje, gdzie był); po „Odprzejmij” każdy wraca do swojej
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 180, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach)
    keepClaimedOrders: true, // przejęte projekty nigdy nie zamykają się same (kodowanie potrafi trwać kilka dni) i nie wysyłają tych przypomnień
    pingCooldownMin: 5, // jak często klient może kliknąć „Ping” pod danymi do płatności
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Projekt Oddany” screen wpłaty jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Użytkownik nigdy. Dopisz 'seller', jeśli developerzy też mają zamykać.
    closeBy: ['mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („🤖︲projekt-nick”) • own: true = formularz jest w osobnym module • order: true = płatne (cena, „Projekt Oddany”, legit check)
    // hidden: true = nie ma jej w menu na #stwórz_ticket (ma swój przycisk) • sellers: false = developerzy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj Developerów”
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zamowienie', label: 'Zamówienie', menu: 'Chcę Coś Zamówić', text: 'Bot, strona, grafiki albo serwer', short: 'projekt', emoji: 'koszyk', chEmoji: '🤖', category: 'tkOrder', notify: ['seller'], order: true, own: true },
      { id: 'rozbudowa', label: 'Rozbudowa', menu: 'Rozbuduj Swój Projekt', text: 'Nowe funkcje w tym, co już masz', short: 'rozbudowa', emoji: 'p_dodatki', chEmoji: '🔩', category: 'tkOrder', notify: ['seller'], order: true, own: true,
        questions: [
          { id: 'projekt', label: 'Jaki To Projekt?', short: 'Projekt', placeholder: 'np. bot PixelShop', max: 80 },
          { id: 'opis', label: 'Co Mamy Dodać?', short: 'Do Dodania', style: 'paragraph', placeholder: 'np. konkursy i kody rabatowe', max: 900 },
          { id: 'termin', label: 'Na Kiedy? (Opcjonalnie)', placeholder: 'np. do piątku', max: 80, required: false },
        ] },
      { id: 'poprawka', label: 'Poprawka', menu: 'Coś Nie Działa', text: 'Bot się wysypał? Naprawimy to!', short: 'poprawka', emoji: 'blad', chEmoji: '🔧', category: 'tkOrder', notify: ['seller', 'support'],
        questions: [
          { id: 'co', label: 'Jaki To Projekt?', short: 'Projekt', placeholder: 'np. bot PixelShop', max: 80 },
          { id: 'opis', label: 'Co Nie Działa?', short: 'Problem', style: 'paragraph', placeholder: 'np. przycisk w cenniku nie odpowiada', max: 900 },
          { id: 'kiedy', label: 'Od Kiedy?', placeholder: 'np. od wczoraj', max: 80 },
        ] },
      { id: 'pomoc', label: 'Pomoc', menu: 'Mam Pytanie', text: 'Nie wiesz, co wybrać? Pisz!', short: 'pomoc', emoji: 'support', chEmoji: '🪽', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        questions: [{ id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie wiem, który bot będzie dla mnie', max: 900 }] },
      { id: 'wspolpraca', label: 'Współpraca', menu: 'Chcę Współpracować', text: 'Partnerstwo albo praca w ekipie', short: 'wspolpraca', emoji: 'partner', chEmoji: '📧', category: 'tkHelp', notify: ['owner', 'coowner', 'admin'], sellers: false,
        questions: [
          { id: 'co', label: 'O Co Chodzi?', short: 'Rodzaj', type: 'select', options: ['Partnerstwo Serwerów', 'Praca Jako Developer', 'Praca W Administracji', 'Coś Innego'] },
          { id: 'opis', label: 'Opowiedz Nam Więcej', short: 'Opis', style: 'paragraph', placeholder: 'np. piszę boty w JavaScript od 2 lat', max: 900 },
          { id: 'link', label: 'Link Albo Portfolio (Opcjonalnie)', short: 'Link', placeholder: 'np. link do serwera albo prac', max: 200, required: false },
        ] },
      { id: 'nagroda', label: 'Odbiór Nagrody', menu: 'Odbieram Nagrodę', text: 'Konkurs wygrany? Zgarnij swoje!', short: 'nagroda', emoji: 'prezent', chEmoji: '🎱', category: 'tkHelp', notify: ['support'],
        questions: [
          { id: 'co', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. Bot Community z konkursu', max: 120 },
          { id: 'skad', label: 'Skąd Jest?', placeholder: 'np. konkurs albo nagroda za zaproszenia', max: 100 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', menu: 'Zgłaszam Oszusta', text: 'Ktoś Cię oszukał? Zgłoś to!', short: 'oszust', emoji: 'oszust', chEmoji: '🦈', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', label: 'Kto Oszukał? (Nick Albo ID)', short: 'Oszust', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Co Się Stało?', short: 'Opis', style: 'paragraph', placeholder: 'np. wpłata poszła, a bota nie ma', max: 900 },
        ] },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '💀', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', label: 'Dlaczego Mamy Zdjąć Wpis?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @developer x1 Co Zostało Zrobione [Metoda Płatności] [Kwota {currency}]',
    example: '+rep @developer x1 Bot Shop [Blik] [30.00 {currency}]',
    webhook: true, // dobry LC bot wrzuca jeszcze raz z nickiem i awatarem klienta (nikt go już nie zmieni ani nie skasuje); false = zostaje wiadomość klienta
    reaction: '✅', // reakcja bota pod dobrym LC (bot daje swoją emotkę „legit”, a jak jej brak – tę)
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // developer dostaje PV przy każdym LC na siebie
    remindH: 12, // po tylu h od oddania projektu bot przypomina klientowi o legit checku (0 = bez przypomnienia)
    closeH: 24, // …a po tylu h ticket zamyka się sam, nawet bez legit checka
  },
  // ───────────── CZY LEGIT (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 1, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: { everyMin: 5 }, // co ile minut odświeżają się #dzienne_lc, #statystyki i liczniki na górze serwera

  // ───────────── NASZA KADRA ─────────────
  // każdy developer zaznacza w Panelu Developera, co robi – widać to na jego karcie
  kadra: {
    lastLc: 5, // ile ostatnich legitek pokazuje karta
    skills: [
      { id: 'boty', label: 'Boty Discord', emoji: 'p_bot' },
      { id: 'strony', label: 'Strony WWW', emoji: 'p_strona' },
      { id: 'grafiki', label: 'Grafiki', emoji: 'p_grafika' },
      { id: 'serwery', label: 'Setup Serwera', emoji: 'p_serwer' },
    ],
  },

  // ───────────── RESTOCK ─────────────
  // Zajęty do pełna produkt znowu ma wolne miejsce (projekt oddany, ticket zamknięty, zmiana w Panelu Ownera albo /restock)
  // → ogłoszenie z pingiem na #restock.
  restock: { cooldownMin: 30 }, // ten sam produkt nie pinguje częściej

  // ───────────── OPINIE ─────────────
  reviews: {
    cooldownH: 12, // przerwa między opiniami jednej osoby
    reactions: ['logo', 'serce', 'ogien'], // reakcje bota pod każdą opinią (klucze emotek z góry pliku)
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
    top: 10, // ile osób na #topka_zaproszeń
  },

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba łącznie wydać) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 1 }, // po pierwszym projekcie
    { key: 'regular', min: 80 },
    { key: 'vip', min: 200 },
    { key: 'legend', min: 500 },
  ],

  // ───────────── EKIPA ─────────────
  team: {
    ladder: ['owner', 'coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi od najwyższej (kto kogo może awansować)
    manage: ['coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi, które dają /awans i /degradacja (developerów dodaje Panel Ownera)
  },

  // ───────────── DEVELOPERZY ─────────────
  // Limit = największy projekt, jaki developer może wziąć (Panel Ownera → Zmień Limit Developera). Bot dopisuje go do nicku: „Fala [ MAX 100 PLN ]”.
  sellers: {
    nick: ' [ MAX {limit} ]', // dopisek w nicku ('' = bot nie rusza nicków)
    noLimit: '∞', // co wpisać, gdy developer nie ma limitu
  },

  // ───────────── ROZLICZENIA (każdy developer płaci tyle samo co X dni) ─────────────
  // Kwotę, termin, adres LTC i osoby bez opłat zmienisz na Discordzie: Panel Rozliczeń.
  settlements: {
    amount: 5, // ile PLN płaci każda osoba
    everyDays: 7, // co ile dni
    minDays: 1, // kto jest w ekipie krócej, płaci dopiero przy następnym rozliczeniu
    remindDays: [0, 1, 3], // po tylu dniach bez wpłaty leci PV w południe (0 = w dniu rozliczenia)
  },
  ltc: {
    address: env.LTC_ADDRESS || '', // adres, na który developerzy wysyłają opłatę (.env albo Panel Rozliczeń)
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
    { role: 'pingRestock', label: 'Restock', emoji: 'restock', text: '**Wbijaj** pierwszy, gdy zwolni się __miejsce__ na **projekt**!' },
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: '**Zgarniaj** darmowe __boty__, zanim zrobi to **ktoś inny**!' },
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Bądź na bieżąco** z tym, co u nas __nowego__!' },
  ],

  // ───────────── KONKURSY ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── BLACKLISTA ─────────────
  blacklist: { onJoin: 'role' }, // osoba z listy na serwerze: role = traci dostęp i dostaje rangę Blacklista • kick • ban • nic

  // ───────────── LOGI SERWERA (false = wyłączone) ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  // Każdy regulamin to osobna opcja w menu, a każdy dział (pages) to jedna strona. Punkty krótko: 3–8 słów.
  // {maxOpen} = ile ticketów naraz, {breakDays} = przerwa za reakcję bez dowodu
  rules: [
    { id: 'ogolny', title: 'Regulamin Ogólny', text: 'Zasady na całym serwerze', icon: 'regulamin', pages: [
      { title: 'Serwer', lines: ['Szanuj __innych__ - bez wyzwisk i prowokacji.', 'Bez __spamu__, floodu i reklam.', 'Reklama na PV = __ban__.', 'Nie podszywaj się pod __naszą ekipę__.'] },
      { title: 'Czat', lines: ['Czat to __nie rynek__ - zamówienia tylko na ticketach.', 'Bez __linków__ i pingowania wszystkich.', 'Problem? Pisz na __tickecie__, nie na PV.'] },
      { title: 'Tickety', lines: ['Najwyżej `{maxOpen}` __naraz__.', 'Pusty ticket dla żartu = __przerwa__.', 'Ticket zamyka tylko __administracja__.'] },
      { title: 'Konkursy I Reakcje', lines: ['Jedna osoba = __jedno konto__.', 'Fałszywe zaproszenia się __nie liczą__.', '„Nie legit” bez dowodu = __przerwa__ `{breakDays}`.'] },
    ] },
    { id: 'zamowienia', title: 'Regulamin Zamówień', text: 'Płatność, realizacja i poprawki', icon: 'kod', pages: [
      { title: 'Przed Zamówieniem', lines: ['Zamawiasz tylko przez __ticket__.', 'Cenę znasz __przed wpłatą__.', 'Opisz __dokładnie__, czego chcesz.', 'Nie robimy botów do __spamu i oszustw__.'] },
      { title: 'Płatność', lines: ['Płacisz tylko na dane z __ticketa__.', 'Najpierw __wpłata__, potem kodzimy.', 'Wyślij dokładnie __ustaloną kwotę__.', 'Cofnięta wpłata = __blacklista__.'] },
      { title: 'Realizacja', lines: ['Termin ustalamy na __tickecie__.', 'Nowe funkcje mają __osobną wycenę__.', 'Nie prosimy o __hasła__ ani kody 2FA.', 'Bez Twojej odpowiedzi projekt __czeka__.'] },
      { title: 'Po Oddaniu', lines: ['Poprawki zgłaszasz przez __7 dni__ za darmo.', 'Bez __odsprzedaży__ naszego kodu.', 'Projekt działa na __Twoim serwerze__.', 'Zostaw __legit checka__.'] },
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
      noSeller: 'To jest **tylko dla __developerów__**.',
      noTeam: 'To jest **tylko dla __naszej ekipy__**.',
      noClose: 'Ticket zamyka **tylko __administracja__**.',
      blacklisted: 'Jesteś na naszej **__blackliście__**.',
      self: 'Na **swoim koncie** tego __nie zrobisz__.',
      cooldown: '**Wolniej!** Możesz znowu {when}.',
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
      body: '**Szukasz** kogoś, kto zrobi Ci __bota__ albo **stronę**? Dzieli Cię od nas tylko szybka **__weryfikacja__**!',
      cta: '**Kliknij** przycisk **__poniżej__** - to __kilka sekund__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      body: '**Będąc** u nas na __serwerze__, **akceptujesz** nasz __regulamin__. **Zerknij**, zanim coś __zamówisz__!',
      cta: '**Wybierz** regulamin z listy **__poniżej__**!',
      placeholder: 'Wybierz rodzaj regulaminu!',
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #powitania i #zaproszenia
      check: 'Sprawdź __nasz__ regulamin',
      open: 'Otwórz',
      note: 'Zanim coś __zamówisz__ - obczaj __nasz__ **regulamin**.',
    },
    welcome: {
      title: 'Nowa Osoba',
      body: '**Hejka {user}**! Super, że **wpadasz** na __nasz serwer__!',
      body2: '**Rozgość się** i zerknij na {channel} - Twój nowy __bot__ to kwestia **jednego ticketa**!',
      remind: '**Pamiętaj**, że __łamanie__ **regulaminu** może skończyć się __banem__.',
    },
    invites: {
      title: 'Zaproszenie',
      known: '{user} **dołącza na serwer**, a __zaprasza__ **{inviter}**, na koncie ma już {n}!',
      unknown: '{user} **dołącza na serwer**, ale __nie wiadomo__, z czyjego **zaproszenia**.',
      fake: '{user} **dołącza na serwer** od **{inviter}**, ale to __świeże konto__, więc **zaproszenie** się **__nie liczy__**.',
      hope: '**Mamy nadzieję**, że **__zbudujemy__** razem coś __naprawdę dobrego__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** ściągnął do nas __najwięcej osób__? A może **ciekawi Cię**, ile masz __swoich__ **zaproszeń**?',
      cta: '**Kliknij** przycisk **__poniżej__** i zobacz swoje __miejsce__!',
      button: 'Kliknij i sprawdź zaproszenia!',
    },
    products: {
      title: 'Cennik',
      body: '**Potrzebujesz** bota na swój __serwer__? A może **marzy Ci się** własna __strona__ albo świeże **grafiki**?',
      cta: '**Wybierz** kategorię **__poniżej__** i zobacz __całą ofertę__!',
      placeholder: 'Wybierz interesującą Cię kategorię!',
      from: 'od {price}', // przy kategorii i ofercie: najniższa cena
      quote: 'Do Ustalenia', // cena 0 – kwotę podaje developer na tickecie
      soon: 'Wkrótce wolne miejsca',
      search: 'Szukaj Produktu',
      // widoki po kliknięciu (prywatne)
      offersPlaceholder: 'Wybierz ofertę z listy!',
      buy: 'Zamów',
      reserved: 'Miejsca Zajęte', // wszystkie wolne miejsca są właśnie na ticketach
      sold: 'Brak Miejsc',
      photos: 'Zobacz Podgląd',
      back: 'Wróć',
      gone: '**Tego** już __nie ma__ w cenniku.',
      none: '**Na razie** jest tu __pusto__. Zajrzyj __za chwilę__!',
      full: '**Wszystkie miejsca** są teraz __zajęte__. Damy znać na {channel}, gdy coś się **zwolni**!',
      notFound: '**Nie mamy** nic takiego jak {q}. **Napisz** na __tickecie__ - zrobimy to **od zera**!',
    },
    restock: {
      title: 'Restock',
      body: '**Czekasz** na wolne miejsce na swój __projekt__? **Właśnie** się __zwolniło__!',
      cta: '**Kliknij** przycisk **__poniżej__**, zanim ktoś Cię __wyprzedzi__!',
    },
    payments: {
      title: 'Metody Płatności',
      body: '**BLIK, krypto** czy __PayPal__? Za swój __projekt__ płacisz tak, jak Ci **__wygodnie__**!',
      cta: '**Wybierz** coś na {channel} i __leć__ na **ticket**!',
      fee: '{pct}% Prowizji',
      min: ', min. {min}',
      // karta z danymi developera na tickecie
      data: 'Dane Do Płatności',
      seller: 'Dane **developera**: {seller}',
      copy: 'Kopiuj',
      ping: 'Ping',
    },
    tickets: {
      title: 'Tickety',
      body: '**Masz pomysł** na __bota__ albo **stronę**? A może **coś przestało działać** i szukasz __pomocy__?',
      cta: '**Wybierz** kategorię **__poniżej__**, a my **zajmiemy się __resztą__**!',
      placeholder: 'Wybierz interesującą Cię kategorię!',
    },
    lc: { title: 'Legit Check' },
    reviews: {
      title: 'Wystaw Opinię',
      body: '**Projekt** __śmiga__ jak trzeba? **Powiedz** innym, jak **__Ci się z nami__** pracowało!',
      cta: '**Kliknij** przycisk **__poniżej__** i oceń nasz __kod__!',
      button: 'Kliknij, aby wystawić opinię!',
      none: '**Opinię** wystawisz po swoim __pierwszym projekcie__!',
      pick: '**Wybierz** osobę, która robiła Twój __projekt__!',
      placeholder: 'Wybierz developera z listy!',
    },
    client: {
      title: 'Panel Klienta',
      body: '**Ciekawi Cię**, ile __kaski__ poszło już u nas na **kod**? A może kto jest w __topce__ **klientów**?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
    proposals: {
      title: 'Propozycje',
      body: '**Masz pomysł**, co u nas __ulepszyć__? Może **brakuje Ci** jakiejś __funkcji__ w naszych **botach**?',
      cta: '**Kliknij** przycisk **__poniżej__** i daj innym **__zagłosować__**!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    pings: {
      title: 'Wybierz Pingi',
      body: '**Nie chcesz** przegapić __wolnego miejsca__ albo **konkursu**? Zgarnij swoje __pingi__ **poniżej**!',
      placeholder: 'Wybierz pingi, które Cię interesują!',
    },
    legit: {
      title: 'Czy Jesteśmy Legit?',
      footer: 'Czy Legit',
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
    stats: { title: 'Statystyki', thanks: '**Dzięki**, że __jesteście__ **z nami**!' },
    dailyStats: { title: 'Dzienne LC', thanks: '**Dzięki**, że __budujecie__ **z nami**!' },
    kadra: {
      title: 'Nasza Kadra',
      body: '**Ciekawi Cię**, kto __zakoduje__ Twojego **bota**? Sprawdź __legitki__ i **projekty** każdej osoby!',
      cta: '**Kliknij** przycisk **__poniżej__** i wybierz osobę z __listy__!',
      button: 'Kliknij, aby poznać naszą kadrę!',
      pick: '**Wybierz** developera z listy **__poniżej__**!',
      placeholder: 'Wybierz developera z listy!',
      gone: 'Ta osoba **już** u nas __nie koduje__.',
    },
    blacklist: { title: 'Blacklista' },
    scam: { title: 'Oszust' },
    rynek: {
      title: 'Czat To Nie Rynek',
      body: '**Nie zamawiaj** i nie sprzedawaj na __czacie__ ani na **PV** - tam nikt Ci __nie pomoże__!',
      cta: '**Bezpieczne** zamówienia składasz tylko na {channel}!',
    },
    automod: {
      links: '{user}, **linków** tu __nie wrzucamy__!',
      everyone: '{user}, **nie pingujemy** tu __wszystkich__!',
    },
    seller: {
      title: 'Panel Developera',
      body: '**Ciekawi Cię**, ile __projektów__ masz już **za sobą**? A może **trzeba zmienić** __dane__ do płatności?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
      start: '**Dodaj** swoje dane do płatności na {channel}, a klienci będą mieli __gdzie płacić__!', // PV dla nowej osoby
    },
    settlements: {
      title: 'Rozliczenia',
      pay: 'Zapłać LTC',
      txid: 'Podaj TXID',
      empty: '**Nie ma** jeszcze żadnych __developerów__.',
    },
    settlePanel: {
      title: 'Panel Rozliczeń',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
    owner: {
      title: 'Panel Ownera',
      body: '**Wjeżdża** nowy __pakiet__ do cennika? A może **chcesz dodać** kogoś do **__naszej ekipy__**?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
  },
};
