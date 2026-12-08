// 💙 StichShop ˈ CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// Sklep otwarty/zamknięty, powiadomienia i weryfikację zmienisz też bez restartu: #panel-admina.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'StichShop',
  brandEmoji: '💙', // emotka w nagłówku (tylko zwykłe emoji – w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x3b82f6, // kolor paska przy wiadomościach (niebieski z logo)
  year: 2026, // rok w stopce (null = bieżący)
  header: {
    tryb: 'linia', // 'linia' = mała ramka jak w FoxShop (```  💙 ˈ ꜱᴛɪᴄʜꜱʜᴏᴘ™ × ᴛɪᴄᴋᴇᴛʏ```) • 'duzy' = duży napis (# ```…```) • 'blok'
    width: 46, // szerokość ramki w znakach – napis jest wyśrodkowany w tej szerokości
    pad: null, // stała liczba spacji przed napisem (null = środek)
  },
  brandText: 'StichShop', // marka w tekście, stopce i kategoriach
  brandHeader: '', // marka w nagłówku – pusta = ꜱᴛɪᴄʜꜱʜᴏᴘ (małe kapitaliki)
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów
  brandStyle: 'smallcaps', // 'smallcaps' = ꜱᴛɪᴄʜꜱʜᴏᴘ™ • 'upper' = STICHSHOP™ • 'plain'
  titleStyle: 'smallcaps', // tytuł w nagłówku: 'smallcaps' (ᴛɪᴄᴋᴇᴛʏ) albo 'upper' (TICKETY)
  sep: 'ˈ', // separator emotka ˈ tekst (U+02C8) – po KAŻDEJ emotce
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  footerSmall: true, // stopka małym, szarym tekstem (-#)
  sekcja: '###', // wielkość nagłówków sekcji w tickecie („Informacje O Użytkowniku:”)
  menuOpisy: false, // opisy pod opcjami menu (bez opisów = czyściej)
  channelPrefix: 'ǀ│', // początek nazw kanałów (wygląda jak „||”)
  channelSpace: '⠀', // „spacja” w nazwach kanałów (zwykłą Discord zamienia na „-”); pusta = bez spacji
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról / kategorii – puste = bierze z data/setup.json (po /setup)
  ids: {
    channels: { verify: '', pings: '', tickets: '', legit: '', admin: '', orders: '', logs: '', transcripts: '' },
    categories: {},
    roles: { admin: '', seller: '', client: '', member: '' },
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:blik:123…>' albo animowaną '<a:strzalka:123…>'.
  // Te, które zostawisz jako zwykłe emoji, bot przy starcie podmieni na NIEBIESKIE emotki w ramkach (folder emotki/ → emotki aplikacji).
  emojis: {
    logo: '💙',
    arrow: '»',
    cart: '🛒',
    money: '💵',
    package: '📦',
    tag: '🏷️',
    help: '❔',
    warn: '⚠️',
    heart: '💙',
    search: '🔍',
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
    verify: '🛡️',
    party: '🎉',
    gift: '🎁',
    pencil: '✏️',
    settings: '⚙️',
    medal: '🏅',
    crown: '👑',
    rocket: '🚀',
    fire: '🔥',
    plus: '➕',
    minus: '➖',
    scroll: '📜',
    transcript: '📄',
    claim: '🙋',
    refund: '🔁',
    handshake: '🤝',
    link: '🔗',
    wave: '👋',
    idea: '💡',
    paid: '💸',
    megaphone: '📢',
    blik: '📱',
    przelew: '🏦',
    paypal: '🅿️',
    psc: '💳',
    crypto: '🪙',
  },
  medals: ['🥇', '🥈', '🥉'],

  // niebieskie emotki w ramkach (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'ss_',
    files: {
      logo: 'logo', arrow: 'arrow', cart: 'koszyk', money: 'kasa', package: 'paczka', tag: 'lista', help: 'pytajnik', warn: 'ostrzezenie',
      heart: 'serce', search: 'lupa', ticket: 'ticket', lock: 'klodka', unlock: 'klodka_otwarta', user: 'osoba', users: 'members', info: 'info',
      number: 'zwoj', time: 'zegar', calendar: 'kalendarz', star: 'gwiazda', ok: 'check', no: 'x', bell: 'dzwonek', chart: 'statystyki',
      legit: 'legit', verify: 'tarcza', party: 'konfetti', gift: 'prezent', pencil: 'olowek', settings: 'ustawienia', medal: 'medal',
      crown: 'korona', rocket: 'rakieta', fire: 'rakieta', plus: 'pos_plus', minus: 'zakaz', scroll: 'zwoj', transcript: 'lista', claim: 'klodka',
      refund: 'odswiez', handshake: 'like', link: 'e27', wave: 'dziekujemy', idea: 'pomysl', paid: 'kasa', megaphone: 'czat',
      blik: 'e30', przelew: 'e32', paypal: 'e31', psc: 'e21', crypto: 'e24',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    tickety: 'assets/banner-tickety.png',
    zakup: 'assets/banner-zakup.png',
    pomoc: 'assets/banner-pomoc.png',
    reklamacja: 'assets/banner-reklamacja.png',
    nagroda: 'assets/banner-nagroda.png',
    wspolpraca: 'assets/banner-wspolpraca.png',
    legit: 'assets/banner-legit.png',
    weryfikacja: 'assets/banner-weryfikacja.png',
    powiadomienia: 'assets/banner-powiadomienia.png',
    zamowienia: 'assets/banner-zamowienia.png',
    admin: 'assets/banner-admin.png',
    embed: 'assets/banner-embed.png',
  },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['🛒 ˈ {zamowienia} zrealizowanych zamówień', '✅ ˈ {lc} legit checków', '👥 ˈ {osoby} osób na serwerze', '🎫 ˈ Otwórz ticket i kupuj!'],
  statusEvery: 30,

  // ───────────── SKLEP ─────────────
  shop: {
    open: true, // sklep otwarty (zamknięty = ticket Zakup się nie otworzy, reszta ticketów działa)
    // metody płatności w formularzu zakupu – emoji to klucz z emojis, fee = prowizja w % (pokazuje się w tickecie)
    methods: [
      { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
      { id: 'przelew', name: 'Przelew', emoji: 'przelew', fee: 0 },
      { id: 'paypal', name: 'PayPal', emoji: 'paypal', fee: 5 },
      { id: 'psc', name: 'Paysafecard', emoji: 'psc', fee: 15 },
      { id: 'krypto', name: 'Krypto', emoji: 'crypto', fee: 0 },
    ],
  },

  // ───────────── POWIADOMIENIA ─────────────
  // (zmienisz też w #panel-admina → Powiadomienia)
  notify: {
    card: true, // karta zamówienia na kanale #zamówienia (z pingiem roli Sprzedawca i przyciskiem Przejmij)
    ping: true, // ping roli Sprzedawca w nowym tickecie (wiadomość znika po chwili)
    dm: true, // PV do każdego sprzedawcy o nowym zamówieniu (z linkiem do ticketu)
    client: true, // PV do klienta przy każdej zmianie statusu (przejęty, wyceniony, opłacony, zrealizowany)
  },
  // role do samodzielnego wybrania na kanale #powiadomienia („Wybierz Ping”) – bot tworzy je przy /setup
  // /embed pozwala od razu pingnąć wybraną rolę (np. restock → @Restocki)
  pings: [
    { key: 'ping_restock', name: 'Restocki', emoji: 'package', opis: 'Bądź na bieżąco z __dostawami__ - kto pierwszy, ten lepszy.' },
    { key: 'ping_promo', name: 'Promocje', emoji: 'tag', opis: 'Zgarniaj __zniżki__ i kody, zanim znikną.' },
    { key: 'ping_konkurs', name: 'Konkursy', emoji: 'gift', opis: 'Dostawaj info o __konkursach__ - darmo to uczciwa cena.' },
    { key: 'ping_ogloszenia', name: 'Ogłoszenia', emoji: 'megaphone', opis: 'Nie przegap __żadnego__ ogłoszenia, np. nowości w sklepie.' },
  ],

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    enabled: true, // bez weryfikacji widać tylko #weryfikacja (wyłączone = rola Zweryfikowany od razu po wejściu)
    captcha: true, // szybkie działanie (np. 4 + 7) w okienku – odsiewa boty
    minAccountDays: 0, // konto młodsze niż X dni = odmowa (0 = bez limitu)
  },

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'admin', name: 'Administracja', color: 0x1d4ed8, hoist: true },
      { key: 'seller', name: 'Sprzedawca', color: 0x3b82f6, hoist: true, mentionable: true }, // mentionable = bot może pingować sprzedawców
      { key: 'client', name: 'Klient', color: 0x93c5fd, hoist: true },
      { key: 'member', name: 'Zweryfikowany', color: 0xdbeafe, hoist: false },
    ],
    // typ: verify = widzą tylko niezweryfikowani • public = wszyscy czytają • write = wszyscy piszą
    //      staff = administracja + sprzedawcy • admin = tylko administracja
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'verify', emoji: '🛡️', name: 'weryfikacja', type: 'verify' },
        { key: 'pings', emoji: '🔔', name: 'powiadomienia', type: 'public' },
      ] },
      { key: 'sklep', name: 'Sklep', channels: [
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: 'legit' },
      ] },
      { key: 'zarzad', name: 'Administracja', private: true, channels: [
        { key: 'admin', emoji: '⚙️', name: 'panel admina', type: 'admin' },
        { key: 'orders', emoji: '🔔', name: 'zamówienia', type: 'staff' },
        { key: 'logs', emoji: '📁', name: 'logi', type: 'admin' },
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
    noReplyMinutes: 10, // po ilu minutach bez odpowiedzi sprzedawcy: „Nikt jeszcze Ci nie odpisał?”
    idleHours: 24, // klient milczy X godzin po odpowiedzi sprzedawcy → przypomnienie
    idleCloseHours: 12, // … a po kolejnych X godzinach ticket zamyka się sam
    // nazwa kanału zmienia się sama ze statusem: „🛒 ˈ zakup-nick” → „🔒 ˈ …” → „💸 ˈ …” → „✅ ˈ …”
    // (Discord: 2 zmiany nazwy na 10 min – kolejne bot zrobi sam, jak minie limit)
    status: {
      nowy: { emoji: null, label: 'Czeka na sprzedawcę' }, // null = emotka kategorii
      przejety: { emoji: '🔒', label: 'W realizacji' },
      oplacony: { emoji: '💸', label: 'Opłacone' },
      zrealizowany: { emoji: '✅', label: 'Zrealizowane' },
    },
    // kategorie: prefix = początek ID ticketa (ZAM-0001), purchase = ticket zakupu (cena, karta na #zamówienia, LC)
    // pytania: type 'metoda' (wybór płatności), 'text' (pole; style short/paragraph, required, display 'block' = osobny blok)
    //          id 'produkt' / 'ilosc' / 'kod' w ticketach zakupu trafiają do zamówienia (karta, LC, statystyki)
    categories: [
      {
        id: 'zakup', label: 'Zakup Produktu', emoji: 'cart', channelEmoji: '🛒', slug: 'zakup', prefix: 'ZAM', kategoria: 'Tickety Zakup', purchase: true, roles: ['seller'], banner: 'zakup',
        sekcja: 'Informacje O Zamówieniu:',
        intro: 'Sprzedawca **zaraz** się odezwie - zwykle odpisujemy w __kilka minut__ ⏳',
        questions: [
          { id: 'produkt', type: 'text', label: 'Jaki produkt chcesz kupić?', placeholder: 'np. Nitro Boost 1 miesiąc', required: true },
          { id: 'ilosc', type: 'text', label: 'Ilość', placeholder: 'np. 1', required: true, max: 5 },
          { id: 'metoda', type: 'metoda', label: 'Metoda Płatności' },
          { id: 'kod', type: 'text', label: 'Kod Zniżki (opcjonalnie)', placeholder: 'np. STICH10', required: false, max: 30 },
          { id: 'uwagi', type: 'text', label: 'Coś jeszcze? (opcjonalnie)', placeholder: 'np. wysyłka na PV', required: false, style: 'paragraph', display: 'block' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', emoji: 'help', channelEmoji: '❓', slug: 'pomoc', prefix: 'POM', kategoria: 'Tickety Pomoc', roles: ['seller'], banner: 'pomoc',
        sekcja: 'Informacje O Tickecie:',
        intro: 'Napisz, **w czym pomóc** - odpiszemy __najszybciej__, jak się da ⏳',
        questions: [{ id: 'problem', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem', style: 'paragraph', required: true, display: 'block' }],
      },
      {
        id: 'reklamacja', label: 'Reklamacja', emoji: 'refund', channelEmoji: '🔁', slug: 'reklamacja', prefix: 'RKL', kategoria: 'Tickety Reklamacje', roles: ['seller'], banner: 'reklamacja',
        sekcja: 'Informacje O Reklamacji:',
        intro: '**Spokojnie**, ogarniemy to - wrzuć __screeny__, jeśli masz ⏳',
        questions: [
          { id: 'zamowienie', type: 'text', label: 'ID zamówienia albo produkt', placeholder: 'np. ZAM-0012 albo Netflix Premium', required: true },
          { id: 'kiedy', type: 'text', label: 'Kiedy kupiłeś?', placeholder: 'np. wczoraj, 05.12', required: false },
          { id: 'problem', type: 'text', label: 'Co się stało?', placeholder: 'Opisz problem z produktem', style: 'paragraph', required: true, display: 'block' },
        ],
      },
      {
        id: 'nagroda', label: 'Odbiór Nagrody', emoji: 'gift', channelEmoji: '🎁', slug: 'nagroda', prefix: 'NAG', kategoria: 'Tickety Nagrody', roles: ['seller'], banner: 'nagroda',
        sekcja: 'Informacje O Nagrodzie:',
        intro: '**Gratulacje!** 🎉 Zaraz __wydamy__ Ci nagrodę.',
        questions: [
          { id: 'zaco', type: 'text', label: 'Za co jest nagroda?', placeholder: 'np. konkurs z 05.12, zaproszenia', required: true },
          { id: 'szczegoly', type: 'text', label: 'Szczegóły (opcjonalnie)', placeholder: 'np. link do wiadomości z wynikami', style: 'paragraph', required: false, display: 'block' },
        ],
      },
      {
        id: 'wspolpraca', label: 'Współpraca', emoji: 'handshake', channelEmoji: '🤝', slug: 'wspolpraca', prefix: 'WSP', kategoria: 'Tickety Współpraca', roles: ['admin'], banner: 'wspolpraca',
        sekcja: 'Informacje O Współpracy:',
        intro: '**Dzięki** za chęć współpracy! __Administracja__ zaraz rzuci okiem 👀',
        questions: [
          { id: 'serwer', type: 'text', label: 'Twój serwer / kanał (link)', placeholder: 'np. discord.gg/twojserwer', required: true },
          { id: 'propozycja', type: 'text', label: 'Co proponujesz?', placeholder: 'np. partnerstwo, reklama, wspólny konkurs', style: 'paragraph', required: true, display: 'block' },
        ],
      },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @sprzedawca Kupiłem [produkt] za [kwota]',
    example: '+rep @Sprzedawca Kupiłem [Nitro Boost 1M] za [25.00 PLN]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Tickety',
      footer: 'Tickety',
      p1: '**Chcesz zakupić produkt** bądź **potrzebujesz pomocy** od __administracji__? A może coś __nie działa__ i chcesz to **wymienić**?',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **zajmiemy się resztą**!',
      placeholder: '💡 ˈ Wybierz Interesującą Cię Kategorię!',
      opened: '**Gotowe!** Twój ticket czeka ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej** 😄 Kolejny ticket otworzysz {czas}.',
      shopClosed: 'Sklep jest teraz **zamknięty** 😕 Wracamy __niedługo__!',
      badQty: 'Ups, coś tu nie gra 😅 - ilość wpisz __liczbą__, np. `1`.',
      claimed: '{staff} **przejął** Twój ticket - __zaraz__ się odezwie 😎',
      unclaimed: '{staff} **oddał** ticket - zaraz zajmie się nim __ktoś inny__.',
      priced: '**Wycena gotowa!** Do zapłaty: {kwota} - metoda {metoda}.',
      paid: '**Płatność potwierdzona** ✅ {staff} __zaraz__ wyda Ci {produkt}.',
      summon: '**Halo, jesteś tam?** 👀 {user}, czekamy na Twoją __odpowiedź__!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}** 👀',
      noReply: '**Nikt** z zespołu jeszcze Ci nie odpisał?',
      noReplyCta: '**Kliknij** __**poniżej**__, aby **powiadomić** sprzedawców.',
      notified: '{user} **woła** {role} - __zaraz__ ktoś się odezwie! 🔔',
      idle: '**Halo, jesteś tam?** 👀 {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__! 👋',
      done: '**Zamówienie zrealizowane!** 💙 Wystaw **legit checka** ➜ {legit} - ticket zamknie się __sam__.',
      doneDm: '**Zamówienie zrealizowane!** 💙 **Skopiuj** legit checka i wyślij go na {legit} - ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? **Wbijaj śmiało** 😉',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** bardzo nam pomaga!',
      rated: '**Dzięki** za __ocenę__! 💙',
      lcClose: '**Legit check** wystawiony ✅ Ticket **zamknie się sam** {czas}.',
      orderDm: '**Nowe zamówienie** czeka na sprzedawcę 🔔',
      taken: '**Przejęte!** Ticket ➜ {kanal}',
      takenAlready: 'To zamówienie **już przejął** {staff}.',
      // PV do klienta przy zmianie statusu (notify.client)
      statusDm: {
        przejety: '{staff} **przejął** Twoje zamówienie {id} - __zaraz__ się odezwie 😎',
        wycena: '**Wycena gotowa!** Do zapłaty za {id}: {kwota} 💸',
        oplacony: '**Płatność potwierdzona** ✅ Twoje zamówienie {id} jest __w realizacji__.',
      },
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      p1: '**Kupiłeś** coś u nas? **Wystaw** __legit checka__ - to buduje **zaufanie** do sklepu!',
      cta: '**Skopiuj** wzór __**poniżej**__, uzupełnij i wyślij na kanale.',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      record: '**NOWY REKORD!** 🔥 Dzisiaj mamy `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    verify: {
      title: 'Weryfikacja',
      footer: 'Weryfikacja',
      p1: '**Hej!** Naciśnij przycisk __poniżej__, żeby się **zweryfikować**! Dzięki temu uzyskasz **pełny dostęp** do __wszystkich__ kanałów.',
      cta: '**psst!** Nie __sprzedamy__ Cię jako membera i **nie dodamy** Cię nigdzie!',
      button: 'Kliknij, aby się zweryfikować!',
      question: 'Ile to {a} + {b}?',
      done: '**Gotowe!** Witaj na **{serwer}** 💙 Wbijaj na {tickety}.',
      wrong: 'Ups, **zły wynik** 😅 Kliknij __jeszcze raz__ i spróbuj ponownie.',
      already: '**Już jesteś** zweryfikowany 😉',
      tooYoung: 'Sorki, Twoje konto jest **za młode** 😕 Musi mieć co najmniej `{dni} dni`.',
    },
    pings: {
      title: 'Wybierz Ping',
      footer: 'Wybierz Ping',
      p1: '**Jeśli zależy Ci** na tym, by być __zawsze na bieżąco__ i **otrzymywać więcej** wiadomości z __naszego serwera__, odbierz swoje rangi **poniżej**!',
      cta: '**Wybierz** role __**poniżej**__ - kliknij jeszcze raz, żeby je **zdjąć**.',
      placeholder: '💡 ˈ Wybierz Role Jakimi Jesteś Zainteresowany!',
      added: '**Dodano:**',
      removed: '**Zdjęto:**',
    },
    admin: {
      title: 'Panel Admina',
      footer: 'Panel Admina',
      cta: '**Wybierz**, co chcesz __zmienić__ • aktualizacja {czas}',
      placeholder: '⚙️ ˈ Wybierz, Co Chcesz Zrobić!',
    },
    errors: {
      noPerm: 'Hola hola 😅 - to **tylko dla __administracji__**.',
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      noSetup: 'Najpierw **odpal** __/setup__ - brakuje kanałów albo ról.',
    },
  },
};
