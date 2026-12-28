// 🦀 CrabCommunity︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (poziomy, muszelki, tickety, kary, konkursy…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🫧 szklane emotki: klucz = nazwa pliku w emotki/ (np. emotki/ticket.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '🦀', strzalki: '»', muszelka: '🐚', powrot: '↩️', kopiuj: '📋', zwrot: '💸', robot: '🤖', mikrofon: '🎤', muzyka: '🎵', procent: '💯', dalej: '▶️', tak: '✅', nie: '❌', info: 'ℹ️', pytajnik: '❓', uwaga: '⚠️', plus: '➕', minus: '➖',
  osoba: '👤', osoby: '👥', usun_osobe: '🚷', nowa_osoba: '🙋', konto: '🪪', korona: '👑', medal: '🏅', tarcza: '🛡️', support: '🛟', serce: '❤️', kciuk: '👍', kciuk_dol: '👎', kadra: '💼', gwiazda: '⭐', wspolpraca: '🤝',
  pieniadze: '💵', karta: '💳', blik: '📱', krypto: '🪙', paypal: '🅿️', psc: '🎟️', bank: '🏦', portfel: '👛',
  ticket: '🎫', folder: '📁', hashtag: '#️⃣', czat: '💬', olowek: '✏️', link: '🔗', klodka: '🔒', otwarta: '🔓', weryfikacja: '✅', ustawienia: '⚙️', odswiez: '🔄', kosz: '🗑️', dzwonek: '🔔',
  zegar: '🕐', kalendarz: '📅', statystyki: '📊', zaproszenie: '📬', wyjscie: '🚪', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', regulamin: '📜', pinezka: '📌',
  megafon: '📢', lupa: '🔍', klucz: '🔑', obraz: '🖼️', zarowka: '💡', prezent: '🎁', konfetti: '🎉', kostka: '🎲', ogien: '🔥', zakaz: '🚫', mlotek: '🔨',
  awans: '⏫', degradacja: '⏬', zmiana: '🔁', dowod: '📎', oszust: '🥷', film: '🎬',
  poziom: '📈', ryba: '🐟', skrzynia: '🧰', moneta: '🪙', sklepik: '🛍️', tort: '🎂', liczenie: '🔢', ankieta: '🗳️', wydarzenie: '🎪', pad: '🎮', wycisz: '🔇', glosnik: '🔊', rakieta: '🚀', diament: '💎', paleta: '🎨',
  monitor: '🖥️', telefon: '📱', smiech: '🤣', aparat: '📸', social: '📣', oko: '👁️', oko_zakryte: '🙈', miotla: '🧹', globus: '🌐', yt: '▶️', tiktok: '🎵', insta: '📸', twitch: '🟣', discord: '💬', pokoj: '🫧', fala: '🌊', kotwica: '⚓',
  g_kostka: '⛏️', g_miecz: '⚔️', g_cel: '🎯', g_auto: '🚗', g_magia: '🪄', g_klocki: '🧱', g_pilka: '⚽', g_tarcza: '🛡️', g_inne: '🕹️',
};
const baner = (plik) => `banery/${plik}.jpg`;

