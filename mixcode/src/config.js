// 💠 MixCode︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal}, {kwota} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA I WYGLĄD ─────────────
  name: 'MixCode',
  brandEmoji: '💠', // emotka w nagłówku (tylko zwykłe emoji – w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0x8b5cf6, // kolor paska przy wiadomościach (fiolet z logo)
  year: 2026, // rok w stopce (null = bieżący)
  // nagłówek: 1. linia „💠︲MixCode™”, pod spodem „× TYTUŁ” grubą czcionką (spacje spychają tytuł do 2. linii)
  header: {
    pad: 6, // ile spacji przed emotką w 1. linii
    fill: 40, // spacje po marce – spychają „× TYTUŁ” do 2. linii (na telefonie i komputerze)
    titleFont: 'bold', // 'bold' = 𝗚𝗥𝗨𝗕𝗔 𝗖𝗭𝗖𝗜𝗢𝗡𝗞𝗔 • 'upper' = zwykłe WIELKIE litery
  },
  sep: '︲', // separator po KAŻDEJ emotce: w tekście, przyciskach, menu, placeholderach i nazwach kanałów
  sepSpace: '', // spacja wokół separatora ('' = „🛒︲Tekst”, ' ' = „🛒 ︲ Tekst”)
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  bannerFirst: true, // baner NAD menu i przyciskami (tekst → baner → interakcja → stopka)
  sekcja: '##', // wielkość nagłówków sekcji w tickecie („Informacje O Kliencie:”)
  menuOpisy: true, // opisy pod opcjami menu (używane tylko tam, gdzie są wpisane – menu ticketu)
  placeholder: '❌︲Nie wybrano żadnej opcji', // domyślny napis w menu
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról / kategorii – puste = bierze z data/setup.json (po /setup)
  ids: {
    channels: { rules: '', pricing: '', tickets: '', legit: '', logs: '', transcripts: '' },
    categories: {},
    roles: { staff: '', client: '' },
  },

  // ───────────── EMOTKI ─────────────
  // Nazwa → emotka. Możesz wpisać własną z serwera: '<:bot:123…>' albo animowaną '<a:strzalka:123…>'.
  // Te, które zostawisz jako zwykłe emoji, bot przy starcie podmieni na Twoje emotki w kolorach MixCode (folder emotki/).
  emojis: {
    logo: '💠',
    arrow: '»',
    rules: '📜',
    price: '💸',
    cart: '🛒',
    exchange: '💱',
    users: '👥',
    puzzle: '🧩',
    bot: '🤖',
    ticket: '🎫',
    support: '🎧',
    help: '❔',
    chat: '💬',
    info: 'ℹ️',
    user: '👤',
    lock: '🔒',
    unlock: '🔓',
    settings: '⚙️',
    ok: '✅',
    no: '❌',
    bell: '🔔',
    pencil: '✏️',
    legit: '✅',
    star: '⭐',
    calendar: '📅',
    time: '⏰',
    chart: '📊',
    money: '💵',
    card: '💳',
    plus: '➕',
    minus: '➖',
    transcript: '📄',
    list: '📋',
    wave: '👋',
    warn: '⚠️',
    party: '🎉',
    rocket: '🚀',
    gift: '🎁',
    crown: '👑',
    medal: '🏅',
    shield: '🛡️',
    folder: '📁',
    idea: '💡',
    search: '🔍',
    heart: '💜',
    package: '📦',
    blik: '📱',
    przelew: '🏦',
    paypal: '🅿️',
    psc: '💳',
  },

  // Twoje emotki w kolorach MixCode (folder emotki/) wgrywane przy starcie jako emotki aplikacji – nazwa w configu → plik
  appEmojis: {
    enabled: true,
    prefix: 'mx_',
    files: {
      logo: 'logo', arrow: 'arrow', rules: 'zwoj', price: 'kasa', cart: 'koszyk', exchange: 'odswiez', users: 'members', puzzle: 'puzzle',
      bot: 'pos_bot', ticket: 'ticket', support: 'pos_support', help: 'pytajnik', chat: 'czat', info: 'info', user: 'osoba', lock: 'klodka',
      unlock: 'klodka_otwarta', settings: 'ustawienia', ok: 'check', no: 'x', bell: 'dzwonek', pencil: 'olowek', legit: 'legit', star: 'gwiazda',
      calendar: 'kalendarz', time: 'zegar', chart: 'statystyki', money: 'kasa', card: 'e32', plus: 'pos_plus', minus: 'zakaz', transcript: 'zwoj',
      list: 'lista', wave: 'dziekujemy', warn: 'ostrzezenie', party: 'konfetti', rocket: 'rakieta', gift: 'prezent', crown: 'korona', medal: 'medal',
      shield: 'tarcza', folder: 'e29', idea: 'pomysl', search: 'lupa', heart: 'serce', package: 'paczka', blik: 'e30', przelew: 'e32', paypal: 'e31', psc: 'e21',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera
  banners: {
    regulamin: 'assets/banner-regulamin.png',
    cennik: 'assets/banner-cennik.png',
    tickety: 'assets/banner-tickety.png',
    ticket: 'assets/banner-ticket.png',
    legit: 'assets/banner-legit.png',
  },
  bannerTitles: { regulamin: 'REGULAMIN', cennik: 'CENNIK', tickety: 'STWÓRZ TICKET', ticket: 'TICKET', legit: 'LEGIT CHECK' },
  bannerStyle: { tlo: ['#0c0a1f', '#120c2e', '#05101f'], lewy: '#8b5cf6', prawy: '#22d3ee', jasny: '#c4b5fd', tytul: ['#ffffff', '#c4b5fd', '#22d3ee'] },

  // ───────────── STATUS BOTA (zmienia się co 30 s) ─────────────
  status: ['💠︲{nazwa} × Boty na zamówienie', '✅︲{lc} legit checków', '🤖︲{zamowienia} oddanych botów', '🎫︲{tickety} otwartych ticketów'],
  statusEvery: 30,

  // ───────────── CENNIK ─────────────
  // price: null = wycena na tickecie. Cenę zmienisz też bez restartu: /cennik ustaw (panel i tickety odświeżą się same).
  products: [
    {
      id: 'exchange', name: 'Bot Exchange', price: 40, emoji: 'exchange', time: '1-3 dni',
      opis: '**Bot pod serwer wymian** - prowizje liczą się __same__, a legit check **zamyka** ticket.',
      zestaw: ['Tickety Wymian', 'Lista Prowizji', 'Kalkulator', 'Legit Check', 'Lista Oszustów'],
    },
    {
      id: 'shop', name: 'Bot Shop', price: 30, emoji: 'cart', time: '1-3 dni',
      opis: '**Bot pod sklep** - cennik, tickety i LC, a klient __wszystko__ sobie **wyklika**.',
      zestaw: ['Tickety', 'Cennik', 'Legit Check', 'Opinie', 'Panel Klienta'],
    },
    {
      id: 'community', name: 'Bot Community', price: 20, emoji: 'users', time: '1-2 dni',
      opis: '**Bot pod społeczność** - wita ludzi, liczy __zaproszenia__ i **robi konkursy**.',
      zestaw: ['Weryfikacja', 'Powitania', 'Konkursy', 'Zaproszenia', 'Ogłoszenia'],
    },
    {
      id: 'custom', name: 'Custom Pakiet', price: null, emoji: 'puzzle', time: 'wg ustaleń', custom: true,
      opis: '**Bot zrobiony pod Ciebie** - wymyślasz systemy, my je __składamy__ w całość.',
      zestaw: ['Dowolne Systemy', 'Twój Wygląd', 'Wycena Na Tickecie'],
    },
  ],
  // metody płatności w formularzu zamówienia; details = gdzie klient ma wpłacić (pokaże się w tickecie).
  // Puste details = bot nie wysyła wiadomości z danymi (obsługa poda je ręcznie).
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', details: '' },
    { id: 'przelew', name: 'Przelew', emoji: 'przelew', details: '' },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal', details: '' },
    { id: 'psc', name: 'Paysafecard', emoji: 'psc', details: '' },
  ],

  // ───────────── /SETUP: role, kategorie i kanały ─────────────
  setup: {
    roles: [
      { key: 'staff', name: 'Obsługa', color: 0x8b5cf6, hoist: true },
      { key: 'client', name: 'Klient', color: 0x22d3ee, hoist: false },
    ],
    // typ: public = wszyscy widzą, nie piszą • write = wszyscy piszą • staff = tylko obsługa
    categories: [
      { key: 'start', emoji: '💠', name: 'MixCode', channels: [
        { key: 'rules', emoji: '📜', name: 'regulamin', type: 'public' },
        { key: 'pricing', emoji: '💸', name: 'cennik', type: 'public' },
        { key: 'tickets', emoji: '🎫', name: 'stwórz ticket', type: 'public' },
        { key: 'legit', emoji: '✅', name: 'legit check', type: 'write', counter: 'legit' },
      ] },
      { key: 'admin', emoji: '🔒', name: 'Administracja', private: true, channels: [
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
    idleHours: 24, // klient milczy X godzin po odpowiedzi obsługi → przypomnienie na kanale i PV
    idleCloseHours: 12, // … a po kolejnych X godzinach ticket zamyka się sam
    // pytania: type 'produkt' (wybór bota z cennika), 'platnosc' (wybór metody), 'text' (pole; style short/paragraph)
    // display: inline = w linii • block = osobny blok kodu. Max 5 pytań na kategorię (limit Discorda).
    categories: [
      {
        id: 'zakup', label: 'Zakup Bota', description: 'Gotowy bot z cennika', emoji: 'cart', channelEmoji: '🛒', slug: 'zakup',
        kategoria: 'Tickety Zakup', kategoriaEmoji: '🛒', order: true, roles: ['staff'], banner: 'ticket',
        intro: '**Dzięki** za __zamówienie__! **Obsługa** zaraz się odezwie - zwykle w __kilka minut__ ⏳',
        questions: [
          { id: 'produkt', type: 'produkt', label: 'Który bot?' },
          { id: 'serwer', type: 'text', label: 'Nazwa Twojego serwera', placeholder: 'np. NitroLand', required: true },
          { id: 'wyglad', type: 'text', label: 'Kolor i styl (opcjonalnie)', placeholder: 'np. fiolet, święta, logo w załączniku', required: false },
          { id: 'dodatki', type: 'text', label: 'Coś do dodania? (opcjonalnie)', placeholder: 'np. własne kategorie ticketów, inne teksty', style: 'paragraph', required: false, display: 'block' },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'custom', label: 'Custom Pakiet', description: 'Bot pod Ciebie - wycena na tickecie', emoji: 'puzzle', channelEmoji: '🧩', slug: 'custom',
        kategoria: 'Tickety Zakup', kategoriaEmoji: '🛒', order: true, product: 'custom', roles: ['staff'], banner: 'ticket',
        intro: '**Fajny** pomysł! **Opisz** wszystko na __spokojnie__ - wycenimy to i **damy znać** ⏳',
        questions: [
          { id: 'opis', type: 'text', label: 'Jakiego bota potrzebujesz?', placeholder: 'Wypisz systemy, np. tickety, sklep, ekonomia, weryfikacja...', style: 'paragraph', required: true, display: 'block' },
          { id: 'serwer', type: 'text', label: 'Nazwa Twojego serwera', placeholder: 'np. NitroLand', required: true },
          { id: 'budzet', type: 'text', label: 'Budżet (opcjonalnie)', placeholder: 'np. 50 PLN', required: false },
          { id: 'termin', type: 'text', label: 'Na kiedy? (opcjonalnie)', placeholder: 'np. do piątku', required: false },
          { id: 'platnosc', type: 'platnosc', label: 'Jak płacisz?' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', description: 'Pytanie albo problem z botem', emoji: 'support', channelEmoji: '❓', slug: 'pomoc',
        kategoria: 'Tickety Pomoc', kategoriaEmoji: '🎧', roles: ['staff'], banner: 'ticket',
        intro: '**Siema!** Napisz, __w czym pomóc__ - **odpiszemy** najszybciej, jak się da ⏳',
        questions: [
          { id: 'problem', type: 'text', label: 'W czym możemy pomóc?', placeholder: 'Opisz pytanie albo problem (wrzuć też screeny po otwarciu)', style: 'paragraph', required: true, display: 'block' },
          { id: 'bot', type: 'text', label: 'Którego bota dotyczy? (opcjonalnie)', placeholder: 'np. Bot Shop kupiony w zeszłym tygodniu', required: false },
        ],
      },
      {
        id: 'inne', label: 'Inne', description: 'Współpraca, partnerstwo i reszta', emoji: 'chat', channelEmoji: '💬', slug: 'inne',
        kategoria: 'Tickety Pomoc', kategoriaEmoji: '🎧', roles: ['staff'], banner: 'ticket',
        intro: '**Spoko**, że __piszesz__! Daj znać **szczegóły**, a zaraz się odezwiemy 🤝',
        questions: [{ id: 'sprawa', type: 'text', label: 'Z czym przychodzisz?', placeholder: 'np. współpraca, partnerstwo, pytanie', style: 'paragraph', required: true, display: 'block' }],
      },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @realizator Produkt [Kwota]',
    example: '+rep @MixCode Bot Shop [30 PLN]',
    staffCanChat: true, // obsługa może pisać na kanale bez wzoru
    counterEvery: 300, // co ile sekund max odświeżać licznik w nazwie kanału (Discord: 2 zmiany / 10 min)
    stickyDelay: 3, // po ilu sekundach panel LC wraca na dół kanału
    wrongDelete: 8, // po ilu sekundach znika podpowiedź przy złym wzorze
  },

  // ───────────── REGULAMIN ─────────────
  // Działy pokazują się w menu na kanale regulaminu (każdy dział = osobny widok tylko dla klienta, który kliknął).
  rules: {
    updated: '2026-12-05', // data ostatniej zmiany (RRRR-MM-DD) – pokazuje się na panelu; pusta = bez daty
    sections: [
      {
        id: 'ogolne', label: 'Zasady Ogólne', emoji: 'rules',
        rules: [
          'Kupując u nas, **akceptujesz** ten regulamin.',
          'Zamówienia składasz **tylko przez ticket** - ustalenia z PV się __nie liczą__.',
          'Szanuj obsługę i innych - **bez spamu**, wyzwisk i reklam.',
          'Regulamin może się **zmienić** - aktualna wersja jest __zawsze tutaj__.',
        ],
      },
      {
        id: 'platnosci', label: 'Zamówienia I Płatności', emoji: 'card',
        rules: [
          'Cena z cennika to **cena końcowa** - Custom Pakiet __wyceniamy__ na tickecie.',
          'Płacisz **z góry** przed startem prac - chyba że __ustalimy__ inaczej.',
          'Po wpłacie **wrzuć screen** potwierdzenia na ticket.',
          'Opis z ticketu to **specyfikacja** - nowe rzeczy spoza niej to __osobna wycena__.',
        ],
      },
      {
        id: 'realizacja', label: 'Realizacja', emoji: 'rocket',
        rules: [
          'Czas realizacji liczymy **od zaksięgowania** płatności.',
          'Gotowce robimy zwykle w **1-3 dni**, Custom - wg __ustaleń__.',
          'Dostajesz **pliki bota** i __instrukcję__ uruchomienia - albo odpalimy go **za Ciebie**.',
          'Po oddaniu bota **wystaw legit check** - ticket zamknie się __sam__.',
        ],
      },
      {
        id: 'gwarancja', label: 'Gwarancja I Poprawki', emoji: 'shield',
        rules: [
          'Masz **7 dni** darmowych poprawek __błędów__ od oddania bota.',
          'Poprawki dotyczą tego, co było **w zamówieniu** - nowe funkcje to __osobna wycena__.',
          'Gwarancja **przepada**, jeśli sam __zmieniasz kod__ i coś się wysypie.',
        ],
      },
      {
        id: 'zwroty', label: 'Zwroty', emoji: 'money',
        rules: [
          'Pełny zwrot, jeśli **nie zaczęliśmy** jeszcze prac.',
          'W trakcie prac - zwrot **częściowy**, po oddaniu bota - __bez zwrotu__.',
          'Cofnięcie płatności (chargeback) = **ban** i __blacklista__.',
        ],
      },
      {
        id: 'prawa', label: 'Prawa Do Bota', emoji: 'lock',
        rules: [
          'Bot jest **do Twojego użytku** - nie odsprzedajesz kodu __bez zgody__.',
          'Możemy pokazać bota w **portfolio** (bez danych Twojego serwera) - chyba że __poprosisz__ inaczej.',
        ],
      },
    ],
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    rules: {
      title: 'Regulamin',
      footer: 'Regulamin',
      p1: '**Zanim coś zamówisz**, rzuć okiem na __zasady__ - oszczędzisz sobie **nieporozumień**!',
      cta: '**Wybierz** dział __**poniżej**__ - regulamin pokaże się **tylko Tobie**.',
      allLabel: 'Cały Regulamin',
    },
    pricing: {
      title: 'Cennik',
      footer: 'Cennik',
      p1: '**Potrzebujesz bota**, który __robi robotę__? Weź gotowca albo **zamów coś pod siebie**!',
      cta: '**Wybierz** bota __**poniżej**__ - zobaczysz, co ma w środku, i **zamówisz** jednym kliknięciem.',
      customPrice: 'wycena na tickecie',
      cardCta: '**Kliknij** __**poniżej**__ - otworzymy Ci ticket z **wybranym botem**.',
      cardCtaCustom: '**Kliknij** __**poniżej**__, opisz pomysł - a my go **wycenimy**.',
      orderButton: 'Zamów Bota',
      orderButtonCustom: 'Zamów Wycenę',
    },
    tickets: {
      title: 'Tickety',
      footer: 'Tickety',
      p1: '**Chcesz zamówić bota**, masz __pytanie__ albo coś **nie działa**? Otwórz ticket!',
      cta: '**Wybierz** kategorię __**poniżej**__, a my **ogarniemy resztę**!',
      summaryTitle: 'Ticket',
      opened: '**Gotowe!** Twój ticket czeka tutaj ➜ {kanal}',
      alreadyOpen: '**Spokojnie**, już masz otwarty ticket ➜ {kanal} - __tam__ na Ciebie czekamy!',
      cooldown: '**Wolniej, wolniej** 😄 Kolejny ticket otworzysz {czas}.',
      claimed: '{staff} **przejął** Twój ticket - od teraz __on się Tobą zajmie__ 😎',
      unclaimed: '{staff} **oddał** ticket - zaraz zajmie się nim __ktoś inny__.',
      summon: '**Halo, jesteś tam?** 👀 {user}, czekamy na Twoją __odpowiedź__ w tickecie!',
      summonDm: '**Hej!** Czekamy na Ciebie w tickecie ➜ {kanal} na **{serwer}** 👀',
      noReply: '**Nikt z zespołu** jeszcze Ci nie odpisał? Nadal **czekasz** na odpowiedź?',
      noReplyCta: '**Kliknij** przycisk __**poniżej**__, aby **powiadomić** zespół.',
      notified: '{user} **woła** zespół {role} - __zaraz__ ktoś się odezwie! 🔔',
      idle: '**Halo, jesteś tam?** 👀 {user}, jak nic nie napiszesz do {czas}, ticket **zamknie się sam**.',
      idleDm: '**Hej!** Czekamy na Twoją odpowiedź w tickecie ➜ {kanal} - jak nic nie napiszesz do {czas}, **zamknie się sam**.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że __wpadłeś__ - do zobaczenia! 👋',
      paymentInfo: '**Zapłać** i wrzuć __screen__ potwierdzenia - obsługa **od razu** rusza z robotą!',
      paymentWait: '**Kwotę** poda obsługa po __wycenie__ - wtedy **zapłacisz**.',
      paid: '**Płatność zaksięgowana!** 💸 Lecimy z __robotą__ - damy znać, jak bot będzie **gotowy** 🚀',
      unpaid: '{staff} **cofnął** oznaczenie płatności.',
      priceSet: '{staff} **ustawił** kwotę do zapłaty: {kwota}',
      done: '**Bot oddany!** 🎁 Dzięki za __zaufanie__ 💜 Wystaw **legit checka** ➜ {legit} - ticket zamknie się __sam__.',
      doneDm: '**Twój bot jest gotowy!** 🎁 Dzięki za __zaufanie__ 💜 Skopiuj gotowy **legit check** i wyślij go na {legit} - ticket zamknie się __sam__.',
      closedDm: '**Hejka!** Twój ticket na **{serwer}** został __zamknięty__. Coś jeszcze? Wbijaj śmiało - **zawsze pomożemy** 😉',
      rateAsk: '**Jak oceniasz** naszą __obsługę__? Jedno **kliknięcie** - bardzo nam to pomaga!',
      rated: '**Dzięki wielkie** za __ocenę__! 💜 To dla nas **serio dużo** znaczy.',
      lcClose: '**Legit check** wystawiony ✅ Ticket **zamknie się sam** {czas}.',
    },
    legit: {
      title: 'Legit Check',
      footer: 'Legit Check',
      p1: '**Kupiłeś** u nas bota? Wystaw __legit checka__ - pokaż innym, że **jesteśmy LEGIT**!',
      cta: '**Skopiuj** wzór __**powyżej**__, uzupełnij i wyślij - **10 sekund** roboty!',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Zerknij na __przykład__ i spróbuj **jeszcze raz**!',
      self: 'Nie wystawisz **legit checka** __samemu sobie__ 😅',
      record: '**NOWY REKORD!** 🔥 Dzisiaj wpadło `{liczba}` legit checków - **jesteście najlepsi**!',
    },
    errors: {
      noPerm: 'Hola hola 😅 - to **tylko dla __obsługi__**.',
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa - pisz na ticket.',
      notTicket: 'To **nie jest** kanał __ticketu__.',
      badAmount: 'Ups, coś tu nie gra 😅 - wpisz __kwotę liczbą__, np. `30`.',
    },
  },
};
