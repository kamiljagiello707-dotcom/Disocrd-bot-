// 💧 Anatrade™︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (ceny, tickety, LC, opinie, zaproszenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// ❤️ czerwone emotki na ciemnym kafelku: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '💧', strzalki: '»', strzalka: '➡️', metki: '🏷️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '❤️', machanie: '👋', partner: '🤝', online: '🟢',
  pieniadze: '💵', cena: '🏷️', karta: '💳', blik: '📱', bank: '🏦', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', ltc: '🪙', krypto: '🪙', znizka: '🏷️', zwrot: '↩️',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗', koszyk: '🛒',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', gwarancja: '🛡️', ustawienia: '⚙️', odswiez: '🔄', przelacz: '🔀', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', klepsydra: '⏳', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  portfel: '👛', paragon: '🧾', kadra: '🤝', procent: '💯', megafon: '📢', gazeta: '📰', lupa: '🔍', wykres: '📈', lista: '🗒️', klucz: '🔑', obraz: '🖼️', wyjscie: '🚪',
  prezent: '🎁', kalkulator: '🧮', urlop: '🌴', zakaz: '🚫', paczka: '📦', mlotek: '🔨', zadanie: '☑️', konfetti: '🎉', worek: '💰', rakieta: '🚀', pomysl: '💡', kciuk: '👍', kciuk_dol: '👎',
  // ikonki trybów (cenniki) – pikselowe, bez ramki
  tryb_serce: '❤️', tryb_skrzynia: '📦', tryb_gwiazda: '⭐', tryb_wyspa: '🏝️', tryb_tron: '👑', tryb_donut: '🍩', tryb_cfg: '⚙️', tryb_moneta: '💰',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'Anatrade',
  slogan: 'Kaska MC',
  brandText: 'Anɑtrɑdε', // marka w tekście i stopce („© 2026 Anɑtrɑdε™ × Stwórz Ticket”)
  brandHeader: 'Anatrade', // marka w nagłówku w ramce (bot sam stylizuje litery: „Anɑtrɑdε™”)
  brandEmoji: '💧', // emotka sklepu: rangi, status, powitania i wszystko, co nie ma swojej emotki
  headerEmoji: 'panel', // 'panel' = każdy nagłówek ma swoją pasującą emotkę (🎫, 💳, 🎖️…) • 'sklep' = wszędzie 💧 (zmienisz to też w Panelu Ownera)
  headerLetters: 'stylizowane', // litery w nagłówku: 'stylizowane' („Lεgιt Chεck”) • 'kapitaliki' („ʟᴇɢɪᴛ ᴄʜᴇᴄᴋ”) • 'zwykle'
  menuEmoji: '💡', // emotka przy „Wybierz…” w menu
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi do 2. i 3. linii
  strip: true, // cienki pasek z logo na górze stałych paneli (false = bez paska)
  color: 0xe11d2e, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: '︲', // „📬︲zɑproszεnιɑ”
  ticketSep: '︲', // kanały ticketów „💸︲nick”, po przejęciu „🔒︲nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, którą płaci klient
  botNick: 'Anɑtrɑdε™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  autoAvatar: true, // bot sam ustawia sobie avatar z assets/avatar.png (false = zostaje ten z Developer Portal)

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',
  // 🔒 GUILD_ID w .env = jedyny serwer tego bota. Ktoś doda go gdzie indziej? Bot od razu stamtąd wychodzi i daje znać na #logi-serwera.

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI W NAGŁÓWKACH (w ramce działają tylko zwykłe emoji) ─────────────
  // tytuł wiadomości → emotka. Panele mają swoją w texts (pole emoji), kategorie ticketów w tickets.types (chEmoji), a logi biorą emotkę swojego kanału.
  // Czego nie ma nigdzie = emotka sklepu.
  headerEmojis: {
    Gotowe: '✅', Uwaga: '⚠️', Informacja: '💡', Komendy: '📖', Powiadomienie: '🔔', Przypomnienie: '⏰', Transkrypt: '📜', Screeny: '📸', Setup: '🛠️', 'Raport Dnia': '📈', 'Raport Tygodnia': '📈',
    'Legit Check': '🎖️', 'Potwierdź Zakup': '🎖️', 'Zakup Potwierdzony': '🎖️', 'Zgłoszony Problem': '⚠️', 'Sprawa Wyjaśniona': '✅', 'Legit Check Usunięty': '🗑️', 'Nowy Rekord': '🔥', 'Moje Zamówienia': '🧾', 'Twoje Statystyki': '📊', 'Statystyki Klienta': '📊', 'Topka Klientów': '🏆', 'Nowa Ranga': '🚀',
    'Przenieś Konto': '🔑', 'Konto Przeniesione': '🔑', Opinia: '🌟', Zaproszenia: '📬', 'Twoje Zaproszenia': '📬', 'Moje Nagrody': '🎁', 'Nowa Nagroda': '🎁', 'Co Można Trafić': '🎲', Trafione: '🎉', 'Kody Rabatowe': '🏷️',
    'Szybki Drop': '⚡', 'Drop Zakończony': '🏁', Konkurs: '🎉', Konkursy: '🎉', 'Konkurs Zakończony': '🏁', 'Wyniki Konkursu': '🏆', 'Nowa Osoba Wygrywa': '🏆', 'Wygrany Konkurs': '🏆', 'Moja Szansa': '🎲', Promocja: '🔥', Promocje: '🔥', 'Promocja Zakończona': '🏁', Restock: '📦',
    Propozycja: '💡', 'Propozycja Przyjęta': '✅', 'Propozycja Odrzucona': '❌', 'Sprawdź Osobę': '🔍', 'Zgłoszenie Przyjęte': '✅', 'Zgłoszenie Odrzucone': '❌', 'Brak Dowodu': '⏰', Dowody: '📸', Oszust: '🚨', Kary: '🔨', Przerwa: '⏳', Wyrzucenie: '🚪', Ban: '🔨', 'Zdjęty Ban': '🔓',
    Ticket: '🎫', 'Ticket Stworzony': '🎫', 'Ticket Przejęty': '🔒', 'Ticket Odprzejęty': '🔓', 'Ticket Zamknięty': '📁', 'Zamykanie Ticketa': '🔒', 'Ustawienia Ticketa': '⚙️', 'Klient Czeka': '⏰', Wezwanie: '📣', 'Dodana Osoba': '➕', 'Usunięta Osoba': '➖',
    'Zmień Kategorię': '🔀', 'Zmiana Kategorii': '🔀', 'Dane Do Płatności': '💳', 'Wpłata Klienta': '💸', 'Wpłata Przyjęta': '✅', 'Wpłata Odrzucona': '❌', 'Nowa Cena': '🏷️', 'Nowa Ilość': '🏷️', Wycena: '🏷️', 'Za Mało': '🏷️', 'Wycena Przyjęta': '✅', 'Wycena Odrzucona': '❌', 'Twoje CFG': '⚙️', 'Do Wypłaty': '💰', Zwrot: '↩️',
    Sprzedawca: '💼', Sprzedawcy: '💼', 'Nowy Sprzedawca': '💼', 'Wyrzucenie Sprzedawcy': '🚪', 'Koniec Współpracy': '🚪', Dyżur: '🟢', 'Zmiana Limitu': '💯', 'Limit Wykorzystany': '💯', 'Limit W Nicku': '✏️', 'Twoje Zamówienia': '🎫', 'Nierozliczone Sprzedaże': '🧾', 'Historia Rozliczeń': '🧾', 'Rozlicz Się': '🧾', Rozliczenie: '🧾',
    'Wpłata Sprzedawcy': '📥', 'Screeny Wpłaty': '📸', 'Płatność LTC': '🪙', Ostrzeżenie: '⚠️', 'Zdjęte Ostrzeżenie': '✅', 'Moje Zadania': '📌', Zadanie: '📌', 'Zadanie Zrobione': '✅', 'Zadanie Anulowane': '❌', 'Moje Urlopy': '🌴', Urlop: '🌴', 'Wniosek O Urlop': '🌴', 'Urlop Przyjęty': '🌴', 'Urlop Odrzucony': '🌴', 'Urlop Anulowany': '🌴', 'Koniec Urlopu': '🌴',
    'Nowa Osoba W Zespole': '🤝', Awans: '🚀', Degradacja: '📉', 'Zabrana Ranga': '🚪', 'Podanie Przyjęte': '✅', 'Podanie Odrzucone': '❌', 'Dodaj Cennik': '➕', 'Usuń Cennik': '🗑️',
  },

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'ana_', // nazwy emotek aplikacji: ana_ticket, ana_koszyk…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1200×350) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  // Każdy cennik ma swój: „cennik-<klucz trybu>.jpg”, a jak go nie ma (np. nowy tryb) – „cennik.jpg”.
  banners: {
    strip: baner('pasek'), // cienki pasek z logo (1200×100) na górze prywatnych kart: statystyki, kadra, zamówienia…
    verify: baner('weryfikacja'), rules: baner('regulamin'), welcome: baner('powitalnia'), cennik: baner('cennik'), tickets: baner('tickety'), zakup: baner('zakup'), cfg: baner('cfg'), pomoc: baner('pomoc'), payment: baner('platnosc'),
    lc: baner('lc'), reviews: baner('opinie'), invites: baner('zaproszenia'), inviteTop: baner('topka'), owner: baner('panel'), transcript: baner('transkrypt'),
    news: baner('ogloszenia'), promos: baner('promocja'), restock: baner('restock'), pings: baner('pingi'), payments: baner('metody'), kadra: baner('kadra'), legit: baner('reakcje'), stats: baner('statystyki'),
    blacklist: baner('blacklista'), scam: baner('oszusci'), calc: baner('kalkulator'), skup: baner('skup'), client: baner('panel-klienta'), giveaway: baner('konkurs'), drop: baner('losowanie'), quickDrop: baner('drop'), nagroda: baner('nagrody'),
    seller: baner('panel-sprzedawcy'), sellerRules: baner('regulamin-sprzedawcy'), payData: baner('dane-platnicze'), settlements: baner('rozliczenia'), percents: baner('procenty'),
    admin: baner('panel-admina'), vacations: baner('urlopy'), tasks: baner('zadania'), warns: baner('ostrzezenia'), rekrutacja: baner('rekrutacja'), changes: baner('zmiany'), ideas: baner('propozycje'), report: baner('raport'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['💧 {name} × {slogan}', '🎖️ Legit checki: {lc}', '🌟 Opinie: {reviews}', '👥 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // team = zespół (widzi komendy ekipy) • mod = dodatkowo komendy moderacji (/ban, /kick, /przerwa…) – resztę praw i tak pilnuje bot
  roles: [
    { key: 'owner', name: 'Właściciel', color: 0xffc21a, hoist: true, team: true, mod: true },
    { key: 'coowner', name: 'Współwłaściciel', color: 0xffd45c, hoist: true, team: true, mod: true },
    { key: 'admin', name: 'Administrator', color: 0xff4d5e, hoist: true, team: true, mod: true },
    { key: 'mod', name: 'Moderator', color: 0xff7a85, hoist: true, team: true, mod: true },
    { key: 'support', name: 'Support', color: 0xff9aa5, hoist: true, team: true },
    { key: 'trial', name: 'Okres Próbny', color: 0xffc4ca, hoist: true, team: true },
    { key: 'seller', name: 'Sprzedawca', color: 0xe11d2e, hoist: true, team: true },
    { key: 'duty', name: 'Na Dyżurze', color: 0x22c55e }, // sprzedawca, który teraz realizuje zamówienia (Panel Sprzedawcy → Dyżur) – bot pinguje najpierw te osoby
    { key: 'vacation', name: 'Urlop', color: 0x5eead4 }, // bot daje ją i zabiera sam (urlopy)
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot daje je sam po zamówieniu
    { key: 'legend', name: 'Legenda', color: 0xa855f7, hoist: true },
    { key: 'vip', name: 'VIP', color: 0xfacc15, hoist: true },
    { key: 'regular', name: 'Stały Klient', color: 0xfb923c, hoist: true },
    { key: 'client', name: 'Klient', color: 0xffd98a, hoist: true },
    { key: 'inv30', name: 'Zaproszenia 30+', color: 0xf59e0b },
    { key: 'inv15', name: 'Zaproszenia 15+', color: 0xfbbf24 },
    { key: 'inv5', name: 'Zaproszenia 5+', color: 0xfde68a },
    { key: 'member', name: 'Członek', color: 0x99aab5 },
    // pingi – każdy wybiera sam na #wybierz-pingi
    { key: 'pingNews', name: 'Ping Ogłoszenia', color: 0 },
    { key: 'pingPromo', name: 'Ping Promocje', color: 0 },
    { key: 'pingRestock', name: 'Ping Restock', color: 0 },
    { key: 'pingGiveaway', name: 'Ping Konkursy', color: 0 },
    { key: 'pingDrop', name: 'Ping Drop', color: 0 },
    { key: 'blacklisted', name: 'Blacklista', color: 0x4b5563 },
    { key: 'scammer', name: 'Oszust', color: 0x7f1d1d },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // was = dawne nazwy: kanał, który nadal tak się nazywa, bot przemianuje sam (Twoich własnych nazw nie rusza)
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      client = piszą klienci • seller / sellerWrite = sprzedawcy czytają / piszą • team / teamWrite = cały zespół czyta / pisze
  //      staff / staffWrite = administracja, moderatorzy i support czytają / piszą • mod = administracja i moderatorzy czytają
  //      admin = administracja czyta • owner = tylko właściciele • voice, teamVoice, staffVoice = kanały głosowe dla członków, zespołu i obsługi
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'start' },
      { key: 'rules', emoji: '📋', name: 'regulamin', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Informacje', type: 'public', channels: [
      { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      { key: 'promos', emoji: '🔥', name: 'promocje', type: 'public' },
      { key: 'restock', emoji: '📦', name: 'restock', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'wybierz pingi', type: 'public' },
      { key: 'payMethods', emoji: '💳', name: 'metody płatności', type: 'public' },
      { key: 'kadra', emoji: '👥', name: 'nasza kadra', type: 'public' },
      { key: 'recruit', emoji: '🤝', name: 'rekrutacja', type: 'public' },
      { key: 'legit', emoji: '📌', name: 'zaznacz reakcję', type: 'public', counter: 'legit', was: ['❓ czy legit'] },
      { key: 'stats', emoji: '📊', name: 'statystyki', type: 'public' },
      { key: 'blacklist', emoji: '⛔', name: 'blacklista', type: 'public' },
      { key: 'scam', emoji: '🚨', name: 'oszuści', type: 'public' },
      { key: 'ideas', emoji: '💡', name: 'propozycje', type: 'public' },
    ] },
    { key: 'catCennik', name: 'Cennik', type: 'public', channels: [] }, // kanały cenników robi bot – jeden na każdy tryb (config.cennik i Panel Ownera)
    { key: 'catShop', name: 'Sklep', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
      { key: 'lc', emoji: '🎖️', name: 'legit checki', type: 'public', counter: 'lc', was: ['✅ legit checks'] },
      { key: 'reviews', emoji: '🌟', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'calc', emoji: '🧮', name: 'kalkulator', type: 'public' },
      { key: 'buyback', emoji: '💰', name: 'sprzedaj itemy', type: 'public' },
    ] },
    { key: 'catClient', name: 'Strefa Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '👤', name: 'panel klienta', type: 'public' },
      { key: 'clientChat', emoji: '💎', name: 'czat klientów', type: 'client' },
    ] },
    { key: 'catFree', name: 'Darmowa Kaska', type: 'public', channels: [
      { key: 'giveaways', emoji: '🎉', name: 'konkursy', type: 'public' },
      { key: 'drop', emoji: '🎲', name: 'wylosuj zniżkę', type: 'public', was: ['🎁 drop'] },
      { key: 'inviteRewards', emoji: '🏅', name: 'nagrody za zaproszenia', type: 'public' },
    ] },
    { key: 'catInvites', name: 'Zaproszenia', type: 'public', channels: [
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
    ] },
    { key: 'catChat', name: 'Rozmowy', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'media', emoji: '📷', name: 'media', type: 'write' },
      { key: 'voice1', emoji: '🎙️', name: 'rozmowy 1', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🎙️', name: 'rozmowy 2', type: 'voice', voice: true },
    ] },
    { key: 'catSeller', name: 'Sprzedawcy', type: 'seller', channels: [
      { key: 'sellerNews', emoji: '📢', name: 'ogłoszenia sprzedawców', type: 'seller' },
      { key: 'sellerRules', emoji: '📋', name: 'regulamin sprzedawcy', type: 'seller' },
      { key: 'sellerPanel', emoji: '💼', name: 'panel sprzedawcy', type: 'seller' },
      { key: 'payData', emoji: '💳', name: 'dane płatnicze', type: 'team' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'seller' },
      { key: 'percents', emoji: '💯', name: 'procenty i limity', type: 'seller' },
      { key: 'sellerChat', emoji: '💬', name: 'czat sprzedawców', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', name: 'Zespół', type: 'team', channels: [
      { key: 'teamNews', emoji: '📣', name: 'ogłoszenia zespołu', type: 'team' },
      { key: 'teamChanges', emoji: '🔁', name: 'zmiany w ekipie', type: 'team', was: ['🔁 zmiany w zespole'] },
      { key: 'tasks', emoji: '📌', name: 'zadania', type: 'team' },
      { key: 'vacations', emoji: '🌴', name: 'urlopy', type: 'team' },
      { key: 'warns', emoji: '⚠️', name: 'ostrzeżenia', type: 'team' },
      { key: 'teamChat', emoji: '💬', name: 'czat zespołu', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🎙️', name: 'narada zespołu', type: 'teamVoice', voice: true },
    ] },
    { key: 'catAdmin', name: 'Administracja', type: 'staff', channels: [
      { key: 'admNews', emoji: '📢', name: 'ogłoszenia adm', type: 'staff' },
      { key: 'adminPanel', emoji: '⚙️', name: 'panel admina', type: 'admin' },
      { key: 'admChat', emoji: '💬', name: 'czat adm', type: 'staffWrite' },
      { key: 'settleAcc', emoji: '📥', name: 'wpłaty sprzedawców', type: 'admin' },
      { key: 'reports', emoji: '📈', name: 'raporty', type: 'admin' },
      { key: 'admVoice', emoji: '🎙️', name: 'narada adm', type: 'staffVoice', voice: true },
    ] },
    { key: 'catOwner', name: 'Właściciel', type: 'owner', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'transcripts', emoji: '📜', name: 'transkrypty', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'dowody', type: 'admin' },
      { key: 'logGeneral', emoji: '🗂️', name: 'logi ogólne', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '🎖️', name: 'logi lc', type: 'admin', was: ['✅ logi lc'] },
      { key: 'logInvites', emoji: '📬', name: 'logi zaproszeń', type: 'admin' },
      { key: 'logMoney', emoji: '💵', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi zespołu', type: 'admin' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logRewards', emoji: '🎁', name: 'logi nagród', type: 'admin' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkOrder', name: 'Tickety · Kaska', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkCfg', name: 'Tickety · CFG', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkSkup', name: 'Tickety · Skup', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkReward', name: 'Tickety · Nagrody', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkHelp', name: 'Tickety · Pomoc', roles: ['admin', 'mod', 'support', 'trial'] },
    { key: 'tkScam', name: 'Tickety · Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkRecruit', name: 'Tickety · Rekrutacja', roles: ['admin'] },
  ],
  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', pings: 'pings', payments: 'payMethods', kadra: 'kadra', recruit: 'recruit', legit: 'legit', stats: 'stats', blacklist: 'blacklist', scam: 'scam', ideas: 'ideas',
    tickets: 'tickets', reviews: 'reviews', calc: 'calc', skup: 'buyback', client: 'clientPanel', drop: 'drop', inviteRewards: 'inviteRewards', inviteTop: 'inviteTop',
    sellerRules: 'sellerRules', seller: 'sellerPanel', payData: 'payData', settlements: 'settlements', percents: 'percents',
    tasks: 'tasks', vacations: 'vacations', warns: 'warns', admin: 'adminPanel', owner: 'ownerPanel',
  },

  // ───────────── CENNIKI ─────────────
  // To wartości startowe – przy pierwszym /setup lecą do bazy, a potem zmieniasz je na Discordzie: Panel Ownera → wybierz cennik.
  // kind: kurs  = kaska „X$ za 1 PLN”: rate = kurs, big = lepszy kurs od kwoty bigFrom (PLN), min = najmniejsze zamówienie (PLN)
  //       lista = zwykłe pozycje z ceną w PLN (np. CFG)
  // icon = emotka przy nazwie, emoji = emotka w nazwie kanału
  cennik: {
    max: 20, // najwięcej cenników na serwerze
    maxOrder: 10000, // największe zamówienie w PLN (literówka typu „500kk” nie przejdzie)
    plnBare: 5000, // w tickecie sama liczba do tylu = PLN („50”), większa = kaska („550000”)
    list: [
      { key: 'anarchia-lifesteal', name: 'Anarchia Lifesteal', icon: 'tryb_serce', emoji: '❤️', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'anarchia-boxpvp', name: 'Anarchia BoxPvP', icon: 'tryb_skrzynia', emoji: '📦', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'minestar-lifesteal', name: 'Minestar Lifesteal', icon: 'tryb_gwiazda', emoji: '⭐', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'minestar-skypvp', name: 'Minestar SkyPvP', icon: 'tryb_wyspa', emoji: '🏝️', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'tronmc', name: 'TronMC', icon: 'tryb_tron', emoji: '👑', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'donutsmp', name: 'DonutSMP', icon: 'tryb_donut', emoji: '🍩', kind: 'kurs', rate: 10500, big: 11000, bigFrom: 100, min: 10 },
      { key: 'cfg', name: 'CFG', icon: 'tryb_cfg', emoji: '⚙️', kind: 'lista', items: [{ name: 'CFG Lifesteal', price: 10 }, { name: 'CFG BoxPvP', price: 10 }, { name: 'CFG SkyPvP', price: 10 }] },
    ],
    // ikonki do wyboru przy „Dodaj Cennik”
    icons: [
      { icon: 'tryb_moneta', emoji: '💰', name: 'Moneta' }, { icon: 'tryb_serce', emoji: '❤️', name: 'Serce' }, { icon: 'tryb_skrzynia', emoji: '📦', name: 'Skrzynia' }, { icon: 'tryb_gwiazda', emoji: '⭐', name: 'Gwiazda' },
      { icon: 'tryb_wyspa', emoji: '🏝️', name: 'Wyspa' }, { icon: 'tryb_tron', emoji: '👑', name: 'Tron' }, { icon: 'tryb_donut', emoji: '🍩', name: 'Donut' }, { icon: 'tryb_cfg', emoji: '⚙️', name: 'Zębatka' },
    ],
  },

  // ───────────── METODY PŁATNOŚCI ─────────────
  // To wartości startowe – na Discordzie włączasz je, wyłączasz i zmieniasz prowizję: Panel Ownera → Metody Płatności.
  // fee = prowizja w % (dolicza się sama do „Do Zapłaty”) • off: true = na start wyłączona • how = co klient ma zrobić (wtedy bot nie potrzebuje danych sprzedawcy)
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'kodblik', name: 'Kod BLIK', emoji: 'blik', fee: 0, off: true, how: 'Wyślij kod BLIK na tym tickecie' },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'revolut', name: 'Revolut', emoji: 'karta', fee: 0, off: true },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 0 },
    { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 0, off: true },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'krypto', name: 'Inne Krypto', emoji: 'krypto', fee: 0, off: true },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – opłacone zamówienia się nie zamykają
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Kaska Wydana” screen wpłaty jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Członek nigdy. Dopisz 'seller', jeśli sprzedawcy też mają zamykać.
    closeBy: ['mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // own: true = formularz jest w osobnym module (zakup.js) • hidden: true = nie ma jej w menu „Stwórz Ticket” (ma swój panel)
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zakup', label: 'Zakup Kaski', emoji: 'pieniadze', chEmoji: '💸', category: 'tkOrder', banner: 'zakup', notify: ['seller'], order: true, own: true },
      { id: 'cfg', label: 'Zakup CFG', emoji: 'folder', chEmoji: '⚙️', category: 'tkCfg', banner: 'cfg', notify: ['seller'], order: true, own: true },
      { id: 'skup', label: 'Sprzedaj Itemy', emoji: 'worek', chEmoji: '💰', category: 'tkSkup', banner: 'skup', notify: ['seller'], own: true },
      { id: 'nagroda', label: 'Odbiór Nagrody', emoji: 'prezent', chEmoji: '🎁', category: 'tkReward', banner: 'nagroda', notify: ['seller'], own: true },
      { id: 'pomoc', label: 'Pomoc', emoji: 'support', chEmoji: '❓', category: 'tkHelp', banner: 'pomoc', notify: ['support'],
        questions: [
          { id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie doszła mi kaska', max: 900 },
          { id: 'code', label: 'ID Ticketa (Opcjonalnie)', short: 'ID Ticketa Z Zakupu', placeholder: 'np. Kq7TzR2mWx', required: false, max: 20 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', emoji: 'uwaga', chEmoji: '🚨', category: 'tkScam', banner: 'scam', notify: ['mod'], own: true },
      { id: 'rekrutacja', label: 'Rekrutacja', emoji: 'partner', chEmoji: '💼', category: 'tkRecruit', banner: 'rekrutacja', notify: ['admin'], own: true, hidden: true },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  // Po „Kaska Wydana” bot sam wystawia kartę na #legit-checki, a klient ją potwierdza albo zgłasza problem.
  lc: {
    confirmH: 24, // tyle godzin klient ma na potwierdzenie – potem karta dostaje „bez gwarancji” (zmienisz to w Panelu Ownera)
    remindH: 6, // tyle godzin przed końcem bot przypomina klientowi (0 = bez przypomnienia)
    notifySeller: true, // sprzedawca dostaje PV, gdy klient potwierdzi zakup albo zgłosi problem
  },
  // ───────────── ZAZNACZ REAKCJĘ (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 7, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  // raporty na #raporty: co noc podsumowanie wczoraj, a w wybrany dzień tygodnia (0 = niedziela, 1 = poniedziałek…) cały tydzień
  daily: { hour: 0, minute: 5, weekDay: 1 },

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko klient (ranga Klient albo zrealizowane zamówienie)
    cooldownH: 24,
    reaction: '❤️',
  },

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
    rewards: [{ at: 5, role: 'inv5' }, { at: 15, role: 'inv15' }, { at: 30, role: 'inv30' }], // rangi za zaproszenia – bot daje je sam
  },

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba wydać łącznie) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 0 }, // po pierwszym zamówieniu
    { key: 'regular', min: 100 },
    { key: 'vip', min: 300 },
    { key: 'legend', min: 1000 },
  ],

  // ───────────── ZESPÓŁ ─────────────
  team: {
    kadra: ['owner', 'coowner', 'admin', 'mod', 'support', 'trial', 'seller'], // kto jest na #nasza-kadra (od najwyższej rangi)
    recruit: ['seller', 'support', 'mod', 'trial'], // rangi do wyboru przy „Przyjmij Do Zespołu”
    manage: ['admin', 'mod', 'support', 'trial'], // rangi, które daje i zabiera /ranga (sprzedawcę dodaje /sprzedawca)
  },
  // ───────────── REKRUTACJA ─────────────
  // open = czy stanowisko jest na start otwarte (potem: Panel Admina → Rekrutacja) • role = ranga po przyjęciu • about = szare zdanie na panelu • questions: max 5
  recruit: {
    cooldownDays: 7, // po odrzuconym podaniu następne można wysłać dopiero po tylu dniach
    positions: [
      { id: 'seller', name: 'Sprzedawca', icon: 'pieniadze', role: 'seller', open: true, about: 'Zapytamy o __zapas kaski__, **legit checki** i **czas**.',
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 17', max: 2 },
          { id: 'zapas', label: 'Ile Kaski Masz Na Start?', short: 'Kaska Na Start', placeholder: 'np. 5kk Anarchia Lifesteal, 2kk DonutSMP', max: 200 },
          { id: 'lc', label: 'Ile Masz Legit Checków?', short: 'Legit Checki', placeholder: 'np. 80 na serwerze X', max: 200 },
          { id: 'czas', label: 'Ile Czasu Masz Dziennie?', short: 'Czas Dziennie', placeholder: 'np. 3-4 h, głównie wieczorem', max: 100 },
          { id: 'why', label: 'Kilka Zdań O Sobie', short: 'O Sobie', style: 'paragraph', placeholder: 'np. szybko odpisuję i znam wszystkie tryby', max: 700 },
        ] },
      { id: 'support', name: 'Support', icon: 'support', role: 'support', open: true, about: 'Zapytamy o __wiek__, **doświadczenie** i kilka zdań **o Tobie**.',
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 16', max: 2 },
          { id: 'czas', label: 'Ile Czasu Masz Dziennie?', short: 'Czas Dziennie', placeholder: 'np. 2 h po szkole', max: 100 },
          { id: 'exp', label: 'Doświadczenie', style: 'paragraph', placeholder: 'np. pół roku na supporcie innego sklepu', max: 700 },
          { id: 'why', label: 'Kilka Zdań O Sobie', short: 'O Sobie', style: 'paragraph', placeholder: 'np. spokojnie tłumaczę i lubię pomagać', max: 700 },
        ] },
      { id: 'mod', name: 'Moderator', icon: 'tarcza', role: 'mod', open: false, about: 'Zapytamy o __wiek__, **doświadczenie** i **trudną sytuację** na czacie.',
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 18', max: 2 },
          { id: 'czas', label: 'Ile Czasu Masz Dziennie?', short: 'Czas Dziennie', placeholder: 'np. 3 h, także w weekendy', max: 100 },
          { id: 'exp', label: 'Doświadczenie', style: 'paragraph', placeholder: 'np. moderacja na serwerze 2000 osób', max: 700 },
          { id: 'sytuacja', label: 'Ktoś Spamuje I Wyzywa. Co Robisz?', short: 'Trudna Sytuacja', style: 'paragraph', placeholder: 'np. najpierw ostrzeżenie, potem przerwa', max: 700 },
        ] },
    ],
  },
  vacation: { daysPerMonth: 7, maxAheadDays: 60 }, // ile dni urlopu w miesiącu i na ile dni do przodu można go wpisać
  // ostrzeżenia: ważne przez expireDays; punish = co bot robi sam po tylu ostrzeżeniach (osobom spoza zespołu)
  warns: { expireDays: 30, punish: [{ at: 3, action: 'timeout', minutes: 60 }, { at: 5, action: 'timeout', minutes: 1440 }, { at: 7, action: 'kick' }] },

  // ───────────── SPRZEDAWCY ─────────────
  sellers: {
    nickFormat: '{nick} [LIMIT {limit}]', // nick sprzedawcy – ustawia go i pilnuje bot
    defaultLimit: 200, // podpowiedź przy dodawaniu (PLN)
    maxWarns: 3, // po tylu ostrzeżeniach bot sam wyrzuca sprzedawcę z ekipy (0 = nigdy)
    dutyH: 6, // dyżur sprzedawcy sam kończy się po tylu godzinach
    minFee: 0, // najmniejsza opłata za rozliczenie w PLN, np. 5 = nawet za jedną małą sprzedaż oddaje się 5 PLN (zmienisz to w Panelu Ownera)
    sharePct: 90, // ile % z każdego zamówienia zostaje u sprzedawcy (reszta jest do oddania) – zmienisz to w Panelu Ownera
    remindDay: 1, // przypomnienie o rozliczeniu: 0 = niedziela, 1 = poniedziałek…
    remindHour: 18,
    payMethods: ['BLIK', 'Przelew', 'PayPal', 'PSC'], // inne metody niż LTC (administracja sprawdza je ręcznie)
  },
  // ───────────── ROZLICZENIA LTC ─────────────
  ltc: {
    address: env.LTC_ADDRESS || '', // adres, na który sprzedawcy oddają Twoją część (.env albo Panel Ownera → Ustawienia)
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
    { role: 'pingRestock', label: 'Restock', emoji: 'paczka', text: '**Znasz** od razu każdą __nową dostawę__ i świeży **stan** kaski.' },
    { role: 'pingPromo', label: 'Promocje', emoji: 'procent', text: '**Więcej** kaski za te same __złotówki__ - ale **krótko**.' },
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'konfetti', text: '**Darmowa** kaska do zgarnięcia __jednym kliknięciem__.' },
    { role: 'pingDrop', label: 'Drop', emoji: 'prezent', text: '**Szybkie** dropy - kto __pierwszy__, ten **lepszy**.' },
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Nowe** tryby, godziny i __zmiany__ na **serwerze**.' },
  ],

  // ───────────── PROPOZYCJE ─────────────
  ideas: { cooldownH: 12 }, // jak często jedna osoba może dodać propozycję

  // ───────────── PROMOCJE I KODY RABATOWE ─────────────
  // przy kasce % = więcej kaski za tę samą cenę, przy rzeczach z ceną (CFG) % = niższa cena
  promos: { maxPct: 50, minMinutes: 10, maxDays: 30 },
  codes: { maxPct: 50, prefix: 'ANA-' }, // prefix = początek osobistych kodów z dropa

  // ───────────── KONKURSY ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── DROP (chance = szansa w %) ─────────────
  drop: {
    cooldownH: 24,
    minAccountDays: 7, // młodsze konta nie losują
    codeValidH: 72, // tyle ważny jest kod wylosowany z dropa
    rewards: [
      { id: 'pusto', type: 'nic', label: 'Pusto', chance: 70 },
      { id: 'kod5', type: 'kod', pct: 5, label: 'Kod Na 5%', chance: 18 },
      { id: 'kod10', type: 'kod', pct: 10, label: 'Kod Na 10%', chance: 8 },
      { id: 'kasa25', type: 'kasa', kasa: 25000, label: '25 000$', chance: 3 },
      { id: 'kasa100', type: 'kasa', kasa: 100000, label: '100 000$', chance: 1 },
    ],
  },
  // ───────────── NAGRODY ─────────────
  rewards: { validDays: 14 }, // tyle dni nagroda czeka na odbiór (drop, konkurs, zaproszenia)
  inviteRewards: [{ at: 5, kasa: 25000 }, { at: 15, kasa: 100000 }, { at: 30, kasa: 250000 }], // za ile zaproszeń ile kaski (każdy próg raz)

  // ───────────── BLACKLISTA ─────────────
  blacklist: { onJoin: 'role' }, // osoba z listy na serwerze: role = traci dostęp i dostaje rangę Blacklista • kick • ban • nic

  // ───────────── LOGI SERWERA (false = wyłączone) ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  // Dział = title + icon (emotka z góry pliku) + punkty (krótko: 3–6 słów). Wstawki bot bierze z ustawień, więc regulamin zawsze się zgadza:
  // {lcH} czas na potwierdzenie zakupu • {proofMin} i {breakDays} reakcja bez dowodu • {rewardDays} ważność nagrody • {maxOpen} ile ticketów naraz
  // (bot sam odmienia: „2 otwarte tickety”, „14 dni”, „3 ostrzeżenia”)
  // Dział „Kary” bot dopisuje sam z config.warns.
  rules: [
    { title: 'Serwer', icon: 'osoby', lines: ['Szanuj __innych__ - bez wyzwisk i prowokacji.', 'Bez __spamu__, floodu i reklam.', 'Reklama na PV = __ban__.', 'Nie podszywaj się pod __naszą ekipę__.', 'Obowiązuje regulamin __Discorda__.'] },
    { title: 'Tickety', icon: 'ticket', lines: ['Kupujesz i sprzedajesz tylko na __tickecie__.', 'Najwyżej `{maxOpen}` __naraz__.', 'Pusty ticket dla żartu = __ostrzeżenie__.', 'Ticket zamyka tylko __administracja__.'] },
    { title: 'Płatności', icon: 'portfel', lines: ['Płacisz tylko na dane z __ticketa__.', 'Najpierw __wpłata__, potem kaska.', 'Wyślij __screen__ potwierdzenia.', 'Wpłacasz ze __swojego__ konta.', 'Cofnięta wpłata = __blacklista__.'] },
    { title: 'Zakupy', icon: 'koszyk', lines: ['Podaj dobry __nick w grze__ i tryb.', 'Sprawdź kaskę __od razu__ po odbiorze.', 'Nie gadaj o zakupie na __czacie gry__.', 'Za bana na serwerze gry __nie odpowiadamy__.'] },
    { title: 'Legit Check I Gwarancja', icon: 'legit', lines: ['Po zakupie masz `{lcH}` na __potwierdzenie__.', 'Potwierdzony zakup = __gwarancja__.', 'Po czasie zakup jest __bez gwarancji__.', 'Problem? Kliknij __Coś Nie Gra__.', 'Fałszywe zgłoszenie = __ostrzeżenie__.'] },
    { title: 'Zwroty', icon: 'zwrot', lines: ['Nie wydamy kaski? Oddajemy __całą wpłatę__.', 'Zwrot idzie tą samą __metodą__.', 'Wydanej kaski __nie zwracamy__.', 'Zły nick w tickecie = __bez zwrotu__.'] },
    { title: 'Skup', icon: 'worek', lines: ['Najpierw __itemy__, potem wypłata.', 'Liczy się wycena z __ticketa__.', 'Itemy z dupe = __ban__.'] },
    { title: 'Nagrody', icon: 'prezent', lines: ['Jedna osoba = __jedno konto__.', 'Na __odbiór__ masz `{rewardDays}`.', 'Fałszywe zaproszenia się __nie liczą__.', 'Reakcja „nie legit” bez dowodu = __przerwa__ `{breakDays}`.'] },
  ],
  // ostatnie punkty działu „Kary” (te z liczbami ostrzeżeń bot dopisuje sam)
  rulesPunish: ['Próba oszustwa = __ban__ na zawsze.', 'Kara jest nie fair? Otwórz __ticket__.'],

  // ───────────── REGULAMIN SPRZEDAWCY ({share} ile % zostaje u sprzedawcy, {maxWarns} po tylu ostrzeżeniach koniec współpracy) ─────────────
  sellerRules: [
    { title: 'Zamówienia', icon: 'koszyk', lines: ['Sprzedajesz tylko na __ticketach__.', 'Najpierw __wpłata__, potem kaska.', 'Zrób __screen__ wydanej kaski.', 'Odpisuj w __kilka minut__.', 'Po wydaniu kliknij __Kaska Wydana__.'] },
    { title: 'Legit Checki', icon: 'legit', lines: ['Kartę wystawia __bot__, nie Ty.', 'Przypomnij klientowi o __potwierdzeniu__.', 'Problem klienta załatwiasz __tego samego dnia__.', 'Podrobiony legit check = __koniec współpracy__.'] },
    { title: 'Rozliczenia', icon: 'paragon', lines: ['U Ciebie zostaje `{share}` z __zamówienia__.', 'Rozliczasz się __co tydzień__.', 'Pełny limit = najpierw __rozliczenie__.', 'Cen __nie zmieniasz__ na własną rękę.'] },
    { title: 'Kary', icon: 'mlotek', lines: ['`{maxWarns}` = __koniec współpracy__.', 'Handel poza serwerem = __koniec współpracy__.', 'Znikasz na dłużej? Weź __urlop__.'] },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body) + 1 szare zdanie na dole (cta). emoji = emotka w nagłówku.
  texts: {
    errors: {
      generic: 'Ups, **coś się wysypało**! Spróbuj __za chwilę__.',
      noDb: 'Baza **nie odpowiada**. Spróbuj __za minutę__.',
      noAdmin: 'To jest **tylko dla __administracji__**.',
      noOwner: 'To jest **tylko dla __właściciela__**.',
      noStaff: 'To jest **tylko dla __obsługi__**.',
      noMod: 'To jest **tylko dla __moderacji__**.',
      noSeller: 'To jest **tylko dla __sprzedawców__**.',
      noTeam: 'To jest **tylko dla __naszego zespołu__**.',
      noClose: 'Ticket zamyka **tylko __administracja__**.',
      closed: '**Zamówienia** są chwilowo __wstrzymane__. Wpadnij **później**!',
      blacklisted: 'Jesteś na naszej **__blackliście__**.',
      self: 'Na **swoim koncie** tego __nie zrobisz__.',
      cooldown: '**Wolniej!** Możesz znowu {when}.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
      old: 'To jest już **nieaktualne**. Zajrzyj na __nowy panel__!',
    },
    verify: {
      title: 'Weryfikacja',
      emoji: '✅',
      body: '**Cześć!** Kliknij przycisk __**poniżej**__, **odblokuj** wszystkie __kanały__ i **wbijaj** po __kaskę__!',
      cta: '**Spokojnie** - nie __dodamy__ Cię na żaden inny **serwer**!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      emoji: '📜',
      body: '**Będąc** na __naszym serwerze__ **akceptujesz** cały nasz **__regulamin__**! **Zajrzyj** do niego przed __pierwszym zakupem__, żeby nie było **niespodzianek**.',
      cta: '**Wybierz** dział, **który chcesz __przeczytać__**, poniżej!',
      placeholder: 'Wybierz dział, który chcesz przeczytać...',
      all: 'Cały Regulamin',
      // sekcja z przyciskiem na powitalni i #zaproszenia
      check: 'Sprawdź nasz regulamin',
      open: 'Sprawdź',
    },
    welcome: {
      title: 'Nowa Osoba',
      emoji: '👋',
      body: '**Siemka** {user}! Fajnie **Cię** u __nas widzieć__!',
      body2: '**Super**, że __wpadasz__! **Kaska** już na Ciebie czeka, więc __rozgość się__.',
      remind: '**Pamiętaj**, że za __łamanie__ naszego **regulaminu** można dostać __bana__.',
      rules: 'Zanim __zrobisz__ ticketa, **zerknij** na __nasz regulamin__ - to tylko **chwila**.',
      count: 'Dzięki! Jesteś {n}. osobą!',
    },
    // wygląd 1:1 jak na zdjęciu wzoru
    cennik: {
      title: 'CENNIK',
      below: '__jeżeli mniej niż__',
      above: '__jeżeli więcej niż__',
      min: '__Minimalna kwota zamówienia wynosi__ **{min}**.',
      list: '__Plik dostajesz__ na swoim **tickecie**.',
      soldOut: '**Chwilowo** brak __kaski__ na tym trybie.',
      soldOutList: '**Chwilowo** brak __pozycji__ do kupienia.',
      // tylko w trakcie promocji (ceny wyżej są już przeliczone)
      promo: '**Promocja** __+{pct}% kaski__, koniec {when}!',
      promoList: '**Promocja** __-{pct}% ceny__, koniec {when}!',
    },
    tickets: {
      title: 'Stwórz Ticket',
      emoji: '🎫',
      body: '**Brakuje Ci** __kaski__ na serwerze albo dobrego **CFG**? A może masz **pytanie** do **__administracji__**?',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **ogarniemy resztę**!',
      placeholder: 'Wybierz kategorię ticketa...',
    },
    lc: {
      title: 'Legit Check',
      emoji: '🎖️',
      confirm: 'Kliknij, aby potwierdzić zakup!',
      confirmSkup: 'Kliknij, aby potwierdzić wypłatę!',
      problem: 'Coś Nie Gra',
      reported: 'Problem Zgłoszony',
      confirmed: 'Zakup Potwierdzony',
      confirmedSkup: 'Wypłata Potwierdzona',
      ended: 'Czas Minął',
      // szary dopisek na karcie
      ok: '**Wszystko** potwierdzone - z __gwarancją__.',
      end: '**Czas** na potwierdzenie minął - __bez gwarancji__.',
      bad: '**Klient** zgłasza problem - __wyjaśniamy__ to.',
      // wiadomość na tickecie po wydaniu (przed „ask” stoi zdanie typu „Kaska jest już u Ciebie…”)
      wait: '**Ten zakup** czeka na __Ciebie__.',
      ask: '**Zgadza się** wszystko?',
      askCta: '**Czas** mija {when} - potem zakup jest __bez gwarancji__!',
      askCtaSkup: '**Czas** na potwierdzenie __mija__ {when}!',
      remind: '**Halo!** Twój zakup dalej czeka na __potwierdzenie__ - czas mija {when}!',
      remindSkup: '**Halo!** Twoja wypłata dalej czeka na __potwierdzenie__ - czas mija {when}!',
      // odpowiedzi
      thanks: '**Dzięki!** Zakup jest __potwierdzony__ i ma **gwarancję**.',
      thanksSkup: '**Dzięki!** Wypłata jest już __potwierdzona__.',
      sent: '**Sprawdzamy** to! Pisz do nas tutaj: {channel}',
      known: '**Wiemy** już o tym problemie - __sprawdzamy__ go.',
      removed: 'Ten legit check jest **już** __usunięty__.',
      notBuyer: 'Potwierdzić może to **tylko __klient__** z tej karty.',
      already: 'To jest już **__potwierdzone__**.',
      late: '**Czas** na potwierdzenie już __minął__.',
      none: '**Nic** nie czeka teraz na Twoje __potwierdzenie__.',
      pick: '**Który** zakup chcesz __potwierdzić__?',
    },
    reviews: {
      title: 'Wystaw Opinię',
      emoji: '🌟',
      body: '**Kaska** doszła bez __problemu__? **Daj znać** innym, jak się u nas __kupuje__!',
      cta: '**Każda** opinia to dla nas **__mega wsparcie__**!',
      button: 'Kliknij, aby wystawić opinię!',
    },
    invites: { rules: 'Zanim __zrobisz__ ticketa, **rzuć okiem** na __nasz regulamin__.' },
    inviteTop: {
      title: 'Topka Zaproszeń',
      emoji: '🏆',
      body: '**Kto** ściągnął do nas __najwięcej graczy__? **Zapraszaj** znajomych i zgarniaj **__rangi__**!',
      button: 'Sprawdź Swoje Zaproszenia',
    },
    owner: {
      title: 'Panel Ownera',
      emoji: '👑',
      body: '**Kurs** poszedł w __górę__? A może na którymś **trybie** __skończyła się kaska__?',
      cta: '**Wybierz** cennik, **który chcesz __zmienić__**, poniżej!',
      placeholder: 'Wybierz cennik, który chcesz zmienić...',
    },
    pings: {
      title: 'Wybierz Pingi',
      emoji: '🔔',
      body: '**Nie chcesz** przegapić __restocku__, **konkursu** albo dobrej **__promocji__**?',
      cta: '**Wybierz** pingi, **które chcesz __dostawać__**, poniżej!',
      placeholder: 'Wybierz pingi, które chcesz dostawać...',
    },
    payments: {
      title: 'Metody Płatności',
      emoji: '💳',
      body: '**Płać** tak, jak Ci __wygodnie__! U nas **przyjmujemy**:',
      cta: '**Kliknij** przycisk __**poniżej**__ i **wybierz** swoją przy __zakupie__!',
      button: 'Stwórz Ticket',
    },
    kadra: {
      title: 'Nasza Kadra',
      emoji: '👥',
      body: '**Ciekawi Cię**, kto wydaje Ci __kaskę__ i pilnuje tu **porządku**? A może chcesz **sprawdzić** __sprzedawcę__ przed zakupem?',
      cta: '**Kliknij** przycisk __**poniżej**__ i **zobacz** całą naszą __ekipę__!',
      button: 'Kliknij, aby zobaczyć ekipę!',
      pick: '**Wybierz** osobę z listy __**poniżej**__!',
      placeholder: 'Wybierz osobę, którą chcesz sprawdzić...',
    },
    recruit: {
      title: 'Rekrutacja',
      emoji: '🤝',
      body: '**Masz** smykałkę do __handlu__ albo lubisz **pomagać** innym? **Dołącz** do __naszej__ **ekipy**!',
      body2: '**Wyślij** podanie, a otworzy się __prywatny__ ticket z Twoimi **odpowiedziami**.',
      warn: '**Jedna** osoba = __jedno__ otwarte **podanie**. Pisz **szczerze**, czytamy __każde__!',
      cta: '**Wybierz** stanowisko, **które Cię __interesuje__**, poniżej!',
      placeholder: 'Wybierz stanowisko, które Cię interesuje...',
      open: 'Otwarta',
      closed: 'Zamknięta',
      off: '**Rekrutacja** na to stanowisko jest teraz __zamknięta__.',
      has: '**Masz** już otwarte podanie {channel}.',
      wait: '**Ostatnie** podanie zostało __odrzucone__ - następne wyślesz {when}.',
      // wszystkie stanowiska zamknięte
      none: '**Mamy** teraz __komplet__ - **zajrzyj** do nas za jakiś czas!',
      nonePlaceholder: 'Rekrutacja jest teraz zamknięta...',
    },
    legit: {
      title: 'Czy Jesteśmy Legit?',
      emoji: '📌',
      footer: 'Zaznacz Reakcję',
      yes: '**Kaska** doszła i wszystko się __zgadza__? Zostaw reakcję {yes} __pod__ **tą wiadomością**!',
      no: '**Uważasz**, że coś jest __nie tak__? Zareaguj {no} __pod__ **tą wiadomością**!',
      rule: '**Reakcja** {no} __bez dowodu__ przez `{min} min` = **przerwa na {days}**!',
      ruleSoft: '**Reakcja** {no} __bez dowodu__ po `{min} min` **sama zniknie**!', // gdy breakDays = 0
      // wiadomość dla osoby, która zaznaczyła ✖
      ask: '**Co** poszło __nie tak__? **Dodaj** dowód, a administracja to **sprawdzi**!',
      askCta: '**Czas** mija {when} - bez dowodu leci __przerwa__!',
      askCtaSoft: '**Czas** mija {when} - potem reakcja __zniknie__!',
      button: 'Dodaj Dowód',
    },
    stats: {
      title: 'Statystyki',
      emoji: '📊',
      body: '**Zobacz**, ile już __razem__ zrobiliśmy! **Liczby** nie __kłamią__!',
    },
    blacklist: {
      title: 'Blacklista',
      emoji: '⛔',
      body: '**Nie wiesz**, czy ktoś jest __w porządku__? **Sprawdź** tę osobę, zanim jej **__zaufasz__**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i **wpisz** jej __ID__ albo **nick**!',
    },
    scam: {
      title: 'Oszuści',
      emoji: '🚨',
      body: '**Ktoś** wziął Twoją __kaskę__ i **zniknął**? **Zgłoś** tę osobę, a ostrzeżemy **__wszystkich__**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i dodaj **dowody**!',
    },
    ideas: {
      title: 'Propozycje',
      emoji: '💡',
      body: '**Brakuje Ci** czegoś na __serwerze__? A może **marzy Ci się** nowy __tryb__ w **cenniku**?',
      cta: '**Kliknij** przycisk __**poniżej**__ i **opisz** swój pomysł - resztę __przegłosujemy__!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    calc: {
      title: 'Kalkulator',
      emoji: '🧮',
      body: '**Ciekawi Cię**, ile __kaski__ wpadnie za Twoje **złotówki**? A może **ile zapłacisz** za __milion__?',
      cta: '**Wybierz** tryb, **który Cię __interesuje__**, poniżej!',
      placeholder: 'Wybierz tryb, który Cię interesuje...',
    },
    skup: {
      title: 'Sprzedaj Itemy',
      emoji: '💰',
      body: '**Zalegają Ci** __itemki__ albo kaska, z którą **nie masz** co zrobić? **Odkupimy** je za **__prawdziwe złotówki__**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i napisz, **co masz**!',
      button: 'Kliknij, aby sprzedać itemy!',
    },
    client: {
      title: 'Panel Klienta',
      emoji: '👤',
      body: '**Ciekawi Cię**, ile __złotówek__ poszło już u nas na **kaskę**? A może **chcesz zobaczyć** topkę **__najlepszych__** klientów?',
      cta: '**Wybierz** opcję, **która Cię __interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje...',
    },
    drop: {
      title: 'Wylosuj Zniżkę',
      emoji: '🎲',
      body: '**Raz na** `{h}h` możesz __wylosować__ kod, z którym za te same **złotówki** wpadnie Ci __więcej kaski__. A z **odrobiną farta** nawet __darmowe dolary__!',
      cta: '**Kliknij** przycisk __**poniżej**__ i **łap** swoją zniżkę!',
      button: 'Kliknij, aby wylosować zniżkę!',
      count: 'Zniżki losowało już: {n}!',
    },
    inviteRewards: {
      title: 'Nagrody Za Zaproszenia',
      emoji: '🏅',
      body: '**Masz znajomych**, którzy też grają? **Zaproś ich** i odbierz __darmową kaskę__!',
      cta: '**Kliknij** przycisk __**poniżej**__, gdy masz już **__komplet__**!',
      button: 'Odbierz Nagrodę',
    },
    sellerRules: {
      title: 'Regulamin Sprzedawcy',
      emoji: '📋',
      body: '**Sprzedajesz** u nas __kaskę__? Te **zasady** pilnują, żeby **wszyscy** wyszli na tym **__dobrze__**!',
      cta: '**Wybierz** dział, **który chcesz __przeczytać__**, poniżej!',
      placeholder: 'Wybierz dział, który chcesz przeczytać...',
      all: 'Cały Regulamin',
    },
    seller: {
      title: 'Panel Sprzedawcy',
      emoji: '💼',
      body: '**Ciekawi Cię**, ile już __zarabiasz__? A może **które** zamówienia czekają na **__Ciebie__**?',
      cta: '**Wybierz** opcję, **która Cię __interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje...',
    },
    payData: {
      title: 'Dane Płatnicze',
      emoji: '💳',
      body: '**Klient** ma dostać Twój numer __BLIK__ albo **konto** od razu, gdy **przejmiesz** jego **__ticket__**?',
      cta: '**Kliknij** przycisk __**poniżej**__ i **uzupełnij** swoje dane!',
    },
    settlements: {
      title: 'Rozliczenia',
      emoji: '🧾',
      body: '**Masz** coś do __oddania__? **Rozlicz się** od razu, a Twój **limit** znowu będzie **__wolny__**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i **wybierz**, jak chcesz __zapłacić__!',
      button: 'Zapłać LTC',
      txid: 'Podaj TXID',
      other: 'Inna Metoda',
      empty: '**Wszyscy** są teraz __na zero__!',
    },
    percents: {
      title: 'Procenty I Limity',
      emoji: '💯',
      body: '**Ile** z zamówienia zostaje u __Ciebie__, a **ile** oddajesz? Tu masz **__wszystko__** na świeżo!',
    },
    tasks: {
      title: 'Zadania',
      emoji: '📌',
      body: '**Masz** wolną chwilę? **Sprawdź**, co jest do __zrobienia__ na **serwerze**!',
      cta: '**Kliknij** przycisk __**poniżej**__, a zobaczysz **__swoje zadania__**!',
    },
    vacations: {
      title: 'Urlopy',
      emoji: '🌴',
      body: '**Potrzebujesz** kilku dni __wolnego__? **Daj znać** wcześniej, a ktoś **__Cię zastąpi__**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i **wpisz** swój termin!',
      button: 'Weź Urlop',
    },
    warns: {
      title: 'Ostrzeżenia',
      emoji: '⚠️',
      body: '**Ciekawi Cię**, czy masz jakieś __ostrzeżenia__? **Sprawdź**, za co poleciały i kiedy **__znikną__**!',
      cta: '**Kliknij** przycisk __**poniżej**__ i **zobacz** swoje!',
    },
    admin: {
      title: 'Panel Admina',
      emoji: '⚙️',
      body: '**Co** dzisiaj __ogarniamy__? **Sprzedawcy**, ogłoszenia czy może **__promocja__**?',
      cta: '**Wybierz** opcję, **której __potrzebujesz__**, poniżej!',
      placeholder: 'Wybierz opcję, której potrzebujesz...',
    },
  },
};
