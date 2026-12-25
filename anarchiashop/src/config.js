// ⚔️ AnarchiaShop︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (ceny, tickety, LC, opinie, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🩶 szare emotki właściciela: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '⚔️', strzalki: '»', strzalka: '➡️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '❤️', kciuk: '👍', partner: '🤝', ekipa: '👨‍👩‍👦', kadra: '💼',
  pieniadze: '💵', pln: '💵', metka: '🏷️', karta: '💳', blik: '📱', bank: '🏦', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', ltc: '🪙', krypto: '🪙', skrill: '👛', zen: '💳', revolut: '💳', wyplata: '💸', zwrot: '↩️',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗', koszyk: '🛒', sklep: '🏪',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', przelacz: '🔀', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', klepsydra: '⏳', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  portfel: '👛', procent: '💯', megafon: '📢', gazeta: '📰', lupa: '🔍', klucz: '🔑', obraz: '🖼️',
  prezent: '🎁', konkurs: '🎉', konfetti: '🎉', iskry: '✨', ogien: '🔥', pad: '🎮', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷', bot: '🤖', zwoj: '📜',
  // ikonki trybów (cenniki)
  tryb_serce: '❤️', tryb_skrzynia: '📦', tryb_gwiazda: '⭐', tryb_mc: '⛏️', tryb_tron: '👑', tryb_diament: '💎', tryb_cfg: '⚙️', tryb_moneta: '💰',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'AnarchiaShop',
  slogan: 'Kaska Na Anarchię',
  brandText: 'AnarchiaShop', // marka w tekście i stopce („© 2026 AnarchiaShop × Panel Klienta”)
  brandHeader: 'Anarchia Shop', // marka w nagłówku w ramce (bot sam robi z niej „ɑɴɑʀᴄʜιɑ sʜᴏᴘ”)
  brandEmoji: '⚔️', // emotka sklepu: nazwa serwera, kategorie, status i wszystko, co nie ma swojej emotki
  serverName: 'Anarchia Shop × Sezon 1', // nazwa serwera („⚔️ヽAnɑrchιɑ Shop × Sεzon 1”). Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  headerEmoji: 'panel', // 'panel' = każdy nagłówek ma swoją pasującą emotkę (🎫, 💾, 🎣…) • 'sklep' = wszędzie ⚔️
  letters: 'czasem', // ozdobne litery ɑ ε ι w panelach: 'czasem' = po 1–2 w wyróżnionych słowach, nagłówkach, przyciskach i menu • 'zawsze' = każde a, e, i • false = zwykłe. Linki, kody i nicki zawsze zwykłe
  headerLetters: 'kapitaliki', // litery w nagłówku: 'kapitaliki' („ᴘɑɴᴇʟ ᴋʟιᴇɴᴛᴀ”) • 'zwykle'
  menuEmoji: '💡', // emotka przy „Wybierz…” w menu
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi niżej
  strip: true, // cienki pasek z logo na górze wiadomości (false = nigdzie)
  color: 0x9a9a9a, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: 'ヽ', // „💾ヽpanεl·sprzεdawcy”
  ticketSep: '︲', // kanały ticketów „🆘︲pomoc-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, którą płaci klient
  botNick: 'AnarchiaShopヽBot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  autoAvatar: true, // bot sam ustawia sobie avatar z assets/avatar.png (false = zostaje ten z Developer Portal)

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',
  // 🔒 GUILD_ID w .env = jedyny serwer tego bota. Ktoś doda go gdzie indziej? Bot od razu stamtąd wychodzi i daje znać na #logi-serwera.

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI W NAGŁÓWKACH (w ramce działają tylko zwykłe emoji) ─────────────
  // tytuł wiadomości → emotka. Panele mają swoją w texts (pole emoji), typy ticketów w tickets.types (chEmoji), a logi biorą emotkę swojego kanału.
  // Czego nie ma nigdzie = emotka sklepu.
  headerEmojis: {
    Gotowe: '✅', Uwaga: '⚠️', Informacja: '💡', Komendy: '📖', Powiadomienie: '🔔', Przypomnienie: '⏰', Transkrypt: '📜', 'Zamknięto Twojego Ticketa': '📜', Dowody: '📸', Setup: '🛠️', 'Stare Kanały': '🧹', 'Nowe Kanały': '✨',
    'Utworzono Ticketa': '🎫', 'Podsumowanie Ticketa': '🎫', Przejęcie: '🔒', Odprzejęcie: '🔓', 'Ticket Zamknięty': '📁', 'Zamykanie Ticketa': '🔒', 'Ustawienia Ticketa': '⚙️', 'Klient Czeka': '⏰', Wezwanie: '📣',
    'Dodana Osoba': '➕', 'Usunięta Osoba': '➖', 'Dodani Sprzedawcy': '➕', 'Zmiana Kategorii': '🔀', 'Zmień Kategorię': '🔀', 'Dane Do Płatności': '💳', 'Wpłata Klienta': '💸', 'Wpłata Przyjęta': '✅', 'Nowa Cena': '🏷️', 'Nowa Ilość': '🏷️', Zwrot: '↩️',
    'Zamówienie Zrealizowane': '✅', 'Nowy Legit Check': '🎖️', 'Nowy Rekord': '🔥', Opinia: '🌟', Zaproszenie: '📬', 'Twoje Zaproszenia': '📬', 'Wejście Na Serwer': '👋', 'Twoje Statystyki': '📊', 'Statystyki Klienta': '📊', 'Historia Zakupów': '🧾', 'Topka Klientów': '🏆', 'Nowa Ranga': '🚀',
    'Klucz Przenoszenia': '🔑', 'Konto Przeniesione': '🔑', 'Wylosowana Zniżka': '🎁', Konkurs: '🎉', 'Konkurs Zakończony': '🏁', 'Wyniki Konkursu': '🏆', 'Wygrany Konkurs': '🏆', Promocja: '🔥', 'Promocja Zakończona': '🏁', Restock: '🎏', Ogłoszenie: '📢',
    'Podanie Przyjęte': '🤝', 'Podanie Odrzucone': '❌', 'Podanie Nie Przeszło': '⛔', 'Screeny Legitek': '📸', 'Zmiana Rekrutacji': '📝',
    'Nowe Partnerstwo': '🤝', 'Partnerstwo Odrzucone': '❌', 'Twoje Partnerstwa': '🤝', 'Wypłata Realizatora': '💸', 'Topka Realizatorów': '🏆', 'Twoja Wypłata': '💸', 'Nasza Reklama': '📢',
    'Twoje Zarobki': '💰', 'Sprzedane Produkty': '🧾', 'Twoje Dane': '💳', Sprzedawca: '💼', 'Płatność LTC': '🪙', 'Podaj TXID': '🪙', 'Wpłata LTC': '🪙', 'Rozliczenie Opłacone': '✅', 'Historia Wpłat': '🧾', 'Odhacz Wpłatę': '✅', 'Daruj Opłatę': '🎁', 'Kto Płaci': '👥',
    Oszust: '🧧', Zawieszenie: '⛔', 'Zdjęte Zawieszenie': '✅', 'Zawieś Sprzedawcę': '⛔', 'Zmiana Limitu': '📶', 'Limit Sprzedawcy': '📶', Awans: '🚀', Degradacja: '📉', 'Nowa Osoba W Ekipie': '🤝', 'Koniec Współpracy': '🚪', Zmiana: '🔁', 'Zmiana Ceny': '🏷️', 'Nowy Cennik': '➕', 'Usuń Cennik': '🗑️', 'Usunięty Cennik': '🗑️', 'Usuń Osobę Z Ekipy': '🚪', 'Zamówienia Wstrzymane': '🔒', 'Zamówienia Wznowione': '🔓', Przerwa: '⏳', Promocje: '🔥', Zaproszenia: '📬', 'Dowód Na Reakcję': '📌',
  },

  // tytuły, które w nagłówku albo stopce mają inny zapis niż zwykle (reszta: tytuł + ozdobne litery)
  headerLook: { 'Metody Płatności': 'metody platnosci', 'Wylosuj Zniżkę': 'wylosuj zniżke', Przejęcie: 'przejecie', Odprzejęcie: 'odprzejecie', 'Zdjęte Zawieszenie': 'zdjete zawieszenie' },
  footerLook: { 'Wylosuj Zniżkę': 'Wylosuj Zniżke' },
  footerNoYear: ['Restock'], // stopka bez roku („© AnarchiaShop × Restock”)

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'as_', // nazwy emotek aplikacji: as_ticket, as_koszyk…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1500×500) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    strip: baner('pasek'), // cienki pasek z logo (1200×100) na samej górze każdej wiadomości
    verify: baner('weryfikacja'), rules: baner('regulamin'), lobby: baner('lobby'), cennik: baner('cennik'), tickets: baner('tickety'), summary: baner('podsumowanie'), payments: baner('platnosci'),
    lc: baner('lc'), reviews: baner('opinie'), inviteTop: baner('zaproszenia'), pings: baner('pingi'), kadra: baner('kadra'), legit: baner('reakcje'), stats: baner('statystyki'), dzienne: baner('dzienne'),
    client: baner('panel-klienta'), drop: baner('drop'), giveaway: baner('konkurs'), promos: baner('promocja'), restock: baner('restock'), news: baner('ogloszenia'),
    partners: baner('partnerstwa'), realizator: baner('panel-realizatora'), seller: baner('panel-sprzedawcy'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'),
    recruit: baner('rekrutacja'), ad: baner('reklama'), changes: baner('zmiany'), promotions: baner('awanse'), transcript: baner('transkrypt'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['⚔️ {name} × {slogan}', '🎖️ Legit checki: {lc}', '🌟 Opinie: {reviews}', '👥 Osoby na serwerze: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // team = zespół (widzi komendy ekipy) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = nazwa bez emotki i ozdobnych liter
  roles: [
    { key: 'owner', emoji: '👑', name: 'Właściciel', color: 0xff4d4d, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '🔱', name: 'Współwłaściciel', color: 0xff6f91, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '🛡️', name: 'Administrator', color: 0x5c8dff, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '🔨', name: 'Moderator', color: 0x8be04e, hoist: true, team: true, mod: true },
    { key: 'support', emoji: '🎧', name: 'Support', color: 0x45d9e8, hoist: true, team: true },
    { key: 'helper', emoji: '🛟', name: 'Pomocnik', color: 0x7dd3fc, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0xa8c4d9, hoist: true, team: true },
    { key: 'seller', emoji: '💰', name: 'Sprzedawca', color: 0x34d399, hoist: true, team: true },
    { key: 'realizator', emoji: '🤝', name: 'Realizator', color: 0xf0abfc, hoist: true, team: true }, // robi partnerstwa
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot daje je sam po zamówieniu
    { key: 'legend', emoji: '🐉', name: 'Legenda', color: 0xa855f7, hoist: true },
    { key: 'vip', emoji: '💎', name: 'VIP', color: 0xfacc15, hoist: true },
    { key: 'regular', emoji: '🔥', name: 'Stały Klient', color: 0xfb923c, hoist: true },
    { key: 'client', emoji: '🛒', name: 'Klient', color: 0xffd98a, hoist: true },
    { key: 'member', emoji: '⛏️', name: 'Użytkownik', color: 0x99aab5 },
    // pingi – każdy wybiera sam na #wybierz-pingi
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'pingRestock', name: 'ping.restock', color: 0, raw: true },
    { key: 'pingPromo', name: 'ping.promocje', color: 0, raw: true },
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x4b5563 },
    { key: 'scammer', emoji: '🧧', name: 'Oszust', color: 0x7f1d1d },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać)
  //      partner = zweryfikowani czytają, realizatorzy piszą • realizator = panel realizatorów • seller / sellerWrite = sprzedawcy czytają / piszą
  //      team / teamWrite = cała ekipa czyta / pisze • mod = administracja i moderatorzy czytają • admin = administracja czyta • owner = tylko właściciele
  //      voice, teamVoice = kanały głosowe dla wszystkich i dla ekipy
  categories: [
    { key: 'catStart', name: 'Lobby', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '👋', name: 'witamy', type: 'start' },
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
    ] },
    { key: 'catInfo', name: 'Ważne', type: 'public', channels: [
      { key: 'rules', emoji: '📜', name: 'regulamin serwera', type: 'start' },
      { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      { key: 'promos', emoji: '🔥', name: 'promocje', type: 'public' },
      { key: 'restock', emoji: '🎏', name: 'restock', type: 'public' },
      { key: 'giveaways', emoji: '🎉', name: 'konkursy', type: 'public' },
      { key: 'pings', emoji: '🛎️', name: 'wybierz pingi', type: 'public' },
      { key: 'blacklist', emoji: '🐈‍⬛', name: 'blacklista', type: 'list' },
      { key: 'scam', emoji: '🧧', name: 'oszuści', type: 'list' },
    ] },
    { key: 'catShop', name: 'Zakupy', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'payMethods', emoji: '💳', name: 'metody płatności', type: 'public' },
    ] },
    { key: 'catCennik', name: 'Cennik', type: 'public', channels: [] }, // kanały cenników robi bot – jeden na każdy tryb (config.cennik i Panel Ownera)
    { key: 'catTrust', name: 'Wiarygodność', type: 'public', channels: [
      { key: 'lc', emoji: '🎖️', name: 'legit checki', type: 'write', counter: 'lc' },
      { key: 'reviews', emoji: '🌟', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'legit', emoji: '📌', name: 'zaznacz reakcję', type: 'public', counter: 'legit' },
      { key: 'kadra', emoji: '💡', name: 'nasza kadra', type: 'public' },
      { key: 'stats', emoji: '🗻', name: 'statystyki', type: 'public' },
      { key: 'dailyStats', emoji: '📈', name: 'dzienne statystyki', type: 'public' },
    ] },
    { key: 'catClient', name: 'Dla Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🪩', name: 'panel klienta', type: 'public' },
      { key: 'drop', emoji: '🎣', name: 'wylosuj zniżkę', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'topka zaproszeń', type: 'public' },
    ] },
    { key: 'catChat', name: 'Rozmowy', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'media', emoji: '📷', name: 'media', type: 'write' },
      { key: 'voice1', emoji: '🔊', name: 'rozmowy 1', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🔊', name: 'rozmowy 2', type: 'voice', voice: true },
    ] },
    { key: 'catPartner', name: 'Dołącz Do Nas', type: 'public', channels: [
      { key: 'partners', emoji: '💼', name: 'partnerstwa', type: 'partner' },
      { key: 'realizatorPanel', emoji: '🤝', name: 'panel realizatora', type: 'realizator' },
      { key: 'recruit', emoji: '📝', name: 'rekrutacja', type: 'public' },
    ] },
    { key: 'catSeller', name: 'Sprzedawcy', type: 'seller', channels: [
      { key: 'sellerPanel', emoji: '💾', name: 'panel sprzedawcy', type: 'seller' },
      { key: 'settlements', emoji: '💻', name: 'rozliczenia', type: 'seller' },
      { key: 'sellerChat', emoji: '💬', name: 'czat sprzedawców', type: 'sellerWrite' },
    ] },
    { key: 'catTeam', name: 'Ekipa', type: 'team', channels: [
      { key: 'teamNews', emoji: '📣', name: 'ogłoszenia ekipy', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🚀', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '💬', name: 'czat ekipy', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'narada ekipy', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', name: 'Zarząd', type: 'admin', channels: [
      { key: 'settlePanel', emoji: '🧾', name: 'panel rozliczeń', type: 'admin' },
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
      { key: 'payouts', emoji: '💸', name: 'wypłaty', type: 'admin' },
    ] },
    { key: 'catLogs', name: 'Logi', type: 'admin', channels: [
      { key: 'transcripts', emoji: '📜', name: 'transkrypty', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'dowody', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'logi ticketów', type: 'admin' },
      { key: 'logLc', emoji: '🎖️', name: 'logi lc', type: 'admin' },
      { key: 'logMoney', emoji: '💵', name: 'logi finansów', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi ekipy', type: 'admin' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '💬', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🛠️', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  ticketsAfter: 'catPartner', // kategorie ticketów stoją zaraz pod tą kategorią, a niżej już tylko kanały ekipy
  // kategorie na tickety (każda ma swoje typy) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkOrder', name: 'Zamówienia', roles: ['admin', 'mod', 'support', 'seller'] },
    { key: 'tkHelp', name: 'Pomoc', roles: ['admin', 'mod', 'support', 'helper', 'trial'] },
    { key: 'tkReport', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkPartner', name: 'Współpraca', roles: ['admin', 'realizator'] },
    { key: 'tkRecruit', name: 'Rekrutacja', roles: ['admin'] }, // podania czyta tylko administracja
    { key: 'tkClaimed', name: 'Przejęte', roles: ['admin'] }, // tu trafia każdy przejęty ticket (tickets.claimedCategory)
  ],
  // „Usuń Stare Kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia sklepu, której nie da się odzyskać
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'partners', 'giveaways', 'promos', 'payouts', 'settlements', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', pings: 'pings', kadra: 'kadra', legit: 'legit', stats: 'stats', dailyStats: 'dailyStats', tickets: 'tickets', payments: 'payMethods', lcInfo: 'lc', reviews: 'reviews',
    recruit: 'recruit', client: 'clientPanel', drop: 'drop', inviteTop: 'inviteTop', realizator: 'realizatorPanel', seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── CENNIKI ─────────────
  // To wartości startowe – przy pierwszym /setup lecą do bazy, a potem zmieniasz je na Discordzie: Panel Ownera → wybierz cennik.
  // rate = kurs „X$ za 1 PLN”, big = lepszy kurs od kwoty bigFrom (PLN), min = najmniejsze zamówienie (PLN)
  // icon = emotka przy nazwie, emoji = emotka w nazwie kanału, channel = nazwa kanału
  cennik: {
    max: 20, // najwięcej cenników na serwerze
    maxOrder: 10000, // największe zamówienie w PLN (literówka typu „500kk” nie przejdzie)
    plnBare: 5000, // w tickecie sama liczba do tylu = PLN („50”), większa = kaska („550000”)
    list: [{ key: 'anarchia-lifesteal', name: 'Anarchia Lifesteal', channel: 'anarchia lf', icon: 'tryb_serce', emoji: '🛒', rate: 10500, big: 11000, bigFrom: 100, min: 10 }],
    // ikonki do wyboru przy „Dodaj Cennik”
    icons: [
      { icon: 'tryb_serce', emoji: '❤️', name: 'Serce' }, { icon: 'tryb_skrzynia', emoji: '📦', name: 'Skrzynia' }, { icon: 'tryb_gwiazda', emoji: '⭐', name: 'Gwiazda' }, { icon: 'tryb_mc', emoji: '⛏️', name: 'Minecraft' },
      { icon: 'tryb_tron', emoji: '👑', name: 'Korona' }, { icon: 'tryb_diament', emoji: '💎', name: 'Diament' }, { icon: 'tryb_moneta', emoji: '💰', name: 'Moneta' }, { icon: 'tryb_cfg', emoji: '⚙️', name: 'Zębatka' },
    ],
  },

  // ───────────── METODY PŁATNOŚCI ─────────────
  // To wartości startowe – na Discordzie włączasz je, wyłączasz i zmieniasz prowizję: Panel Ownera → Metody Płatności.
  // fee = prowizja w % (dolicza się sama do „Do Zapłaty”) • min = najmniejsza kwota zamówienia (PLN) przy tej metodzie
  // off: true = na start wyłączona • how = co klient ma zrobić (wtedy bot nie potrzebuje danych sprzedawcy)
  payments: [
    { id: 'blik', name: 'Blik', emoji: 'blik', fee: 0 },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'krypto', name: 'Inne Crypto', emoji: 'krypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15 },
    { id: 'mypsc', name: 'MyPSC', emoji: 'mypsc', fee: 20, min: 30 },
    { id: 'skrill', name: 'Skrill', emoji: 'skrill', fee: 0 },
    { id: 'zen', name: 'Zen', emoji: 'zen', fee: 0 },
    { id: 'revolut', name: 'Revolut', emoji: 'revolut', fee: 0 },
    { id: 'kodblik', name: 'Kod Blik', emoji: 'blik', fee: 0, off: true, how: 'Wyślij kod BLIK na tym tickecie' },
    { id: 'bank', name: 'Przelew', emoji: 'bank', fee: 0, off: true },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    claimedCategory: 'tkClaimed', // przejęty ticket przechodzi do tej kategorii, a po „Odprzejmij” wraca do swojej ('' = zostaje, gdzie był); widzą go dalej te same osoby
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – opłacone zamówienia się nie zamykają
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Kaska Wydana” screen wpłaty jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Użytkownik nigdy. Dopisz 'seller', jeśli sprzedawcy też mają zamykać.
    closeBy: ['mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („🆘︲pomoc-nick”) • own: true = formularz jest w osobnym module (zakup.js) • hidden: true = nie ma jej w menu na #stwórz-ticketa (ma swój przycisk)
    // sellers: false = sprzedawcy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj Sprzedawców”
    // notifyAfterMin = własny czas do „Nikt jeszcze nie odpisał?” (podania rozpatruje się dłużej niż zamówienia)
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select
    types: [
      { id: 'zakup', label: 'Zakup Kaski', short: 'zakup', emoji: 'koszyk', chEmoji: '🛒', category: 'tkOrder', notify: ['seller'], order: true, own: true },
      { id: 'pomoc', label: 'Pomoc', short: 'pomoc', emoji: 'support', chEmoji: '🆘', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        questions: [{ id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie doszła mi kaska', max: 900 }] },
      { id: 'nagroda', label: 'Odbiór Nagrody', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkOrder', notify: ['seller'],
        questions: [
          { id: 'co', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. 100 000$ z konkursu', max: 120 },
          { id: 'nick', label: 'Nick W Grze', placeholder: 'np. Steve', max: 32 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', short: 'oszust', emoji: 'oszust', chEmoji: '🧧', category: 'tkReport', notify: ['mod'], sellers: false,
        questions: [
          { id: 'kto', label: 'Kto Oszukał? (Nick Albo ID)', short: 'Oszust', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Co Się Stało?', short: 'Opis', style: 'paragraph', placeholder: 'np. wziął 50 PLN i zablokował', max: 900 },
        ] },
      { id: 'partner', label: 'Partnerstwo', short: 'partnerstwo', emoji: 'partner', chEmoji: '🤝', category: 'tkPartner', notify: ['realizator'], sellers: false,
        questions: [
          { id: 'link', label: 'Link Do Serwera', short: 'Serwer', placeholder: 'np. https://discord.gg/...', max: 120 },
          { id: 'opis', label: 'Kilka Słów O Serwerze', short: 'Opis', style: 'paragraph', placeholder: 'np. sklep z rangami MC, 400 osób', max: 600 },
        ] },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '🐈‍⬛', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        questions: [{ id: 'text', label: 'Dlaczego Mamy Zdjąć Wpis?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '📝', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @sprzedawca x1 Produkt Jaki Zakupiłeś [Metoda Płatności] [Kwota {currency}]',
    example: '+rep @sprzedawca x1 525 000$ Anarchia Lifesteal [BLIK] [50.00 {currency}]',
    webhook: true, // dobry LC bot wrzuca jeszcze raz z nickiem i awatarem klienta (nikt go już nie zmieni ani nie skasuje); false = zostaje wiadomość klienta
    reaction: '✅', // reakcja bota pod dobrym LC (bot daje swoją emotkę „legit”, a jak jej brak – tę)
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // sprzedawca dostaje PV przy każdym LC na siebie
    remindH: 12, // po tylu h od wydania kaski bot przypomina klientowi o legit checku (0 = bez przypomnienia)
    closeH: 24, // …a po tylu h ticket zamyka się sam, nawet bez legit checka
  },
  // ───────────── ZAZNACZ REAKCJĘ (✔ / ✖ pod panelem) ─────────────
  legit: {
    proofMin: 10, // tyle minut jest na dodanie dowodu po reakcji ✖…
    breakDays: 7, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: { everyMin: 5 }, // co ile minut odświeżają się #statystyki i #dzienne-statystyki

  // ───────────── CZAT TO NIE RYNEK ─────────────
  rynek: { everyMin: 10 }, // co ile minut bot sam wysyła „Czat to nie rynek” na #czat (poprzednia wiadomość znika). 0 = wyłączone

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko klient (ranga Klient albo zrealizowane zamówienie)
    cooldownH: 24,
    reactions: ['serce', 'ogien', 'kciuk'], // reakcje bota pod każdą opinią (klucze emotek z góry pliku)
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
  },

  // ───────────── RANGI KLIENTÓW (min = ile PLN trzeba wydać łącznie) – bot daje najwyższą zdobytą sam ─────────────
  clientRanks: [
    { key: 'client', min: 1 }, // po pierwszym zamówieniu
    { key: 'regular', min: 100 },
    { key: 'vip', min: 300 },
    { key: 'legend', min: 1000 },
  ],

  // ───────────── EKIPA ─────────────
  team: {
    ladder: ['owner', 'coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi od najwyższej (kto kogo może awansować)
    manage: ['coowner', 'admin', 'mod', 'support', 'helper', 'trial'], // rangi, które dają /awans i /degradacja (sprzedawców i realizatorów dodaje Panel Ownera)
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
    limits: [{ lc: 0, limit: 50 }, { lc: 50, limit: 100 }, { lc: 100, limit: 250 }, { lc: 250, limit: 0 }],
    positions: [
      { id: 'pomocnik', name: 'Pomocnik', role: 'helper', ranks: ['helper', 'trial'], icon: 'support', open: true, slots: 0, minAge: 14, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 17', max: 3 },
          { id: 'czas', label: 'Ile Czasu Dziennie Masz Dla Nas?', short: 'Czas Dziennie', type: 'select', options: ['Do 2 h', 'Od 2 h do 4 h', 'Od 4 h do 6 h', 'Ponad 6 h'] },
          { id: 'doswiadczenie', label: 'Twoje Doświadczenie', style: 'paragraph', placeholder: 'np. 3 miesiące na supporcie, serwer na 500 osób', max: 500 },
          { id: 'sytuacja', label: 'Klient Pisze, Że Nie Dostał Kaski. Co Robisz?', short: 'Klient Nie Dostał Kaski', style: 'paragraph', placeholder: 'np. najpierw proszę o screen i nick z gry', max: 500 },
          { id: 'dlaczego', label: 'Dlaczego Właśnie Ty?', style: 'paragraph', placeholder: 'np. znam Anarchię i szybko odpisuję', max: 500 },
        ] },
      { id: 'sprzedawca', name: 'Sprzedawca', role: 'seller', icon: 'koszyk', open: true, slots: 0, minAge: 16, minLc: 20, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'lc', label: 'Ile Masz Legit Checków?', short: 'Legit Checki', placeholder: 'np. 50', max: 8 },
          { id: 'link', label: 'Gdzie Są Twoje Legitki?', short: 'Gdzie Są Legitki', placeholder: 'np. https://discord.gg/...', max: 200 },
          { id: 'screeny', label: 'Screeny Legitek', type: 'file', maxValues: 5 },
          { id: 'kaska', label: 'Ile Kaski Masz Na Start I Na Jakim Trybie?', short: 'Kaska Na Start', placeholder: 'np. 20kk$ na Anarchia Lifesteal', max: 200 },
        ] },
    ],
  },

  // ───────────── SPRZEDAWCY ─────────────
  // Limit = największe zamówienie, jakie sprzedawca może wziąć (Panel Ownera → Zmień limit sprzedawcy). Bot dopisuje go do nicku: „Steve [Limit 100PLN]”.
  sellers: {
    nick: ' [Limit {limit}]', // dopisek w nicku ('' = bot nie rusza nicków)
    noLimit: 'NL', // co wpisać, gdy sprzedawca nie ma limitu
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

  // ───────────── PARTNERSTWA ─────────────
  partners: {
    rate: 0.6, // ile PLN wpada realizatorowi za jedno partnerstwo
    dailyMax: 6, // tyle partnerstw dziennie może zrobić jedna osoba
    repeatDays: 14, // ten sam serwer można dodać znowu po tylu dniach
    minPayout: 10, // wypłata od tylu PLN
    reaction: '✅',
    // nasza reklama do skopiowania na inne serwery (tylko zwykłe emotki – nasze by się tam nie pokazały). Dane wpisuje bot, zawsze aktualne:
    // {link} = stałe zaproszenie • {mode} {rate} {big} {bigFrom} = pierwszy cennik • {drop} = największa zniżka do wylosowania • {methods} = metody płatności • {jobs} = otwarta rekrutacja
    // Linijka, dla której nie ma danych (np. nikogo nie szukamy), sama wypada.
    ad: [
      '# ⚔️︲Anarchia Shop',
      '> 💸︲**Brakuje Ci** __kaski__ na **Anarchii**? U nas kupisz ją **tanio** i bez __kombinowania__!',
      '',
      '> 🛒︲**{mode}:**',
      '> **{rate}** - 1 PLN',
      '> **{big}** - 1 PLN, jeżeli więcej niż **{bigFrom}**',
      '',
      '> 🎉︲**Konkursy**, __promocje__ i __restocki__',
      '> 🎣︲**Losowanie** zniżki do **{drop}** raz na 24 h',
      '> 💳︲**Płacisz** przez {methods}',
      '> 📝︲**Szukamy** do ekipy: {jobs}',
      '',
      '**Wbijaj** do nas i **zgarnij** swoją __kaskę__!',
      '{link}',
    ].join('\n'),
  },

  // ───────────── PINGI (kolejność = kolejność na panelu i w menu; text = szare zdanie pod nazwą) ─────────────
  pings: [
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: '**Dostawaj** powiadomienia __o konkursach__ - **darmo to uczciwa cena.**' },
    { role: 'pingRestock', label: 'Restocki', emoji: 'pinezka', text: '**Bądź na bieżąco** z __najlepszymi okazjami__ - **często pojawiają się fajne __zniżki__.**' },
    { role: 'pingPromo', label: 'Promocje', emoji: 'pad', text: '**Dowiedz się** jako __pierwszy__ o nowych __promocjach__ - **szybko się kończą.**' },
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: '**Nie przegap** __żadnego__ **__ogłoszenia__** - **np. nowe zmiany na serwerze.**' },
  ],

  // ───────────── PROMOCJE (% = tyle więcej kaski za tę samą cenę) ─────────────
  promos: { maxPct: 50, minMinutes: 10, maxDays: 30 },

  // ───────────── KONKURSY ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── WYLOSUJ ZNIŻKĘ (pct = o ile % taniej, chance = szansa w %) ─────────────
  drop: {
    codePrefix: 'AS-', // początek wylosowanych kodów („AS-7KQ2XM”)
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

  // ───────────── BLACKLISTA ─────────────
  blacklist: { onJoin: 'role' }, // osoba z listy na serwerze: role = traci dostęp i dostaje rangę Blacklista • kick • ban • nic

  // ───────────── LOGI SERWERA (false = wyłączone) ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  // Dział = title + icon (emotka z góry pliku) + punkty (krótko: 3–6 słów). {maxOpen} = ile ticketów naraz, {breakDays} = przerwa za reakcję bez dowodu
  rules: [
    { title: 'Serwer', icon: 'osoby', lines: ['Szanuj __innych__ - bez wyzwisk i prowokacji.', 'Bez __spamu__, floodu i reklam.', 'Reklama na PV = __ban__.', 'Czat to __nie rynek__ - handel tylko na ticketach.', 'Nie podszywaj się pod __naszą kadrę__.'] },
    { title: 'Tickety', icon: 'ticket', lines: ['Najwyżej `{maxOpen}` __naraz__.', 'Pusty ticket dla żartu = __przerwa__.', 'Ticket zamyka tylko __administracja__.'] },
    { title: 'Zakupy', icon: 'koszyk', lines: ['Płacisz tylko na dane z __ticketa__.', 'Najpierw __wpłata__, potem kaska.', 'Podaj dobry __nick w grze__ i tryb.', 'Sprawdź kaskę __od razu__ po odbiorze.', 'Po zakupie zostaw __legit checka__.', 'Cofnięta wpłata = __blacklista__.'] },
    { title: 'Zwroty', icon: 'zwrot', lines: ['Nie wydamy kaski? Oddajemy __całą wpłatę__.', 'Wydanej kaski __nie zwracamy__.', 'Zły nick w tickecie = __bez zwrotu__.'] },
    { title: 'Konkursy I Zniżki', icon: 'prezent', lines: ['Jedna osoba = __jedno konto__.', 'Fałszywe zaproszenia się __nie liczą__.', '„Nie legit” bez dowodu = __przerwa__ `{breakDays}`.'] },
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
      noRealizator: 'To jest **tylko dla __realizatorów__**.',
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
      emoji: '✅',
      body: '**Chcesz zobaczyć** resztę __serwera__ i nasz **cennik**? Przejdź szybką **__weryfikację__**!',
      cta: '**Kliknij** przycisk **__poniżej__** - zajmie Ci to __kilka sekund__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      emoji: '📜',
      body: '**Bycie** na __naszym serwerze__, oznacza **automatyczną** akceptację __regulaminu__.\n**Jeśli masz jakiś** problem, bądź __pytanie__ możesz **od razu** nam to __zgłosić__.',
      button: 'Kliknij, aby zapoznać się z regulaminem!',
      report: 'Kliknij, aby zgłosić problem',
      // sekcja z przyciskiem na #witamy i #zaproszenia
      check: 'Sprawdź __nasz__ regulamin',
      open: 'Sprawdź',
      note: 'Zanim __zrobisz__ ticketa **prosimy** - obczaj __nasz__ **regulamin**.',
    },
    welcome: {
      title: 'Nowa Osoba',
      emoji: '👋',
      body: '**Hejka {user}**! Miło **Cię** u __nas widzieć__!',
      body2: '**Jest** nam __mega mega__ miło, że **wpadłeś**. Rozgość się!',
      remind: '**Przypominamy**, że __nieprzestrzeganie__ naszego **regulaminu** może wiązać się z __lotą__.',
      thanks: 'Dzięki, że wbiłeś! Witaj w {name}!',
    },
    invites: {
      known: '{user} **dołączył na serwer**, a __zaprosił__ go **{inviter}**, który ma już **teraz** {n}!',
      unknown: '{user} **dołączył na serwer**, ale __nie udało__ mi się **ustalić** kto go **__zaprosił__**. Możliwe, że __dołączył__ **za pomocą** vanitki!',
      fake: '{user} **dołączył na serwer** od **{inviter}**, ale to __świeże konto__, więc **zaproszenie** się **__nie liczy__**.',
      hope: '**Mamy nadzieję**, że będziesz **__kupował__** na naszym __serwerze__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      emoji: '🏆',
      body: '**Ciekawi Cię** kto zaprosił do nas __najwięcej osób__? A może **chcesz sprawdzić** __swoje__ **zaproszenia**?',
      button: 'Kliknij, aby sprawdzić swoje zaproszenia!',
    },
    // wygląd 1:1 jak na zdjęciu
    cennik: {
      title: 'CENNIK',
      below: '__jeżeli mniej niż__',
      above: '__jeżeli więcej niż__',
      min: '__Minimalna kwota zamówienia wynosi__ **{min}.**',
      soldOut: '**Chwilowo** brak __kaski__ na tym trybie.',
      // tylko w trakcie promocji (ceny wyżej są już przeliczone)
      promo: '**Promocja** __+{pct}% kaski__, koniec {when}!',
    },
    tickets: {
      title: 'Stwórz Ticketa',
      emoji: '🎫',
      body: '**Brakuje Ci** __kaski__ na **Anarchii**? A może **potrzebujesz pomocy** od __administracji__?',
      cta: '**Skorzystaj** z menu **__poniżej__** i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
      placeholder: 'Wybierz opcję z rozwijanego menu!',
    },
    payments: {
      title: 'Metody Płatności',
      emoji: '💳',
      fee: '{pct}% Prowizji',
      min: ', min. {min}',
      // karta z danymi sprzedawcy na tickecie
      data: 'Dane Płatności',
      seller: 'Dane płatności **sprzedawcy**: {seller}',
      copy: 'Kopiuj',
      ping: 'Ping',
    },
    lc: {
      title: 'Legit Check',
      emoji: '🎖️',
    },
    reviews: {
      title: 'Wystaw Opinię',
      emoji: '🌟',
      body: '**Wystawiając** nam __opinię__ dajesz **innym** znać, co Cię u nas **__zadowoliło__**!',
      cta: '**Opinię** możesz napisać __klikając__ w przycisk **poniżej**!',
      button: 'Kliknij, aby wystawić opinię!',
    },
    client: {
      title: 'Panel Klienta',
      emoji: '🪩',
      body: '**Ciekawi Cię** ile wydałeś **u nas** łącznie? Albo **chcesz zobaczyć** topkę **naszych** __najlepszych__ klientów?',
      cta: '**Wybierz** interesującą Cię **opcję __poniżej__**!',
      placeholder: 'Wybierz opcję z rozwijanego menu!',
    },
    drop: {
      title: 'Wylosuj Zniżkę',
      emoji: '🎣',
      body: '**Witaj** w systemie **__dropów__**! Raz na **`{h}h`** możesz __wylosować__ zniżki, dzięki którym kupisz u nas **__produkty__** taniej o tyle __%%__, ile **wylosowałeś**!',
      button: 'Kliknij, aby wylosować świetną okazję!',
      count: 'Super zniżki losowało: {n}!',
    },
    pings: {
      title: 'Wybierz Ping',
      emoji: '🛎️',
      body: '**Jeśli zależy Ci** na tym, by być __zawsze na bieżąco__ i **otrzymywać więcej** wiadomości dotyczących **__naszego__** __serwera__, odbierz swoje rangi **poniżej**!',
      placeholder: 'Wybierz Role Jakimi Jesteś Zainteresowany...',
    },
    kadra: {
      title: 'Nasza Kadra',
      emoji: '💡',
      body: '**Poznaj** naszych **__sprzedawców__**! Wybierz osobę z listy, aby zobaczyć jej **statystyki** oraz **szczegółowe informacje**.',
      cta: '**Wybierz** interesującego Cię sprzedawcę z listy **__poniżej__**!',
      button: 'Kliknij, aby zobaczyć wszystkich sprzedawców!',
      pick: '**Wybierz** sprzedawcę z listy **__poniżej__**!',
      placeholder: 'Wybierz sprzedawcę z rozwijanego menu!',
    },
    legit: {
      title: 'Czy Jesteśmy Legit?',
      emoji: '📌',
      footer: 'Zaznacz Reakcję',
      yes: '**Uważasz**, że **jesteśmy __LEGIT__**? Zostaw reakcję {yes} __pod__ **tą wiadomością**!',
      no: '**Twierdzisz**, że __nie__ **jesteśmy __LEGIT__**? Zareaguj {no} __pod__ **tą wiadomością**!',
      rule: '**Wystawienie** reakcji {no} __bez dowodu__ przez `{min} min` skutkuje **przerwą na {days}**!',
      ruleSoft: '**Reakcja** {no} __bez dowodu__ po `{min} min` **sama zniknie**!', // gdy breakDays = 0
      // wiadomość dla osoby, która zaznaczyła ✖
      ask: '**Co** poszło __nie tak__? **Dodaj** dowód, a administracja to **sprawdzi**!',
      askCta: '**Czas** mija {when} - bez dowodu leci __przerwa__!',
      askCtaSoft: '**Czas** mija {when} - potem reakcja __zniknie__!',
      button: 'Dodaj Dowód',
    },
    stats: { title: 'Statystyki', emoji: '🗻' },
    dailyStats: { title: 'Dzienne Statystyki', emoji: '📈' },
    blacklist: { title: 'Blacklista', emoji: '🐈‍⬛' },
    scam: { title: 'Oszust', emoji: '🧧' },
    rynek: {
      title: 'Czat To Nie Rynek!',
      emoji: '🛑',
      head: 'Czat __nie jest miejscem__ do kupna / sprzedaży czegokolwiek',
      lines: [
        'Wszelkie **oferty kupna lub sprzedaży** na czacie lub na **dm** są **surowo zakazane**.',
        'Próba **werbowania klientów**, **promowania usług** lub **pośrednictwa** bez zgody administracji może skutkować **ostrzeżeniem lub banem**.',
        '__Jeśli chcesz__ **coś kupić** - skorzystaj z {channel}!',
      ],
      footer: 'Informacja',
    },
    partners: { title: 'Nowe Partnerstwo', emoji: '🤝' },
    realizator: {
      title: 'Panel Realizatora',
      emoji: '🤝',
      body: '**Witaj** w **Panelu Realizatora**! Tutaj możesz __wygodnie__ sprawdzić swoje **zarobki**, przeglądać ostatnie **partnerstwa** oraz __zlecić wypłatę__!',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany!',
    },
    seller: {
      title: 'Panel Sprzedawcy',
      emoji: '💾',
      body: '**Witaj** w **Panelu Sprzedawcy**! Tutaj możesz __wygodnie__ kontrolować swoje **zarobki**, przeglądać ostatnio **sprzedane produkty** oraz __zarządzać danymi__ do wypłat!',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany!',
    },
    recruit: {
      title: 'Rekrutacja',
      emoji: '📝',
      body: '**Chcesz dołączyć** do __naszej ekipy__? A może **masz już legitki** i szukasz miejsca do __sprzedawania__?',
      cta: '**Wybierz** stanowisko z menu **__poniżej__**!',
      placeholder: 'Wybierz stanowisko z rozwijanego menu!',
      open: 'Szukamy',
      closed: 'Mamy Komplet',
      none: '**Na razie** nikogo __nie szukamy__ - zaglądaj tu **częściej**!',
      nonePlaceholder: 'Na razie nikogo nie szukamy...',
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
      sellerCta: '**Dodaj** swoje dane płatnicze na {channel}, a klienci będą mieli __gdzie zapłacić__!',
      rejected: '**Dzięki** za podanie, ale tym razem __się nie udało__.',
    },
    settlements: {
      title: 'Rozliczenia',
      emoji: '💻',
      pay: 'Zapłać LTC',
      txid: 'Podaj TXID',
      empty: '**Nie ma** jeszcze żadnych __sprzedawców__.',
    },
    settlePanel: {
      title: 'Panel Rozliczeń',
      emoji: '🧾',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany!',
    },
    owner: {
      title: 'Panel Ownera',
      emoji: '👑',
      body: '**Chcesz zmienić** __kurs__ w cenniku? A może **dodać** kogoś do **__naszej ekipy__**?',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany!',
    },
  },
};
