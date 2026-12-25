// 🔮 WizardShop︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (produkty, ceny, tickety, LC, opinie, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 💜 fioletowe emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🔮', strzalki: '»', strzalka: '➡️', powrot: '↩️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '❤️', kciuk: '👍', kciuk_dol: '👎', partner: '🤝', ekipa: '👨‍👩‍👦', kadra: '💼', gwiazda: '⭐',
  pieniadze: '💵', pln: '💵', metka: '🏷️', karta: '💳', blik: '📱', bank: '🏦', paypal: '🅿️', psc: '🎟️', mypsc: '🎟️', ltc: '🪙', krypto: '🪙', skrill: '👛', zen: '💳', revolut: '💳', wyplata: '💸', zwrot: '↩️',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', opinie: '📝', olowek: '✏️', kopiuj: '📋', link: '🔗', koszyk: '🛒', sklep: '🏪', pudelko: '📦', restock: '🎏', gwarancja: '🛡️',
  klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', legit: '✅', ustawienia: '⚙️', odswiez: '🔄', przelacz: '🔀', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', klepsydra: '⏳', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  portfel: '👛', procent: '💯', megafon: '📢', gazeta: '📰', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', palnik: '🪄',
  prezent: '🎁', konkurs: '🎉', konfetti: '🎉', kostka: '🎲', iskry: '✨', ogien: '🔥', piorun: '⚡', pad: '🎮', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷', bot: '🤖', zwoj: '📜',
  // produkty i kategorie
  p_nitro: '🚀', p_boost: '💎', p_trial: '⏳', p_karta: '💳', p_discord: '💬', p_dekoracje: '🎨', p_osoby: '👥', p_stream: '🎬', p_netflix: '🍿', p_spotify: '🎵', p_disney: '🏰', p_hbo: '📺', p_youtube: '▶️', p_crunchyroll: '🍥', p_prime: '📦',
  p_vpn: '🛡️', p_nordvpn: '🛡️', p_surfshark: '🦈', p_expressvpn: '🛡️', p_mullvad: '🛡️', p_konta: '🪪', p_chatgpt: '🤖', p_canva: '🎨', p_duolingo: '🦉', p_gry: '🎮', p_minecraft: '⛏️', p_roblox: '🧱', p_fortnite: '🎯', p_valorant: '🔫', p_steam: '🎮', p_epic: '🎮',
  p_social: '📱', p_tiktok: '🎵', p_instagram: '📷', p_klucze: '🔑', p_windows: '🪟', p_office: '📄', p_losowe: '🎲', p_uslugi: '🛠️', p_grafika: '🖌️', p_inne: '✨',
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'WizardShop',
  slogan: 'Magiczne Ceny',
  brandText: 'WizardShop', // marka w tekście i stopce („© 2026 WizardShop × Oferta Nitro”)
  brandHeader: 'Wizard Shop', // marka w nagłówku w ramce (bot sam robi z niej „ᴡιᴢɑʀᴅ sʜᴏᴘ”)
  brandEmoji: '🔮', // emotka sklepu: nazwa serwera, kategorie, status i wszystko, co nie ma swojej emotki
  serverName: '', // nazwa serwera, np. 'Wizard Shop' („🔮ヽWιzɑrd Shop”). Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  headerEmoji: 'panel', // 'panel' = każdy nagłówek ma swoją pasującą emotkę (🎫, 💾, 🎣…) • 'sklep' = wszędzie 🔮
  letters: 'czasem', // ozdobne litery ɑ ε ι w panelach: 'czasem' = po 1–2 w wyróżnionych słowach, nagłówkach, przyciskach i menu • 'zawsze' = każde a, e, i • false = zwykłe. Linki, kody i nicki zawsze zwykłe
  headerLetters: 'kapitaliki', // litery w nagłówku: 'kapitaliki' („ᴘɑɴᴇʟ ᴋʟιᴇɴᴛᴀ”) • 'zwykle'
  menuEmoji: '💡', // emotka przy „Wybierz…” w menu
  headerIndent: 20, // spacje przed emotką w dużym nagłówku – na telefonie tytuł sam ładnie schodzi niżej
  strip: true, // pasek „WIZARD” na górze paneli z banerem (false = zwykły nagłówek z tytułem)
  color: 0xd349f4, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: 'ヽ', // „🛒ヽnɑszεˑprodukty”
  ticketSep: 'ヽ', // kanały ticketów „🆘ヽpomoc-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta, którą płaci klient
  botNick: 'WιzardShop™ヽBot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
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
    Oszust: '🧧', 'Ceny I Produkty': '🏷️', Zawieszenie: '⛔', 'Zdjęte Zawieszenie': '✅', 'Zawieś Sprzedawcę': '⛔', 'Zmiana Limitu': '📶', 'Limit Sprzedawcy': '📶', Awans: '🚀', Degradacja: '📉', 'Nowa Osoba W Ekipie': '🤝', 'Koniec Współpracy': '🚪', Zmiana: '🔁', 'Zmiana Ceny': '🏷️', 'Nowy Produkt': '➕', 'Usunięty Produkt': '🗑️', Usuwanie: '🗑️', 'Zmień Ceny': '🏷️', 'Wyniki Wyszukiwania': '🔍', Propozycja: '💡', 'Decyzja W Sprawie Propozycji': '💡', 'Usuń Osobę Z Ekipy': '🚪', 'Zamówienia Wstrzymane': '🔒', 'Zamówienia Wznowione': '🔓', Przerwa: '⏳', Promocje: '🔥', Zaproszenia: '📬', 'Dowód Na Reakcję': '📌',
  },

  // tytuły, które w nagłówku albo stopce mają inny zapis niż zwykle (reszta: tytuł + ozdobne litery)
  headerLook: {},
  footerLook: {},

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'ws_', // nazwy emotek aplikacji: ws_ticket, ws_koszyk…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1600×467) ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    strip: baner('pasek'), // pasek „WIZARD” (2000×146) na samej górze paneli
    footer: 'assets/banery/stopka-{rok}.png', // stopka z logo; {rok} = bieżący rok (gotowe do 2035, potem stopka robi się tekstem)
    products: baner('nasze-produkty'), search: baner('wyszukaj-produkt'), proposals: baner('propozycje'),
    verify: baner('weryfikacja'), rules: baner('regulamin'), lobby: baner('powitalnia'), tickets: baner('stworz-ticket'), summary: baner('podsumowanie-ticketa'), payments: baner('metody-platnosci'),
    lc: baner('legit-check'), reviews: baner('opinie'), invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'), pings: baner('wybierz-pingi'), kadra: baner('nasza-kadra'), legit: baner('zaznacz-reakcje'), stats: baner('statystyki'), dzienne: baner('dzienne-lc'),
    client: baner('panel-klienta'), drop: baner('wylosuj-znizke'), giveaway: baner('konkursy'), promos: baner('promocje'), restock: baner('restock'), news: baner('ogloszenia'),
    partners: baner('partnerstwa'), realizator: baner('panel-realizatora'), seller: baner('panel-sprzedawcy'), settlements: baner('rozliczenia'), settlePanel: baner('panel-rozliczen'), owner: baner('panel-ownera'),
    recruit: baner('rekrutacja'), ad: baner('reklama'), blacklist: baner('blacklista'), scam: baner('oszusci'), changes: baner('zmiany'), promotions: baner('awanse'), transcript: baner('transkrypt'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🔮 {name} × {slogan}', '🎖️ Legit checki: {lc}', '🌟 Opinie: {reviews}', '👥 Osoby na serwerze: {members}'],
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
    { key: 'legend', emoji: '🧙', name: 'Arcymag', color: 0xd349f4, hoist: true },
    { key: 'vip', emoji: '💎', name: 'VIP', color: 0xfacc15, hoist: true },
    { key: 'regular', emoji: '🔥', name: 'Stały Klient', color: 0xfb923c, hoist: true },
    { key: 'client', emoji: '🛒', name: 'Klient', color: 0xffd98a, hoist: true },
    { key: 'member', emoji: '🔮', name: 'Użytkownik', color: 0x99aab5 },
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
      { key: 'welcome', emoji: '👋', name: 'powitalnia', type: 'start' },
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
    ] },
    { key: 'catInfo', name: 'Ważne', type: 'public', channels: [
      { key: 'rules', emoji: '📜', name: 'regulamin serwera', type: 'start' },
      { key: 'news', emoji: '📢', name: 'ogłoszenia', type: 'public' },
      { key: 'promos', emoji: '🔥', name: 'promocje', type: 'public' },
      { key: 'giveaways', emoji: '🎁', name: 'konkursy', type: 'public' },
      { key: 'pings', emoji: '🛎️', name: 'wybierz pingi', type: 'public' },
      { key: 'blacklist', emoji: '🐈‍⬛', name: 'blacklista', type: 'list' },
      { key: 'scam', emoji: '🧧', name: 'oszuści', type: 'list' },
    ] },
    { key: 'catShop', name: 'Zakupy', type: 'public', channels: [
      { key: 'products', emoji: '🛒', name: 'nasze produkty', type: 'public' },
      { key: 'search', emoji: '🕵️‍♀️', name: 'wyszukaj produkt', type: 'public' },
      { key: 'restock', emoji: '🎏', name: 'restock', type: 'public' },
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'payMethods', emoji: '💳', name: 'metody płatności', type: 'public' },
    ] },
    { key: 'catTrust', name: 'Wiarygodność', type: 'public', channels: [
      { key: 'lc', emoji: '🎖️', name: 'legit checki', type: 'write', counter: 'lc' },
      { key: 'reviews', emoji: '🌟', name: 'opinie klientów', type: 'public', counter: 'reviews' },
      { key: 'legit', emoji: '📌', name: 'zaznacz reakcję', type: 'public', counter: 'legit' },
      { key: 'kadra', emoji: '💡', name: 'nasza kadra', type: 'public' },
      { key: 'stats', emoji: '🗻', name: 'statystyki', type: 'public' },
      { key: 'dailyStats', emoji: '📈', name: 'dzienne lc', type: 'public' },
    ] },
    { key: 'catClient', name: 'Dla Klienta', type: 'public', channels: [
      { key: 'clientPanel', emoji: '🪩', name: 'panel klienta', type: 'public' },
      { key: 'drop', emoji: '🎣', name: 'wylosuj zniżkę', type: 'public' },
      { key: 'proposals', emoji: '💭', name: 'propozycje', type: 'public' },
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
  oldChannels: { keep: ['lc', 'reviews', 'legit', 'blacklist', 'scam', 'partners', 'giveaways', 'promos', 'payouts', 'settlements', 'proposals', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    products: 'products', search: 'search', proposals: 'proposals', verify: 'verify', rules: 'rules', pings: 'pings', kadra: 'kadra', legit: 'legit', stats: 'stats', dailyStats: 'dailyStats', tickets: 'tickets', payments: 'payMethods', lcInfo: 'lc', reviews: 'reviews',
    recruit: 'recruit', client: 'clientPanel', drop: 'drop', inviteTop: 'inviteTop', realizator: 'realizatorPanel', seller: 'sellerPanel', settlements: 'settlements', settlePanel: 'settlePanel', owner: 'ownerPanel',
  },

  // ───────────── NASZE PRODUKTY ─────────────
  // To wartości startowe – przy pierwszym /setup lecą do bazy, a potem wszystko zmieniasz na Discordzie: Panel Ownera → „Zmień ceny i produkty”.
  // kategoria: [nazwa, ikonka, oferty] • oferta: [nazwa, ikonka, produkty] • produkt: [nazwa, czas trwania ('' = bez), cena w PLN, ilość ('' = bez wiersza)]
  katalog: {
    maxOrder: 10000, // największe zamówienie w PLN
    maxSztuk: 100, // tyle sztuk jednego produktu na raz
    naStrone: 5, // ile produktów na jednej stronie oferty
    wyniki: 5, // ile produktów pokazuje „Wyszukaj Produkt”
    // skróty, które rozumie wyszukiwarka
    alias: { dc: 'discord', yt: 'youtube', mc: 'minecraft', ig: 'instagram', insta: 'instagram', tt: 'tiktok', vbucksy: 'vbucks', vbucki: 'vbucks', robuxy: 'robux', boost: 'boost', boosty: 'boost', gpt: 'chatgpt', win: 'windows', rok: '1y', miesiac: '1m' },
    // ikonki do wyboru przy nowej kategorii i ofercie (max 25)
    icons: [
      ['p_nitro', 'Nitro'], ['p_boost', 'Boost'], ['p_discord', 'Discord'], ['p_dekoracje', 'Paleta'], ['p_stream', 'Streaming'], ['p_vpn', 'VPN'], ['p_konta', 'Konto'], ['p_gry', 'Gry'], ['p_social', 'Social Media'], ['p_klucze', 'Klucz'], ['p_uslugi', 'Usługi'], ['p_grafika', 'Pędzel'],
      ['p_steam', 'Steam'], ['p_minecraft', 'Minecraft'], ['p_roblox', 'Roblox'], ['p_fortnite', 'Fortnite'], ['p_karta', 'Karta'], ['p_osoby', 'Osoby'], ['p_losowe', 'Kostka'], ['bot', 'Bot'], ['prezent', 'Prezent'], ['korona', 'Korona'], ['ogien', 'Ogień'], ['gwiazda', 'Gwiazda'], ['p_inne', 'Iskry'],
    ],
    start: [
      ['Nitro', 'p_nitro', [
        ['Nitro Gift', 'prezent', [['Nitro Boost via Gift 1M Bez Gwarancji', '1 Miesiąc', 18, 1], ['Nitro Boost via Gift 1M Z Gwarancją', '1 Miesiąc', 24, 1], ['Nitro Basic via Gift 1M', '1 Miesiąc', 8, 1], ['Nitro Boost via Gift 1Y', '1 Rok', 180, 1]]],
        ['Nitro Trial', 'p_trial', [['Nitro Trial 1M', '1 Miesiąc', 5, 1], ['Nitro Trial 3M', '3 Miesiące', 12, 1]]],
        ['Nitro Via CC', 'p_karta', [['Nitro Boost via CC 1M', '1 Miesiąc', 14, 1], ['Nitro Basic via CC 1M', '1 Miesiąc', 6, 1]]],
        ['Server Boosts', 'p_boost', [['Server Boosts x7 1M', '1 Miesiąc', 20, 7], ['Server Boosts x14 1M', '1 Miesiąc', 35, 14], ['Server Boosts x14 3M', '3 Miesiące', 75, 14]]],
      ]],
      ['Discord', 'p_discord', [
        ['Dekoracje Profilu', 'p_dekoracje', [['Dekoracja Avatara', 'Na Zawsze', 12, 1], ['Efekt Profilu', 'Na Zawsze', 15, 1]]],
        ['Członkowie', 'p_osoby', [['Członkowie Offline', '', 10, 100], ['Członkowie Online', '', 18, 100]]],
      ]],
      ['Streamingi', 'p_stream', [
        ['Netflix', 'p_netflix', [['Netflix 4K 1M', '1 Miesiąc', 18, 1]]],
        ['Spotify', 'p_spotify', [['Spotify Premium 1M', '1 Miesiąc', 10, 1], ['Spotify Premium 3M', '3 Miesiące', 25, 1], ['Spotify Premium 12M', '1 Rok', 80, 1]]],
        ['Disney+', 'p_disney', [['Disney+ 1M', '1 Miesiąc', 12, 1]]],
        ['HBO Max', 'p_hbo', [['HBO Max 1M', '1 Miesiąc', 12, 1]]],
        ['YouTube', 'p_youtube', [['YouTube Premium 1M', '1 Miesiąc', 12, 1]]],
        ['Crunchyroll', 'p_crunchyroll', [['Crunchyroll Mega Fan 1M', '1 Miesiąc', 8, 1]]],
        ['Prime Video', 'p_prime', [['Prime Video 1M', '1 Miesiąc', 8, 1]]],
      ]],
      ['VPNy', 'p_vpn', [
        ['NordVPN', 'p_nordvpn', [['NordVPN 1M', '1 Miesiąc', 8, 1], ['NordVPN 1Y', '1 Rok', 35, 1]]],
        ['Surfshark', 'p_surfshark', [['Surfshark 1M', '1 Miesiąc', 8, 1]]],
        ['ExpressVPN', 'p_expressvpn', [['ExpressVPN 1M', '1 Miesiąc', 9, 1]]],
        ['Mullvad', 'p_mullvad', [['Mullvad 1M', '1 Miesiąc', 20, 1]]],
      ]],
      ['Inne Konta', 'p_konta', [
        ['ChatGPT', 'p_chatgpt', [['ChatGPT Plus 1M', '1 Miesiąc', 35, 1]]],
        ['Canva', 'p_canva', [['Canva Pro 1M', '1 Miesiąc', 8, 1], ['Canva Pro 1Y', '1 Rok', 25, 1]]],
        ['Duolingo', 'p_duolingo', [['Duolingo Super 1M', '1 Miesiąc', 8, 1]]],
      ]],
      ['Gry', 'p_gry', [
        ['Minecraft', 'p_minecraft', [['Minecraft Java & Bedrock', 'Na Zawsze', 60, 1]]],
        ['Roblox', 'p_roblox', [['Robux', '', 35, 1000]]],
        ['Fortnite', 'p_fortnite', [['V-Bucks', '', 25, 1000]]],
        ['Valorant', 'p_valorant', [['Valorant Points', '', 22, 475]]],
        ['Steam', 'p_steam', [['Doładowanie Steam 50 PLN', '', 50, 1]]],
      ]],
      ['Social Boosty', 'p_social', [
        ['TikTok', 'p_tiktok', [['Obserwacje TikTok', '', 12, 1000], ['Polubienia TikTok', '', 6, 1000], ['Wyświetlenia TikTok', '', 5, 10000]]],
        ['Instagram', 'p_instagram', [['Obserwacje Instagram', '', 12, 1000], ['Polubienia Instagram', '', 6, 1000]]],
      ]],
      ['Klucze', 'p_klucze', [
        ['Windows', 'p_windows', [['Windows 10 Pro', 'Na Zawsze', 20, 1], ['Windows 11 Pro', 'Na Zawsze', 20, 1]]],
        ['Office', 'p_office', [['Office 2021 Pro Plus', 'Na Zawsze', 30, 1]]],
        ['Losowe Klucze', 'p_losowe', [['Losowy Klucz Steam', 'Na Zawsze', 5, 1]]],
      ]],
      ['Inne Usługi', 'p_uslugi', [
        ['Grafiki', 'p_grafika', [['Logo', '', 30, 1], ['Baner', '', 20, 1]]],
        ['Boty Discord', 'bot', [['Bot Discord', '', 100, 1]]],
      ]],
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
    proofRequired: false, // true = przy „Zamówienie Wydane” screen wpłaty jest obowiązkowy (trafia na #dowody)
    // kto zamyka tickety (oprócz administratorów i właścicieli). Klient i Użytkownik nigdy. Dopisz 'seller', jeśli sprzedawcy też mają zamykać.
    closeBy: ['mod', 'support'],
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („🆘ヽpomoc-nick”) • own: true = formularz jest w osobnym module (zamowienie.js) • hidden: true = nie ma jej w menu na #stwórz-ticketa (ma swój przycisk)
    // sellers: false = sprzedawcy nie widzą ticketa, dopóki ktoś nie kliknie „Dodaj Sprzedawców”
    // notifyAfterMin = własny czas do „Nikt jeszcze nie odpisał?” (podania rozpatruje się dłużej niż zamówienia)
    // hello + next = powitanie na górze ticketa: przywitanie i co dalej ({user} = klient). Zamówienie ma „co dalej” w texts.ticket.order, bo zmienia się razem z ticketem
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; description = szara podpowiedź pod pytaniem; type: text (domyślnie) | select
    types: [
      { id: 'zamowienie', label: 'Zamówienie', short: 'zakup', emoji: 'koszyk', chEmoji: '🛒', category: 'tkOrder', notify: ['seller'], order: true, own: true,
        hello: '**Siema** {user}! **Dzięki**, że robisz zakupy __właśnie u nas__!' },
      { id: 'pomoc', label: 'Pomoc', short: 'pomoc', emoji: 'support', chEmoji: '🆘', category: 'tkHelp', notify: ['support', 'helper'], sellers: false,
        hello: '**Siema** {user}! **Dobrze**, że piszesz - zaraz to razem __ogarniemy__!',
        next: '**Masz** screena albo link? **Wrzuć** go od razu __tutaj__, pójdzie szybciej!',
        questions: [{ id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', description: 'Im więcej napiszesz, tym szybciej pomożemy', style: 'paragraph', placeholder: 'np. nie mogę zalogować się na konto', max: 900 }] },
      { id: 'reklamacja', label: 'Reklamacja', short: 'reklamacja', emoji: 'gwarancja', chEmoji: '♻️', category: 'tkHelp', notify: ['support', 'seller'],
        hello: '**Siema** {user}! **Szkoda**, że coś __nie działa__ - już to **sprawdzamy**!',
        next: '**Wrzuć** tutaj screena z błędem i **niczego nie zmieniaj** na koncie, dopóki nie __odpiszemy__!',
        questions: [
          { id: 'co', label: 'Co Nie Działa?', short: 'Produkt', placeholder: 'np. Netflix 4K 1M', max: 120 },
          { id: 'kiedy', label: 'Kiedy Kupione?', description: 'Wystarczy data i nick sprzedawcy', placeholder: 'np. 3 dni temu u @sprzedawca', max: 100 },
          { id: 'opis', label: 'Co Się Dzieje?', short: 'Opis', description: 'Screeny wrzucisz za chwilę na ticket', style: 'paragraph', placeholder: 'np. konto wylogowało mnie i hasło nie pasuje', max: 900 },
        ] },
      { id: 'nagroda', label: 'Odbiór Nagrody', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkOrder', notify: ['seller'],
        hello: '**Gratulacje** {user}! **Nagroda** czeka już tylko __na Ciebie__!',
        next: '**Napisz** tutaj, na jakie **konto** mamy ją __wysłać__!',
        questions: [
          { id: 'co', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. Nitro Boost 1M z konkursu', max: 120 },
          { id: 'skad', label: 'Skąd Jest?', placeholder: 'np. konkurs albo nagroda za zaproszenia', max: 100 },
        ] },
      { id: 'oszust', label: 'Zgłoś Oszusta', short: 'oszust', emoji: 'oszust', chEmoji: '🧧', category: 'tkReport', notify: ['mod'], sellers: false,
        hello: '**Dzięki** {user}, że __dajesz znać__! **Sprawdzimy** to i zrobimy z tym __porządek__.',
        next: '**Wrzuć** tutaj screeny **rozmowy** i __przelewu__ - bez dowodów nikogo **nie wpiszemy**!',
        questions: [
          { id: 'kto', label: 'Kto Oszukał? (Nick Albo ID)', short: 'Oszust', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Co Się Stało?', short: 'Opis', description: 'Dowody wrzucisz za chwilę na ticket', style: 'paragraph', placeholder: 'np. wziął 50 PLN i zablokował', max: 900 },
        ] },
      { id: 'partner', label: 'Partnerstwo', short: 'partnerstwo', emoji: 'partner', chEmoji: '🤝', category: 'tkPartner', notify: ['realizator'], sellers: false,
        hello: '**Siema** {user}! **Fajnie**, że chcesz zrobić z nami __partnerstwo__!',
        next: '**Wrzuć** tutaj swoją __reklamę__, a realizator **sprawdzi** serwer i odpisze!',
        questions: [
          { id: 'link', label: 'Link Do Serwera', short: 'Serwer', description: 'Najlepiej taki, który nie wygasa', placeholder: 'np. https://discord.gg/...', max: 120 },
          { id: 'opis', label: 'Kilka Słów O Serwerze', short: 'Opis', style: 'paragraph', placeholder: 'np. serwer o grach, 400 osób', max: 600 },
        ] },
      { id: 'odwolanie', label: 'Odwołanie', short: 'odwolanie', emoji: 'pinezka', chEmoji: '🐈‍⬛', category: 'tkReport', notify: ['mod'], sellers: false, hidden: true,
        hello: '**Siema** {user}! **Przeczytamy** odwołanie i sprawdzimy wpis __jeszcze raz__.',
        next: '**Masz** dowody, że to pomyłka? **Wrzuć** je __tutaj__!',
        questions: [{ id: 'text', label: 'Dlaczego Mamy Zdjąć Wpis?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '📝', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true,
        hello: '**Siema** {user}! **Dzięki** za __podanie__ - zarząd przeczyta je **na spokojnie**.',
        next: '**Chcesz** coś dodać? **Napisz** to __tutaj__ - decyzja też przyjdzie na ten ticket!' },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @sprzedawca x1 Produkt Jaki Zakupiłeś [Metoda Płatności] [Kwota {currency}]',
    example: '+rep @sprzedawca x1 Nitro Boost 1M [BLIK] [18.00 {currency}]',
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
    breakDays: 7, // …a bez niego leci przerwa na tyle dni (0 = bot tylko daje znać administracji)
  },
  stats: { everyMin: 5 }, // co ile minut odświeżają się #statystyki i #dzienne-lc

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko klient (ranga Klient albo zrealizowane zamówienie)
    cooldownH: 24,
    reactions: ['serce', 'ogien', 'kciuk'], // reakcje bota pod każdą opinią (klucze emotek z góry pliku)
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
          { id: 'sytuacja', label: 'Klient Pisze, Że Konto Nie Działa. Co Robisz?', short: 'Klient Zgłasza Problem', style: 'paragraph', placeholder: 'np. najpierw proszę o screen i ID ticketa', max: 500 },
          { id: 'dlaczego', label: 'Dlaczego Właśnie Ty?', style: 'paragraph', placeholder: 'np. znam się na produktach i szybko odpisuję', max: 500 },
        ] },
      { id: 'sprzedawca', name: 'Sprzedawca', role: 'seller', icon: 'koszyk', open: true, slots: 0, minAge: 16, minLc: 20, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'lc', label: 'Ile Masz Legit Checków?', short: 'Legit Checki', placeholder: 'np. 50', max: 8 },
          { id: 'link', label: 'Gdzie Są Twoje Legitki?', short: 'Gdzie Są Legitki', placeholder: 'np. https://discord.gg/...', max: 200 },
          { id: 'screeny', label: 'Screeny Legitek', type: 'file', maxValues: 5 },
          { id: 'produkty', label: 'Co Chcesz Sprzedawać?', short: 'Produkty', placeholder: 'np. Nitro, Netflix i boosty', max: 200 },
        ] },
    ],
  },

  // ───────────── SPRZEDAWCY ─────────────
  // Limit = największe zamówienie, jakie sprzedawca może wziąć (Panel Ownera → Zmień limit sprzedawcy). Bot dopisuje go do nicku: „Merlin [Limit 100PLN]”.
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
    // {link} = stałe zaproszenie • {products} = kategorie z #nasze-produkty • {drop} = największa zniżka do wylosowania • {methods} = metody płatności • {jobs} = otwarta rekrutacja
    // Linijka, dla której nie ma danych (np. nikogo nie szukamy), sama wypada.
    ad: [
      '# 🔮︲Wizard Shop',
      '> ✨︲**Szukasz** __Nitro__, **konta** albo __gierki__ w **magicznej cenie**? U nas to **znajdziesz**!',
      '',
      '> 🛒︲**Mamy:** {products}',
      '> 🎉︲**Konkursy**, __promocje__ i __restocki__',
      '> 🎣︲**Losowanie** zniżki do **{drop}** raz na 24 h',
      '> 💳︲**Płacisz** przez {methods}',
      '> 📝︲**Szukamy** do ekipy: {jobs}',
      '',
      '**Wbijaj** do nas i **wyczaruj** coś dla __siebie__!',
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

  // ───────────── PROMOCJE (% = o tyle taniej, na wszystko albo na jedną kategorię) ─────────────
  promos: { maxPct: 80, minMinutes: 10, maxDays: 30 },

  // ───────────── KONKURSY ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── WYLOSUJ ZNIŻKĘ (pct = o ile % taniej, chance = szansa w %) ─────────────
  drop: {
    codePrefix: 'WS-', // początek wylosowanych kodów („WS-7KQ2XM”)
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
    { title: 'Zakupy', icon: 'koszyk', lines: ['Płacisz tylko na dane z __ticketa__.', 'Najpierw __wpłata__, potem produkt.', 'Sprawdź produkt __od razu__ po odbiorze.', 'Nie zmieniaj __hasła__ na kupionym koncie.', 'Po zakupie zostaw __legit checka__.', 'Cofnięta wpłata = __blacklista__.'] },
    { title: 'Reklamacje', icon: 'gwarancja', lines: ['Gwarancja działa tylko przy produktach __z gwarancją__.', 'Bez __legit checka__ nie ma gwarancji.', 'Nie wydamy produktu? Oddajemy __całą wpłatę__.', 'Użytego produktu __nie zwracamy__.'] },
    { title: 'Konkursy I Zniżki', icon: 'prezent', lines: ['Jedna osoba = __jedno konto__.', 'Fałszywe zaproszenia się __nie liczą__.', '„Nie legit” bez dowodu = __przerwa__ `{breakDays}`.'] },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: zaczepka na górze (body), krótka przydatna rzecz w środku (more + moreIcon; bez niej środek jest pusty) i 1 zdanie na dole (cta). emoji = emotka w nagłówku.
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
      body: '**Chcesz zobaczyć** resztę __serwera__ i nasze **produkty**? Przejdź szybką **__weryfikację__**!',
      more: '**Po drugiej stronie** czekają też __konkursy__, **promocje** i losowanie __zniżek__!',
      moreIcon: 'prezent',
      cta: '**Kliknij** przycisk **__poniżej__** - zajmie Ci to __kilka sekund__!',
      button: 'Kliknij, aby się zweryfikować!',
    },
    rules: {
      title: 'Regulamin',
      emoji: '📜',
      body: '**Bycie** na __naszym serwerze__, oznacza **automatyczną** akceptację __regulaminu__.\n**Jeśli masz jakiś** problem, bądź __pytanie__ możesz **od razu** nam to __zgłosić__.',
      button: 'Kliknij, aby zapoznać się z regulaminem!',
      report: 'Kliknij, aby zgłosić problem',
      // sekcja z przyciskiem na #powitalnia i #zaproszenia
      check: 'Sprawdź __nasz__ regulamin',
      open: 'Sprawdź',
      note: 'Zanim __zrobisz__ ticketa **prosimy** - obczaj __nasz__ **regulamin**.',
    },
    welcome: {
      title: 'Nowa Osoba',
      emoji: '👋',
      body: '**Hejka {user}**! Fajnie, że **jesteś** z __nami__!',
      body2: '**Rozgość się** i rzuć okiem na nasze __produkty__!',
      remind: '**Przypominamy**, że __nieprzestrzeganie__ naszego **regulaminu** może wiązać się z __lotą__.',
      thanks: 'Dzięki, że jesteś! Witaj w {name}!',
    },
    invites: {
      known: '{user} **dołączył na serwer**, a __zaprosił__ go **{inviter}**, który ma już **teraz** {n}!',
      unknown: '{user} **dołączył na serwer**, ale __nie udało__ mi się **ustalić** kto go **__zaprosił__**. Możliwe, że __dołączył__ **za pomocą** vanitki!',
      fake: '{user} **dołączył na serwer** od **{inviter}**, ale to __świeże konto__, więc **zaproszenie** się **__nie liczy__**.',
      hope: '**Mamy nadzieję**, że **__wyczarujesz__** u nas coś dla __siebie__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      emoji: '🏆',
      body: '**Ciekawi Cię** kto zaprosił do nas __najwięcej osób__? A może **chcesz sprawdzić** __swoje__ **zaproszenia**?',
      more: '**Liczy się** każda osoba, która **zostaje** z nami na __serwerze__!',
      moreIcon: 'osoby',
      cta: '**Kliknij** przycisk **__poniżej__** i zobacz, które masz __miejsce__!',
      button: 'Kliknij, aby sprawdzić swoje zaproszenia!',
      myCta: '**Wrzuć** link do serwera znajomym i **wspinaj się** w __topce__!',
    },
    products: {
      title: 'Nasze Produkty',
      emoji: '🛒',
      body: '**Masz ochotę** na serial? A może wolisz __pograć__ albo **odpicować** swój __profil__? U nas **__wyczarujesz wszystko__**, czego Ci **trzeba**!',
      more: '**Cena** stoi przy każdym __produkcie__, a ticket z gotową **kwotą** zrobisz w __kilka sekund__!',
      moreIcon: 'metka',
      cta: '**Wybierz** kategorię **__poniżej__**, a pokażemy Ci __całą ofertę__!',
      // „Zamówienie” wybrane na #stwórz-ticketa
      order: '**Co** dziś dla Ciebie __wyczarujemy__? Znajdź swój **produkt**, a ticket __zrobi się sam__!',
      orderCta: '**Wybierz** kategorię **__poniżej__**, potem ofertę i **kliknij** przycisk przy __produkcie__!',
      offersCta: '**Wybierz** ofertę **__poniżej__**, a zobaczysz **ceny** i __czas trwania__!',
      buyCta: '**Kliknij** przycisk obok **produktu**, a zrobimy Ci ticket z __gotową kwotą__!',
      placeholder: 'Wybierz opcję z rozwijanego menu!',
      // widoki po kliknięciu (prywatne)
      offersPlaceholder: 'Wybierz ofertę z rozwijanego menu!',
      buy: 'Kliknij, aby zakupić!',
      soldOut: 'Chwilowo brak',
      back: 'Powrót do kategorii',
      backOffer: 'Wróć do oferty',
      gone: '**Tego produktu** już __nie ma__ w ofercie.',
      none: '**Na razie** jest tu __pusto__. Zajrzyj __za chwilę__!',
      soldOutLong: '**Chwilowo** __brak__ tego produktu.',
      promo: '**Promocja** `-{pct}%`, koniec {when}!',
    },
    search: {
      title: 'Wyszukaj Produkt',
      emoji: '🕵️',
      body: '**Nie chcesz** przeszukiwać całego __cennika__ w poszukiwaniu produktu? Albo **po prostu** zależy Ci na __czasie__?',
      more: '**Wystarczy** kawałek nazwy, np. `nitro` albo `netflix` - pokażemy Ci **wszystko**, co __pasuje__!',
      moreIcon: 'zarowka',
      cta: '**Kliknij** przycisk **__poniżej__**, aby __od razu wyszukać__ interesujący **Cię produkt**!',
      button: 'Wyszukaj interesujący cię produkt!',
      none: '**Nie mamy** nic takiego jak {q}. **Zapytaj** na __tickecie__ - może to __wyczarujemy__!',
    },
    proposals: {
      title: 'Propozycje',
      emoji: '💭',
      body: '**Masz pomysł**, co u nas __dodać__ albo **zmienić**? Może **brakuje Ci** jakiegoś __produktu__?',
      more: '**Każdą** propozycję czyta __administracja__, a decyzję wyślemy Ci na **PV**!',
      moreIcon: 'dzwonek',
      cta: '**Kliknij** przycisk **__poniżej__** i daj innym **__zagłosować__**!',
      button: 'Kliknij, aby dodać propozycję!',
    },
    tickets: {
      title: 'Stwórz Ticketa',
      emoji: '🎫',
      body: '**Chcesz złożyć zamówienie, zgłosić __reklamację__** bądź **potrzebujesz __pomocy__**?',
      more: '**Odpisujemy** zwykle w __kilka minut__, więc na jedną sprawę **wystarczy** jeden __ticket__!',
      moreIcon: 'zegar',
      cta: '**Wybierz** kategorię **__poniżej__**, a my **zajmiemy się __resztą__**!',
      placeholder: 'Wybierz opcję z rozwijanego menu!',
    },
    // wiadomości na samym tickecie i zaraz po jego założeniu
    ticket: {
      created: '**Gotowe!** Twój ticket czeka tutaj: {channel}',
      createdCta: '**Wejdź** na niego i __zostań chwilę__ - nasz zespół już dostał **powiadomienie**!',
      hello: '**Siema** {user}! **Dzięki** za wiadomość - zaraz __odpiszemy__!', // typ ticketa bez własnego hello
      // zamówienie: „co dalej” zmienia się razem z ticketem ({who} = osoba, która go przejęła)
      order: {
        open: '**Sprzedawca** zaraz przejmie ten ticket i **wyśle** Ci tutaj __dane do płatności__!',
        claimed: '**Zamówieniem** zajmuje się {who} - po wpłacie **kliknij** __Ping__ pod danymi do płatności!',
        paid: '**Wpłata** jest już u nas - **szykujemy** dla Ciebie __zamówienie__!',
        done: '**Zamówienie** jest już __wydane__ - dzięki za **zaufanie**!',
        refunded: '**Pieniądze** za to zamówienie są __zwrócone__.',
      },
      claimed: 'Ticket **przejęty** przez {who} - od teraz ta osoba __zajmuje się__ Tobą!',
      claimedOrder: '**Dane** do płatności dostaniesz tutaj __za moment__!',
      unclaimed: 'Ticket jest **znowu** wolny - zaraz __zajmie się nim__ ktoś **inny**!',
      closing: '**Zamykamy** ten ticket {when}. Dzięki, że jesteś __z nami__!',
      closingCta: '**Zapis rozmowy** leci do Ciebie na __PV__. Coś jeszcze? **Wbijaj** śmiało po nowy __ticket__!',
      wait: '**Nikt** z naszego zespołu jeszcze Ci __nie odpisał__?',
      waitCta: '**Kliknij** przycisk __**poniżej**__, a **damy im znać**!',
      call: '**Halo, jesteś tam?** Czekamy na Twoją __odpowiedź__!',
      callCta: '**Odpisz** tutaj, a od razu __lecimy dalej__!',
      callPv: '**Czekamy** na Ciebie na __tickecie__! **Wpadnij** na chwilę, żebyśmy mogli to __dokończyć__.',
      paid: '**Wpłata dotarła!** Sprzedawca już **szykuje** Twoje __zamówienie__.',
      newPrice: '**Zapłać** już tę __nową kwotę__!',
      refund: '**Oddajemy** Ci pieniądze za to __zamówienie__ - sorki za **kłopot**!',
    },
    payments: {
      title: 'Metody Płatności',
      emoji: '💳',
      body: '**Płać tak**, jak Ci __wygodnie__! U nas obowiązują **takie** __prowizje__:',
      cta: '**Metodę** wybierasz przy zamówieniu, a __dane do płatności__ wysyłamy **tylko** na __tickecie__!',
      fee: '{pct}% Prowizji',
      min: ', min. {min}',
      // karta z danymi sprzedawcy na tickecie
      data: 'Dane Płatności',
      seller: 'Dane płatności **sprzedawcy**: {seller}',
      pay: '**Kwotę** masz w __podsumowaniu__ na górze. **Po wpłacie** kliknij __Ping__, a sprzedawca ją **sprawdzi**!',
      copy: 'Kopiuj',
      ping: 'Ping',
    },
    lc: {
      title: 'Legit Check',
      emoji: '🎖️',
      body: '**Zakupy** się udały? **Zostaw** nam __legit checka__ i pokaż innym, że **można nam** __zaufać__!',
      cta: '**Skopiuj** wzór i **podmień** go na swoje __zamówienie__!',
    },
    reviews: {
      title: 'Wystaw Opinię',
      emoji: '🌟',
      body: '**Zakupy** się __udały__? **Powiedz** innym, co Ci się u nas **__spodobało__**!',
      more: '**Trzy oceny** i kilka słów od Ciebie - zajmie to __chwilę__, a nam **mega** pomoże!',
      moreIcon: 'gwiazda',
      cta: '**Kliknij** przycisk **__poniżej__** i wystaw nam __opinię__!',
      button: 'Kliknij, aby wystawić opinię!',
    },
    client: {
      title: 'Panel Klienta',
      emoji: '🪩',
      body: '**Ile poszło** już u nas na __magiczne zakupy__? A może **chcesz sprawdzić**, kto jest w __topce__ **klientów**?',
      more: '**Im więcej** zakupów, tym wyższa __ranga__ - bot nadaje ją **od razu** po zamówieniu!',
      moreIcon: 'medal',
      cta: '**Wybierz** opcję, która Cię **__interesuje__**, poniżej!',
      placeholder: 'Wybierz opcję z rozwijanego menu!',
    },
    drop: {
      title: 'Wylosuj Zniżkę',
      emoji: '🎣',
      body: '**Czujesz** dziś __szczęście__? Raz na **`{h}h`** możesz **wyczarować** zniżkę na __dowolny__ **produkt**!',
      more: '**Trafić** możesz nawet **`-{max}%`**, a kod __wpisujesz__ przy **zamówieniu**!',
      moreIcon: 'procent',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź, co __wypadnie__!',
      button: 'Kliknij, aby wylosować zniżkę!',
      count: 'Super zniżki losowało: {n}!',
    },
    pings: {
      title: 'Wybierz Ping',
      emoji: '🛎️',
      body: '**Nie chcesz** przegapić __restocku__ albo **konkursu**? Odbierz swoje __pingi__ **poniżej**!',
      placeholder: 'Wybierz Role Jakimi Jesteś Zainteresowany...',
    },
    kadra: {
      title: 'Nasza Kadra',
      emoji: '💡',
      body: '**Ciekawi Cię** kto stoi za __naszym sklepem__? Zobacz **legitki** i __obroty__ każdego **sprzedawcy**!',
      more: '**Ktoś** pisze do Ciebie na __PV__ i chce coś sprzedać? **Sprawdź** najpierw, czy jest na __tej liście__!',
      moreIcon: 'tarcza',
      cta: '**Kliknij** przycisk **__poniżej__** i wybierz osobę z __listy__!',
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
    stats: { title: 'Statystyki', emoji: '🗻', body: '**Zobacz**, ile już razem __wyczarowaliśmy__ - te liczby **nie kłamią**!', bodyStart: '**Dopiero** się rozkręcamy - Twoje __zamówienie__ może być tu **pierwsze**!' }, // bodyStart = dopóki nie ma żadnego legit checka
    dailyStats: { title: 'Dzienne LC', emoji: '📈', body: '**Ciekawi Cię**, co dziś __działo się__ w naszym **sklepie**?' },
    blacklist: { title: 'Blacklista', emoji: '🐈‍⬛' },
    scam: { title: 'Oszust', emoji: '🧧' },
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
      emptyList: '**Lista** pojawi się tu __sama__, gdy ktoś **dołączy** do ekipy jako __sprzedawca__!',
    },
    settlePanel: {
      title: 'Panel Rozliczeń',
      emoji: '🧾',
      body: '**Tutaj** pilnujesz __rozliczeń__ całej ekipy - widzisz, **ile** jest do zebrania i odhaczasz __wpłaty__!',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany!',
    },
    owner: {
      title: 'Panel Ownera',
      emoji: '👑',
      body: '**Chcesz zmienić** __ceny__ albo dorzucić **nowy produkt**? A może **dodać** kogoś do **__naszej ekipy__**?',
      more: '**Każda** zmiana wskakuje na panele __od razu__!',
      moreIcon: 'piorun',
      cta: '**Wybierz** opcję **którą __jesteś zainteresowany__**, poniżej!',
      placeholder: 'Wybierz opcję którą jesteś zainteresowany!',
    },
  },
};
