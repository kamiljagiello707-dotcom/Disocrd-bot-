// 🌿 JungleExchange ˈ CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'JungleExchange',
  brandEmoji: '🌿', // emotka w nagłówku (tylko zwykłe emoji – w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x22c55e, // kolor paska przy wiadomościach (zieleń dżungli)
  year: 2026, // rok w stopce (null = bieżący)
  // nagłówek jak w AquaCode: duży napis w ramce, 1. linia = emotka ˈ, potem MARKA™ × TYTUŁ (długi tytuł łamie się sam)
  header: {
    tryb: 'duzy', // 'duzy' = duży napis w ramce (# ```…```) • 'blok' = zwykły blok kodu w 2–3 liniach
    pad: 9, // ile spacji przed emotką w 1. linii
    fill: 40, // spacje po emotce – spychają nazwę do 2. linii (na telefonie i komputerze)
  },
  brandText: 'JunglɛExchangɛ', // marka w tekście, stopce i kategoriach (jak „AquaCodɛ”)
  brandHeader: '', // marka w nagłówku – pusta = JUNGLƐƐXCHANGƐ
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów
  brandStyle: 'upper', // 'upper' = JUNGLƐƐXCHANGƐ™ • 'smallcaps' • 'plain' = JungleExchange™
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
    channels: { welcome: '', invites: '', giveaways: '', tickets: '', fees: '', calculator: '', legit: '', scammers: '', logs: '', transcripts: '' },
    categories: {},
    roles: { staff: '', client: '', member: '' },
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:blik:123…>' albo animowaną '<a:strzalka:123…>'.
  // Te, które zostawisz jako zwykłe emoji, bot przy starcie podmieni na Twoje ZIELONE emotki (folder emotki/ → emotki aplikacji).
  emojis: {
    logo: '🌿',
    arrow: '»',
    exchange: '💱',
    calc: '🧮',
    list: '📋',
    help: '❔',
    warn: '⚠️',
    heart: '💚',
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
    bell: '🔔',
    chart: '📊',
    legit: '✅',
    party: '🎉',
    gift: '🎁',
    pencil: '✏️',
    settings: '⚙️',
    chat: '💬',
    medal: '🏅',
    crown: '👑',
    rocket: '🚀',
    plus: '➕',
    minus: '➖',
    scroll: '📜',
    transcript: '📄',
    send: '📨',
    claim: '🙋',
    shield: '🛡️',
    ban: '🚫',
    hammer: '🔨',
    invite: '📨',
    link: '🔗',
    wave: '👋',
    fire: '🔥',
    idea: '💡',
    support: '🎧',
    blik: '📱',
    przelew: '🏦',
    paypal: '🅿️',
    psc: '💳',
    ltc: '🪙',
    usdt: '💲',
  },
  medals: ['🥇', '🥈', '🥉'],

  // Twoje zielone emotki (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'je_',
    files: {
      logo: 'logo', arrow: 'arrow', exchange: 'odswiez', calc: 'kasa', list: 'lista', help: 'pytajnik', warn: 'ostrzezenie', heart: 'serce',
      folder: 'e29', search: 'lupa', money: 'kasa', card: 'e32', ticket: 'ticket', lock: 'klodka', unlock: 'klodka_otwarta', user: 'osoba',
      users: 'members', info: 'info', number: 'zwoj', time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', ok: 'check', no: 'x', bell: 'dzwonek',
      chart: 'statystyki', legit: 'legit', party: 'konfetti', gift: 'prezent', pencil: 'olowek', settings: 'ustawienia', chat: 'czat', medal: 'medal',
      crown: 'korona', rocket: 'rakieta', plus: 'pos_plus', minus: 'zakaz', scroll: 'zwoj', transcript: 'zwoj', send: 'e27', claim: 'osoba',
      shield: 'tarcza', ban: 'zakaz', hammer: 'mlotek', invite: 'e27', link: 'e27', wave: 'dziekujemy', fire: 'konfetti', idea: 'pomysl',
      support: 'pos_support', blik: 'e30', przelew: 'e32', paypal: 'e31', psc: 'e21', ltc: 'e19', usdt: 'e24',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    tickety: 'assets/banner-tickety.png',
    ticket: 'assets/banner-ticket.png',
    prowizje: 'assets/banner-prowizje.png',
    kalkulator: 'assets/banner-kalkulator.png',
    legit: 'assets/banner-legit.png',
    konkurs: 'assets/banner-konkurs.png',
    witamy: 'assets/banner-witamy.png',
    zaproszenia: 'assets/banner-zaproszenia.png',
    oszusci: 'assets/banner-oszusci.png',
    embed: 'assets/banner-embed.png',
  },
  bannerTitles: {
    tickety: 'STWÓRZ TICKET', ticket: 'WYMIANA', prowizje: 'PROWIZJE', kalkulator: 'KALKULATOR', legit: 'LEGIT CHECK',
    konkurs: 'KONKURS', witamy: 'WITAMY', zaproszenia: 'ZAPROSZENIA', oszusci: 'OSZUŚCI', embed: 'JUNGLE',
  },
  bannerStyle: { tlo: ['#020f08', '#0b4d2a'], jasny: '#bbf7d0', tytul: ['#ffffff', '#86efac', '#16a34a'], ozdoby: 'liscie' },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['💱 ˈ {nazwa} × Wymiany', '✅ ˈ {lc} legit checków', '🎉 ˈ {konkursy} aktywnych konkursów', '👥 ˈ {osoby} osób w dżungli'],
  statusEvery: 30,

  // ───────────── WYMIANY I PROWIZJE ─────────────
  exchange: {
    min: 10, // minimalna wymiana (PLN)
    max: 0, // maksymalna wymiana na jeden ticket (0 = bez limitu)
    minFee: 1, // prowizja zawsze co najmniej tyle PLN (gdy procent > 0)
    // rabat od kwoty: od X PLN prowizja mniejsza o Y punktów procentowych
    discounts: [
      { from: 300, minus: 1 },
      { from: 1000, minus: 2 },
    ],
    // metody wymiany – emoji to klucz z emojis (albo własna emotka '<:x:id>'); short = krótka nazwa na liście prowizji
    methods: [
      { id: 'blik', name: 'BLIK', emoji: 'blik' },
      { id: 'przelew', name: 'Przelew', emoji: 'przelew' },
      { id: 'paypal', name: 'PayPal', emoji: 'paypal' },
      { id: 'psc', name: 'Paysafecard', short: 'PSC', emoji: 'psc' },
      { id: 'ltc', name: 'Litecoin', short: 'LTC', emoji: 'ltc' },
      { id: 'usdt', name: 'USDT', emoji: 'usdt' },
    ],
    // prowizja w % – z czego WYSYŁASZ (wiersz) → na co WYMIENIASZ (klucz). Brak pary = tej wymiany nie robimy.
    // Zmienisz też bez restartu: /prowizje ustaw (panel odświeży się sam).
    fees: {
      blik: { paypal: 5, psc: 8, ltc: 4, usdt: 4 },
      przelew: { paypal: 5, psc: 8, ltc: 4, usdt: 4 },
      paypal: { blik: 10, przelew: 10, psc: 15, ltc: 8, usdt: 8 },
      psc: { blik: 22, przelew: 22, paypal: 25, ltc: 20, usdt: 20 },
      ltc: { blik: 4, przelew: 4, paypal: 6, psc: 10, usdt: 2 },
      usdt: { blik: 4, przelew: 4, paypal: 6, psc: 10, ltc: 2 },
    },
  },

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'staff', name: 'Obsługa', color: 0x22c55e, hoist: true },
      { key: 'client', name: 'Klient', color: 0x86efac, hoist: false },
      { key: 'member', name: 'Członek', color: 0xbbf7d0, hoist: false },
    ],
    // typ: public = wszyscy widzą, nie piszą • write = wszyscy piszą • staff = tylko obsługa
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'welcome', emoji: '👋', name: 'powitania', type: 'public' },
        { key: 'invites', emoji: '📨', name: 'zaproszenia', type: 'public' },
        { key: 'giveaways', emoji: '🎉', name: 'konkursy', type: 'public' },
      ] },
      { key: 'wymiany', name: 'Wymiany', channels: [
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'fees', emoji: '📋', name: 'lista prowizji', type: 'public' },
        { key: 'calculator', emoji: '🧮', name: 'oblicz prowizję', type: 'public' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: 'legit' },
        { key: 'scammers', emoji: '🚫', name: 'oszuści', type: 'public', counter: 'scammers' },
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
    pingDelete: 3, // po ilu sekundach znika wiadomość z pingiem
    autoCloseAfterLc: 10, // po legit checku klienta ticket zamyka się sam po X s (0 = wyłączone)
    noReplyMinutes: 15, // po ilu minutach bez odpowiedzi obsługi: „Nikt z zespołu jeszcze Ci nie odpisał?”
    idleHours: 24, // klient milczy X godzin po odpowiedzi obsługi → przypomnienie
    idleCloseHours: 12, // … a po kolejnych X godzinach ticket zamyka się sam
    // pytania: type 'metoda' (wybór metody wymiany), 'kwota' (liczba w PLN), 'text' (pole tekstowe; style short/paragraph)
    // display: inline = w linii • block = osobny blok kodu
    categories: [
      {
        id: 'wymiana', label: 'Wymiana', emoji: 'exchange', channelEmoji: '💱', slug: 'wymiana', kategoria: 'Tickety Wymiana', exchange: true, roles: ['staff'], banner: 'ticket',
        intro: '**Dzięki** za __zgłoszenie__! **Prowizję** już policzyliśmy - masz ją __niżej__. **Obsługa** zaraz się odezwie ⏳',
        questions: [
          { id: 'z', type: 'metoda', label: 'Co wysyłasz?' },
          { id: 'na', type: 'metoda', label: 'Co chcesz dostać?' },
          { id: 'kwota', type: 'kwota', label: 'Ile wysyłasz? (PLN)', placeholder: 'np. 100' },
          { id: 'dane', type: 'text', label: 'Gdzie wysłać? (opcjonalnie)', placeholder: 'np. mail PayPal / numer do BLIK / adres portfela', required: false },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', emoji: 'help', channelEmoji: '❓', slug: 'pomoc', kategoria: 'Tickety Pomoc', roles: ['staff'], banner: 'ticket',
        intro: '**Siema!** Napisz, __w czym pomóc__ - **odpiszemy** najszybciej, jak się da ⏳',
        questions: [{ id: 'problem', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem', style: 'paragraph', required: true, display: 'block' }],
      },
      {
        id: 'oszust', label: 'Zgłoś Oszusta', emoji: 'ban', channelEmoji: '🚫', slug: 'oszust', kategoria: 'Tickety Zgłoszenia', scam: true, roles: ['staff'], banner: 'oszusci',
        intro: '**Przykro nam**, że trafiłeś na __oszusta__ 😕 **Wrzuć tu screeny** - rozmowę, przelew, cokolwiek masz. **Sprawdzimy** to i dodamy go na __listę__!',
        questions: [
          { id: 'kto', type: 'text', label: 'Kto Cię oszukał? (ID albo nick)', placeholder: 'np. 123456789012345678 albo nick', required: true },
          { id: 'co', type: 'text', label: 'Co się stało?', placeholder: 'Opisz krótko, jak Cię oszukał', style: 'paragraph', required: true, display: 'block' },
          { id: 'kwota', type: 'text', label: 'Na ile Cię oszukał? (opcjonalnie)', placeholder: 'np. 50 PLN', required: false },
          { id: 'dane', type: 'text', label: 'Jego mail / numer / adres (opcjonalnie)', placeholder: 'np. mail PayPal, numer BLIK, adres LTC', required: false },
        ],
      },
      {
        id: 'wspolpraca', label: 'Współpraca', emoji: 'heart', channelEmoji: '🤝', slug: 'wspolpraca', kategoria: 'Tickety Pomoc', roles: ['staff'], banner: 'ticket',
        intro: '**Fajnie**, że chcesz __współpracować__! Napisz **szczegóły**, a zarząd się odezwie 🤝',
        questions: [{ id: 'oferta', type: 'text', label: 'Co proponujesz?', placeholder: 'np. partnerstwo, reklama, większe wymiany', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @realizator Wymiana [Kwota] [Z czego ➜ Na co]',
    example: '+rep @JungleExchange Wymiana [100 PLN] [BLIK ➜ PayPal]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── KONKURSY ─────────────
  giveaways: {
    maxDays: 30, // najdłuższy konkurs
    pingRole: '', // kogo pingować przy starcie: '' = nikogo • 'member' = rola Członek • 'everyone' = @everyone
    dmWinners: true, // zwycięzcy dostają PV
  },

  // ───────────── POWITANIA ─────────────
  welcome: {
    enabled: true,
    autoRoles: ['member'], // klucze ról z setup (albo ID) dawane od razu po wejściu
    dm: false, // dodatkowo PV z powitaniem
    leaveLog: true, // wyjście z serwera → log
  },

  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    enabled: true,
    fakeDays: 7, // konto młodsze niż X dni = „fałszywe” zaproszenie (nie liczy się)
    announce: true, // wiadomość na kanale zaproszeń przy każdym wejściu
    // feeMinus = o ile punktów procentowych mniejsza prowizja na każdą wymianę (bot liczy to sam w kalkulatorze i tickecie)
    rewards: [
      { count: 5, role: 'Zapraszacz', color: 0x86efac, text: 'rola **Zapraszacz**' },
      { count: 15, role: 'Łowca Dżungli', color: 0x4ade80, feeMinus: 1, text: 'rola **Łowca Dżungli** + `−1%` prowizji na zawsze' },
      { count: 30, role: 'Król Dżungli', color: 0x16a34a, feeMinus: 2, text: 'rola **Król Dżungli** + `−2%` prowizji na zawsze' },
    ],
  },

  // ───────────── OSZUŚCI ─────────────
  scammers: {
    action: 'ban', // co bot robi z oszustem na serwerze (przy dodaniu na listę i przy wejściu): 'ban' • 'kick' • 'nic'
    postCards: true, // każdy dodany oszust dostaje kartę na kanale #oszuści
    stickyDelay: 3, // po ilu sekundach panel wraca na dół kanału
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Tickety',
      footer: 'Panel Ticketów',
      p1: '**Chcesz wymienić** __kasę__? Potrzebujesz **pomocy** od __administracji__? A może trafiłeś na **oszusta**?',
      cta: '**Skorzystaj** z menu __**poniżej**__ i wybierz odpowiednią kategorię, a my **zajmiemy się resztą**!',
      placeholder: '🔍 ˈ Kliknij, aby wybrać, w czym możemy pomóc',
      opened: '**Gotowe!** Twój ticket ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej** 😄 Kolejny ticket otworzysz {czas}.',
      claimed: '{staff} **przejął** Twój ticket - od teraz __on się Tobą zajmie__ 😎',
      unclaimed: '{staff} **oddał** ticket - zaraz zajmie się nim __ktoś inny__.',
      summon: '**Halo, jesteś tam?** 👀 {user}, czekamy na Twoją __odpowiedź__ w tickecie!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}** 👀',
      noReply: '**Nikt z zespołu** jeszcze Ci nie odpisał? Nadal **czekasz** na odpowiedź?',
      noReplyCta: 'Kliknij przycisk **poniżej**, aby **powiadomić** zespół __Obsługa__.',
      notified: '{user} **woła** zespół {role} - __zaraz__ ktoś się odezwie! 🔔',
      idle: '**Halo, jesteś tam?** 👀 {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__ - do zobaczenia! 👋',
      done: '**Wymiana zrealizowana!** Dzięki za __zaufanie__ 💚 Wystaw **legit checka** ➜ {legit} - ticket zamknie się __sam__.',
      doneDm: '**Wymiana zrealizowana!** 💚 Dzięki, że __wymieniasz__ u nas. **Skopiuj** gotowy legit check i wyślij go na {legit} - ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? Wbijaj śmiało - **zawsze pomożemy** 😉',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** - to bardzo nam pomaga!',
      rated: '**Dzięki wielkie** za __ocenę__! 💚 To dla nas **serio dużo** znaczy.',
      lcClose: '**Legit check** wystawiony ✅ Ticket **zamknie się sam** {czas}.',
      scammerWarn: '**UWAGA!** Ta osoba jest na __liście oszustów__ - **nie wysyłajcie** jej nic, zanim zarząd tego nie sprawdzi!',
    },
    fees: {
      title: 'Lista Prowizji',
      footer: 'Lista Prowizji',
      p1: '**Ile kosztuje** wymiana u nas? Tu masz __wszystkie prowizje__ - **bez ukrytych opłat**!',
      legend: 'Po lewej to, co **wysyłasz** ➜ obok to, na co __wymieniasz__.',
      cta: '**Kliknij** przycisk __**poniżej**__ - policzymy, ile **dokładnie** dostaniesz!',
    },
    calc: {
      title: 'Oblicz Prowizję',
      footer: 'Kalkulator',
      p1: '**Chcesz wiedzieć**, ile __dostaniesz__ na rękę? Albo **ile wysłać**, żeby dostać __konkretną kwotę__?',
      cta: '**Kliknij** przycisk __**poniżej**__, wybierz metody i kwotę - **szybka piłka** 💸',
      resultTitle: 'Twoja Wymiana',
      result: '**Trzymaj**, policzone co do __grosza__! Pasuje? **Wymień** od razu jednym __kliknięciem__.',
      unavailable: 'Ojj, **tej wymiany** akurat __nie robimy__ 😕 Zerknij na {lista} albo pisz na __ticket__.',
      same: 'Hmm 🤔 **Wysyłasz** i __dostajesz__ to samo - wybierz **dwie różne** metody.',
      badAmount: 'Ups, coś tu nie gra 😅 - wpisz __kwotę liczbą__, np. `100`.',
      tooLow: 'Minimalna **wymiana** to {min} - dorzuć __trochę__ i lecimy!',
      tooHigh: 'Na raz **wymieniamy** max {max} - większą kwotę __ogarniemy__ na tickecie Współpraca.',
    },
    giveaways: {
      title: 'Konkurs',
      endedTitle: 'Konkurs Zakończony',
      footer: 'Konkursy',
      p1: '**Wbijaj** do konkursu jednym __kliknięciem__ - im więcej osób, tym **większa zabawa**! 🎉',
      cta: '**Kliknij** przycisk __**poniżej**__, aby **dołączyć** - kliknij jeszcze raz, żeby się __wypisać__.',
      joined: '**Jesteś w grze!** 🎉 Trzymamy kciuki 🤞',
      left: '**Wypisałeś się** z konkursu. Zmienisz zdanie? Kliknij __jeszcze raz__!',
      notMet: 'Sorki, **nie spełniasz** jeszcze __wymagań__ 😕 Potrzebujesz: {wymagania}',
      winners: '**Mamy zwycięzców!** 🎉 Gratulacje dla {zwyciezcy} - __odbierzcie nagrodę__ na tickecie ➜ {tickety}!',
      noOne: 'Nikt się nie zapisał 😢 Następnym razem **wbijajcie**!',
      winnerDm: '**Wygrałeś** w konkursie na **{serwer}**! 🎉 Nagroda: {nagroda} - __odbierz ją__ na tickecie ➜ {tickety}',
      reroll: '**Nowe losowanie!** 🎲 Gratulacje dla {zwyciezcy} - __odbierz nagrodę__ na tickecie ➜ {tickety}!',
    },
    welcome: {
      title: 'Witamy',
      footer: 'Powitania',
      p1: '**Siema** {user}! Witaj w **{serwer}™** - tu __wymienisz__ kasę **szybko** i **bezpiecznie** 🌿',
      cta: '**Sprawdź** __prowizje__ ➜ {prowizje} i **wbijaj na ticket** ➜ {tickety}!',
      leave: '{user} **opuścił** serwer - było nas `{liczba}` osób.',
    },
    invites: {
      title: 'Zaproszenia',
      footer: 'Zaproszenia',
      p1: '**Zapraszaj** znajomych i __zgarniaj nagrody__! Za więcej zaproszeń masz **niższą prowizję** - __na zawsze__ 💸',
      p2: '**Fałszywe konta** (młodsze niż `{dni} dni`) i __wyjścia__ się **nie liczą** - bez kombinowania 😉',
      cta: '**Wybierz** opcję __**poniżej**__ - sprawdzisz **swoje zaproszenia** albo __topkę__!',
      placeholder: '🔍 ˈ Kliknij, aby wybrać, co chcesz zobaczyć!',
      announce: '{member} wbił do dżungli z zaproszenia {inviter} - ma teraz {liczba}!',
      announceUnknown: '{member} wbił do dżungli - nie wiemy, kto go __zaprosił__ 🤔',
      levelUp: '**Level up!** 🚀 {user} ma {liczba} i zgarnia: {nagroda}!',
    },
    scammers: {
      title: 'Oszuści',
      footer: 'Lista Oszustów',
      p1: '**Ktoś Cię** oszukał? A może chcesz **sprawdzić**, z kim __handlujesz__? Zanim **wyślesz** kasę - __sprawdź__ osobę!',
      cta: '**Wybierz** opcję __**poniżej**__ - **sprawdzisz** osobę albo __zgłosisz__ oszusta.',
      placeholder: '🔍 ˈ Kliknij, aby wybrać, co chcesz zrobić!',
      cardTitle: 'Oszust',
      found: '**Uważaj!** Ta osoba jest na __liście oszustów__ - **nie wysyłaj** jej nic! 🚫',
      clean: '**Czysto!** Nie ma __nikogo takiego__ na naszej liście ✅ Ale i tak **uważaj** - najbezpieczniej wymieniać __u nas__.',
      added: '**Dodano** do __listy oszustów__ - {akcja}',
      joinAlert: '**Oszust** z listy wbił na serwer - {akcja}',
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      p1: '**Wymieniłeś** u nas __kasę__? **Wystaw** __legit checka__ - pokaż **innym**, że __jesteśmy LEGIT__!',
      cta: '**Skopiuj** wzór __**poniżej**__, uzupełnij i wyślij - **zajmie Ci to 10 sekund**!',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      record: '**NOWY REKORD!** 🔥 Dzisiaj zrobiliśmy `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    errors: {
      noPerm: 'Hola hola 😅 - to **tylko dla __obsługi__**.',
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      noSetup: 'Najpierw **odpal** __/setup__ - brakuje kanałów albo ról.',
    },
  },
};
