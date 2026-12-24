// 🛡️ SecurityMm™︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (transakcje, tickety, LC, statystyki, zaproszenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🔷 niebieskie emotki na granatowym kafelku: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🛡️', strzalki: '»', tak: '✅', nie: '❌', uwaga: '⚠️', info: 'ℹ️', plus: '➕', minus: '➖', pomysl: '💡', pomoc: '❓',
  osoba: '👤', osoby: '👥', konto: '🪪', kadra: '👥', korona: '👑', middleman: '🛡️', dodajOsobe: '➕', usunOsobe: '➖', reka: '👋', serce: '💙', partner: '🤝', dyzur: '🟢',
  umowa: '🤝', warunki: '📄', lista: '🗒️', ticket: '🎫', koszyk: '🛒', paczka: '📦', wymiana: '🔁', depozyt: '🔐', wyplata: '💸', zwrot: '↩️', waga: '⚖️',
  pieniadze: '💵', portfel: '👛', karta: '💳', procent: '💯', monety: '🪙', paragon: '🧾', kalkulator: '🧮', blik: '📱', bank: '🏦', paypal: '🅿️', psc: '🎟️', krypto: '🪙',
  klodka: '🔒', otwarta: '🔓', klucz: '🔑', tarcza: '🛡️', legit: '✅', gwarancja: '🛡️', oszust: '🚨', zakaz: '🚫', mlotek: '🔨', oko: '👁️', lupa: '🔍',
  zegar: '🕐', klepsydra: '⏳', kalendarz: '📅', dzwonek: '🔔', megafon: '📢', gazeta: '📰', czat: '💬', koperta: '📨', telefon: '📱', link: '🔗', regulamin: '📜', pinezka: '📌',
  statystyki: '📊', wykres: '📈', topka: '🏆', medal: '🏅', gwiazda: '⭐', nr1: '1️⃣', nr2: '2️⃣', nr3: '3️⃣', nr4: '4️⃣', nr5: '5️⃣', konfetti: '🎉', prezent: '🎁', rakieta: '🚀', piorun: '⚡',
  kosz: '🗑️', olowek: '✏️', wyjscie: '🚪', odswiez: '🔄', przelacz: '🔀', stop: '⛔', start: '▶️', pauza: '⏸️', obraz: '🖼️', aparat: '📸', folder: '📁', hashtag: '#️⃣', ustawienia: '⚙️', zadanie: '☑️', dom: '🏠',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'SecurityMm',
  slogan: 'Bezpieczne Transakcje',
  brandText: 'SecurityMm', // marka w tekście i stopce („🛡️ • SecurityMm™ © 2026”)
  brandHeader: 'SecurityMm', // marka w nagłówku w ramce (bot sam stylizuje litery: „SεcurιtyMm™”)
  brandEmoji: '🛡️', // emotka marki: rangi, powitania, zaproszenia, dzienne statystyki i wszystko, co nie ma swojej emotki
  headerEmoji: 'panel', // 'panel' = każdy nagłówek ma swoją pasującą emotkę (🎫, 🔐, 💸…) • 'marka' = wszędzie 🛡️ (zmienisz to też w Panelu Admina)
  headerLetters: true, // true = „Nᴏwɑ Osᴏbɑ”, false = zwykłe litery
  menuEmoji: '🔎', // emotka przy „Wybierz…” w menu
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie marka schodzi do 2. linii, a tytuł do 3.
  color: 0x2f7bff, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: '︲', // „👋︲noweˑosoby”
  ticketSep: '︲', // kanały ticketów „🤝︲nickˑnick”, po przejęciu „🔒︲nickˑnick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN',
  botNick: 'SεcurιtyMm™︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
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
  // Czego nie ma nigdzie = emotka marki.
  headerEmojis: {
    Gotowe: '✅', Uwaga: '⚠️', Informacja: '💡', Komendy: '📖', Powiadomienie: '🔔', Przypomnienie: '⏰', Transkrypt: '📜', Dowody: '📸', Setup: '🛠️', 'Raport Dnia': '📈', 'Raport Tygodnia': '📈', 'Nowy Rekord': '🏆',
    // ticket
    Ticket: '🎫', 'Ticket Stworzony': '🎫', 'Ticket Przejęty': '🔒', 'Ticket Wolny': '🔓', 'Ticket Zamknięty': '📁', 'Zamykanie Ticketa': '🔒', 'Ustawienia Ticketa': '⚙️', 'Klient Czeka': '⏰', Wezwanie: '📣', 'Dodana Osoba': '➕', 'Usunięta Osoba': '➖', 'Zmień Kategorię': '🔀', 'Zmiana Kategorii': '🔀',
    // transakcja krok po kroku
    Transakcja: '🤝', Wymiana: '🔁', 'Druga Strona': '🔗', 'Warunki Transakcji': '📄', 'Zmień Warunki': '✏️', 'Nowe Warunki': '✏️', 'Szukamy Middlemana': '🔎', 'Nowa Transakcja': '🤝', Wpłata: '💳', 'Dane Do Wpłat': '💳', 'Wpłata Do Potwierdzenia': '📥', 'Wpłata Nie Dotarła': '❌',
    'Środki Zabezpieczone': '🔐', 'Potwierdzenie Odbioru': '📦', 'Przekazanie Przedmiotów': '📦', 'Przedmioty Zabezpieczone': '🔐', Wypłata: '💸', 'Wypłata W Drodze': '💸', 'Dane Do Wypłaty': '💸', 'Transakcja Zakończona': '✅', 'Transakcja Anulowana': '❌', 'Zaproszenie Do Transakcji': '🤝',
    Spór: '⚖️', 'Zgłoś Problem': '⚖️', 'Decyzja Administracji': '⚖️', 'Spór Zakończony': '⚖️', Zwrot: '↩️', 'Zwrot W Drodze': '↩️', 'Zwrot Zakończony': '↩️', Ocena: '⭐', 'Potwierdź Legit Check': '✅', 'Legit Check': '✅', 'Legit Check Usunięty': '🗑️', 'Ochrona Transakcji': '🛡️', 'Druga Strona Wyszła': '🚪', 'Middleman Wyszedł': '🚪', 'Transakcja Bez Middlemana': '🚪', 'Oszust W Transakcji': '🚨', 'Sprawdź Strony': '🔍',
    // klient
    'Twoje Statystyki': '📊', 'Statystyki Klienta': '📊', 'Moje Transakcje': '🧾', 'Topka Klientów': '🏆', 'Nowa Ranga': '🚀', 'Twoje Zaproszenia': '📨', 'Sprawdź Osobę': '🔍', Oszust: '🚨', 'Zgłoszenie Przyjęte': '✅', 'Zgłoszenie Odrzucone': '❌', Prowizja: '🧮',
    // zespół i administracja
    Middleman: '🛡️', Middlemani: '🛡️', 'Dodaj Middlemana': '➕', 'Zmiana Limitu': '💯', 'Koniec Współpracy': '🚪', 'Nowa Osoba W Zespole': '🤝', Awans: '🚀', Degradacja: '📉', 'Zabrana Ranga': '🚪', 'Podanie Przyjęte': '✅', 'Podanie Odrzucone': '❌', Dyżur: '🟢',
    'Aktywne Transakcje': '🤝', Rozliczenie: '🧾', 'Rozliczenie Do Sprawdzenia': '📥', 'Rozliczenie Przyjęte': '✅', 'Rozliczenie Odrzucone': '❌', 'Metody Płatności': '💳', 'Zmień Prowizje': '💸', Ustawienia: '⚙️', 'Dodaj Ogłoszenie': '📢', 'Ranking Middlemanów': '🏆', 'Wykres 7 Dni': '📈', 'Ostatnie 30 Dni': '🗓️',
    Ostrzeżenie: '⚠️', Ostrzeżenia: '⚠️', 'Zdjęte Ostrzeżenie': '✅', Przerwa: '⏳', Wyrzucenie: '🚪', Ban: '🔨', 'Zdjęty Ban': '🔓', 'Możliwe Podszywanie': '🎭',
  },

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'sec_', // nazwy emotek aplikacji: sec_ticket, sec_depozyt…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1200×350) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), rules: baner('regulamin'), welcome: baner('powitalnia'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'),
    news: baner('ogloszenia'), how: baner('jak-dziala'), fees: baner('prowizje'), kadra: baner('middlemani'), daily: baner('dzienne'), scam: baner('oszusci'), pings: baner('pingi'), recruit: baner('rekrutacja'),
    tickets: baner('tickety'), lc: baner('legit-check'), client: baner('panel-klienta'),
    ticket: baner('ticket'), mm: baner('transakcja'), swap: baner('wymiana'), report: baner('zgloszenie'), transcript: baner('transkrypt'),
    terms: baner('warunki'), pay: baner('wplata'), deposit: baner('depozyt'), payout: baner('wyplata'), done: baner('zakonczona'), dispute: baner('spor'), refund: baner('zwrot'),
    mmPanel: baner('panel-middlemana'), settlements: baner('rozliczenia'), payData: baner('dane-platnicze'),
    admin: baner('panel-admina'), stats: baner('statystyki'), escrow: baner('depozyty'), raport: baner('raport'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  // {lc}, {deals} = zrealizowane transakcje, {money} = wydana kaska, {members}; status, w którym liczba to 0, bot pomija
  status: ['🛡️ {name} × {slogan}', '✅ Legit checki: {lc}', '🤝 Zrealizowane transakcje: {deals}', '💸 Wydane środki: {money}', '👥 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // team = zespół (widzi komendy zespołu) • mod = dodatkowo komendy moderacji (/ban, /kick, /przerwa…) – resztę praw i tak pilnuje bot
  roles: [
    { key: 'owner', name: 'Właściciel', color: 0xffc94d, hoist: true, team: true, mod: true },
    { key: 'coowner', name: 'Współwłaściciel', color: 0xffdd8a, hoist: true, team: true, mod: true },
    { key: 'admin', name: 'Administrator', color: 0x1f5fff, hoist: true, team: true, mod: true },
    { key: 'headmm', name: 'Główny Middleman', color: 0x2f7bff, hoist: true, team: true },
    { key: 'mm', name: 'Middleman', color: 0x4d93ff, hoist: true, team: true },
    { key: 'trialmm', name: 'Middleman Próbny', color: 0x86b6ff, hoist: true, team: true },
    { key: 'mod', name: 'Moderator', color: 0x38d0ff, hoist: true, team: true, mod: true },
    { key: 'support', name: 'Support', color: 0x7fe3ff, hoist: true, team: true },
    { key: 'duty', name: 'Na Dyżurze', color: 0x22c55e }, // middleman, który teraz przyjmuje transakcje (Panel Middlemana → Dyżur) – bot powiadamia najpierw te osoby
    // rangi klientów za kwotę zabezpieczoną z nami (config.clientRanks) – bot daje je sam po transakcji
    { key: 'elite', name: 'Elita', color: 0xa78bfa, hoist: true },
    { key: 'vip', name: 'VIP', color: 0xfacc15, hoist: true },
    { key: 'trusted', name: 'Zaufany Klient', color: 0x5eead4, hoist: true },
    { key: 'client', name: 'Klient', color: 0xbcd4ff, hoist: true },
    { key: 'member', name: 'Członek', color: 0x94a3b8 },
    // pingi – każdy wybiera na #powiadomienia
    { key: 'pingNews', name: 'Ping Ogłoszenia', color: 0 },
    { key: 'pingScam', name: 'Ping Oszuści', color: 0 },
    { key: 'pingRecruit', name: 'Ping Rekrutacja', color: 0 },
    { key: 'scammer', name: 'Oszust', color: 0x7f1d1d },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • gate = widać tylko przed weryfikacją • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      mm / mmWrite = middlemani czytają / piszą • team / teamWrite = cały zespół czyta / pisze • staff / staffWrite = administracja, moderacja i support
  //      mod = administracja i moderatorzy czytają • admin = administracja czyta • voice, teamVoice = kanały głosowe dla członków i zespołu
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'gate' },
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'nowe osoby', type: 'start' },
      { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Informacje', type: 'public', channels: [
      { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      { key: 'how', emoji: '📖', name: 'jak działa middleman', type: 'public' },
      { key: 'fees', emoji: '💸', name: 'prowizje', type: 'public' },
      { key: 'kadra', emoji: '👥', name: 'nasi middlemani', type: 'public' },
      { key: 'daily', emoji: '📅', name: 'dzienne statystyki', type: 'public' },
      { key: 'scam', emoji: '🚨', name: 'oszuści', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'powiadomienia', type: 'public' },
      { key: 'recruit', emoji: '💼', name: 'rekrutacja', type: 'public' },
    ] },
    { key: 'catMm', name: 'Middleman', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
      { key: 'lc', emoji: '✅', name: 'legit check', type: 'public', counter: 'lc' },
      { key: 'clientPanel', emoji: '👤', name: 'panel klienta', type: 'public' },
    ] },
    { key: 'catChat', name: 'Społeczność', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'media', emoji: '📷', name: 'media', type: 'write' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
      { key: 'voice1', emoji: '🔊', name: 'rozmowy 1', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🔊', name: 'rozmowy 2', type: 'voice', voice: true },
    ] },
    { key: 'catTeam', name: 'Zespół', type: 'team', channels: [
      { key: 'teamNews', emoji: '📣', name: 'ogłoszenia zespołu', type: 'team' },
      { key: 'mmPanel', emoji: '💼', name: 'panel middlemana', type: 'mm' },
      { key: 'pool', emoji: '🤝', name: 'wolne transakcje', type: 'mm' },
      { key: 'settlements', emoji: '🧾', name: 'rozliczenia', type: 'mm' },
      { key: 'teamChanges', emoji: '🔁', name: 'zmiany w zespole', type: 'team' },
      { key: 'teamChat', emoji: '💬', name: 'czat zespołu', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'narada', type: 'teamVoice', voice: true },
    ] },
    { key: 'catAdmin', name: 'Administracja', type: 'admin', channels: [
      { key: 'adminPanel', emoji: '⚙️', name: 'panel admina', type: 'admin' },
      { key: 'stats', emoji: '📊', name: 'statystyki', type: 'admin' },
      { key: 'escrow', emoji: '🔐', name: 'depozyt', type: 'admin' },
      { key: 'settleAcc', emoji: '📥', name: 'rozliczenia zespołu', type: 'admin' },
      { key: 'reports', emoji: '📈', name: 'raporty', type: 'admin' },
      { key: 'admChat', emoji: '💬', name: 'czat adm', type: 'staffWrite' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'transcripts', emoji: '📜', name: 'transkrypty', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'dowody', type: 'admin' },
      { key: 'logGeneral', emoji: '🗂️', name: 'logi ogólne', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logDeals', emoji: '🤝', name: 'logi transakcji', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'logi lc', type: 'admin' },
      { key: 'logInvites', emoji: '📨', name: 'logi zaproszeń', type: 'admin' },
      { key: 'logMoney', emoji: '💰', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi zespołu', type: 'admin' },
      { key: 'logSecurity', emoji: '🛡️', name: 'logi bezpieczeństwa', type: 'mod' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkDeal', name: 'Transakcje', roles: ['admin', 'headmm', 'mm', 'trialmm', 'mod', 'support'] },
    { key: 'tkSwap', name: 'Wymiany', roles: ['admin', 'headmm', 'mm', 'trialmm', 'mod', 'support'] },
    { key: 'tkHelp', name: 'Pomoc', roles: ['admin', 'mod', 'support'] },
    { key: 'tkScam', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkPartner', name: 'Współpraca', roles: ['admin'] },
    { key: 'tkRecruit', name: 'Podania', roles: ['admin'] },
  ],
  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', how: 'how', fees: 'fees', kadra: 'kadra', scam: 'scam', pings: 'pings', recruit: 'recruit',
    tickets: 'tickets', client: 'clientPanel', inviteTop: 'inviteTop',
    mmPanel: 'mmPanel', settlements: 'settlements', admin: 'adminPanel', stats: 'stats', escrow: 'escrow',
  },

  // ───────────── PROWIZJE ─────────────
  // To wartości startowe – potem zmieniasz je na Discordzie: Panel Admina → Zmień Prowizje.
  // tiers: od najmniejszej kwoty; upTo = do ilu PLN (null = wszystko powyżej), fixed = stała kwota w PLN albo pct = procent
  fees: {
    min: 5, // najmniejsza prowizja w PLN
    tiers: [
      { upTo: 100, fixed: 5 },
      { upTo: 500, pct: 5 },
      { upTo: 2000, pct: 4 },
      { upTo: null, pct: 3 },
    ],
    examples: [50, 100, 250, 500, 1000, 2500], // kwoty w tabelce na #prowizje – bot sam liczy do nich prowizję
  },

  // ───────────── METODY PŁATNOŚCI ─────────────
  // To wartości startowe – na Discordzie włączasz je, wyłączasz i zmieniasz dopłatę: Panel Admina → Metody Płatności.
  // fee = dopłata w % do wpłaty (dolicza się sama) • off: true = na start wyłączona
  // code = zamiast danych middlemana kupujący wpisuje kod w okienku, a widzi go tylko middleman (np. PSC)
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'krypto', name: 'Krypto', emoji: 'krypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 10, code: 'Kod PSC' },
  ],

  // ───────────── TRANSAKCJE ─────────────
  deals: {
    minAmount: 10, // najmniejsza i największa kwota transakcji w PLN
    maxAmount: 20000,
    partnerH: 24, // tyle godzin druga strona ma na dołączenie do ticketa…
    termsH: 24, // …tyle obie strony na akceptację warunków…
    payH: 12, // …a tyle kupujący na wpłatę. Potem transakcja anuluje się sama (środków jeszcze nie ma, więc nikt nic nie traci)
    remindH: [1, 6], // przypomnienia (kanał + PV), gdy ktoś nie wykonuje swojego kroku
    holdRemindH: 12, // po wpłacie nic nie zamyka się samo – bot tylko przypomina co tyle godzin i daje znać administracji
    confirmH: 24, // wypłata wysłana, a druga strona milczy → po tylu godzinach transakcja kończy się sama
    closeAfterMin: 15, // ticket zamyka się sam po tylu minutach od końca transakcji
    pingTeamMin: 10, // jak często można ponownie wezwać middlemanów do wolnej transakcji
  },

  // ───────────── MIDDLEMANI ─────────────
  middlemen: {
    nickFormat: '{nick} [LIMIT {limit}]', // nick middlemana – ustawia go i pilnuje bot ('' = bez zmiany nicków)
    limits: { headmm: 5000, mm: 1000, trialmm: 200 }, // na start: ile PLN łącznie może naraz trzymać (każdej osobie zmienisz to w Panelu Admina)
    sharePct: 80, // ile % prowizji zostaje u middlemana (reszta jest do oddania) – zmienisz to w Panelu Admina
    dutyH: 8, // dyżur sam kończy się po tylu godzinach
    remindDay: 1, // przypomnienie o rozliczeniu: 0 = niedziela, 1 = poniedziałek…
    remindHour: 18,
  },

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko strony, osoba prowadząca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    notifyAfterMin: 5, // nikt z zespołu nie odpisał przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyMmMin: 15, // transakcja: strony czekają na middlemana (sprawdzenie wpłaty, wypłata) dłużej niż tyle min
    notifyAgainMin: 45, // pozostałe tickety: klient czeka, a osoba prowadząca milczy
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV) – transakcje mają swoje terminy wyżej
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach)
    closeDelaySec: 5,
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Członek nigdy. Gdy środki są w depozycie – wyłącznie administracja.
    closeBy: ['headmm', 'mm', 'mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // own: true = formularz jest w osobnym module • hidden: true = nie ma jej w menu „Stwórz Ticket” (ma swój panel)
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'mm', label: 'Transakcja Z Middlemanem', emoji: 'umowa', chEmoji: '🤝', category: 'tkDeal', banner: 'mm', notify: ['headmm', 'mm', 'trialmm'], deal: true, own: true },
      { id: 'swap', label: 'Wymiana Przedmiotów', emoji: 'wymiana', chEmoji: '🔁', category: 'tkSwap', banner: 'swap', notify: ['headmm', 'mm', 'trialmm'], deal: true, own: true },
      { id: 'pomoc', label: 'Pomoc', emoji: 'pomoc', chEmoji: '❓', category: 'tkHelp', banner: 'ticket', notify: ['support'],
        questions: [
          { id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Zgłoszenia', style: 'paragraph', placeholder: 'np. nie mogę dodać danych do wypłaty', max: 900 },
          { id: 'code', label: 'ID Transakcji (Opcjonalnie)', short: 'ID Transakcji', placeholder: 'np. K7TZ4RWM', required: false, max: 20 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', emoji: 'oszust', chEmoji: '🚨', category: 'tkScam', banner: 'report', notify: ['mod'], own: true },
      { id: 'partner', label: 'Współpraca', emoji: 'partner', chEmoji: '📣', category: 'tkPartner', banner: 'ticket', notify: ['admin'],
        questions: [
          { id: 'kto', label: 'Nazwa Serwera Lub Projektu', short: 'Projekt', placeholder: 'np. NazwaShop™', max: 100 },
          { id: 'link', label: 'Link', placeholder: 'np. discord.gg/...', max: 200 },
          { id: 'co', label: 'Na Czym Ma Polegać Współpraca?', short: 'Propozycja', style: 'paragraph', placeholder: 'np. nasi klienci korzystają z Waszego middlemana', max: 900 },
        ] },
      { id: 'rekrutacja', label: 'Rekrutacja', emoji: 'kadra', chEmoji: '💼', category: 'tkRecruit', banner: 'recruit', notify: ['admin'], own: true, hidden: true },
    ],
  },

  // raporty na #raporty: co noc podsumowanie wczoraj, a w wybrany dzień tygodnia (0 = niedziela, 1 = poniedziałek…) cały tydzień
  daily: {
    hour: 0, minute: 5, weekDay: 1,
    refreshMin: 10, // co ile minut odświeża się karta na #dzienne-statystyki (po każdej transakcji i tak odświeża się od razu)
  },

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    captcha: true, // okienko z prostym działaniem (ochrona przed botami)
    minAccountDays: 3, // młodsze konta nie przejdą weryfikacji (0 = wyłączone)
    maxTries: 3,
    cooldownMin: 5,
  },

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    fakeDays: 7, // konto młodsze niż tyle dni = zaproszenie się nie liczy
    top: 10, // ile osób na #topka-zaproszeń
  },

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba zabezpieczyć z nami łącznie) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 0 }, // po pierwszej transakcji
    { key: 'trusted', min: 500 },
    { key: 'vip', min: 2500 },
    { key: 'elite', min: 10000 },
  ],

  // ───────────── ZESPÓŁ ─────────────
  team: {
    kadra: ['owner', 'coowner', 'admin', 'headmm', 'mm', 'trialmm', 'mod', 'support'], // od najwyższej rangi
    mm: ['headmm', 'mm', 'trialmm'], // rangi middlemanów (dodaje je Panel Admina → Dodaj Middlemana i /middleman)
    shown: ['owner', 'coowner', 'admin', 'headmm', 'mm', 'trialmm'], // kto jest na liście #nasi-middlemani
    recruit: ['trialmm', 'mm', 'mod', 'support'], // rangi do wyboru przy „Przyjmij Do Zespołu”
    manage: ['admin', 'mod', 'support'], // rangi, które daje i zabiera /ranga
  },
  // ───────────── REKRUTACJA ─────────────
  // open = czy stanowisko jest na start otwarte (potem: Panel Admina → Rekrutacja) • role = ranga po przyjęciu • about = szare zdanie na panelu • questions: max 5
  recruit: {
    cooldownDays: 7, // po odrzuconym podaniu następne można wysłać dopiero po tylu dniach
    positions: [
      { id: 'mm', name: 'Middleman', icon: 'middleman', role: 'trialmm', open: true, about: 'Zapytamy o __doświadczenie__, **legit checki** i **dostępność**.',
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 19', max: 2 },
          { id: 'exp', label: 'Doświadczenie Jako Middleman', short: 'Doświadczenie', style: 'paragraph', placeholder: 'np. rok na serwerze X, transakcje do 2000 PLN', max: 700 },
          { id: 'lc', label: 'Gdzie Sprawdzimy Twoje Legit Checki?', short: 'Legit Checki', placeholder: 'np. link do kanału albo zrzuty', max: 200 },
          { id: 'limit', label: 'Do Jakiej Kwoty Chcesz Prowadzić Transakcje?', short: 'Oczekiwany Limit', placeholder: 'np. 500 PLN', max: 60 },
          { id: 'czas', label: 'Ile Czasu Masz Dziennie?', short: 'Dostępność', placeholder: 'np. 3-4 h, głównie wieczorem', max: 100 },
        ] },
      { id: 'support', name: 'Support', icon: 'pomoc', role: 'support', open: true, about: 'Zapytamy o __wiek__, **doświadczenie** i kilka zdań **o Tobie**.',
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 17', max: 2 },
          { id: 'czas', label: 'Ile Czasu Masz Dziennie?', short: 'Dostępność', placeholder: 'np. 2 h po szkole', max: 100 },
          { id: 'exp', label: 'Doświadczenie', style: 'paragraph', placeholder: 'np. pół roku na supporcie innego serwera', max: 700 },
          { id: 'why', label: 'Kilka Zdań O Sobie', short: 'O Sobie', style: 'paragraph', placeholder: 'np. spokojnie tłumaczę i lubię pomagać', max: 700 },
        ] },
      { id: 'mod', name: 'Moderator', icon: 'tarcza', role: 'mod', open: false, about: 'Zapytamy o __wiek__, **doświadczenie** i **trudną sytuację** na czacie.',
        questions: [
          { id: 'wiek', label: 'Wiek', placeholder: 'np. 18', max: 2 },
          { id: 'czas', label: 'Ile Czasu Masz Dziennie?', short: 'Dostępność', placeholder: 'np. 3 h, także w weekendy', max: 100 },
          { id: 'exp', label: 'Doświadczenie', style: 'paragraph', placeholder: 'np. moderacja na serwerze 2000 osób', max: 700 },
          { id: 'sytuacja', label: 'Ktoś Podszywa Się Pod Middlemana. Co Robisz?', short: 'Trudna Sytuacja', style: 'paragraph', placeholder: 'np. zabezpieczam dowody i zgłaszam administracji', max: 700 },
        ] },
    ],
  },
  // ostrzeżenia: ważne przez expireDays; punish = co bot robi sam po tylu ostrzeżeniach (osobom spoza zespołu)
  warns: { expireDays: 30, punish: [{ at: 3, action: 'timeout', minutes: 60 }, { at: 5, action: 'timeout', minutes: 1440 }, { at: 7, action: 'kick' }] },

  // ───────────── PINGI (kolejność = kolejność na panelu i w menu; text = szare zdanie pod nazwą) ─────────────
  pings: [
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Zmiany** na serwerze, nowe funkcje i __ważne komunikaty__.' },
    { role: 'pingScam', label: 'Nowi Oszuści', emoji: 'oszust', text: '**Ostrzeżenie** od razu, gdy ktoś trafi na __listę oszustów__.' },
    { role: 'pingRecruit', label: 'Rekrutacja', emoji: 'kadra', text: '**Nowe miejsca** w naszym __zespole__.' },
  ],

  // ───────────── OSZUŚCI I OCHRONA ─────────────
  scam: { onJoin: 'role' }, // osoba z listy oszustów na serwerze: role = traci dostęp i dostaje rangę Oszust • kick • ban • nic
  security: {
    impersonation: true, // nick łudząco podobny do kogoś z zespołu → alert na #logi-bezpieczeństwa
    dealGuard: true, // ktoś poza middlemanem wkleja numer konta albo BLIK na tickecie przed wpłatą → bot ostrzega obie strony
  },

  // ───────────── LOGI SERWERA (false = wyłączone) ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  // Dział = title + icon (emotka z góry pliku) + punkty (krótko: 3–6 słów). Wstawki bot bierze z ustawień, więc regulamin zawsze się zgadza:
  // {maxOpen} ile ticketów naraz • {minAmount} i {maxAmount} kwoty • {partnerH}, {termsH}, {payH} terminy • {confirmH} czas na potwierdzenie wypłaty
  // Dział „Kary” bot dopisuje sam z config.warns.
  rules: [
    { title: 'Serwer', icon: 'osoby', lines: ['Szanuj __innych__ - bez wyzwisk i prowokacji.', 'Bez __spamu__ i reklam.', 'Reklama w wiadomości prywatnej = __ban__.', 'Obowiązuje regulamin __Discorda__.'] },
    { title: 'Transakcje', icon: 'umowa', lines: ['Transakcję prowadzimy tylko na __tickecie__.', 'Kwota od `{minAmount}` do `{maxAmount}`.', 'Warunki akceptują __obie strony__.', 'Najwyżej `{maxOpen}` __naraz__.', 'Ticket zamyka tylko __zespół__.'] },
    { title: 'Wpłaty I Wypłaty', icon: 'karta', lines: ['Wpłacasz tylko na dane z __ticketa__.', 'Wpłacasz ze __swojego__ konta.', 'W tytule podajesz __ID transakcji__.', 'Na wpłatę masz `{payH}`.', 'Dane do wypłaty widzi tylko __middleman__.', 'Cofnięta wpłata = __ban__.'] },
    { title: 'Prowizje', icon: 'procent', lines: ['Kwotę znasz __przed startem__.', 'Anulowanie przed wpłatą jest __bezpłatne__.', 'Po zwrocie oddajemy __całą wpłatę__.', 'Obchodzenie prowizji = __ostrzeżenie__.'] },
    { title: 'Odbiór I Spory', icon: 'waga', lines: ['Sprawdź przedmiot __przed__ potwierdzeniem.', 'Potwierdzenia odbioru __nie cofniesz__.', 'Coś się nie zgadza? Kliknij __Zgłoś Problem__.', 'Spór rozstrzyga __administracja__.', 'Fałszywe dowody = __ban__.'] },
    { title: 'Middlemani', icon: 'middleman', lines: ['Middleman __nigdy__ nie pisze pierwszy na PV.', 'Pełną listę mamy na __nasi middlemani__.', 'Podszywanie się pod zespół = __ban__.'] },
    { title: 'Zakazane Transakcje', icon: 'zakaz', lines: ['Kradzione __konta__ i przedmioty.', 'Fałszywe __dokumenty__ i dane.', 'Wszystko, co jest __niezgodne z prawem__.'] },
  ],
  // ostatnie punkty działu „Kary” (te z liczbami ostrzeżeń bot dopisuje sam)
  rulesPunish: ['Próba oszustwa = __ban__ na zawsze.', 'Nie zgadzasz się z karą? Otwórz __ticket__.'],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body) + 1 szare zdanie na dole (cta). emoji = emotka w nagłówku.
  texts: {
    errors: {
      generic: '**Coś poszło nie tak.** Spróbuj ponownie __za chwilę__.',
      noDb: '**Baza danych** nie odpowiada. Spróbuj ponownie __za minutę__.',
      noAdmin: 'Ta opcja jest dostępna **tylko dla __administracji__**.',
      noOwner: 'Ta opcja jest dostępna **tylko dla __właściciela__**.',
      noStaff: 'Ta opcja jest dostępna **tylko dla __obsługi__**.',
      noMod: 'Ta opcja jest dostępna **tylko dla __moderacji__**.',
      noMm: 'Ta opcja jest dostępna **tylko dla __middlemanów__**.',
      noTeam: 'Ta opcja jest dostępna **tylko dla __zespołu__**.',
      noClose: 'Ticket może zamknąć **tylko __zespół__**.',
      paused: '**Nowe transakcje** są chwilowo __wstrzymane__. Zapraszamy **później**!',
      scammer: 'To konto jest na **__liście oszustów__**, więc ta opcja jest niedostępna.',
      self: 'Na **własnym koncie** tego __nie zrobisz__.',
      cooldown: '**Jeszcze chwila** - spróbuj ponownie {when}.',
      notSetup: '**Brakuje kanału.** Administrator musi użyć komendy __/setup__.',
      old: 'Ta wiadomość jest już **nieaktualna**. Skorzystaj z __nowego panelu__.',
    },
    verify: {
      title: 'Weryfikacja',
      emoji: '✅',
      body: '**Witamy** na serwerze! Potwierdź, że __nie jesteś botem__, a odblokujemy Ci **wszystkie kanały**.',
      cta: '**Kliknij** przycisk __**poniżej**__ - zajmie to tylko __kilka sekund__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      emoji: '📜',
      body: '**Jasne zasady** chronią __obie strony__ transakcji. Korzystając z serwera, **akceptujesz** nasz **__regulamin__**.',
      cta: '**Wybierz** dział, **który chcesz __przeczytać__**, poniżej!',
      placeholder: 'Wybierz dział, który chcesz przeczytać...',
      all: 'Cały Regulamin',
      // sekcja z przyciskiem na #nowe-osoby i #zaproszenia
      check: 'Sprawdź __nasz__ regulamin',
      text: 'Zanim __otworzysz__ ticket, **prosimy** - zapoznaj się z __naszym__ **regulaminem**.',
      open: 'Sprawdź',
    },
    // układ 1:1 jak na zdjęciu wzoru
    welcome: {
      title: 'Nowa Osoba',
      emoji: '🛡️',
      body: '**Witamy {user}!** Miło **Cię** u __nas widzieć__!',
      body2: '**Cieszymy się** __bardzo__, że **jesteś z nami**. Rozgość się!',
      remind: '**Przypominamy**, że __nieprzestrzeganie__ naszego **regulaminu** może wiązać się z __blokadą__.',
      count: 'Dziękujemy za dołączenie! Jesteś naszą {n}. osobą!',
    },
    invites: {
      title: 'Zaproszenie',
      emoji: '🛡️',
      unknown: '{user} **dołącza na serwer**, ale __nie udało__ się **ustalić**, kto wysłał **__zaproszenie__**. Prawdopodobnie __użyto__ **linku** serwera!',
      known: '{user} **dołącza na serwer** dzięki {inviter}. To już **__zaproszenie__** numer {n} od tej osoby!',
      fake: '{user} **dołącza na serwer** dzięki {inviter}. To **nowe konto**, więc __nie liczy się__ do **__zaproszeń__**!',
      hope: '**Mamy nadzieję**, że będziesz **__bezpiecznie__** handlować na naszym __serwerze__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      emoji: '🏆',
      body: '**Kto** poleca nas __najczęściej__? Dziękujemy, że **pomagacie** innym handlować **__bezpiecznie__**!',
      button: 'Sprawdź Swoje Zaproszenia',
    },
    how: {
      title: 'Jak Działa Middleman',
      emoji: '📖',
      body: '**Handel** z nieznajomą osobą to __ryzyko__. **Middleman** trzyma środki, dopóki **obie strony** nie dostaną __swojego__.',
      steps: [
        '**Otwierasz ticket** i podajesz __warunki__ transakcji.',
        '**Kupujący** wpłaca środki __middlemanowi__.',
        '**Sprzedający** przekazuje __przedmiot__.',
        '**Kupujący** sprawdza go i potwierdza __odbiór__.',
        '**Middleman** wypłaca środki __sprzedającemu__.',
      ],
      cta: '**Masz** pytanie? **Wybierz** je z menu __**poniżej**__!',
      placeholder: 'Wybierz pytanie, które Cię interesuje...',
      button: 'Stwórz Ticket',
      // {fees}, {kadra}, {scam} = kanały, {payH}, {partnerH}, {confirmH} = terminy z config.deals
      faq: [
        { q: 'Ile To Kosztuje?', icon: 'procent', a: '**Prowizja** zależy od kwoty, a widzisz ją __przed startem__ transakcji. Dokładną policzysz na {fees}.' },
        { q: 'Jak Rozpoznać Middlemana?', icon: 'middleman', a: '**Nasi middlemani** są na {kadra} i __nigdy__ nie piszą pierwsi na PV. Dane do wpłaty podaje wyłącznie **bot** na tickecie.' },
        { q: 'A Jeśli Druga Strona Zniknie?', icon: 'klepsydra', a: '**Przed wpłatą** transakcja anuluje się sama. **Po wpłacie** środki czekają u middlemana, a decyzję podejmuje __administracja__.' },
        { q: 'A Jeśli Przedmiot Się Nie Zgadza?', icon: 'waga', a: '**Nie potwierdzaj** odbioru i kliknij __Zgłoś Problem__. Środki zostają zabezpieczone do **decyzji administracji**.' },
        { q: 'Kiedy Dostanę Wypłatę?', icon: 'wyplata', a: '**Od razu** po potwierdzeniu odbioru middleman wysyła środki na dane, które __podasz na tickecie__.' },
        { q: 'Czy Muszę Mieć Drugą Osobę Na Serwerze?', icon: 'link', a: '**Nie.** Zostaw to pole puste, a dostaniesz __link__ - druga strona po wejściu trafi **prosto do ticketa**.' },
      ],
    },
    fees: {
      title: 'Prowizje',
      emoji: '💸',
      body: '**Ile kosztuje** bezpieczna transakcja? Stawka zależy __tylko od kwoty__, a pełny koszt znasz **przed startem**.',
      cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź __dokładną kwotę__!',
      button: 'Oblicz Prowizję',
      methods: 'Przyjmujemy',
    },
    kadra: {
      title: 'Nasi Middlemani',
      emoji: '👥',
      body: '**Zanim** powierzysz komuś __środki__, upewnij się, że to **na pewno** nasz **__middleman__**.',
      cta: '**Kliknij** przycisk __**poniżej**__ i sprawdź __dowolną osobę__!',
      empty: '**Skład** zespołu pojawi się tu __wkrótce__.',
      button: 'Sprawdź Osobę',
    },
    scam: {
      title: 'Oszuści',
      emoji: '🚨',
      body: '**Nie masz** pewności, czy druga strona jest __uczciwa__? **Sprawdź** ją, zanim cokolwiek **__wyślesz__**.',
      cta: '**Kliknij** przycisk __**poniżej**__ i podaj __ID__ albo **nick**!',
    },
    pings: {
      title: 'Powiadomienia',
      emoji: '🔔',
      body: '**Nie chcesz** przegapić __ważnych informacji__? Wybierz, o czym mamy Cię **__powiadamiać__**.',
      cta: '**Wybierz** powiadomienia, **które chcesz __dostawać__**, poniżej!',
      placeholder: 'Wybierz powiadomienia, które chcesz dostawać...',
    },
    recruit: {
      title: 'Rekrutacja',
      emoji: '💼',
      body: '**Masz doświadczenie** i zależy Ci na __bezpiecznym handlu__? Dołącz do **naszego zespołu**!',
      cta: '**Wybierz** stanowisko, **które Cię __interesuje__**, poniżej!',
      placeholder: 'Wybierz stanowisko, które Cię interesuje...',
      open: 'Otwarta',
      closed: 'Zamknięta',
      off: '**Rekrutacja** na to stanowisko jest teraz __zamknięta__.',
      has: '**Masz** już otwarte podanie: {channel}',
      wait: '**Ostatnie** podanie zostało __odrzucone__. Następne wyślesz {when}.',
      none: '**Mamy** teraz __pełny skład__ - zapraszamy **wkrótce**!', // wszystkie stanowiska zamknięte
      nonePlaceholder: 'Rekrutacja jest teraz zamknięta...',
      ping: '**Szukamy** nowej osoby do zespołu: {name}!',
    },
    tickets: {
      title: 'Stwórz Ticket',
      emoji: '🎫',
      body: '**Kupujesz** albo **sprzedajesz** i zależy Ci na __bezpiecznej transakcji__? Nasz **middleman** zabezpieczy **__obie strony__**.',
      cta: '**Wybierz** kategorię z menu __**poniżej**__, a my **zajmiemy się resztą**!',
      placeholder: 'Wybierz kategorię ticketa...',
    },
    client: {
      title: 'Panel Klienta',
      emoji: '👤',
      body: '**Ciekawi Cię**, ile środków już __zabezpieczyliśmy__ w Twoich **transakcjach**? A może chcesz sprawdzić topkę **__klientów__**?',
      cta: '**Wybierz** opcję, **która Cię __interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję, która Cię interesuje...',
    },
    // układ 1:1 jak na zdjęciu wzoru (jedna wiadomość na każdy dzień)
    daily: {
      title: 'DZIENNE STATYSTYKI',
      emoji: '🛡️',
      day: 'Statystyki __są__ z **dnia**: {v}',
      joined: 'Dzisiaj __weszło__: {v}',
      left: '**Na dodatek wyszło:** {v}',
      saldo: '__Więc__ saldo **użytkowników** z dzisiaj to {v}',
      opened: 'Otworzono __dzisiaj__: {v}',
      done: 'Zrealizowano **dzisiaj**: {v}',
      pct: '**__Procent__** realizacji **__wyniósł__**: {v}',
      paid: '__Wydano__ dzisiaj **również**: {v}',
      lc: 'Dzisiaj **wystawiono** __również__: {v}',
      recLc: '**__Aktualny__ rekord** LC to: {v}',
      recPaid: 'Oraz **rekord** wydanej **kaski** to: {v}',
      last: 'Ostatnia aktualizacja: {v}',
      next: 'Następna aktualizacja: {v}',
    },
    lc: {
      title: 'Legit Check',
      emoji: '✅',
      both: '**Potwierdzony** przez __obie strony__.',
      buyer: '**Potwierdzony** przez __kupującego__.',
      one: '**Potwierdzony** przez __jedną stronę__.', // wymiana, w której druga strona nie odpisała w terminie
    },
    mmPanel: {
      title: 'Panel Middlemana',
      emoji: '💼',
      body: '**Sprawdź** swoje __transakcje__, wolny **limit** i **__zarobki__** w jednym miejscu.',
      cta: '**Wybierz** opcję, **której __potrzebujesz__**, poniżej!',
      placeholder: 'Wybierz opcję, której potrzebujesz...',
    },
    settlements: {
      title: 'Rozliczenia',
      emoji: '🧾',
      body: '**Prowadzisz** transakcje? Tu widzisz, ile z __prowizji__ jest do **oddania**.',
      cta: '**Kliknij** przycisk __**poniżej**__ i rozlicz się __w minutę__!',
      button: 'Rozlicz Się',
      empty: '**Wszyscy** są __rozliczeni__.',
    },
    admin: {
      title: 'Panel Admina',
      emoji: '⚙️',
      body: '**Zespół**, prowizje, ogłoszenia i __ustawienia__ - **zarządzasz** wszystkim z **__jednego menu__**.',
      cta: '**Wybierz** opcję, **której __potrzebujesz__**, poniżej!',
      placeholder: 'Wybierz opcję, której potrzebujesz...',
    },
    stats: {
      title: 'Statystyki',
      emoji: '📊',
      body: '**Najważniejsze** liczby serwera __na żywo__.',
      cta: '**Wybierz** zestawienie z menu __**poniżej**__!',
      placeholder: 'Wybierz zestawienie, które Cię interesuje...',
    },
    escrow: {
      title: 'Depozyt',
      emoji: '🔐',
      body: '**Środki**, które middlemani __trzymają__ w tej chwili.',
      empty: '**Depozyt** jest teraz __pusty__.',
    },
  },
};
