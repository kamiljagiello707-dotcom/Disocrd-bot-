// 🍦 VanilaStore︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (cennik ze zdjęciami, tickety, LC, opinie, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🍦 waniliowe emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🍦', strzalki: '»', powrot: '↩️', dalej: '▶️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '💛', kciuk: '👍', kciuk_dol: '👎', kadra: '💼', gwiazda: '⭐',
  koszyk: '🛒', metka: '🏷️', pudelko: '📦', gwarancja: '♻️', pieniadze: '💵', portfel: '👛', procent: '💯', zwrot: '↩️', karta: '💳',
  blik: '📱', ltc: '🪙', krypto: '🪙', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', skrill: '👛', zen: '💳', revolut: '💳', bank: '🏦',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  megafon: '📢', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', prezent: '🎁', konfetti: '🎉', ogien: '🔥', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷',
  // ikonki cennika (Panel Ownera → Ceny I Produkty → do wyboru przy kategorii i ofercie)
  p_konta: '🎮', p_skiny: '👕', p_og: '👑', p_vbucks: '🪙', p_losowe: '🎲', p_karnet: '🎖️', p_crew: '🦸', p_gry: '🕹️', p_minecraft: '⛏️', p_roblox: '🧱', p_valorant: '🎯', p_steam: '💨', p_auto: '🏎️',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'VanilaStore',
  slogan: 'Konta Fortnite I Nie Tylko',
  brandText: 'VanilaStore', // marka w tekście i stopce („© 2026 VanilaStore™”)
  brandMark: '™', // znak za nazwą w nagłówku i stopce ('' = bez)
  brandEmoji: '🍦', // emotka marki: nagłówki, nazwa serwera, rangi bez swojej emotki, status
  serverName: 'VanilaStore', // nazwa serwera („🍦︲VɑnιlɑStorε”). Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  letters: 'czasem', // ozdobne litery ɑ ε ι w panelach: 'czasem' = po 1–2 w wyróżnionych słowach, nagłówkach, przyciskach i menu • 'zawsze' = każde a, e, i • false = zwykłe. Linki, kody i nicki zawsze zwykłe
  headerLetters: 'kapitaliki', // litery w nagłówku: 'kapitaliki' („ᴘɑɴᴇʟ ᴋʟιᴇɴᴛᴀ”) • 'zwykle'
  menuEmoji: '🍦', // emotka przy „Wybierz…” w menu
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi niżej
  color: 0xf3d27a, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: '︲', // „🎫︲stwórz·tιckεt”
  ticketSep: '︲', // kanały ticketów „🛒︲zakup-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, w której liczą się kwoty
  botNick: 'VɑnιlɑStorε™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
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
    prefix: 'vs_', // nazwy emotek aplikacji: vs_ticket, vs_koszyk…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1600×467) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('powitania'), rules: baner('regulamin'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), giveaway: baner('konkursy'), scam: baner('oszusci'), blacklist: baner('blacklista'), pings: baner('wybierz-pingi'),
    products: baner('cennik'), payments: baner('metody-platnosci'), tickets: baner('stworz-ticket'), summary: baner('podsumowanie-ticketa'), transcript: baner('transkrypt'),
    lc: baner('legit-check'), reviews: baner('opinie'), legit: baner('zaznacz-reakcje'), dzienne: baner('dzienne-lc'), stats: baner('statystyki'),
    client: baner('panel-klienta'), proposals: baner('propozycje'),
    seller: baner('panel-sprzedawcy'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🍦 {name} × {slogan}', '🛒 Zamówienia: {sold}', '🍪 Legit checki: {lc}', '🍨 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // team = zespół (widzi komendy ekipy) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = nazwa bez emotki i ozdobnych liter
  roles: [
    { key: 'owner', emoji: '👑', name: 'Właściciel', color: 0xf5c542, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '🍯', name: 'Współwłaściciel', color: 0xe8a33d, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '🛡️', name: 'Administrator', color: 0xc97b3c, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '🔨', name: 'Moderator', color: 0xa9693f, hoist: true, team: true, mod: true },
    { key: 'support', emoji: '🛟', name: 'Support', color: 0xe9b872, hoist: true, team: true },
    { key: 'helper', emoji: '🧇', name: 'Pomocnik', color: 0xf0cd97, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0xc9bfae, hoist: true, team: true },
    { key: 'seller', emoji: '🛒', name: 'Sprzedawca', color: 0xffd76e, hoist: true, team: true },
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot daje je sam po zakupie
    { key: 'legend', emoji: '💎', name: 'Legenda', color: 0x8fd8ff, hoist: true },
    { key: 'vip', emoji: '🍨', name: 'VIP', color: 0xffc1cc, hoist: true },
    { key: 'regular', emoji: '🍪', name: 'Stały Klient', color: 0xd9a066, hoist: true },
    { key: 'client', emoji: '🍦', name: 'Klient', color: 0xfff0c9, hoist: true },
    { key: 'member', emoji: '🥛', name: 'Użytkownik', color: 0x99aab5 },
    // pingi – każdy wybiera sam na #wybierz-pingi
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x4b5563 },
    { key: 'scammer', emoji: '🥷', name: 'Oszust', color: 0x7f1d1d },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      seller / sellerWrite = sprzedawcy czytają / piszą • team / teamWrite = cała ekipa czyta / pisze
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele • voice, teamVoice = głosowe dla wszystkich i dla ekipy
  // counter = żywa liczba w nazwie: „🍪︲lεgιt·chεckι➔165”, a przy typie stat w miejscu {n}
  categories: [
    { key: 'catStats', emoji: '✨', name: 'Statystyki', type: 'stat', channels: [
      { key: 'statMembers', emoji: '🍩', name: 'Osoby: {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statClients', emoji: '🍦', name: 'Klienci: {n}', type: 'stat', voice: true, counter: 'clients' },
      { key: 'statSold', emoji: '🛒', name: 'Zamówienia: {n}', type: 'stat', voice: true, counter: 'sold' },
    ] },
    { key: 'catStart', emoji: '👋', name: 'Nowi', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '🧇', name: 'powitania', type: 'start' },
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'start' },
      { key: 'invites', emoji: '🍧', name: 'zaproszenia', type: 'public' },
    ] },
    { key: 'catInfo', emoji: '📣', name: 'Ogłoszenia', type: 'public', channels: [
      { key: 'news', emoji: '📣', name: 'ogłoszenia', type: 'public' },
      { key: 'giveaways', emoji: '🎁', name: 'konkursy', type: 'public' },
      { key: 'scam', emoji: '🥷', name: 'oszuści', type: 'list' },
      { key: 'blacklist', emoji: '⛔', name: 'blacklista', type: 'list' },
      { key: 'pings', emoji: '🔔', name: 'wybierz pingi', type: 'public' },
    ] },
    { key: 'catShop', emoji: '🛍️', name: 'Zakupy', type: 'public', channels: [
      { key: 'products', emoji: '🎮', name: 'cennik', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'metody płatności', type: 'public' },
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
    ] },
    { key: 'catTrust', emoji: '🍪', name: 'Zaufanie', type: 'public', channels: [
      { key: 'lc', emoji: '🍪', name: 'legit checki', type: 'write', counter: 'lc' },
      { key: 'reviews', emoji: '🌟', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'legit', emoji: '🍯', name: 'zaznacz reakcję', type: 'public', counter: 'legit' },
      { key: 'dailyStats', emoji: '🌅', name: 'dzienne lc', type: 'public', counter: 'today' },
      { key: 'stats', emoji: '📊', name: 'statystyki', type: 'public' },
    ] },
    { key: 'catClient', emoji: '🍦', name: 'Strefa Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🍨', name: 'panel klienta', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
      { key: 'proposals', emoji: '💡', name: 'propozycje', type: 'public' },
    ] },
    { key: 'catChat', emoji: '🥛', name: 'Community', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'chat', type: 'write' },
      { key: 'media', emoji: '📸', name: 'media', type: 'write' },
    ] },
    { key: 'catVoice', emoji: '🎧', name: 'Głosowe', type: 'write', channels: [
      { key: 'voice1', emoji: '🍫', name: 'głosowy 1', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🍓', name: 'głosowy 2', type: 'voice', voice: true },
      { key: 'voice3', emoji: '🍋', name: 'głosowy 3', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', emoji: '🧁', name: 'Sprzedawcy', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '💾', name: 'panel sprzedawcy', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '🗨️', name: 'chat sprzedawców', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', emoji: '👥', name: 'Ekipa', type: 'team', channels: [
      { key: 'teamNews', emoji: '📌', name: 'ogłoszenia ekipy', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🚀', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '☕', name: 'chat ekipy', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'narada ekipy', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', emoji: '👑', name: 'Zarząd', type: 'admin', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'settlePanel', emoji: '🧮', name: 'panel rozliczeń', type: 'admin' },
    ] },
    { key: 'catLogs', emoji: '🗂️', name: 'Logi', type: 'admin', channels: [
      { key: 'trOrder', emoji: '📦', name: 'transkrypty zamówień', type: 'admin' },
      { key: 'transcripts', emoji: '📄', name: 'transkrypty pomocy', type: 'admin' },
      { key: 'proofs', emoji: '🖼️', name: 'dowody', type: 'admin' },
      { key: 'logTickets', emoji: '🎟️', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '🏅', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💵', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi ekipy', type: 'admin' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '✏️', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  ticketsAfter: 'catVoice', // kategorie ticketów stoją zaraz pod tą kategorią, a niżej już tylko kanały ekipy
  // kategorie na tickety (każda ma swoje typy) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkOrder', emoji: '🛒', name: 'Zamówienia', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkHelp', emoji: '🛟', name: 'Pomoc', roles: ['admin', 'mod', 'support', 'helper', 'trial'] },
    { key: 'tkReport', emoji: '🥷', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkClaimed', emoji: '🔒', name: 'Przejęte', roles: ['admin'] }, // przejęte przez resztę ekipy (sprzedawcy mają swoje kategorie – tickets.ownCategory)
  ],
  // „Usuń Stare Kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'giveaways', 'settlements', 'proposals', 'trOrder', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', pings: 'pings', products: 'products', payments: 'payments', tickets: 'tickets', lcInfo: 'lc', reviews: 'reviews', legit: 'legit', dailyStats: 'dailyStats', stats: 'stats',
    client: 'clientPanel', inviteTop: 'inviteTop', proposals: 'proposals', seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── CENNIK ─────────────
  // Ceny i produkty zmieniasz na Discordzie: Panel Ownera → Ceny I Produkty. To, co jest w „start”, bot wrzuca tylko raz – przy pierwszym /setup (ceny są przykładowe).
  katalog: {
    maxOrder: 10000, // największe zamówienie w PLN
    maxSztuk: 100, // tyle sztuk jednego produktu na raz
    naStrone: 4, // ile produktów na jednej stronie oferty (więcej nie wejdzie w limit wiadomości Discorda)
    wyniki: 4, // ile produktów pokazuje „Wyszukaj Produkt”
    photos: 5, // ile zdjęć może mieć produkt (np. szafka konta)
    photoMb: 5, // największe zdjęcie w MB
    // skróty, które rozumie wyszukiwarka
    alias: { fn: 'fortnite', fort: 'fortnite', vbucksy: 'vbucks', vbucki: 'vbucks', vb: 'vbucks', bp: 'karnet', skin: 'skin', skiny: 'skin', skinow: 'skin', skinami: 'skin', mc: 'minecraft', val: 'valorant', valo: 'valorant', rbx: 'roblox', robuxy: 'robux', gta: 'gta' },
    // ikonki do wyboru przy nowej kategorii i ofercie (max 25)
    icons: [
      ['p_konta', 'Pad'], ['p_skiny', 'Koszulka'], ['p_og', 'Korona'], ['p_vbucks', 'Monety'], ['p_losowe', 'Kostka'], ['p_karnet', 'Karnet'], ['p_crew', 'Ekipa'], ['p_gry', 'Joystick'], ['p_minecraft', 'Minecraft'], ['p_roblox', 'Roblox'],
      ['p_valorant', 'Celownik'], ['p_steam', 'Steam'], ['p_auto', 'Auto'], ['konto', 'Konto'], ['klucz', 'Klucz'], ['prezent', 'Prezent'], ['gwiazda', 'Gwiazda'], ['ogien', 'Ogień'], ['pudelko', 'Paczka'], ['karta', 'Karta'], ['logo', 'VanilaStore'],
    ],
    // [kategoria, ikonka, [[oferta, ikonka, [[produkt, co zawiera, cena, sztuki (brak = bez limitu)]…]]…]]
    start: [
      ['Konta Fortnite', 'p_konta', [
        ['Konta Ze Skinami', 'p_skiny', [
          ['Konto 10-49 Skinów', 'Skiny z kilku sezonów', 40], ['Konto 50-99 Skinów', 'Skiny z wielu sezonów', 90], ['Konto 100-199 Skinów', 'Skiny, kilofy i emotki', 160], ['Konto 200+ Skinów', 'Pełna szafka skinów', 300],
        ]],
        ['Konta OG', 'p_og', [['Konto OG Rozdział 1', 'Skiny z rozdziału 1', 250], ['Konto OG Z Rzadkim Skinem', 'Skin do wyboru na tickecie', 400]]],
        ['Konta Z V-Bucksami', 'p_vbucks', [['Konto 1000 V-Bucks', '', 25], ['Konto 2800 V-Bucks', '', 55], ['Konto 5000 V-Bucks', '', 90]]],
        ['Losowe Konta', 'p_losowe', [['Losowe Konto', 'Od 1 do 50 skinów', 15], ['Losowe Konto Premium', 'Od 30 do 150 skinów', 50]]],
      ]],
      ['V-Bucks', 'p_vbucks', [
        ['Doładowania V-Bucks', 'p_vbucks', [['1000 V-Bucks', 'Doładowanie Twojego konta', 25], ['2800 V-Bucks', 'Doładowanie Twojego konta', 60], ['5000 V-Bucks', 'Doładowanie Twojego konta', 100], ['13500 V-Bucks', 'Doładowanie Twojego konta', 240]]],
      ]],
      ['Dodatki Fortnite', 'prezent', [
        ['Karnet Bojowy', 'p_karnet', [['Karnet Bojowy', 'Karnet na aktualny sezon', 25]]],
        ['Fortnite Crew', 'p_crew', [['Fortnite Crew 1 Miesiąc', 'Subskrypcja na 30 dni', 35]]],
        ['Skiny Na Prezent', 'prezent', [['Skin Do 800 V-Bucks', 'Skin wysłany jako prezent', 15], ['Skin Do 1500 V-Bucks', 'Skin wysłany jako prezent', 28], ['Skin Do 2000 V-Bucks', 'Skin wysłany jako prezent', 36]]],
      ]],
      ['Konta Do Innych Gier', 'p_gry', [
        ['Valorant', 'p_valorant', [['Konto Valorant Ze Skinami', 'Skiny do broni', 60], ['Konto Valorant Ranked Ready', 'Odblokowane rankedy', 20]]],
        ['Minecraft', 'p_minecraft', [['Konto Minecraft Premium', 'Java i Bedrock', 60]]],
        ['Roblox', 'p_roblox', [['Konto Roblox Z Robuxami', '1000 Robuxów', 45]]],
        ['Steam', 'p_steam', [['Konto Steam Z GTA V', 'Pełny dostęp do konta', 50]]],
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
    ownCategory: true, // ticket przejęty przez sprzedawcę idzie do jego kategorii („🛒︲VɑnιlɑStorε × Fala”) – bot tworzy ją sam
    claimedCategory: 'tkClaimed', // a przejęty przez resztę ekipy – tutaj ('' = zostaje, gdzie był); po „Odprzejmij” każdy wraca do swojej
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – nie działa, gdy klient kliknął „Ping” pod danymi do płatności
    pingCooldownMin: 5, // jak często klient może kliknąć „Ping” pod danymi do płatności
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Zamówienie Wydane” screen jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Użytkownik nigdy. Dopisz 'seller', jeśli sprzedawcy też mają zamykać.
    closeBy: ['mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („🛒︲zakup-nick”) • own: true = formularz jest w osobnym module • hidden: true = nie ma jej w menu na #stwórz-ticket (ma swój przycisk)
    // sellers: false = sprzedawcy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj Sprzedawców”
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; icon = ikonka wiersza w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zamowienie', label: 'Zamówienie', menu: 'Chcę Coś Kupić', text: 'Konta, V-Bucks i reszta cennika', short: 'zakup', emoji: 'koszyk', chEmoji: '🛒', category: 'tkOrder', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', menu: 'Potrzebuję Pomocy', text: 'Masz pytanie albo problem? Pisz!', short: 'pomoc', emoji: 'support', chEmoji: '🛟', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        questions: [{ id: 'text', icon: 'olowek', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie wiem, które konto wybrać', max: 900 }] },
      { id: 'reklamacja', label: 'Reklamacja', menu: 'Coś Nie Działa', text: 'Konto nie śmiga? Naprawimy to!', short: 'reklamacja', emoji: 'gwarancja', chEmoji: '♻️', category: 'tkHelp', notify: ['support', 'seller'],
        questions: [
          { id: 'co', icon: 'koszyk', label: 'Co Nie Działa?', short: 'Produkt', placeholder: 'np. Konto 100-199 Skinów', max: 120 },
          { id: 'kiedy', icon: 'kalendarz', label: 'Kiedy Kupione?', placeholder: 'np. 3 dni temu u @sprzedawca', max: 100 },
          { id: 'opis', icon: 'olowek', label: 'Co Się Dzieje?', short: 'Opis', style: 'paragraph', placeholder: 'np. hasło przestało pasować', max: 900 },
        ] },
      { id: 'sprzedaj', label: 'Sprzedaj Konto', menu: 'Chcę Sprzedać Konto', text: 'Odkupimy Twoje konto z gry', short: 'skup', emoji: 'pieniadze', chEmoji: '💰', category: 'tkOrder', notify: ['seller'],
        questions: [
          { id: 'gra', icon: 'p_gry', label: 'Jaka Gra?', short: 'Gra', placeholder: 'np. Fortnite', max: 60 },
          { id: 'zawiera', icon: 'p_skiny', label: 'Co Jest Na Koncie?', short: 'Na Koncie', style: 'paragraph', placeholder: 'np. 120 skinów, 2 skiny OG, 1500 V-Bucks', max: 600 },
          { id: 'email', icon: 'klucz', label: 'Oddajesz Pierwszego Maila?', short: 'Pierwszy Mail', type: 'select', options: ['Tak', 'Nie'] },
          { id: 'cena', icon: 'pieniadze', label: 'Ile Chcesz Za Konto?', short: 'Oczekiwana Kwota', placeholder: 'np. 100 PLN', max: 60 },
        ] },
      { id: 'nagroda', label: 'Odbiór Nagrody', menu: 'Odbieram Nagrodę', text: 'Konkurs wygrany? Zgarnij swoje!', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkHelp', notify: ['support'],
        questions: [
          { id: 'co', icon: 'prezent', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. 1000 V-Bucks z konkursu', max: 120 },
          { id: 'skad', icon: 'info', label: 'Skąd Jest?', placeholder: 'np. konkurs albo nagroda za zaproszenia', max: 100 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', menu: 'Zgłaszam Oszusta', text: 'Ktoś Cię oszukał? Zgłoś to!', short: 'oszust', emoji: 'oszust', chEmoji: '🥷', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', icon: 'oszust', label: 'Kto Oszukał? (Nick Albo ID)', short: 'Oszust', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', icon: 'olowek', label: 'Co Się Stało?', short: 'Opis', style: 'paragraph', placeholder: 'np. konto wróciło do starego właściciela', max: 900 },
        ] },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '⛔', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', icon: 'olowek', label: 'Dlaczego Mamy Zdjąć Wpis?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @sprzedawca x1 Co Zostało Kupione [Metoda Płatności] [Kwota {currency}]',
    example: '+rep @sprzedawca x1 Konto 120 Skinów [Blik] [160.00 {currency}]',
    webhook: true, // dobry LC bot wrzuca jeszcze raz z nickiem i awatarem klienta (nikt go już nie zmieni ani nie skasuje); false = zostaje wiadomość klienta
    reaction: '✅', // reakcja bota pod dobrym LC (bot daje swoją emotkę „legit”, a jak jej brak – tę)
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // sprzedawca dostaje PV przy każdym LC na siebie
    remindH: 12, // po tylu h od wydania zamówienia bot przypomina klientowi o legit checku (0 = bez przypomnienia)
    closeH: 24, // …a po tylu h ticket zamyka się sam, nawet bez legit checka
  },
  // ───────────── ZAZNACZ REAKCJĘ (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 1, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: { everyMin: 5 }, // co ile minut odświeżają się #dzienne-lc, #statystyki i liczniki na górze serwera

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
    top: 10, // ile osób na #topka-zaproszeń
  },

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba łącznie wydać) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 1 }, // po pierwszym zakupie
    { key: 'regular', min: 150 },
    { key: 'vip', min: 400 },
    { key: 'legend', min: 1000 },
  ],

  // ───────────── EKIPA ─────────────
  team: {
    ladder: ['owner', 'coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi od najwyższej (kto kogo może awansować)
    manage: ['coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi, które dają /awans i /degradacja (sprzedawców dodaje Panel Ownera)
  },

  // ───────────── SPRZEDAWCY ─────────────
  // Limit = największe zamówienie, jakie sprzedawca może wziąć (Panel Ownera → Zmień Limit Sprzedawcy). Bot dopisuje go do nicku: „Fala [ MAX 100 PLN ]”.
  sellers: {
    nick: ' [ MAX {limit} ]', // dopisek w nicku ('' = bot nie rusza nicków)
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
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: '**Zgarniaj** darmowe __konta__, zanim zrobi to **ktoś inny**!' },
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
      { title: 'Czat', lines: ['Czat to __nie rynek__ - zakupy tylko na ticketach.', 'Bez __linków__ i pingowania wszystkich.', 'Problem? Pisz na __tickecie__, nie na PV.'] },
      { title: 'Tickety', lines: ['Najwyżej `{maxOpen}` __naraz__.', 'Pusty ticket dla żartu = __przerwa__.', 'Ticket zamyka tylko __administracja__.'] },
      { title: 'Konkursy I Reakcje', lines: ['Jedna osoba = __jedno konto__.', 'Fałszywe zaproszenia się __nie liczą__.', '„Nie legit” bez dowodu = __przerwa__ `{breakDays}`.'] },
    ] },
    { id: 'zakupy', title: 'Regulamin Zakupów', text: 'Płatność, odbiór i reklamacje', icon: 'koszyk', pages: [
      { title: 'Przed Zakupem', lines: ['Kupujesz tylko przez __ticket__.', 'Cenę widzisz __przed wpłatą__.', 'Sprawdź, co konto __zawiera__.', 'Masz pytanie? Zadaj je __przed zakupem__.'] },
      { title: 'Płatność', lines: ['Płacisz tylko na dane z __ticketa__.', 'Najpierw __wpłata__, potem produkt.', 'Wyślij dokładnie __ustaloną kwotę__.', 'Cofnięta wpłata = __blacklista__.'] },
      { title: 'Po Zakupie', lines: ['Sprawdź konto __od razu__.', 'Zmień __hasło__ i maila.', 'Nie oddawaj konta __nikomu__.', 'Zostaw __legit checka__.'] },
      { title: 'Reklamacje', lines: ['Zgłaszasz je na __tickecie__.', 'Dodaj __screen__ albo nagranie.', 'Nie dostarczymy? Oddajemy __całą wpłatę__.', 'Ban za __cheaty__ to nie reklamacja.'] },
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
      noSeller: 'To jest **tylko dla __sprzedawców__**.',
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
      body: '**Masz ochotę** na __nowe konto__ albo świeże **skiny**? Dzieli Cię od nich tylko szybka **__weryfikacja__**!',
      cta: '**Kliknij** przycisk **__poniżej__** - to __kilka sekund__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      body: '**Będąc** u nas na __serwerze__, **akceptujesz** nasz __regulamin__. **Zerknij**, zanim coś __kupisz__!',
      cta: '**Wybierz** regulamin z listy **__poniżej__**!',
      placeholder: 'Wybierz rodzaj regulaminu!',
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #powitania i #zaproszenia
      check: 'Sprawdź __nasz__ regulamin',
      open: 'Otwórz',
      note: 'Zanim coś __kupisz__ - obczaj __nasz__ **regulamin**.',
    },
    welcome: {
      title: 'Nowa Osoba',
      body: '**Hejka {user}**! Super, że **wpadasz** na __nasz serwer__!',
      body2: '**Rozgość się** i zerknij na {channel} - świeże __konta__ już **czekają**!',
      remind: '**Pamiętaj**, że __łamanie__ **regulaminu** może skończyć się __lotą__.',
    },
    invites: {
      title: 'Zaproszenie',
      known: '{user} **dołącza na serwer**, a __zaprasza__ **{inviter}**, na koncie ma już {n}!',
      unknown: '{user} **dołącza na serwer**, ale __nie wiadomo__, z czyjego **zaproszenia**.',
      fake: '{user} **dołącza na serwer** od **{inviter}**, ale to __świeże konto__, więc **zaproszenie** się **__nie liczy__**.',
      hope: '**Mamy nadzieję**, że **__znajdziesz__** u nas swoje __wymarzone konto__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      body: '**Kto** zaprosił do nas __najwięcej osób__? A może **chcesz sprawdzić** __swoje__ **zaproszenia**?',
      cta: '**Kliknij** przycisk **__poniżej__** i zobacz swoje __miejsce__!',
      button: 'Kliknij i sprawdź zaproszenia!',
    },
    products: {
      title: 'Cennik',
      body: '**Szukasz** konta z __grubą szafką__? A może **brakuje Ci** __V-Bucksów__ na nowego **skina**?',
      cta: '**Wybierz** kategorię **__poniżej__** i zobacz __całą ofertę__!',
      placeholder: 'Wybierz interesującą Cię kategorię!',
      from: 'od {price}', // przy kategorii i ofercie: najniższa cena
      soon: 'Wkrótce nowa dostawa',
      search: 'Szukaj Produktu',
      // widoki po kliknięciu (prywatne)
      offersPlaceholder: 'Wybierz ofertę z listy!',
      buy: 'Kup Teraz',
      reserved: 'Rezerwacja', // ktoś ma to właśnie na tickecie
      sold: 'Sprzedane',
      photos: 'Zobacz Zdjęcia',
      back: 'Wróć',
      gone: '**Tego** już __nie ma__ w cenniku.',
      none: '**Na razie** jest tu __pusto__. Zajrzyj __za chwilę__!',
      reservedLong: '**Ktoś** ma to już na __tickecie__. Zajrzyj **za chwilę**!',
      soldLong: '**To konto** już się __sprzedało__. Zobacz **resztę** cennika!',
      notFound: '**Nie mamy** nic takiego jak {q}. **Zapytaj** na __tickecie__ - może coś __znajdziemy__!',
    },
    payments: {
      title: 'Metody Płatności',
      body: '**BLIK, krypto** czy __PayPal__? Płacisz tak, jak Ci **__wygodnie__**!',
      cta: '**Wybierz** coś na {channel} i __leć__ na **ticket**!',
      fee: '{pct}% Prowizji',
      min: ', min. {min}',
      // karta z danymi sprzedawcy na tickecie
      data: 'Płatność',
      seller: 'Dane **sprzedawcy**: {seller}',
      copy: 'Kopiuj',
      ping: 'Ping',
    },
    tickets: {
      title: 'Tickety',
      body: '**Upatrzone** już jakieś __konto__? A może **coś nie śmiga** i szukasz __pomocy__?',
      cta: '**Wybierz** kategorię **__poniżej__**, a my **zajmiemy się __resztą__**!',
      placeholder: 'Wybierz interesującą Cię kategorię!',
    },
    lc: { title: 'Legit Check' },
    reviews: {
      title: 'Wystaw Opinię',
      body: '**Konto** __śmiga__ jak trzeba? **Powiedz** innym, jak **__Ci się u nas__** podobało!',
      cta: '**Kliknij** przycisk **__poniżej__** i oceń swoje __zakupy__!',
      button: 'Kliknij, aby wystawić opinię!',
      none: '**Opinię** wystawisz po swoim __pierwszym zakupie__!',
      pick: '**Wybierz** sprzedawcę, u którego były __zakupy__!',
      placeholder: 'Wybierz sprzedawcę z listy!',
    },
    client: {
      title: 'Panel Klienta',
      body: '**Ile kaski** poszło już u nas na __skiny__? A może **ciekawi Cię**, kto jest w __topce__ **klientów**?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
    proposals: {
      title: 'Propozycje',
      body: '**Masz pomysł**, co u nas __dodać__ albo **zmienić**? Może **brakuje Ci** jakiejś __gry__?',
      cta: '**Kliknij** przycisk **__poniżej__** i daj innym **__zagłosować__**!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    pings: {
      title: 'Wybierz Pingi',
      body: '**Nie chcesz** przegapić __konkursu__ albo nowej **dostawy** kont? Zgarnij swoje __pingi__ **poniżej**!',
      placeholder: 'Wybierz pingi, które Cię interesują!',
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
    stats: { title: 'Statystyki', thanks: '**Dzięki**, że __jesteście__ **z nami**!' },
    dailyStats: { title: 'Dzienne LC', thanks: '**Dzięki**, że __kupujecie__ **u nas**!' },
    blacklist: { title: 'Blacklista' },
    scam: { title: 'Oszust' },
    rynek: {
      title: 'Czat To Nie Rynek',
      body: '**Nie kupuj** i nie sprzedawaj na __czacie__ ani na **PV** - tam nikt Ci __nie pomoże__!',
      cta: '**Bezpieczne** zakupy robisz tylko na {channel}!',
    },
    automod: {
      links: '{user}, **linków** tu __nie wrzucamy__!',
      everyone: '{user}, **nie pingujemy** tu __wszystkich__!',
    },
    seller: {
      title: 'Panel Sprzedawcy',
      body: '**Ciekawi Cię**, ile już __sprzedane__? A może **trzeba zmienić** __dane__ do płatności?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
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
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
    owner: {
      title: 'Panel Ownera',
      body: '**Wpadło** nowe __konto__ do cennika? A może **chcesz dodać** kogoś do **__naszej ekipy__**?',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje!',
    },
  },
};