// 🎮 GRY: rola do wzięcia na #wybierz·role i gra do wyboru na #szukam·do·gry (najwyżej 25)
const GRY = [
  { key: 'gMinecraft', name: 'Minecraft', icon: 'g_kostka', emoji: '⛏️' },
  { key: 'gFortnite', name: 'Fortnite', icon: 'g_miecz', emoji: '🪂' },
  { key: 'gCs2', name: 'CS2', icon: 'g_cel', emoji: '🎯' },
  { key: 'gGta', name: 'GTA V', icon: 'g_auto', emoji: '🚗' },
  { key: 'gRoblox', name: 'Roblox', icon: 'g_klocki', emoji: '🧱' },
  { key: 'gValorant', name: 'Valorant', icon: 'g_tarcza', emoji: '🔺' },
  { key: 'gLol', name: 'League Of Legends', icon: 'g_magia', emoji: '🪄' },
  { key: 'gFc', name: 'EA FC', icon: 'g_pilka', emoji: '⚽' },
  { key: 'gInne', name: 'Inne Gry', icon: 'g_inne', emoji: '🕹️' },
];

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'CrabCommunity',
  dbName: 'crabcommunity', // nazwa bazy – link w MONGODB_URI może być ten sam co w innym bocie, dane i tak trafią tutaj
  slogan: 'Tu Zawsze Ktoś Jest',
  brandText: 'CrabCommunity', // marka w tekście, nagłówku i stopce
  brandMark: '™', // znak za nazwą ('' = bez)
  brandEmoji: '🦀', // emotka marki: nagłówki, kategorie, nazwa serwera, status
  serverName: '🦀ヽCrɑbCommunity™ヽSpołeczność', // nazwa serwera, dokładnie taka. Bot ustawia ją raz po każdej zmianie w tej linii, a potem jej nie rusza; '' = nigdy
  smallCaps: true, // nagłówki kapitalikami („Pᴏᴢɪᴏᴍʏ”); false = zwykłe litery
  letters: 'marka', // ozdobne litery ɑ ε ι w wiadomościach: 'marka' = tylko w nazwie serwera • 'nazwy' = też tytuły działów i nazwy danych • 'zawsze' = każde a, e, i • false = nigdzie
  menuEmoji: '🦀', // emotka przy „Wybierz…” w menu
  color: 0xe0242c, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: 'ヽ', // „🎫ヽstwórz·tιckεtɑ”
  channelJoin: '·', // zamiast spacji w nazwach kanałów
  categoryStyle: '{emoji}ヽCrɑb™ • {name}', // nazwa kategorii
  roleStyle: '{emoji}ヽ{name}', // nazwa rangi; gdy serwer ma 2. poziom boostów, zamiast emoji jest ikonka z ikony-rang/
  roleIcons: true, // false = bot nie rusza ikonek rang i zawsze daje emoji
  counterStyle: '➔{n}', // licznik w nazwie kanału: „🔢ヽlιczεnιε➔165”
  ticketSep: '︲', // kanały ticketów „🛟︲pomoc-nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta wpłat na projekt
  botNick: 'CrɑbCommunity™ヽBot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  autoAvatar: true, // bot sam ustawia sobie avatar z logo/ (animowany, a jak się nie da – zwykły); false = zostaje ten z Developer Portal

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
    prefix: 'cr_', // nazwy emotek aplikacji: cr_ticket_3f9a… (podmieniasz plik w emotki/ → bot sam wgra nową)
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY (1500×500) ─────────────
  // Podmień plik w banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verify: baner('weryfikacja'), lobby: baner('powitania'), rules: baner('regulamin'), faq: baner('faq'), news: baner('ogloszenia'), whatsNew: baner('co-nowego'), boosts: baner('nagrody-za-boost'), social: baner('social-media'),
    commands: baner('pomoc'), memes: baner('memy'), counting: baner('liczenie'), proposals: baner('propozycje'), polls: baner('ankiety'),
    levels: baner('poziomy'), topActivity: baner('topka-aktywnosci'), shells: baner('ekonomia'), birthdays: baner('urodziny'), giveaway: baner('konkursy'), events: baner('wydarzenia'), lfg: baner('szukam-do-gry'),
    roles: baner('wybierz-role'), pings: baner('wybierz-pingi'), tickets: baner('stworz-ticket'), summary: baner('podsumowanie-ticketa'), transcript: baner('transkrypt'), report: baner('zglos-osobe'),
    recruit: baner('rekrutacja'), partners: baner('partnerstwa'), kadra: baner('nasza-ekipa'), donate: baner('wplaty-na-projekt'), blacklist: baner('blacklista'), scam: baner('oszusci'),
    invites: baner('zaproszenia'), inviteTop: baner('topka-zaproszen'), media: baner('media'), films: baner('nasze-filmy'), vip: baner('strefa-vip'), stats: baner('statystyki'),
    admin: baner('panel-administracji'), owner: baner('panel-ownera'), changes: baner('zmiany'), promotions: baner('awanse'), ochrona: baner('ochrona-serwera'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['🦀 {name} × {slogan}', '🌊 Osoby na serwerze: {members}', '💬 Wiadomości dzisiaj: {messages}', '💎 Boosty: {boosts}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup, od najwyższej) ─────────────
  // Ikonka rangi = plik ikony-rang/<key>.png (podmień i zrób /setup), emoji = zapas dla serwera bez 2. poziomu boostów.
  // team = ekipa (widzi swoje komendy) • mod = komendy moderacji i administracji (resztę praw i tak pilnuje bot) • raw = sama nazwa, bez emoji
  // booster = ranga, którą Discord sam daje za boosta (bot zmienia jej tylko nazwę i ikonkę)
  roles: [
    { key: 'owner', emoji: '👑', name: 'Właściciel', color: 0xe0242c, hoist: true, team: true, mod: true },
    { key: 'coowner', emoji: '🦀', name: 'Współwłaściciel', color: 0xff4d4d, hoist: true, team: true, mod: true },
    { key: 'admin', emoji: '🛡️', name: 'Administrator', color: 0xff6b35, hoist: true, team: true, mod: true },
    { key: 'mod', emoji: '🔨', name: 'Moderator', color: 0x2f80ed, hoist: true, team: true, mod: true },
    { key: 'helper', emoji: '🛟', name: 'Pomocnik', color: 0x2dd4bf, hoist: true, team: true },
    { key: 'trial', emoji: '🌱', name: 'Okres Próbny', color: 0x86c96b, hoist: true, team: true },
    { key: 'partner', emoji: '🤝', name: 'Realizator Partnerstw', color: 0xf2994a, hoist: true }, // wkleja reklamy na #partnerstwa, ale nie widzi ticketów
    { key: 'media', emoji: '🎬', name: 'Media', color: 0xd946ef, hoist: true }, // nagrywa filmy o serwerze: widzi panel i czat media
    // kolory nicku ze sklepiku za muszelki (stoją wysoko, żeby kolor było widać)
    { key: 'colCoral', emoji: '🪸', name: 'Koralowy', color: 0xff7f6b },
    { key: 'colOcean', emoji: '🌊', name: 'Oceaniczny', color: 0x38bdf8 },
    { key: 'colSand', emoji: '🏖️', name: 'Piaskowy', color: 0xf5d08a },
    { key: 'colAlga', emoji: '🌿', name: 'Zielony', color: 0x4ade80 },
    { key: 'colPearl', emoji: '🦪', name: 'Perłowy', color: 0xf5f0ff },
    { key: 'colViolet', emoji: '🪼', name: 'Fioletowy', color: 0xa78bfa },
    { key: 'booster', emoji: '💎', name: 'Booster', booster: true },
    { key: 'vip', emoji: '🍹', name: 'VIP', color: 0xffc93c, hoist: true },
    { key: 'donor', emoji: '💖', name: 'Wspierający', color: 0xff8fab, hoist: true }, // podziękowanie za wpłatę na projekt (niczego nie odblokowuje)
    { key: 'weekly', emoji: '🏆', name: 'Krab Tygodnia', color: 0xffb703, hoist: true }, // co poniedziałek najaktywniejsza osoba
    { key: 'birthday', emoji: '🎂', name: 'Ma Urodziny', color: 0xff9ecd, hoist: true },
    // rangi za poziom (config.xp.ranks) – bot daje je sam
    { key: 'lvl100', emoji: '🔱', name: 'Król Oceanu', color: 0x7c3aed },
    { key: 'lvl60', emoji: '🐙', name: 'Kraken', color: 0x9333ea },
    { key: 'lvl45', emoji: '🦈', name: 'Rekin', color: 0x3b82f6 },
    { key: 'lvl30', emoji: '🐬', name: 'Delfin', color: 0x22b8cf },
    { key: 'lvl20', emoji: '🦞', name: 'Homar', color: 0xe8590c },
    { key: 'lvl10', emoji: '🦐', name: 'Krewetka', color: 0xffa07a },
    { key: 'lvl5', emoji: '🐚', name: 'Muszelka', color: 0xf7c59f },
    { key: 'member', emoji: '🫧', name: 'Zweryfikowany', color: 0x99aab5 },
    // role, które każdy wybiera sam na #wybierz·role (config.selfRoles)
    { key: 'age1', emoji: '🐣', name: 'Do 15 Lat', color: 0 },
    { key: 'age2', emoji: '🛹', name: '16-17 Lat', color: 0 },
    { key: 'age3', emoji: '🔞', name: '18+', color: 0 },
    { key: 'pPc', emoji: '🖥️', name: 'PC', color: 0 },
    { key: 'pPs', emoji: '🎮', name: 'PlayStation', color: 0 },
    { key: 'pXbox', emoji: '🟩', name: 'Xbox', color: 0 },
    { key: 'pSwitch', emoji: '🕹️', name: 'Switch', color: 0 },
    { key: 'pPhone', emoji: '📱', name: 'Telefon', color: 0 },
    ...GRY.map(({ key, emoji, name }) => ({ key, emoji, name, color: 0 })),
    // pingi – każdy wybiera sam na #wybierz·pingi
    { key: 'pingNews', name: 'ping.ogłoszenia', color: 0, raw: true },
    { key: 'pingGiveaway', name: 'ping.konkursy', color: 0, raw: true },
    { key: 'pingEvents', name: 'ping.wydarzenia', color: 0, raw: true },
    { key: 'pingPolls', name: 'ping.ankiety', color: 0, raw: true },
    { key: 'pingFilms', name: 'ping.filmy', color: 0, raw: true },
    { key: 'blacklisted', emoji: '⛔', name: 'Blacklista', color: 0x4b5563 },
    { key: 'scammer', emoji: '🥷', name: 'Oszust', color: 0x7f1d1d },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: gate = widzą tylko osoby bez weryfikacji • start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą
  //      list = jak public, ale widzą go też osoby z blacklisty i oszuści (mogą się odwołać) • stat = licznik na kanale głosowym (nikt nie wejdzie)
  //      partner = wszyscy czytają, a piszą Realizatorzy Partnerstw i moderacja • media / mediaWrite = ranga Media czyta / pisze
  //      vip / vipWrite / vipVoice = rangi z config.vipZone czytają / piszą / gadają • team / teamWrite / teamVoice = ekipa czyta / pisze / gada
  //      mod = moderacja czyta • admin = administracja czyta • owner = tylko właściciele • voice = głosowy dla wszystkich
  //      join = „Stwórz Pokój” (bot od razu przenosi do własnego pokoju) • afk = głosowy bez mówienia
  // counter = żywa liczba w nazwie: „🔢ヽlιczεnιε➔165”, a przy typie stat w miejscu {n}; emotka kategorii: emoji (brak = 🦀)
  categories: [
    { key: 'catStats', emoji: '📊', name: 'Statystyki', type: 'stat', channels: [
      { key: 'statMembers', emoji: '👥', name: 'Osoby: {n}', type: 'stat', voice: true, counter: 'members' },
      { key: 'statMessages', emoji: '💬', name: 'Wiadomości Dziś: {n}', type: 'stat', voice: true, counter: 'messages' },
      { key: 'statBoosts', emoji: '💎', name: 'Boosty: {n}', type: 'stat', voice: true, counter: 'boosts' },
    ] },
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '🫧', name: 'weryfikacja', type: 'gate' },
      { key: 'welcome', emoji: '👋', name: 'witamy', type: 'start' },
      { key: 'rules', emoji: '📜', name: 'regulamin', type: 'start' },
      { key: 'faq', emoji: '❓', name: 'faq', type: 'start' },
      { key: 'news', emoji: '📣', name: 'ogłoszenia', type: 'public' },
      { key: 'whatsNew', emoji: '✨', name: 'co nowego', type: 'public' },
      { key: 'social', emoji: '🌐', name: 'social media', type: 'public' },
      { key: 'boosts', emoji: '💎', name: 'nagrody za boost', type: 'public' },
    ] },
    { key: 'catRoles', emoji: '🎨', name: 'Wybierz Sobie', type: 'public', channels: [
      { key: 'roles', emoji: '🎨', name: 'wybierz role', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'wybierz pingi', type: 'public' },
    ] },
    { key: 'catChat', emoji: '💬', name: 'Rozmowy', type: 'write', channels: [
      { key: 'chat', emoji: '💬', name: 'czat', type: 'write' },
      { key: 'commands', emoji: '🤖', name: 'komendy', type: 'write' },
      { key: 'photos', emoji: '📸', name: 'zdjęcia', type: 'write' },
      { key: 'memes', emoji: '🤣', name: 'memy', type: 'write' },
      { key: 'counting', emoji: '🔢', name: 'liczenie', type: 'write', counter: 'counting' },
      { key: 'proposals', emoji: '💡', name: 'propozycje', type: 'public' },
      { key: 'polls', emoji: '🗳️', name: 'ankiety', type: 'public' },
    ] },
    { key: 'catFun', emoji: '🎉', name: 'Zabawa', type: 'public', channels: [
      { key: 'levels', emoji: '📈', name: 'poziomy', type: 'public' },
      { key: 'topActivity', emoji: '🏆', name: 'topka aktywności', type: 'public' },
      { key: 'shells', emoji: '🐚', name: 'muszelki', type: 'public' },
      { key: 'birthdays', emoji: '🎂', name: 'urodziny', type: 'public' },
      { key: 'giveaways', emoji: '🎁', name: 'konkursy', type: 'public' },
      { key: 'events', emoji: '🎪', name: 'wydarzenia', type: 'public' },
      { key: 'lfg', emoji: '🎮', name: 'szukam do gry', type: 'public' },
    ] },
    { key: 'catHelp', emoji: '🛟', name: 'Pomoc', type: 'public', channels: [
      { key: 'tickets', emoji: '🎫', name: 'stwórz ticketa', type: 'public' },
      { key: 'report', emoji: '🚨', name: 'zgłoś osobę', type: 'public' },
      { key: 'recruit', emoji: '💼', name: 'rekrutacja', type: 'public' },
      { key: 'kadra', emoji: '🌟', name: 'nasza ekipa', type: 'public' },
      { key: 'partners', emoji: '🤝', name: 'partnerstwa', type: 'partner' },
      { key: 'donate', emoji: '💖', name: 'wpłaty na projekt', type: 'public' },
      { key: 'blacklist', emoji: '⛔', name: 'blacklista', type: 'list' },
      { key: 'scam', emoji: '🥷', name: 'oszuści', type: 'list' },
    ] },
    { key: 'catInvites', emoji: '📬', name: 'Zaproszenia', type: 'public', channels: [
      { key: 'invites', emoji: '📬', name: 'zaproszenia', type: 'public' },
      { key: 'inviteTop', emoji: '🥇', name: 'topka zaproszeń', type: 'public' },
    ] },
    { key: 'catMedia', emoji: '🎬', name: 'Twórcy', type: 'public', channels: [
      { key: 'films', emoji: '🎬', name: 'nasze filmy', type: 'public', counter: 'films' },
      { key: 'mediaPanel', emoji: '🎥', name: 'panel media', type: 'media' },
      { key: 'mediaChat', emoji: '🎤', name: 'czat media', type: 'mediaWrite' },
    ] },
    { key: 'catVip', emoji: '🍹', name: 'Strefa VIP', type: 'vip', channels: [
      { key: 'vip', emoji: '🍹', name: 'strefa vip', type: 'public' }, // widzą wszyscy: co daje VIP i skąd go wziąć
      { key: 'vipChat', emoji: '🍓', name: 'czat vip', type: 'vipWrite' },
      { key: 'vipVoice', emoji: '🥥', name: 'głosowy vip', type: 'vipVoice', voice: true },
    ] },
    { key: 'catVoice', emoji: '🔊', name: 'Głosowe', type: 'voice', channels: [
      { key: 'createRoom', emoji: '➕', name: 'stwórz pokój', type: 'join', voice: true },
      { key: 'voice1', emoji: '🌊', name: 'pogaduchy 1', type: 'voice', voice: true },
      { key: 'voice2', emoji: '🏖️', name: 'pogaduchy 2', type: 'voice', voice: true },
      { key: 'music', emoji: '🎵', name: 'muzyka', type: 'voice', voice: true },
      { key: 'afk', emoji: '💤', name: 'afk', type: 'afk', voice: true },
    ] },
    { key: 'catTeam', emoji: '⚓', name: 'Ekipa', type: 'team', channels: [
      { key: 'adminPanel', emoji: '🛠️', name: 'panel administracji', type: 'team' },
      { key: 'teamNews', emoji: '🗞', name: 'ogłoszenia ekipy', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'zmiany', type: 'team' },
      { key: 'promotions', emoji: '🚀', name: 'awanse', type: 'team' },
      { key: 'teamChat', emoji: '☕', name: 'czat ekipy', type: 'teamWrite' },
      { key: 'teamVoice', emoji: '🔊', name: 'narada ekipy', type: 'teamVoice', voice: true },
    ] },
    { key: 'catOwner', emoji: '👑', name: 'Zarząd', type: 'owner', channels: [
      { key: 'ownerPanel', emoji: '👑', name: 'panel ownera', type: 'owner' },
    ] },
    { key: 'catLogs', emoji: '🧰', name: 'Logi', type: 'admin', channels: [
      { key: 'transcripts', emoji: '📄', name: 'transkrypty', type: 'admin' },
      { key: 'proofs', emoji: '🧷', name: 'dowody', type: 'mod' },
      { key: 'logTickets', emoji: '🎟', name: 'logi ticketów', type: 'admin' },
      { key: 'logMoney', emoji: '💵', name: 'logi wpłat', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'logi ekipy', type: 'admin' },
      { key: 'logPunish', emoji: '🔨', name: 'logi kar', type: 'mod' },
      { key: 'logMessages', emoji: '📝', name: 'logi wiadomości', type: 'mod' },
      { key: 'logMembers', emoji: '🚪', name: 'logi wejść', type: 'mod' },
      { key: 'logServer', emoji: '🧰', name: 'logi serwera', type: 'admin' },
    ] },
  ],
  ticketsAfter: 'catVoice', // kategorie ticketów stoją zaraz pod tą kategorią, a niżej już tylko kanały ekipy
  // kategorie na tickety (każda ma swoje typy) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właścicieli)
  ticketCategories: [
    { key: 'tkHelp', emoji: '🛟', name: 'Tickety Pomoc', roles: ['admin', 'mod', 'helper', 'trial'] },
    { key: 'tkReport', emoji: '🚨', name: 'Zgłoszenia', roles: ['admin', 'mod'] },
    { key: 'tkRecruit', emoji: '💼', name: 'Podania', roles: ['admin'] }, // podania czyta tylko administracja
    { key: 'tkDonate', emoji: '💖', name: 'Wpłaty', roles: ['admin'] }, // wpłaty na projekt – reszta ekipy ich nie widzi
    { key: 'tkClaimed', emoji: '🔒', name: 'Przejęte', roles: ['admin'] },
  ],
  // „Usuń Stare Kanały” (przycisk po /setup): te kanały zostają, jeśli coś już w nich jest – to historia, której nie da się odzyskać
  oldChannels: { keep: ['news', 'whatsNew', 'blacklist', 'scam', 'giveaways', 'events', 'polls', 'proposals', 'films', 'partners', 'donate', 'birthdays', 'transcripts', 'proofs'] },

  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', faq: 'faq', social: 'social', boosts: 'boosts', roles: 'roles', pings: 'pings', commands: 'commands', proposals: 'proposals',
    levels: 'levels', topActivity: 'topActivity', shells: 'shells', birthdays: 'birthdays', lfg: 'lfg',
    tickets: 'tickets', report: 'report', recruit: 'recruit', kadra: 'kadra', partners: 'partners', donate: 'donate', blacklist: 'blacklist', scam: 'scam',
    inviteTop: 'inviteTop', media: 'mediaPanel', vip: 'vip', admin: 'adminPanel', owner: 'ownerPanel',
  },

  // ───────────── POZIOMY ─────────────
  // XP leci za wiadomości i rozmowy na głosowych. Poziom n kosztuje 5·n² + 50·n + 100 XP. Podkręcenie XP: Panel Ownera → Podwójny XP.
  xp: {
    message: [15, 25], // tyle XP (losowo) za wiadomość…
    cooldownSec: 60, // …ale nie częściej niż co tyle s
    voicePerMin: 6, // XP za minutę na głosowym (min. 2 osoby, bez AFK i wyciszonych słuchawek)
    skip: ['commands', 'counting'], // na tych kanałach nie ma XP
    shellsPerLevel: 25, // nowy poziom = poziom × tyle muszelek
    ranks: [{ level: 5, role: 'lvl5' }, { level: 10, role: 'lvl10' }, { level: 20, role: 'lvl20' }, { level: 30, role: 'lvl30' }, { level: 45, role: 'lvl45' }, { level: 60, role: 'lvl60' }, { level: 100, role: 'lvl100' }],
    top: 10, // ile osób na topkach
    refreshMin: 10, // co ile minut odświeża się #topka·aktywności
    weekly: { role: 'weekly', shells: 500 }, // Krab Tygodnia: co poniedziałek najaktywniejsza osoba
  },

  // ───────────── MUSZELKI ─────────────
  shells: {
    daily: { base: 50, perDay: 10, maxDays: 10 }, // codzienna nagroda: 50 + 10 za każdy dzień z rzędu (rośnie do 10 dni)
    // „Połów”: chance = szansa w % (razem 100), win = ile muszelek (od, do)
    fish: { cooldownMin: 30, items: [
      { name: 'Stary But', icon: 'kotwica', chance: 15, win: [0, 0] },
      { name: 'Krewetka', icon: 'fala', chance: 35, win: [10, 25] },
      { name: 'Rybka', icon: 'ryba', chance: 28, win: [25, 45] },
      { name: 'Homar', icon: 'logo', chance: 15, win: [50, 90] },
      { name: 'Perła', icon: 'diament', chance: 6, win: [120, 200] },
      { name: 'Skarb Piratów', icon: 'skrzynia', chance: 1, win: [500, 800] },
    ] },
    flip: { min: 10, max: 500, cooldownSec: 15 }, // „Orzeł Czy Reszka” (muszelek nie da się kupić ani wymienić na kaskę)
    transfer: { min: 10, max: 10000 },
    chest: { everyMin: 180, messages: 30, amount: [60, 180], openMin: 15 }, // Skrzynia na #czat: najwcześniej co 180 min i po 30 wiadomościach
    // SKLEPIK: role = ranga na tyle dni • boostH = podwójny XP na tyle godzin • group: 'color' = można mieć tylko jeden kolor naraz
    shop: [
      { id: 'xp', name: 'Podwójny XP', text: 'Na 24 godziny', icon: 'rakieta', price: 1200, boostH: 24 },
      { id: 'vip', name: 'Ranga VIP', text: 'Strefa VIP na 7 dni', icon: 'gwiazda', price: 4000, role: 'vip', days: 7 },
      ...[['colCoral', 'Koralowy'], ['colOcean', 'Oceaniczny'], ['colSand', 'Piaskowy'], ['colAlga', 'Zielony'], ['colPearl', 'Perłowy'], ['colViolet', 'Fioletowy']].map(([role, name]) => ({ id: role, name: `${name} Nick`, text: 'Kolor na 30 dni', icon: 'paleta', price: 2000, role, days: 30, group: 'color' })),
    ],
  },

  // ───────────── LICZENIE, URODZINY, MEMY ─────────────
  counting: { every: 100, shells: 50 }, // co 100. liczba = 50 muszelek dla osoby, która ją wpisze
  birthdays: { hour: 9, shells: 250, changeDays: 30 }, // o której lecą życzenia, prezent i co ile dni można zmienić datę
  memes: { reaction: '🔥', shells: 300, hour: 18 }, // Mem Tygodnia: w poniedziałek o tej godzinie wygrywa mem z największą liczbą 🔥

  // ───────────── ANKIETY, WYDARZENIA, KONKURSY ─────────────
  polls: { maxOptions: 10, minMinutes: 5, maxDays: 30 },
  events: { remindMin: 30, liveH: 6, maxDays: 90 }, // przypomnienie na PV przed startem; po tylu h od startu karta się kończy
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── SZUKAM DO GRY ─────────────
  games: GRY,
  lfg: { closeH: 3, cooldownMin: 10, maxSlots: 10 }, // po ilu h ogłoszenie znika z gry i co ile min można dać nowe

  // ───────────── WŁASNE POKOJE GŁOSOWE ─────────────
  rooms: { name: '🫧ヽ{name}', max: 25 }, // nazwa nowego pokoju i ile pokoi naraz może istnieć

  // ───────────── ROLE DO WYBORU (kolejność = kolejność menu; one: true = tylko jedna z listy) ─────────────
  selfRoles: [
    { id: 'gry', label: 'W Co Grasz?', icon: 'pad', roles: GRY.map(({ key, name, icon }) => ({ role: key, label: name, icon })) },
    { id: 'platforma', label: 'Na Czym Grasz?', icon: 'monitor', roles: [{ role: 'pPc', label: 'PC', icon: 'monitor' }, { role: 'pPs', label: 'PlayStation', icon: 'pad' }, { role: 'pXbox', label: 'Xbox', icon: 'pad' }, { role: 'pSwitch', label: 'Switch', icon: 'g_inne' }, { role: 'pPhone', label: 'Telefon', icon: 'telefon' }] },
    { id: 'wiek', label: 'Ile Masz Lat?', icon: 'tort', one: true, roles: [{ role: 'age1', label: 'Do 15 Lat', icon: 'osoba' }, { role: 'age2', label: '16-17 Lat', icon: 'osoba' }, { role: 'age3', label: '18+', icon: 'osoba' }] },
  ],

  // ───────────── BOOSTY I VIP ─────────────
  vipZone: ['vip', 'booster'], // te rangi widzą Strefę VIP
  boosts: { shells: 1000, xp: 1.5, everyDays: 30 }, // prezent za boosta i mnożnik XP, dopóki ktoś boostuje

  // ───────────── SOCIAL MEDIA ─────────────
  // Linki dodajesz na Discordzie: Panel Ownera → Social Media. Możesz też wpisać je tutaj: { name: 'TikTok', url: 'https://…' }
  social: [],

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko autor, osoba prowadząca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    claimedCategory: 'tkClaimed', // tu trafia przejęty ticket ('' = zostaje, gdzie był); po „Odprzejmij” wraca do swojej kategorii
    notifyAfterMin: 10, // nikt nie odpisał na nowy ticket przez tyle min → „Nikt jeszcze nie odpisał?” z przyciskiem „Powiadom Zespół”
    notifyAgainMin: 60, // to samo później: autor napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Powiadom Zespół”
    remindH: [12, 24], // przypomnienia, gdy autor milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy (po przypomnieniach)
    pingCooldownMin: 5, // jak często można kliknąć „Ping” pod danymi do wpłaty
    closeDelaySec: 5,
    closeBy: ['mod', 'helper'], // kto zamyka tickety (oprócz administracji). Zwykła osoba nigdy.
    fallback: 'pomoc', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // short = początek nazwy kanału („🛟︲pomoc-nick”) • own: true = formularz jest w osobnym module • roles = kto jeszcze obsługuje ten typ (oprócz ról kategorii) • hidden: true = nie ma jej w menu na #stwórz·ticketa (ma swój przycisk)
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select | file
    types: [
      { id: 'pomoc', label: 'Pomoc', menu: 'Potrzebuję Pomocy', text: 'Masz pytanie? Wbijaj śmiało!', short: 'pomoc', emoji: 'support', chEmoji: '🛟', category: 'tkHelp', notify: ['helper', 'trial'],
        questions: [{ id: 'text', label: 'W Czym Możemy Pomóc?', short: 'Treść Pomocy', style: 'paragraph', placeholder: 'np. nie wiem, jak zmienić nazwę pokoju', max: 900 }] },
      { id: 'zgloszenie', label: 'Zgłoszenie Osoby', menu: 'Zgłaszam Osobę', text: 'Ktoś przegina? Zajmiemy się tym!', short: 'zgloszenie', emoji: 'uwaga', chEmoji: '🚨', category: 'tkReport', notify: ['mod'],
        questions: [
          { id: 'kto', label: 'Kogo Zgłaszasz? (Nick Albo ID)', short: 'Zgłoszona Osoba', placeholder: 'np. 123456789012345678', max: 100 },
          { id: 'opis', label: 'Co Się Stało?', short: 'Opis', style: 'paragraph', placeholder: 'np. wyzywa ludzi na czacie i nie przestaje', max: 900 },
          { id: 'dowody', label: 'Screeny (Opcjonalnie)', short: 'Dowody', type: 'file', required: false, maxValues: 5 },
        ] },
      { id: 'wspolpraca', label: 'Partnerstwo', menu: 'Chcę Partnerstwo', text: 'Reklama za reklamę? Dogadamy się!', short: 'partner', emoji: 'wspolpraca', chEmoji: '🤝', category: 'tkHelp', notify: ['partner', 'mod'], roles: ['partner'], // Realizator Partnerstw widzi (i zamyka) tylko te tickety
        questions: [
          { id: 'link', label: 'Link Do Twojego Serwera', short: 'Serwer', placeholder: 'np. https://discord.gg/...', max: 200 },
          { id: 'osoby', label: 'Ile Masz Osób?', short: 'Osoby', placeholder: 'np. 350', max: 30 },
          { id: 'opis', label: 'O Czym Jest Twój Serwer?', short: 'Opis', style: 'paragraph', placeholder: 'np. serwer Minecraft z własnym trybem', max: 900 },
        ] },
      { id: 'nagroda', label: 'Odbiór Nagrody', menu: 'Odbieram Nagrodę', text: 'Konkurs wygrany? Zgarnij swoje!', short: 'nagroda', emoji: 'prezent', chEmoji: '🎁', category: 'tkHelp', notify: ['admin'],
        questions: [
          { id: 'co', label: 'Jaka Jest Nagroda?', short: 'Nagroda', placeholder: 'np. Nitro na miesiąc', max: 120 },
          { id: 'skad', label: 'Skąd Jest?', placeholder: 'np. konkurs z wczoraj', max: 100 },
        ] },
      { id: 'odwolanie', label: 'Odwołanie', menu: 'Odwołuję Się Od Kary', text: 'Kara była pomyłką? Wyjaśnimy to!', short: 'odwolanie', emoji: 'pinezka', chEmoji: '⚖️', category: 'tkReport', notify: ['mod'],
        questions: [{ id: 'text', label: 'Dlaczego Mamy Zdjąć Karę?', short: 'Treść Odwołania', style: 'paragraph', placeholder: 'np. to pomyłka, mam na to screeny', max: 900 }] },
      { id: 'inne', label: 'Inna Sprawa', menu: 'Mam Inną Sprawę', text: 'Wszystko, co nie pasuje wyżej', short: 'inne', emoji: 'czat', chEmoji: '💬', category: 'tkHelp', notify: ['helper', 'trial'],
        questions: [{ id: 'text', label: 'O Co Chodzi?', short: 'Treść', style: 'paragraph', placeholder: 'np. mam pomysł na wspólny event', max: 900 }] },
      // podanie z #rekrutacja (modules/recruit.js) – pytania i wymagania są niżej, w „recruit”
      { id: 'rekrutacja', label: 'Rekrutacja', short: 'podanie', emoji: 'kadra', chEmoji: '💼', category: 'tkRecruit', notify: ['owner', 'coowner', 'admin'], notifyAfterMin: 12 * 60, own: true, hidden: true },
      // wpłata z #wpłaty·na·projekt (modules/wplaty.js)
      { id: 'wplata', label: 'Wpłata Na Projekt', short: 'wplata', emoji: 'serce', chEmoji: '💖', category: 'tkDonate', notify: ['owner', 'coowner'], notifyAfterMin: 60, own: true, hidden: true, project: true },
    ],
  },

  // ───────────── WPŁATY NA PROJEKT ─────────────
  // Cel zbiórki, dane do wpłat i metody ustawia na Discordzie Panel Ownera → Wpłaty Na Projekt.
  donate: {
    min: 5, // najmniejsza wpłata w PLN
    max: 10000, // największa (literówka nie wpadnie do zbiórki)
    top: 10, // ile osób na topce
    closeAfterSec: 60, // po tylu sekundach od potwierdzenia ticket zamyka się sam
    reaction: '❤️', // reakcja bota pod każdą wpłatą (bot daje swoją emotkę „serce”, a jak jej brak – tę; '' = bez reakcji)
  },
  // off: true = na start wyłączona • how = co zrobić z wpłatą (wtedy bot nie potrzebuje danych)
  payments: [
    { id: 'blik', name: 'Blik', emoji: 'blik' },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal' },
    { id: 'ltc', name: 'LTC', emoji: 'krypto' },
    { id: 'krypto', name: 'Inne Crypto', emoji: 'krypto', off: true },
    { id: 'psc', name: 'PSC', emoji: 'psc', how: 'Wyślij na tym tickecie kod PSC i zdjęcie paragonu.' },
    { id: 'revolut', name: 'Revolut', emoji: 'portfel', off: true },
    { id: 'bank', name: 'Przelew', emoji: 'bank', off: true },
  ],

  // ───────────── STATYSTYKI ─────────────
  stats: { everyMin: 5 }, // co ile minut odświeżają się liczniki na górze serwera

  // ───────────── OCHRONA SERWERA ─────────────
  // co jest włączone na start – na Discordzie zmienia to Panel Ownera → Ochrona Serwera
  ochrona: {
    links: true, // Anty Link: strony spoza „allow” znikają
    ads: true, // Anty Reklama: zaproszenia na inne serwery, zachęty i @everyone
    raid: true, // Anty RAID: fala wejść i spam
    words: true, // Zakazane Słowa: wiadomości ze słowem z listy znikają (listę wpisujesz w panelu)
    allow: ['tenor.com', 'giphy.com', 'klipy.com', 'discordapp.net', 'cdn.discordapp.com', 'youtube.com', 'youtu.be', 'spotify.com'], // te strony wolno wrzucać
    banned: [], // zakazane słowa na start
  },
  automod: {
    noticeSec: 6, // po ilu s znika upomnienie
    memoryH: 24, // tyle godzin bot pamięta wpadki
    points: { link: 1, slowo: 1, everyone: 2, reklama: 2, spam: 2 }, // ile punktów za co
    penalties: [{ at: 3, min: 10 }, { at: 5, min: 60 }, { at: 7, min: 24 * 60 }], // od tylu punktów → wyciszenie na tyle min
    spam: { messages: 6, seconds: 5, same: 4, sameSeconds: 30, mentions: 5, timeoutMin: 10 }, // 6 wiadomości w 5 s, 4 takie same w 30 s albo 5 wzmianek = od razu wyciszenie
  },
  raid: {
    joins: 8, // tyle wejść…
    seconds: 20, // …w tyle s włącza Tryb RAID
    minutes: 15, // na tyle min
    youngDays: 7, // konta młodsze niż tyle dni bot wtedy wyrzuca (starsze zostają)
    pauseInvites: true, // zaproszenia na serwer stoją
    pauseDms: true, // osoby z serwera nie napiszą do siebie na PV (poza znajomymi) – reklamy na PV odpadają
  },

  // ───────────── KARY OD EKIPY ─────────────
  // Ostrzeżenie liczy się przez warnDays dni. Uzbiera się ich tyle, ile w „auto” → bot sam daje karę (min = wyciszenie na tyle minut).
  punish: { warnDays: 60, auto: [{ warns: 3, min: 60 }, { warns: 5, min: 24 * 60 }, { warns: 7, kick: true }] },
  blacklist: { onJoin: 'role' }, // osoba z listy na serwerze: role = traci dostęp i dostaje rangę Blacklista • kick • ban • nic
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true }, // false = wyłączone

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
    shells: 100, // muszelki za każdą zaproszoną osobę (0 = bez)
  },

  // ───────────── MEDIA (filmy o serwerze: #panel·media → #nasze·filmy) ─────────────
  media: {
    cooldownMin: 30, // tyle minut przerwy między filmami jednej osoby
    top: 10, // ile osób na topce
    // z tych stron można wrzucić film (nazwa: adresy), te same są do wyboru w podaniu na Media
    sites: { TikTok: ['tiktok.com'], YouTube: ['youtube.com', 'youtu.be'], Instagram: ['instagram.com'], Twitch: ['twitch.tv'], Kick: ['kick.com'] },
  },

  // ───────────── EKIPA ─────────────
  team: {
    ladder: ['owner', 'coowner', 'admin', 'mod', 'helper', 'trial'], // rangi od najwyższej (kto kogo może awansować)
    manage: ['coowner', 'admin', 'mod', 'helper', 'trial'], // rangi, które dają /awans i /degradacja
    shown: ['owner', 'coowner', 'admin', 'mod', 'helper', 'trial', 'partner', 'media'], // te rangi widać na #nasza·ekipa
  },

  // ───────────── REKRUTACJA ─────────────
  // Stanowiska z panelu na #rekrutacja. open, slots, minAge i accountDays to wartości startowe – na Discordzie zmienia je Panel Ownera → Rekrutacja.
  // role = ranga po przyjęciu • ranks = rangi do wyboru przy przyjmowaniu • slots = ile osób szukasz (0 = bez limitu; po każdej przyjętej robi się o jedno mniej)
  // text = opis w menu • questions = okienko, najwyżej 5 pytań („wiek” bot sprawdza sam)
  recruit: {
    cooldownDays: 7, // tyle dni po odrzuceniu można wysłać następne podanie
    closeAfterMin: 10, // po decyzji ticket zamyka się sam po tylu minutach
    positions: [
      { id: 'pomocnik', name: 'Pomocnik', role: 'helper', ranks: ['trial', 'helper'], icon: 'support', text: 'Pomagasz ludziom na ticketach', open: true, slots: 0, minAge: 14, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 16', max: 3 },
          { id: 'czas', label: 'Ile Czasu Dziennie Masz Dla Nas?', short: 'Czas Dziennie', type: 'select', options: ['Do 2 h', 'Od 2 h do 4 h', 'Od 4 h do 6 h', 'Ponad 6 h'] },
          { id: 'doswiadczenie', label: 'Twoje Doświadczenie', style: 'paragraph', placeholder: 'np. 3 miesiące w ekipie serwera na 500 osób', max: 500 },
          { id: 'sytuacja', label: 'Dwie Osoby Kłócą Się Na Czacie. I Co?', short: 'Kłótnia Na Czacie', style: 'paragraph', placeholder: 'np. uspokajam rozmowę i proszę na PV', max: 500 },
          { id: 'dlaczego', label: 'Dlaczego Właśnie Ty?', style: 'paragraph', placeholder: 'np. codziennie tu siedzę i lubię pomagać', max: 500 },
        ] },
      { id: 'moderator', name: 'Moderator', role: 'mod', ranks: ['trial', 'mod'], icon: 'mlotek', text: 'Pilnujesz porządku na czacie', open: true, slots: 0, minAge: 16, accountDays: 30,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 18', max: 3 },
          { id: 'czas', label: 'Ile Czasu Dziennie Masz Dla Nas?', short: 'Czas Dziennie', type: 'select', options: ['Do 2 h', 'Od 2 h do 4 h', 'Od 4 h do 6 h', 'Ponad 6 h'] },
          { id: 'doswiadczenie', label: 'Gdzie Już Był Mod?', short: 'Doświadczenie', style: 'paragraph', placeholder: 'np. pół roku na serwerze gamingowym', max: 500 },
          { id: 'sytuacja', label: 'Znajomy Z Ekipy Łamie Zasady. I Co?', short: 'Znajomy Łamie Zasady', style: 'paragraph', placeholder: 'np. zgłaszam to administracji', max: 500 },
          { id: 'dlaczego', label: 'Dlaczego Właśnie Ty?', style: 'paragraph', placeholder: 'np. mam spokojną głowę i znam zasady', max: 500 },
        ] },
      { id: 'partner', name: 'Realizator Partnerstw', role: 'partner', icon: 'wspolpraca', text: 'Szukasz serwerów do reklamy', open: true, slots: 0, minAge: 14, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 16', max: 3 },
          { id: 'ile', label: 'Ile Partnerstw Dziennie Dasz Radę?', short: 'Partnerstwa Dziennie', placeholder: 'np. 5', max: 30 },
          { id: 'doswiadczenie', label: 'Twoje Doświadczenie', style: 'paragraph', placeholder: 'np. 200 partnerstw na innym serwerze', max: 500 },
        ] },
      { id: 'media', name: 'Media', role: 'media', icon: 'film', text: 'Nagrywasz filmy o naszym serwerze', open: true, slots: 0, minAge: 13, minFollow: 0, accountDays: 14,
        questions: [
          { id: 'wiek', label: 'Ile Masz Lat?', short: 'Wiek', placeholder: 'np. 16', max: 3 },
          { id: 'platforma', label: 'Gdzie Nagrywasz?', short: 'Platforma', type: 'select', maxValues: 5, options: ['TikTok', 'YouTube', 'Instagram', 'Twitch', 'Kick'] },
          { id: 'profil', label: 'Link Do Twojego Profilu', short: 'Profil', placeholder: 'np. https://tiktok.com/@nick', max: 200 },
          { id: 'obserwujacy', label: 'Ile Osób Cię Obserwuje?', short: 'Obserwujący', placeholder: 'np. 1500', max: 12 },
          { id: 'pomysl', label: 'Co Chcesz U Nas Nagrywać?', short: 'Pomysł', style: 'paragraph', placeholder: 'np. najlepsze momenty z eventów', max: 500 },
        ] },
    ],
  },

  // ───────────── PINGI (kolejność = kolejność w menu; text = szare zdanie pod nazwą) ─────────────
  pings: [
    { role: 'pingNews', label: 'Ogłoszenia', emoji: 'megafon', text: 'Wszystko, co ważne na serwerze' },
    { role: 'pingGiveaway', label: 'Konkursy', emoji: 'prezent', text: 'Darmowe nagrody do zgarnięcia' },
    { role: 'pingEvents', label: 'Wydarzenia', emoji: 'wydarzenie', text: 'Wspólne granie i eventy' },
    { role: 'pingPolls', label: 'Ankiety', emoji: 'ankieta', text: 'Twój głos przy każdej zmianie' },
    { role: 'pingFilms', label: 'Filmy', emoji: 'film', text: 'Nowe filmy od naszych twórców' },
  ],

  // ───────────── REGULAMIN ─────────────
  // Każdy regulamin to osobna opcja w menu, a każdy dział (pages) to jedna strona. Punkty krótko: 3–8 słów.
  // {maxOpen} = ile ticketów naraz, {warns} = po ilu ostrzeżeniach leci pierwsza kara, {warnDays} = jak długo liczy się ostrzeżenie
  rules: [
    { id: 'ogolny', title: 'Regulamin Ogólny', text: 'Zasady na całym serwerze', icon: 'regulamin', pages: [
      { title: 'Serwer', lines: ['Szanuj __innych__ - bez wyzwisk i prowokacji.', 'Zero __rasizmu__, gróźb i nękania.', 'Reklama na PV = __ban__.', 'Nie podszywaj się pod __naszą ekipę__.'] },
      { title: 'Czat', lines: ['Bez __spamu__, floodu i ściany liter.', 'Bez obcych __linków__ i pingowania wszystkich.', 'Pisz na __właściwych__ kanałach.', 'Treści 18+ = __ban__.'] },
      { title: 'Dane I Prywatność', lines: ['Nie wrzucaj __cudzych__ danych ani zdjęć.', 'Nie podawaj __nikomu__ haseł i kodów.', 'Problem z kimś? Zgłoś to na __tickecie__.'] },
    ] },
    { id: 'glosowe', title: 'Kanały Głosowe', text: 'Zasady na rozmowach', icon: 'glosnik', pages: [
      { title: 'Rozmowy', lines: ['Nie __krzycz__ i nie puszczaj dźwięków na siłę.', 'Nagrywasz? Najpierw zapytaj __o zgodę__.', 'Nie wchodź i nie wychodź __w kółko__.', 'Własny pokój = __Twoje__ zasady, ale regulamin dalej działa.'] },
    ] },
    { id: 'zabawa', title: 'Zabawa I Nagrody', text: 'Poziomy, muszelki i konkursy', icon: 'konfetti', pages: [
      { title: 'Poziomy I Muszelki', lines: ['Spam po XP = __reset__ poziomu.', 'Muszelek nie __sprzedajemy__ i nie kupujemy.', 'Błąd bota zgłaszasz, a nie __wykorzystujesz__.'] },
      { title: 'Konkursy', lines: ['Jedna osoba = __jedno konto__.', 'Nagrodę odbierasz na __tickecie__.', 'Fałszywe zaproszenia się __nie liczą__.'] },
    ] },
    { id: 'tickety', title: 'Tickety I Kary', text: 'Pomoc, ostrzeżenia i odwołania', icon: 'ticket', pages: [
      { title: 'Tickety', lines: ['Najwyżej {maxOpen} __naraz__.', 'Pusty ticket dla żartu = __ostrzeżenie__.', 'Ticket zamyka tylko __ekipa__.'] },
      { title: 'Kary', lines: ['Ostrzeżenie liczy się przez {warnDays}.', 'Od {warns} bot sam daje __wyciszenie__.', 'Kara była pomyłką? __Odwołaj się__ na tickecie.', 'Omijanie kary drugim kontem = __ban__.'] },
    ] },
  ],

  // ───────────── FAQ ─────────────
  // Pytania na start. Na Discordzie dodajesz, zmieniasz i usuwasz je w Panel Ownera → FAQ (od pierwszej zmiany bot bierze je z bazy, a nie stąd).
  // a = odpowiedź, każda linia osobno • channel = przycisk do kanału pod odpowiedzią • icon = ikonka w menu
  // {fishMin} = przerwa między połowami, {vipPrice} = ile muszelek kosztuje VIP, {inviteShells} i {boostShells} = muszelki za zaproszenie i za boosta
  faq: [
    { id: 'poziom', q: 'Jak Zdobyć Wyższy Poziom?', icon: 'poziom', channel: 'levels', a: '**Pisz** na czacie i __gadaj__ na głosowych.\nZa kolejne poziomy wpadają **nowe rangi**.' },
    { id: 'muszelki', q: 'Skąd Wziąć Muszelki?', icon: 'muszelka', channel: 'shells', a: '**Codzienna nagroda**, __połów__ co {fishMin} i skrzynie na czacie.\nZa zaproszoną osobę dostajesz {inviteShells}.' },
    { id: 'vip', q: 'Jak Zdobyć VIP-a?', icon: 'gwiazda', channel: 'vip', a: '**Kup** go w __sklepiku__ za {vipPrice} albo **zboostuj** serwer.' },
    { id: 'pokoj', q: 'Jak Zrobić Własny Pokój?', icon: 'pokoj', a: '**Wejdź** na głosowy __Stwórz Pokój__, a bot od razu zrobi **Twój**.\nNazwę i limit zmienisz na jego **czacie**.' },
    { id: 'role', q: 'Jak Wybrać Role I Pingi?', icon: 'paleta', channel: 'roles', a: '**Kliknij** menu na __wybierz role__ i zaznacz swoje.' },
    { id: 'gra', q: 'Jak Znaleźć Ekipę Do Gry?', icon: 'pad', channel: 'lfg', a: '**Wybierz** grę, wpisz ilu osób __brakuje__ i czekaj na **ludzi**.' },
    { id: 'boost', q: 'Co Mam Za Boosta?', icon: 'diament', channel: 'boosts', a: '**Strefa VIP**, więcej XP i {boostShells} na __start__.' },
    { id: 'ekipa', q: 'Jak Dołączyć Do Ekipy?', icon: 'kadra', channel: 'recruit', a: '**Wybierz** stanowisko na __rekrutacji__ i wyślij **podanie**.' },
    { id: 'zglos', q: 'Jak Zgłosić Osobę?', icon: 'uwaga', channel: 'report', a: '**Opisz** sprawę i dodaj __screeny__.\nZgłoszenie widzi **tylko** moderacja.' },
    { id: 'kara', q: 'Jak Odwołać Się Od Kary?', icon: 'pinezka', channel: 'tickets', a: '**Otwórz** ticket __Odwołuję Się Od Kary__ i napisz, **co się stało**.' },
    { id: 'partner', q: 'Jak Zrobić Partnerstwo?', icon: 'wspolpraca', channel: 'partners', a: '**Zgłoś** swój serwer, a dogadamy __reklamę za reklamę__.' },
    { id: 'wplaty', q: 'Po Co Są Wpłaty Na Projekt?', icon: 'serce', channel: 'donate', a: '**Dobrowolnie** wspierasz __rozwój serwera__.' },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: ask = pytanie na górze, body = jedno zdanie, cta = szare „Wybierz… / Kliknij…” na dole.
  texts: {
    errors: {
      generic: 'Ups, **coś się wysypało**! Spróbuj __za chwilę__.',
      noDb: 'Baza **nie odpowiada**. Spróbuj __za minutę__.',
      noAdmin: 'To jest **tylko dla __administracji__**.',
      noOwner: 'To jest **tylko dla __właściciela__**.',
      noMod: 'To jest **tylko dla __moderacji__**.',
      noTeam: 'To jest **tylko dla __naszej ekipy__**.',
      noClose: 'Ticket zamyka **tylko __nasza ekipa__**.',
      blacklisted: 'Jesteś na naszej **__blackliście__**.',
      self: 'Na **swoim koncie** tego __nie zrobisz__.',
      cooldown: '**Wolniej!** Możesz znowu {when}.',
      notSetup: '**Brakuje** kanału - administrator musi wpisać __/setup__.',
      notHere: 'Tej osoby **nie ma** na __serwerze__.',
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
      ask: 'Wskakujesz Do Nas?',
      body: '**Czat**, eventy i __muszelki__ czekają zaraz **za drzwiami**!',
      cta: '**Kliknij** przycisk **__poniżej__** i wbijaj!',
      button: 'Zweryfikuj Się',
    },
    rules: {
      title: 'Regulamin',
      ask: 'Znasz Już Nasze Zasady?',
      body: '**Minutka** czytania i masz __spokój__ na cały pobyt!',
      cta: '**Wybierz** regulamin z listy **__poniżej__**!',
      placeholder: 'Wybierz Regulamin Z Listy!',
      prev: 'Poprzednia',
      next: 'Następna',
      // sekcja z przyciskiem na #witamy i #zaproszenia
      check: '**Rzuć okiem** na nasz __regulamin__!',
      open: 'Otwórz',
    },
    welcome: {
      title: 'Witamy',
      hello: 'Siemka, {name}!',
      body: '**Fajnie**, że wpadasz! Weź swoje role na {roles} i __przywitaj się__ na {chat}!',
      count: 'Jesteś {n}. osobą na serwerze!', // wyłączony przycisk pod powitaniem
    },
    invites: {
      title: 'Zaproszenie',
      known: '{user} **dołącza na serwer**, a zaprasza **{inviter}** - to już {n}!',
      unknown: '{user} **dołącza na serwer**, ale __nie wiadomo__, z czyjego **zaproszenia**.',
      fake: '{user} **dołącza na serwer** od **{inviter}**, ale to __świeże konto__, więc się **nie liczy**.',
      hope: '**Rozgość się** i zostań z nami na __dłużej__!',
    },
    inviteTop: {
      title: 'Topka Zaproszeń',
      ask: 'Kto Ściąga Najwięcej Ludzi?',
      body: '**Za każdą** zaproszoną osobę wpada Ci __{shells}__!',
      cta: '**Kliknij** przycisk **__poniżej__** i sprawdź swoje __miejsce__!',
      button: 'Moje Zaproszenia',
    },
    faq: {
      title: 'FAQ',
      ask: 'Coś Cię Zastanawia?',
      body: '**Na najczęstsze** pytania mamy już __gotowe odpowiedzi__!',
      cta: '**Wybierz** pytanie z listy **__poniżej__**!',
      placeholder: 'Wybierz Pytanie Z Listy!',
      other: 'Mam Inne Pytanie', // otwiera ticket „Pomoc”
      open: 'Zobacz Kanał',
      gone: '**Tego pytania** już __nie ma__.',
      empty: '**Nie ma** jeszcze żadnych __pytań__.',
      full: '**Więcej** niż `25` pytań __się nie zmieści__.',
    },
    social: {
      title: 'Social Media',
      ask: 'Śledzisz Nas Już Wszędzie?',
      body: '**Zajrzyj** na nasze profile i zostaw __obserwację__!',
      cta: '**Kliknij** przycisk **__poniżej__** i wpadaj!',
      empty: '**Linki** do naszych profili pojawią się tu __niedługo__!',
      badLink: '**Każdy link** wpisz w nowej linii, np. `TikTok - https://tiktok.com/@nick`.',
    },
    boosts: {
      title: 'Nagrody Za Boost',
      ask: 'Masz Wolnego Boosta?',
      body: '**Wrzuć** go do nas i zgarnij od razu __cały pakiet__!',
      cta: '**Zboostuj** serwer, a nagrody wpadną __same__!',
      thanksTitle: 'Nowy Boost',
      thanks: '{user} **boostuje** nasz serwer! __Wielkie dzięki__!',
    },
    roles: {
      title: 'Wybierz Role',
      ask: 'W Co Grasz Najczęściej?',
      body: '**Weź** swoje role, a szybciej znajdziesz __ekipę do gry__!',
      cta: '**Wybierz** kategorię **__poniżej__**!',
      placeholder: 'Wybierz Kategorię Ról!',
      pick: 'Zaznacz Swoje Role!',
      saved: '**Zapisane!** Twoje role: {roles}',
      cleared: '**Zdjęte.** Nie masz już żadnej roli __z tej listy__.',
    },
    pings: {
      title: 'Wybierz Pingi',
      ask: 'O Czym Mamy Dawać Ci Znać?',
      body: '**Pingujemy** tylko tych, którzy __tego chcą__!',
      cta: '**Zaznacz** swoje pingi **__poniżej__**!',
      placeholder: 'Wybierz Swoje Pingi!',
    },
    commands: {
      title: 'Komendy',
      ask: 'Co Potrafi Nasz Krab?',
      body: '**Całą** listę komend masz pod __/pomoc__!',
      cta: '**Wpisz** komendę na tym kanale!',
    },
    proposals: {
      title: 'Propozycje',
      ask: 'Czegoś Ci Tu Brakuje?',
      body: '**Podrzuć** pomysł, a reszta serwera na niego __zagłosuje__!',
      cta: '**Kliknij** przycisk **__poniżej__** i opisz swój __pomysł__!',
      button: 'Dodaj Propozycję',
    },

    // ───── zabawa ─────
    levels: {
      title: 'Poziomy',
      ask: 'Jak Wysoko Wypłyniesz?',
      body: '**Pisz** i __gadaj__ na głosowych, a poziom i **rangi** wpadną same!',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __sprawdzić__!',
      placeholder: 'Wybierz, Co Chcesz Sprawdzić!',
      up: '{user} **wbija** na __{level} poziom__!',
      none: '**Nie masz** jeszcze żadnego __XP__. Napisz coś na {channel}!',
      noneOther: 'Ta osoba **nie ma** jeszcze żadnego __XP__.',
      empty: '**Topka** jest jeszcze __pusta__.',
    },
    topActivity: {
      title: 'Topka Aktywności',
      ask: 'Kto Zostanie Krabem Tygodnia?',
      body: '**Co poniedziałek** pierwsze miejsce zgarnia rangę i __{shells}__!',
      cta: '**Kliknij** przycisk **__poniżej__** i zobacz swoje __miejsce__!',
      button: 'Moja Aktywność',
      winner: '{user} zostaje **Krabem Tygodnia** i zgarnia __{shells}__!',
    },
    shells: {
      title: 'Muszelki',
      ask: 'Ile Dziś Wyłowisz?',
      body: '**Zbieraj** muszelki i wymieniaj je na __VIP-a__, kolor nicku albo **podwójny XP**!',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
      daily: '**Wpada** Ci {n}! Wróć jutro po __więcej__.',
      dailyWait: '**Dzisiejsza** nagroda już u Ciebie. Następna {when}.',
      fishMiss: '**Tym razem** na haczyku tylko __{name}__. Zarzuć znowu {when}!',
      fishWin: '**Branie!** To __{name}__ i {n} dla Ciebie.',
      poor: '**Brakuje** Ci {n}.',
      badAmount: '**Wpisz** liczbę od {min} do {max}.',
      flipWin: '**{side}!** Wygrywasz {n}.',
      flipLose: '**{side}.** Tym razem tracisz {n}.',
      sent: '**Wysłane!** {user} dostaje od Ciebie {n}.',
      got: '{user} **przesyła** Ci {n}!',
      bad: 'Muszelki wyślesz **tylko __innej osobie__** z serwera.',
      bought: '**Masz to!** {item} działa do {when}.',
      shopCta: '**Wybierz** nagrodę z listy **__poniżej__**!',
      shopPlaceholder: 'Wybierz Nagrodę Dla Siebie!',
      ended: '**Skończył się** Twój zakup: {item}. Nowy czeka w __sklepiku__!',
      chestTitle: 'Skrzynia Na Dnie',
      chest: '**Fala** wyrzuciła skrzynię, a w niej {n}! Kto **pierwszy**, ten __lepszy__!',
      chestButton: 'Otwórz Skrzynię',
      chestTaken: '{user} **otwiera** skrzynię i zgarnia {n}!',
      chestGone: '**Za późno!** Skrzynię ma już {user}.',
      chestLost: '**Skrzynia** odpłynęła z __prądem__.',
    },
    birthdays: {
      title: 'Urodziny',
      ask: 'Kiedy Masz Urodziny?',
      body: '**Zapisz** datę, a tego dnia dostaniesz życzenia, rangę i __{shells}__!',
      cta: '**Kliknij** przycisk **__poniżej__** i wpisz __datę__!',
      button: 'Wpisz Datę',
      list: 'Najbliższe',
      wish: '**Sto lat**, {user}! Dziś cała plaża świętuje __razem z Tobą__!',
      saved: '**Zapisane!** Życzenia wpadną {when}.',
      removed: '**Usunięte.** Nie mamy już Twojej __daty__.',
      bad: '**Datę** wpisz tak: `24.12`.',
      wait: '**Datę** zmienisz znowu {when}.',
      none: '**Nikt** nie wpisał jeszcze swojej __daty__.',
    },
    counting: {
      title: 'Liczenie',
      wrong: '{user} **gubi** rachunek! Było {n}, a zaczynamy znowu __od 1__.',
      twice: '{user} **liczy** dwa razy pod rząd! Zaczynamy znowu __od 1__.',
      record: '**Rekord** serwera: {n}.',
      last: '**Ostatnia** liczba to {n}. Teraz kolej na {next}!',
      reward: '{user} **trafia** okrągłą liczbę i zgarnia __{shells}__!',
    },
    memes: {
      title: 'Mem Tygodnia',
      body: '{user} **rozbawia** cały serwer i zgarnia __{shells}__!',
      onlyImages: '{user}, tu wrzucamy **same** __zdjęcia i filmy__. Pogadasz na {chat}!',
    },
    polls: {
      title: 'Ankieta',
      placeholder: 'Oddaj Swój Głos!',
      voted: '**Głos** oddany na __{option}__.',
      ended: 'Ta **ankieta** jest już __zakończona__.',
      sent: '**Ankieta** jest już na {channel}.',
      bad: '**Wpisz** od `2` do {max} odpowiedzi, każdą w __nowej linii__.',
    },
    events: {
      title: 'Wydarzenie',
      join: 'Biorę Udział',
      joined: '**Jesteś na liście!** Przypomnimy Ci na __PV__ przed startem.',
      left: '**Wypisane.** Zmienisz zdanie? Kliknij __jeszcze raz__!',
      full: '**Nie ma** już __wolnych miejsc__.',
      ended: 'To **wydarzenie** już się __skończyło__.',
      soon: '**{title}** zaczyna się __{when}__!',
      start: '**Zaczynamy!** Wbijajcie na __{title}__!',
      canceled: '**{title}** jest niestety __odwołane__.',
      badDate: '**Datę** wpisz tak: `24.12 20:00` (musi być __w przyszłości__).',
      sent: '**Wydarzenie** jest już na {channel}.',
    },
    lfg: {
      title: 'Szukam Do Gry',
      ask: 'Nie Masz Z Kim Zagrać?',
      body: '**Napisz**, w co grasz, a ekipa __sama__ się znajdzie!',
      cta: '**Wybierz** grę z listy **__poniżej__**!',
      placeholder: 'Wybierz Grę Z Listy!',
      card: '{user} **szuka** ekipy do __{game}__!',
      join: 'Dołącz Do Ekipy',
      joined: '**Jesteś w ekipie!** Autor to {user}.',
      left: '**Nie jesteś** już w tej __ekipie__.',
      own: 'To jest **Twoje** ogłoszenie.',
      full: '**Ekipa** jest już __pełna__.',
      ready: '**Ekipa gotowa!** {users} - czas na __{game}__!',
      closed: 'To **ogłoszenie** jest już __zamknięte__.',
      sent: '**Ogłoszenie** jest już na {channel}.',
      bad: '**Liczba osób** może być od `1` do {max}.',
    },
    rooms: {
      title: 'Twój Pokój',
      body: '{user}, to jest **Twój** pokój! Zniknie, gdy zrobi się __pusty__.',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zmienić__!',
      placeholder: 'Wybierz, Co Chcesz Zmienić!',
      onlyOwner: 'Pokojem rządzi **tylko** {user}.',
      gone: 'Tego **pokoju** już __nie ma__.',
      full: '**Wszystkie** pokoje są teraz __zajęte__. Spróbuj za chwilę!',
      notIn: 'Tej osoby **nie ma** w Twoim __pokoju__.',
      limit: '**Discord** pozwala zmienić nazwę `2` razy na `10 min`. Spróbuj __za chwilę__!',
    },

    // ───── pomoc i ekipa ─────
    tickets: {
      title: 'Stwórz Ticketa',
      ask: 'Potrzebujesz Naszej Pomocy?',
      body: '**Napisz** do nas, a ktoś z ekipy zaraz __podpłynie__!',
      cta: '**Wybierz** kategorię **__poniżej__**, a my zajmiemy się __resztą__!',
      placeholder: 'Wybierz Kategorię Ticketa!',
    },
    report: {
      title: 'Zgłoś Osobę',
      ask: 'Ktoś Psuje Zabawę?',
      body: '**Opisz**, co się stało - zgłoszenie widzi tylko __moderacja__!',
      cta: '**Kliknij** przycisk **__poniżej__** i dodaj __screeny__!',
      button: 'Zgłoś Osobę',
    },
    recruit: {
      title: 'Rekrutacja',
      ask: 'Chcesz Dołączyć Do Ekipy?',
      body: '**Pomagasz**, pilnujesz czatu albo __nagrywasz__? Szukamy właśnie **Ciebie**!',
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
      badAge: '**Wiek** wpisz jako liczbę, np. __17__.',
      minFollow: '**Na to stanowisko** potrzebujesz min. {n}.',
      badFollow: '**Liczbę obserwujących** wpisz jako liczbę, np. __1500__.',
      badProfile: '**Link** wklej w całości, np. __https://tiktok.com/@nick__.',
      // decyzja
      accepted: '**Gratulacje!** Od teraz jesteś w __naszej ekipie__ jako **{name}**!',
      mediaCta: '**Wrzucaj** swoje filmy na {channel}!',
      partnerCta: '**Reklamy** partnerów wklejasz na {channel}!',
      rejected: '**Dzięki** za podanie, ale tym razem __się nie udało__.',
    },
    kadra: {
      title: 'Nasza Ekipa',
      ask: 'Kto Tu Rządzi?',
      body: '**Te osoby** dbają o porządek i __dobrą zabawę__!',
      cta: '**Chcesz** do nich dołączyć? **Kliknij** __poniżej__!',
      button: 'Dołącz Do Ekipy',
    },
    partners: {
      title: 'Partnerstwa',
      ask: 'Masz Swój Serwer?',
      body: '**Wymieńmy się** reklamą i __rośnijmy__ razem!',
      cta: '**Kliknij** przycisk **__poniżej__** i opowiedz o __swoim serwerze__!',
      button: 'Zgłoś Partnerstwo',
    },
    donate: {
      title: 'Wpłaty Na Projekt',
      ask: 'Podoba Ci Się U Nas?',
      body: '**Dorzuć się** do projektu i pomóż nam __rosnąć__!',
      cta: '**Kliknij** przycisk **__poniżej__** i wesprzyj __projekt__!',
      button: 'Wesprzyj Projekt',
      top: 'Topka Wspierających',
      goal: 'Zbieramy Na',
      raised: 'Zebrane',
      note: 'To dobrowolne wsparcie, a nie zakup',
      anon: 'Anonimowo',
      dataTitle: 'Dane Do Wpłaty',
      data: 'Dane do **wpłaty** na __projekt__:',
      copy: 'Kopiuj',
      ping: 'Ping',
      badAmount: '**Kwotę** wpisz jako liczbę od {min} do {max}.',
      noLinks: 'Wpisz wiadomość **bez** __linków__.',
      thanks: '**Dzięki!** Z takim wsparciem __rośniemy__ jeszcze **szybciej**!', // pod kartą na kanale
      ticket: '**Wielkie dzięki** <@{user}>! Twoje wsparcie {amount} jest już __na liście__: {channel}',
      closing: 'Ticket **zamknie się** {when}.',
      reached: '**Mamy to!** Zebraliśmy {amount} na {goal}. Dzięki **__wszystkim__** za wsparcie!',
      empty: '**Lista** jest jeszcze __pusta__. **Zacznij** ją jako __pierwsza osoba__!',
      double: '**Ta wpłata** jest już __potwierdzona__.',
      noData: '**Dodaj** dane do wpłat, a bot sam __wyśle__ je na **ticket**.',
      noField: '**Brakuje** danych do {method}. Uzupełnisz je w __Panelu Ownera__.',
    },
    // title = nagłówek karty osoby, panel = wiadomość na dole kanału
    blacklist: {
      title: 'Blacklista',
      panel: {
        title: 'Blacklista',
        ask: 'Nie Ufasz Komuś Do Końca?',
        body: '**Sprawdź**, czy nie siedzi na __naszej liście__!',
        cta: '**Kliknij** przycisk **__poniżej__** i wskaż __osobę__!',
      },
    },
    scam: {
      title: 'Oszust',
      panel: {
        title: 'Oszuści',
        ask: 'Ktoś Cię Oszukał?',
        body: '**Zgłoś go**, zanim natnie __następną osobę__!',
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
    media: {
      title: 'Panel Media',
      ask: 'Masz Nowy Film?',
      body: '**Pokaż go** całemu __serwerowi__!',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
      noMedia: 'To jest **tylko dla rangi __Media__**.',
      badLink: '**Wklej** cały link do filmu z: {sites}.',
      badTitle: '**Wpisz** __tytuł__ filmu.',
      badImage: '**Miniaturkę** dodaj jako __zdjęcie__.',
      double: '**Ten film** już u nas __wisi__.',
      sent: '**Film** jest już na {channel}!',
      empty: '**Nie ma** tu jeszcze żadnego __filmu__.',
      noTeam: '**Nikt** nie ma jeszcze rangi __Media__.',
      pings: 'Otrzymuj Pingi',
    },
    vip: {
      title: 'Strefa VIP',
      ask: 'Co Masz Z VIP-a?',
      body: '**Własny** czat, głosowy i kolor na __liście osób__!',
      cta: '**Kup go** za muszelki albo **zboostuj** __serwer__!',
      shop: 'Otwórz Sklepik',
      boost: 'Nagrody Za Boost',
    },

    // ───── ochrona ─────
    automod: {
      link: '{user}, **linków** tu __nie wrzucamy__!',
      reklama: '{user}, **reklamy** innych miejsc tu __nie przejdą__!',
      everyone: '{user}, **nie pingujemy** tu __wszystkich__!',
      slowo: '{user}, **takich słów** tu __nie używamy__!',
      spam: '{user}, **wolniej**! Spam tu __nie przejdzie__.',
      names: { link: 'Anty Link', reklama: 'Anty Reklama', everyone: 'Ping Wszystkich', slowo: 'Zakazane Słowo', spam: 'Spam' }, // tytuły na #logi-kar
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
        words: { name: 'Zakazane Słowa', text: 'słowa z Twojej listy znikają' },
      },
      sites: 'Dozwolone Strony',
      words: 'Lista Słów',
      raidOn: 'Włącz Tryb RAID',
      raidOff: 'Wyłącz Tryb RAID',
    },
    punish: {
      warn: 'Ostrzeżenie', timeout: 'Wyciszenie', kick: 'Wyrzucenie', ban: 'Ban',
      done: { warn: '<@{id}> **dostaje** __ostrzeżenie__ ({n}).', timeout: '<@{id}> **ma ciszę** do {when}.', kick: '<@{id}> **wylatuje** z __serwera__.', ban: '<@{id}> **dostaje** __bana__.' },
      dm: { warn: '**Dostajesz** __ostrzeżenie__ na naszym serwerze.', timeout: '**Masz ciszę** na serwerze do {when}.', kick: '**Wylatujesz** z naszego __serwera__.', ban: '**Dostajesz** __bana__ na naszym serwerze.' },
      appeal: '**Pomyłka?** Odwołasz się na {channel}!',
      clean: '**Czysta** karta! Ta osoba nie ma żadnych __kar__.',
      cant: 'Bot **nie może** ruszyć tej osoby - jego rola stoi __za nisko__.',
      badTime: '**Czas** wpisz tak: `10m`, `2h` albo `7d` (najwyżej `28` dni).',
      undone: '**Cofnięte.** Ta kara już się __nie liczy__.',
      notMuted: 'Ta osoba **nie jest** __wyciszona__.',
      notBanned: 'Ta osoba **nie ma** __bana__.',
    },

    // ───── panele ekipy ─────
    admin: {
      title: 'Panel Administracji',
      ask: 'Co Dziś Ogarniasz?',
      body: '**Kary**, konkursy, ankiety i __wydarzenia__ w jednym miejscu!',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
    owner: {
      title: 'Panel Ownera',
      ask: 'Co Zmieniamy Na Serwerze?',
      body: '**Ochrona**, rekrutacja, FAQ i __cała reszta__ ustawień!',
      cta: '**Wybierz** z listy **__poniżej__**, co chcesz __zrobić__!',
      placeholder: 'Wybierz, Co Chcesz Zrobić!',
    },
    stats: { title: 'Statystyki' },
  },
};
