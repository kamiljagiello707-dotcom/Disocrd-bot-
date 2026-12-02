// 🔮 MisticCommunity ˈ CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {ranga} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'MisticCommunity',
  brandEmoji: '🔮', // emotka w nagłówku (tylko zwykłe emoji – w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x8b5cf6, // kolor paska przy wiadomościach (fiolet „mystic”)
  year: 2026, // rok w stopce (null = bieżący)
  // nagłówek jak w AquaCode: duży napis w ramce, 1. linia = emotka ˈ, potem MARKA™ × TYTUŁ (długi tytuł łamie się sam)
  header: {
    tryb: 'duzy', // 'duzy' = duży napis w ramce (# ```…```) • 'blok' = zwykły blok kodu w 2–3 liniach
    pad: 9, // ile spacji przed emotką w 1. linii
    fill: 40, // spacje po emotce – spychają nazwę do 2. linii (na telefonie i komputerze)
  },
  brandText: 'MιstιcCommυnιty', // marka w tekście, stopce i kategoriach (jak „AquaCodɛ”)
  brandHeader: '', // marka w nagłówku – pusta = MISTICCOMMUNITY
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów
  brandStyle: 'upper', // 'upper' = MISTICCOMMUNITY™ • 'smallcaps' = Mɪꜱᴛɪᴄᴄᴏᴍᴍᴜɴɪᴛʏ™ • 'plain' = MisticCommunity™
  sep: 'ˈ', // separator emotka ˈ tekst (U+02C8) – po KAŻDEJ emotce
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  footerSmall: true, // stopka małym, szarym tekstem (-#)
  sekcja: '##', // wielkość nagłówków sekcji w tickecie („Informacje O Użytkowniku:”)
  menuOpisy: false, // opisy pod opcjami menu (AquaCode: bez opisów)
  channelPrefix: 'ǀ│', // początek nazw kanałów (wygląda jak „||”)
  channelSpace: '⠀', // „spacja” w nazwach kanałów (zwykłą Discord zamienia na „-”); pusta = bez spacji
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról / kategorii – puste = bierze z data/setup.json (po /setup)
  ids: {
    channels: { tickets: '', legit: '', logs: '', transcripts: '' },
    categories: {},
    roles: { staff: '', client: '' },
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:ranga:123…>' albo animowaną '<a:strzalka:123…>'.
  // Te, które zostawisz jako zwykłe emoji, bot przy starcie podmieni na Twoje BIAŁE emotki (folder emotki/ → emotki aplikacji).
  emojis: {
    logo: '🔮',
    arrow: '»',
    crown: '👑',
    list: '📋',
    help: '❔',
    warn: '⚠️',
    heart: '🤍',
    folder: '📁',
    search: '🔍',
    money: '💵',
    card: '💳',
    ticket: '🎫',
    lock: '🔒',
    unlock: '🔓',
    user: '👤',
    users: '👥',
    info: 'ℹ️',
    number: '🔢',
    time: '⏰',
    calendar: '📅',
    star: '⭐',
    ok: '✅',
    no: '❌',
    wait: '⏳',
    bell: '🔔',
    chart: '📊',
    legit: '✅',
    party: '🎉',
    pencil: '✏️',
    settings: '⚙️',
    chat: '💬',
    medal: '🏅',
    rocket: '🚀',
    box: '📦',
    gift: '🎁',
    plus: '➕',
    minus: '➖',
    scroll: '📜',
    transcript: '📄',
    send: '📨',
    claim: '🙋',
    shield: '🛡️',
    link: '🔗',
    wave: '👋',
    fire: '🔥',
    blik: '📱',
    psc: '💳',
    paypal: '🅿️',
    ltc: '🪙',
    visa: '💳',
  },
  medals: ['🥇', '🥈', '🥉'],

  // Twoje białe emotki (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'mc_',
    files: {
      logo: 'logo', arrow: 'arrow', crown: 'korona', list: 'lista', help: 'pytajnik', warn: 'ostrzezenie', heart: 'serce', folder: 'e29',
      search: 'lupa', money: 'kasa', card: 'e32', ticket: 'ticket', lock: 'klodka', unlock: 'klodka_otwarta', user: 'osoba', users: 'members',
      info: 'info', number: 'zwoj', time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', ok: 'check', no: 'x', wait: 'zegar', bell: 'dzwonek',
      chart: 'statystyki', legit: 'legit', party: 'konfetti', pencil: 'olowek', settings: 'ustawienia', chat: 'czat', medal: 'medal',
      rocket: 'rakieta', box: 'paczka', gift: 'prezent', plus: 'pos_plus', minus: 'zakaz', scroll: 'zwoj', transcript: 'zwoj', send: 'e27',
      claim: 'osoba', shield: 'tarcza', link: 'e27', wave: 'dziekujemy', fire: 'konfetti',
      blik: 'e30', psc: 'e21', paypal: 'e31', ltc: 'e19', visa: 'e32',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    tickety: 'assets/banner-tickety.png',
    ticket: 'assets/banner-ticket.png',
    rangi: 'assets/banner-rangi.png',
    legit: 'assets/banner-legit.png',
    embed: 'assets/banner-embed.png',
  },
  bannerTitles: { tickety: 'STWÓRZ TICKET', ticket: 'TICKET', rangi: 'RANGI', legit: 'LEGIT CHECK', embed: 'MISTIC' },
  bannerStyle: { tlo: ['#07030f', '#2e1065'], jasny: '#ddd6fe', tytul: ['#ffffff', '#c4b5fd', '#7c3aed'], ozdoby: 'gwiazdki' },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['🎫 ˈ {nazwa} × Tickety', '👑 ˈ {rangi} aktywnych rang', '✅ ˈ {lc} legit checków', '🔮 ˈ Wbijaj po rangę!'],
  statusEvery: 30,

  // ───────────── RANGI (to sprzedajesz) ─────────────
  // days: ile dni trwa ranga (null = na zawsze) • perks: co daje (pigułki na liście rang)
  ranks: [
    { id: 'vip', name: 'VIP', price: 9.99, days: 30, color: 0xc4b5fd, emoji: 'medal', perks: ['Kolorowy nick', 'Kanał #vip', 'Zdjęcia na czacie'] },
    { id: 'svip', name: 'SVIP', price: 19.99, days: 30, color: 0xa78bfa, emoji: 'star', perks: ['Wszystko z VIP', 'x2 losy w konkursach', 'Własne emotki na czacie'] },
    { id: 'mvp', name: 'MVP', price: 34.99, days: 30, color: 0x8b5cf6, emoji: 'rocket', perks: ['Wszystko z SVIP', 'Kanał #mvp-lounge', 'Priorytet na tickecie'] },
    { id: 'legenda', name: 'Legenda', price: 79.99, days: null, color: 0xf5f3ff, emoji: 'crown', perks: ['Wszystko z MVP', 'Ranga na zawsze', 'Miejsce na tablicy Legend'] },
  ],
  rankRoles: true, // true = rangi to role na Discordzie (bot sam nadaje i zdejmuje) • false = rangi w grze (tylko zamówienie)
  rankRemindDays: 3, // ile dni przed końcem rangi przypomnienie na PV

  payments: [
    { id: 'blik', emoji: 'blik', name: 'BLIK', fee: '0%' },
    { id: 'psc', emoji: 'psc', name: 'Paysafecard', fee: '10%' },
    { id: 'paypal', emoji: 'paypal', name: 'PayPal', fee: '0%' },
    { id: 'przelew', emoji: 'visa', name: 'Przelew / karta', fee: '0%' },
    { id: 'ltc', emoji: 'ltc', name: 'Litecoin', fee: '0%' },
  ],

  // ───────────── ZAMÓWIENIA NA PV ─────────────
  orders: {
    dmStaff: true, // nowe zamówienie leci na PV obsługi z przyciskiem „Biorę”
    maxDm: 10, // do ilu osób z obsługi naraz
    dmClient: true, // klient dostaje na PV kartę zamówienia, która sama zmienia status
  },

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'staff', name: 'Obsługa', color: 0x8b5cf6, hoist: true },
      { key: 'client', name: 'Klient', color: 0xddd6fe, hoist: false },
    ],
    // typ: public = wszyscy widzą, nie piszą • write = wszyscy piszą • staff = tylko obsługa
    categories: [
      { key: 'sklep', name: 'Sklep', channels: [
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: true },
      ] },
      { key: 'admin', name: 'Administracja', private: true, channels: [
        { key: 'logs', emoji: '📁', name: 'logi', type: 'staff' },
        { key: 'transcripts', emoji: '📄', name: 'transkrypty', type: 'staff' },
      ] },
    ],
  },

  // ───────────── TICKETY ─────────────
  tickets: {
    limit: 1, // ile otwartych ticketów naraz może mieć jedna osoba
    cooldown: 30, // sekundy między otwarciem kolejnych ticketów
    closeDelay: 5, // sekundy odliczania przed usunięciem kanału
    autoCloseAfterLc: 10, // po legit checku klienta ticket zamyka się sam po X s (0 = wyłączone)
    noReplyMinutes: 15, // po ilu minutach bez odpowiedzi obsługi: „Nikt z zespołu jeszcze Ci nie odpisał?”
    idleHours: 24, // klient milczy X godzin po odpowiedzi obsługi → przypomnienie
    idleCloseHours: 12, // … a po kolejnych X godzinach ticket zamyka się sam
    // pytania: type 'ranga' (wybór rangi), 'platnosc' (wybór metody), 'text' (pole tekstowe; style short/paragraph)
    // display: inline = w linii • block = osobny blok kodu
    categories: [
      {
        id: 'zakup', label: 'Kup Rangę', emoji: 'crown', channelEmoji: '🔒', slug: 'zakup', kategoria: 'Tickety Zakup', buy: true, roles: ['staff'], banner: 'ticket',
        intro: '**Dzięki** za __zamówienie__! **Obsługa** już dostała je na __PV__ – zwykle odpisujemy w **kilka minut** ⏳',
        questions: [
          { id: 'ranga', type: 'ranga', label: 'Którą rangę kupujesz?' },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
          { id: 'uwagi', type: 'text', label: 'Coś jeszcze? (opcjonalnie)', placeholder: 'np. chcę od razu na 2 miesiące', style: 'paragraph', required: false, display: 'block' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', emoji: 'help', channelEmoji: '❓', slug: 'pomoc', kategoria: 'Tickety Pomoc', roles: ['staff'], banner: 'ticket',
        intro: '**Siema!** Napisz, __w czym pomóc__ – **odpiszemy** najszybciej, jak się da ⏳',
        questions: [{ id: 'problem', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem', style: 'paragraph', required: true, display: 'block' }],
      },
      {
        id: 'reklamacja', label: 'Reklamacja', emoji: 'warn', channelEmoji: '⚠️', slug: 'reklamacja', kategoria: 'Tickety Pomoc', roles: ['staff'], banner: 'ticket',
        intro: '**Spokojnie**, __ogarniemy to__! Wrzuć **screen** problemu, a my sprawdzimy Twoje zamówienie 🔎',
        questions: [
          { id: 'ranga', type: 'ranga', label: 'Której rangi dotyczy?' },
          { id: 'problem', type: 'text', label: 'Co się stało?', placeholder: 'Opisz krótko problem', style: 'paragraph', required: true, display: 'block' },
        ],
      },
      {
        id: 'wspolpraca', label: 'Współpraca', emoji: 'heart', channelEmoji: '🤝', slug: 'wspolpraca', kategoria: 'Tickety Inne', roles: ['staff'], banner: 'ticket',
        intro: '**Fajnie**, że chcesz __współpracować__! Napisz **szczegóły**, a zarząd się odezwie 🤝',
        questions: [{ id: 'oferta', type: 'text', label: 'Co proponujesz?', placeholder: 'np. partnerstwo, reklama, event', style: 'paragraph', required: true, display: 'block' }],
      },
      {
        id: 'inne', label: 'Inne', emoji: 'folder', channelEmoji: '📁', slug: 'inne', kategoria: 'Tickety Inne', roles: ['staff'], banner: 'ticket',
        intro: '**Dzięki** za __zgłoszenie__! **Obsługa** zaraz się odezwie.',
        questions: [{ id: 'opis', type: 'text', label: 'Czego dotyczy ticket?', placeholder: 'Opisz krótko sprawę', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @sprzedawca Ranga [Kwota] [Metoda płatności]',
    example: '+rep @MisticCommunity VIP 30 dni [9.99 PLN] [BLIK]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Tickety',
      footer: 'Panel Ticketów',
      p1: '**Chcesz kupić** __rangę__? Potrzebujesz **pomocy** od __administracji__? A może masz **pomysł** na __współpracę__?',
      cta: '**Skorzystaj** z menu __**poniżej**__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
      placeholder: '🔍 ˈ Kliknij, aby wybrać, w czym możemy pomóc',
      ranksLabel: 'Lista Rang',
      opened: '**Gotowe!** Twój ticket ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} – __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej** 😄 Kolejny ticket otworzysz {czas}.',
      claimed: '{staff} **przejął** Twój ticket – od teraz __on się Tobą zajmie__ 😎',
      unclaimed: '{staff} **oddał** ticket – zaraz zajmie się nim __ktoś inny__.',
      summon: '**Halo, jesteś tam?** 👀 {user}, czekamy na Twoją __odpowiedź__ w tickecie!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}** 👀',
      noReply: '**Nikt z zespołu** jeszcze Ci nie odpisał? Nadal **czekasz** na odpowiedź?',
      noReplyCta: 'Kliknij przycisk **poniżej**, aby **powiadomić** zespół __Obsługa__.',
      notified: '{user} **woła** zespół {role} – __zaraz__ ktoś się odezwie! 🔔',
      idle: '**Halo, jesteś tam?** 👀 {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__ – do zobaczenia! 👋',
      done: '**Zamówienie zrealizowane!** Dzięki za __zakup__ 🤍 Wystaw **legit checka** ➜ {legit} – ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? Wbijaj śmiało – **zawsze pomożemy** 😉',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** – to bardzo nam pomaga!',
      rated: '**Dzięki wielkie** za __ocenę__! 🤍 To dla nas **serio dużo** znaczy.',
      lcClose: '**Legit check** wystawiony ✅ Ticket **zamknie się sam** {czas}.',
    },
    ranks: {
      title: 'Lista Rang',
      p1: '**Chcesz się wyróżnić** na __serwerze__? Wybierz **rangę** i zgarnij __dodatki__ dla siebie!',
      cta: '**Wybierz** __Kup Rangę__ w menu – **obsługa** dostanie Twoje zamówienie od razu na __PV__!',
    },
    orders: {
      staffTitle: 'Nowe Zamówienie',
      staffP1: '**Nowe zamówienie** na **{serwer}™**! Kto pierwszy kliknie __Biorę__, ten je **realizuje**.',
      handover: '{od} **przekazał Ci** zamówienie – kliknij __Biorę__, żeby je przejąć.',
      clientTitle: 'Twoje Zamówienie',
      clientP1: '**Dzięki** za zamówienie na **{serwer}™**! Tu zobaczysz jego __status__ – zmienia się **sam** 🔄',
      taken: '{staff} **wziął** zamówienie – __zaraz__ się odezwie!',
      rankGiven: '**Ranga {ranga}** wjechała na Twoje konto! 🎉 {koniec}',
      rankReminder: 'Twoja ranga **{ranga}** kończy się {czas} ⏳ Chcesz ją __przedłużyć__? Wbijaj na ticket ➜ {tickety}',
      rankExpired: 'Twoja ranga **{ranga}** właśnie się __skończyła__ 😢 Przedłużysz ją na tickecie ➜ {tickety}',
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      p1: '**Kupiłeś** u nas __rangę__? **Wystaw** __legit checka__ – pokaż **innym**, że __jesteśmy LEGIT__!',
      cta: '**Skopiuj** wzór __**poniżej**__, uzupełnij i wyślij – **zajmie Ci to 10 sekund**!',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      record: '**NOWY REKORD!** 🔥 Dzisiaj zrobiliśmy `{liczba}` legit checków – **jesteście najlepsi**!',
    },
    errors: {
      noPerm: 'Hola hola 😅 – to **tylko dla __obsługi__**.',
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa – pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      noSetup: 'Najpierw **odpal** __/setup__ – brakuje kanałów albo ról.',
    },
  },
};
