// ⚡ VoltCode ▸ CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik. ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w data/setup.json.
// Produkty dodajesz i zmieniasz z Discorda (/produkt) – tu są tylko startowe przykłady.
// W tekstach działają wstawki w klamrach, np. {user}, {kanal} – bot podmienia je sam.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'VoltCode',
  brandEmoji: '⚡', // emotka w nazwach kategorii
  color: 0xfacc15, // elektryczny żółty – pasek przy każdej wiadomości
  year: null, // rok w stopce (null = bieżący)
  sep: '▸', // etykieta ▸ wartość
  emojiWRamce: true, // zwykłe emoji w tekście w ramce `🔥` (własne <:x:id> zawsze bez ramki)
  logoUrl: '', // miniatura logo w panelach – pusta = awatar bota (ustaw logo z assets/logo.png jako awatar bota)
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',

  // ID kanałów / ról – puste = bierze z data/setup.json (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Zwykłe emoji bot przy starcie podmienia na żółte emotki z folderu emotki/ (wgrywa je jako emotki aplikacji).
  // Możesz też wpisać własną: '<:blik:123…>'.
  emojis: {
    logo: '⚡', bolt: '⚡', arrow: '▶️', ok: '✅', no: '❌', bell: '🔔', user: '👤', users: '👥', useradd: '🙋', userremove: '🚶',
    info: 'ℹ️', settings: '⚙️', folder: '📁', heart: '💛', star: '⭐', money: '💰', lock: '🔒', unlock: '🔓', party: '🎉',
    crown: '👑', cart: '🛒', legit: '☑️', like: '👍', list: '📋', search: '🔍', medal: '🏅', hammer: '🔨', refresh: '🔄',
    pencil: '✏️', review: '💬', warn: '⚠️', box: '🗃️', idea: '💡', bot: '🤖', pc: '🖥️', discord: '🎮', plus: '➕', minus: '➖',
    support: '🎧', gift: '🎁', puzzle: '🧩', question: '❓', rocket: '🚀', chart: '📊', shield: '🛡️', ticket: '🎫',
    calendar: '📅', clock: '⏰', scroll: '📜', ban: '🚫', blik: '📱', paypal: '🅿️', ltc: '🪙', card: '💳', chat: '🗨️',
    code: '👨‍💻', web: '🌐', script: '📄', pack: '📦', st_new: '🟡', st_work: '🔵', st_done: '🟢', st_wait: '⚪',
  },
  appEmojis: {
    enabled: true,
    prefix: 'vc_', // nazwy emotek aplikacji: vc_bolt, vc_ticket…
    // klucz → plik z folderu emotki/ (bez .png)
    files: {
      logo: 'logo', bolt: 'bolt', arrow: 'arrow', ok: 'ok', no: 'no', bell: 'bell', user: 'user', users: 'users', useradd: 'useradd',
      userremove: 'userremove', info: 'info', settings: 'settings', folder: 'folder', heart: 'heart', star: 'star', money: 'money',
      lock: 'lock', unlock: 'unlock', party: 'party', crown: 'crown', cart: 'cart', legit: 'legit', like: 'like', list: 'list',
      search: 'search', medal: 'medal', hammer: 'hammer', refresh: 'refresh', pencil: 'pencil', review: 'review', warn: 'warn',
      box: 'box', idea: 'idea', bot: 'bot', pc: 'pc', discord: 'discord', plus: 'plus', minus: 'minus', support: 'support',
      gift: 'gift', puzzle: 'puzzle', question: 'question', rocket: 'rocket', chart: 'chart', shield: 'shield', ticket: 'ticket',
      calendar: 'calendar', clock: 'clock', scroll: 'scroll', ban: 'ban', blik: 'blik', paypal: 'paypal', ltc: 'ltc', card: 'card',
      chat: 'chat', code: 'code', web: 'web', script: 'script', pack: 'pack', st_new: 'st_new', st_work: 'st_work', st_done: 'st_done', st_wait: 'st_wait',
    },
  },

  // ───────────── BANERY (plik z assets/ albo link https://…; puste = bez banera) ─────────────
  banners: {
    tickety: 'assets/banner-tickety.png',
    ticket: 'assets/banner-ticket.png',
    produkty: 'assets/banner-produkty.png',
    opinie: 'assets/banner-opinie.png',
    legit: 'assets/banner-legit.png',
    weryfikacja: 'assets/banner-weryfikacja.png',
    powitalnia: 'assets/banner-powitalnia.png',
    rekrutacja: 'assets/banner-rekrutacja.png',
    klient: 'assets/banner-klient.png',
    drop: 'assets/banner-drop.png',
    boost: 'assets/banner-boost.png',
    admin: 'assets/banner-admin.png',
  },

  // status bota (zmienia się co statusEvery s) – {produkty} {zamowienia} {opinie} {lc} {osoby}
  status: ['⚡ {produkty} produktów w sklepie', '🛒 {zamowienia} zrealizowanych zamówień', '⭐ {opinie} opinii klientów', '👥 {osoby} osób na serwerze'],
  statusEvery: 30,

  // ───────────── ROLE I KANAŁY (/setup) ─────────────
  // typy kanałów: verify (widzą tylko niezweryfikowani), public (czytanie), write (czytanie + pisanie), staff (obsługa), admin
  setup: {
    roles: [
      { key: 'admin', name: 'Administracja', color: 0xfacc15, hoist: true },
      { key: 'seller', name: 'Sprzedawca', color: 0xfde047, hoist: true, mentionable: true },
      { key: 'client', name: 'Klient', color: 0x22c55e, hoist: true },
      { key: 'member', name: 'Zweryfikowany', color: 0x71717a },
    ],
    categories: [
      { key: 'start', name: 'Start', channels: [
        { key: 'verify', name: 'weryfikacja', emoji: '🛡️', type: 'verify' },
        { key: 'welcome', name: 'powitalnia', emoji: '👋', type: 'public' },
        { key: 'boosts', name: 'boosty', emoji: '🚀', type: 'public' },
      ] },
      { key: 'shop', name: 'Sklep', channels: [
        { key: 'products', name: 'produkty', emoji: '📦', type: 'public' },
        { key: 'tickets', name: 'tickety', emoji: '🎫', type: 'public' },
        { key: 'client', name: 'panel klienta', emoji: '💳', type: 'public' },
        { key: 'drops', name: 'dropy', emoji: '🎁', type: 'public' },
      ] },
      { key: 'trust', name: 'Opinie', channels: [
        { key: 'reviews', name: 'opinie', emoji: '⭐', type: 'public', counter: 'reviews' },
        { key: 'legit', name: 'legit check', emoji: '✅', type: 'write', counter: 'legit' },
      ] },
      { key: 'team', name: 'Zespół', channels: [{ key: 'recruitment', name: 'rekrutacja', emoji: '💼', type: 'public' }] },
      // tu /setup wstawia kategorie ticketów (każdy dział osobno)
      { key: 'staff', name: 'Administracja', private: true, channels: [
        { key: 'orders', name: 'zamówienia', emoji: '🛒', type: 'staff' },
        { key: 'applications', name: 'podania', emoji: '📨', type: 'staff' },
        { key: 'transcripts', name: 'transkrypty', emoji: '📜', type: 'staff' },
        { key: 'admin', name: 'panel admina', emoji: '⚙️', type: 'admin' },
        { key: 'logs', name: 'logi', emoji: '📋', type: 'admin' },
      ] },
    ],
  },

  // ───────────── POWIADOMIENIA SPRZEDAWCÓW (zmienisz też w #panel-admina) ─────────────
  notify: { ping: true, card: true, dm: true },

  // ───────────── WERYFIKACJA ─────────────
  verify: { enabled: true, captcha: true, minAccountDays: 3, countEvery: 60 },

  // ───────────── POWITALNIA I BOOSTY ─────────────
  welcome: { enabled: true, ping: true },
  boosts: { enabled: true, code: 10, codeDays: 14 }, // code = rabat % na PV za boosta (0 = bez kodu)

  // ───────────── METODY PŁATNOŚCI ─────────────
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik' },
    { id: 'przelew', name: 'Przelew', emoji: 'card' },
    { id: 'paypal', name: 'PayPal', emoji: 'paypal' },
    { id: 'psc', name: 'Paysafecard', emoji: 'money' },
    { id: 'krypto', name: 'Krypto (LTC)', emoji: 'ltc' },
  ],

  // ───────────── TICKETY ─────────────
  tickets: {
    limit: 2, // ile otwartych ticketów naraz na osobę
    cooldown: 30, // s między otwarciami
    closeDelay: 5, // s od kliknięcia „Zamknij” do usunięcia kanału
    pingDelete: 3, // s – ping klienta i sprzedawców znika
    noReplyMinutes: 10, // po tylu min bez odpowiedzi obsługi – wiadomość z „Powiadom Sprzedawcę”
    notifyAfter: 5, // min – od kiedy klient może ponaglić sprzedawcę (od otwarcia / ostatniej odpowiedzi obsługi)
    notifyCooldown: 20, // min między kolejnymi ponagleniami
    idleHours: 24, // klient milczy tyle h po odpowiedzi obsługi → przypomnienie
    idleCloseHours: 24, // i po kolejnych tylu h ticket zamyka się sam
    autoCloseAfterLc: 60, // s – po legit checku klienta ticket zakupu zamyka się sam (0 = wyłącz)
    // status ticketu → kropka w nazwie kanału i opis
    status: {
      nowy: { emoji: '🟡', icon: 'st_new', label: 'Czeka na sprzedawcę' },
      przejety: { emoji: '🔵', icon: 'st_work', label: 'W realizacji' },
      oplacony: { emoji: '🟣', icon: 'st_work', label: 'Opłacone' },
      zrealizowany: { emoji: '🟢', icon: 'st_done', label: 'Zrealizowane' },
    },
    categories: [
      {
        id: 'zakup', label: 'Zakup Produktu', emoji: 'cart', slug: 'zakup', kategoria: 'Tickety Zakup', purchase: true,
        intro: 'Sprzedawca już dostał powiadomienie – zwykle odpisujemy w kilka minut.',
        questions: [
          { id: 'produkt', type: 'produkt', label: 'Jaki produkt kupujesz?' },
          { id: 'metoda', type: 'metoda', label: 'Czym płacisz?' },
          { id: 'kod', type: 'kod', label: 'Kod rabatowy (opcjonalnie)', placeholder: 'np. VOLT-7K2QX' },
          { id: 'uwagi', label: 'Uwagi do zamówienia (opcjonalnie)', style: 'paragraph', required: false, display: 'block', placeholder: 'np. kolor przewodni, domena, nazwa sklepu' },
        ],
      },
      {
        id: 'custom', label: 'Zamówienie Na Wymiar', emoji: 'code', slug: 'wycena', kategoria: 'Tickety Wycena',
        intro: 'Opisz projekt, a sprzedawca wróci z wyceną i terminem.',
        questions: [
          { id: 'typ', type: 'wybor', label: 'Co mamy dla Ciebie zrobić?', options: ['Strona WWW', 'Bot Discord', 'Skrypt', 'Paczka', 'Coś innego'] },
          { id: 'opis', label: 'Opisz projekt', style: 'paragraph', display: 'block', placeholder: 'Co ma umieć, jak ma wyglądać, przykłady…' },
          { id: 'budzet', label: 'Budżet (PLN)', placeholder: 'np. 200' },
          { id: 'termin', label: 'Na kiedy?', required: false, placeholder: 'np. 2 tygodnie' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc Z Produktem', emoji: 'support', slug: 'pomoc', kategoria: 'Tickety Pomoc',
        intro: 'Opisz problem – pomożemy go ogarnąć.',
        questions: [
          { id: 'produkt', label: 'Którego produktu dotyczy?', placeholder: 'np. Sklep Next.js' },
          { id: 'problem', label: 'Co się dzieje?', style: 'paragraph', display: 'block', placeholder: 'Opisz krok po kroku, wklej błąd…' },
        ],
      },
      {
        id: 'inne', label: 'Współpraca I Inne', emoji: 'chat', slug: 'inne', kategoria: 'Tickety Inne',
        intro: 'Napisz, z czym przychodzisz – odezwiemy się szybko.',
        questions: [{ id: 'temat', label: 'W czym możemy pomóc?', style: 'paragraph', display: 'block' }],
      },
    ],
  },

  // ───────────── PRODUKTY (startowe – potem /produkt dodaj | edytuj | usun) ─────────────
  products: {
    delivery: 'Od ręki po wpłacie', // domyślny czas dostawy
    categories: [
      { id: 'strony', name: 'Strony WWW', emoji: 'web' },
      { id: 'paczki', name: 'Paczki', emoji: 'pack' },
      { id: 'skrypty', name: 'Skrypty', emoji: 'script' },
      { id: 'boty', name: 'Boty Discord', emoji: 'bot' },
    ],
    items: [
      { id: 'landing', cat: 'strony', name: 'Landing Page', price: 149.99, desc: 'Szybka strona jednej sekcji pod produkt, serwer albo usługę.', features: ['Responsywna (telefon + PC)', 'Formularz kontaktowy', 'SEO i szybkie ładowanie'], tech: 'HTML · CSS · JS' },
      { id: 'sklep-www', cat: 'strony', name: 'Sklep Internetowy', price: 349.99, oldPrice: 399.99, desc: 'Gotowy sklep z koszykiem, panelem admina i płatnościami.', features: ['Panel admina', 'Koszyk i kody rabatowe', 'Płatności online'], tech: 'Next.js · Tailwind' },
      { id: 'portfolio', cat: 'strony', name: 'Portfolio / Wizytówka', price: 99.99, desc: 'Prosta wizytówka, która dobrze wygląda i szybko działa.', features: ['Do 5 podstron', 'Galeria prac', 'Linki do sociali'], tech: 'HTML · CSS' },
      { id: 'paczka-start', cat: 'paczki', name: 'Paczka Start Serwera', price: 79.99, desc: 'Bot sklepowy + bot ticketów + szablon serwera.', features: ['2 boty Discord', 'Szablon kanałów i ról', 'Instrukcja odpalenia'], tech: 'discord.js' },
      { id: 'paczka-shop', cat: 'paczki', name: 'Paczka Sklep All-in-One', price: 249.99, desc: 'Strona sklepu + bot Discord połączone w jedną całość.', features: ['Sklep WWW', 'Bot z ticketami i LC', 'Wspólna baza zamówień'], tech: 'Next.js · discord.js' },
      { id: 'autoposter', cat: 'skrypty', name: 'Auto-Poster Ogłoszeń', price: 39.99, desc: 'Skrypt wrzuca Twoje ogłoszenia na kanały o ustalonych godzinach.', features: ['Harmonogram', 'Wiele kanałów', 'Prosta konfiguracja'], tech: 'Python' },
      { id: 'mc-vip', cat: 'skrypty', name: 'Plugin MC: Sklep VIP', price: 59.99, desc: 'Sklep rang na serwer Minecraft z GUI i kodami.', features: ['GUI w grze', 'Kody i promocje', 'MySQL'], tech: 'Java · Spigot' },
      { id: 'bot-shop', cat: 'boty', name: 'Bot Shop Discord', price: 49.99, desc: 'Cennik, tickety, legit check i opinie dla Twojego sklepu.', features: ['Tickety z transkryptem', 'Legit check', 'Panel klienta'], tech: 'discord.js v14' },
      { id: 'bot-ticket', cat: 'boty', name: 'Bot Tickety', price: 29.99, desc: 'Lekki bot ticketów z kategoriami i transkryptami.', features: ['Kategorie ticketów', 'Transkrypt HTML', 'Logi'], tech: 'discord.js v14' },
    ],
  },

  // ───────────── LEGIT CHECK ─────────────
  legit: {
    template: '+rep @sprzedawca kupiłem [produkt] za [kwota]',
    example: '+rep @Volt kupiłem [Sklep Internetowy] za [349.99 PLN]',
    stickyDelay: 3, // s – panel wraca na dół kanału
    wrongDelete: 8, // s – wiadomość o złym wzorze znika
    staffCanChat: true, // obsługa może pisać na kanale LC bez wzoru
    counterEvery: 300, // s – co ile najwyżej zmienia się nazwa kanału z licznikiem (limit Discorda)
  },

  // ───────────── OPINIE ─────────────
  reviews: { onlyClients: false, cooldownHours: 24, minLength: 10, react: '⚡' },

  // ───────────── DROP ─────────────
  drop: {
    codeDays: 7, // ile dni ważny kod z dropa
    auto: { enabled: false, everyHours: [8, 16], percent: 10, amount: 1, minutes: 30 },
  },

  // ───────────── RANGI KLIENTÓW (za wydane PLN – nadają się same) ─────────────
  ranks: [
    { key: 'rank1', name: 'Stały Klient', min: 150, color: 0x86efac },
    { key: 'rank2', name: 'VIP', min: 500, color: 0xfde047 },
    { key: 'rank3', name: 'Legenda VoltCode', min: 1500, color: 0xf97316 },
  ],

  // ───────────── REKRUTACJA ─────────────
  recruitment: {
    cooldownDays: 7, // co ile dni można składać podanie
    positions: [
      { id: 'web', name: 'Web Developer', emoji: 'web', role: 'Web Developer', open: true },
      { id: 'bot', name: 'Bot Developer', emoji: 'bot', role: 'Bot Developer', open: true },
      { id: 'script', name: 'Scripter', emoji: 'script', role: 'Scripter', open: true },
      { id: 'grafik', name: 'Grafik', emoji: 'pencil', role: 'Grafik', open: true },
      { id: 'support', name: 'Support', emoji: 'support', role: 'Support', open: false },
    ],
    questions: [
      { id: 'wiek', label: 'Ile masz lat?', max: 3, placeholder: 'np. 17' },
      { id: 'doswiadczenie', label: 'Twoje doświadczenie', style: 'paragraph', max: 600, placeholder: 'Języki, technologie, ile lat w tym siedzisz…' },
      { id: 'portfolio', label: 'Portfolio / GitHub', max: 200, placeholder: 'link do prac' },
      { id: 'czas', label: 'Ile czasu dziennie masz?', max: 50, placeholder: 'np. 2-3 h' },
      { id: 'dlaczego', label: 'Dlaczego Ty?', style: 'paragraph', max: 400 },
    ],
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    tickets: {
      title: 'Otwórz Ticket',
      lead: 'Kupujesz kod albo masz pytanie? Wybierz dział – odpiszemy szybko.',
      cta: 'Wybierz dział z menu poniżej.',
      placeholder: 'Wybierz dział…',
      opened: '**Gotowe!** Twój ticket czeka tutaj: {kanal}',
      alreadyOpen: 'Spokojnie, **już masz** otwarty ticket: {kanal}',
      cooldown: 'Wolniej 😄 Kolejny ticket otworzysz {czas}.',
      shopClosed: 'Sklep jest **chwilowo zamknięty** – zajrzyj za chwilę!',
      badCode: 'Ten kod jest **nieważny albo zużyty** – sprawdź go jeszcze raz.',
      claimed: '{staff} **przejął** ticket – od teraz on się Tobą zajmie 😎',
      unclaimed: '{staff} **oddał** ticket – zaraz przejmie go ktoś inny.',
      takenAlready: 'Ten ticket już **obsługuje** {staff}.',
      taken: '**Przejęte!** Ticket: {kanal}',
      noReply: '**Sprzedawca jeszcze nie odpisał?** Ponagl go jednym kliknięciem.',
      notifyWait: 'Daj sprzedawcy chwilę ⏳ Ponaglisz go {czas}.',
      notified: '{user} **ponagla sprzedawcę** – {seller}, klient czeka! 🔔',
      notifiedOk: '**Powiadomione!** Sprzedawca dostał ping i wiadomość na PV.',
      notifyDm: '**Klient czeka** w tickecie {kanal} – wpadnij, jak tylko możesz!',
      orderDm: '**Nowe zamówienie** – klient czeka na Ciebie!',
      paid: '{staff} **potwierdził wpłatę** – zaraz dostaniesz produkt 💸',
      done: '**Zamówienie zrealizowane!** Dzięki za zakup 💛 Zostaw +rep na {legit} – ticket zamknie się sam.',
      doneDm: '**Dzięki za zakup!** Twój produkt jest poniżej, a gotowy legit check czeka do skopiowania.',
      lcClose: '**Dzięki za legit checka!** Ticket zamknie się {czas}.',
      idle: '{user} **jesteś tam?** 👀 Jak nic nie napiszesz, ticket zamknie się {czas}.',
      summon: '{user} **sprzedawca Cię woła** – zajrzyj do ticketu!',
      summonDm: '**Sprzedawca Cię woła** w tickecie {kanal} na {serwer}.',
      closing: '**Zamykamy** ticket {czas}. Dzięki, że wpadłeś! 👋',
      closedDm: 'Twój ticket na {serwer} został **zamknięty**. Coś jeszcze? Wbijaj śmiało!',
      rateAsk: 'Jak nam poszło? Oceń obsługę poniżej.',
      rated: '**Dzięki za ocenę!**',
    },
    products: {
      title: 'Produkty',
      lead: 'Strony, paczki, skrypty i boty – gotowe do odpalenia.',
      cta: 'Wybierz kategorię, a potem produkt.',
      placeholder: 'Wybierz kategorię…',
      pick: 'Wybierz produkt…',
      empty: 'W tej kategorii **nic jeszcze nie ma** – zajrzyj później!',
    },
    legit: {
      title: 'Legit Check',
      lead: 'Kupiłeś coś u nas? Zostaw +rep dla sprzedawcy.',
      cta: 'Napisz według wzoru – bot sam wszystko policzy.',
      wrong: 'Coś się **nie zgadza** we wzorze 🤔 Spróbuj jeszcze raz:',
      record: '**NOWY REKORD!** 🔥 Dzisiaj już {liczba} legit checków – jesteście najlepsi!',
    },
    verify: {
      title: 'Weryfikacja',
      lead: 'Jeden klik i widzisz cały serwer.',
      cta: 'Kliknij przycisk poniżej.',
      button: 'Zweryfikuj się',
      count: '{liczba} osób',
      question: 'Ile to {a} + {b}?',
      done: '**Witamy na {serwer}!** Zajrzyj do {produkty} 🔥',
      already: 'Jesteś **już zweryfikowany** 😉',
      wrong: 'Zły wynik 😅 Kliknij jeszcze raz.',
      tooYoung: 'Twoje konto jest **za młode** – musi mieć co najmniej {dni} dni.',
    },
    welcome: {
      title: 'Nowy Na Pokładzie',
      lead: 'Siema {user}! Jesteś {numer} osobą na {marka}.',
      cta: 'Zweryfikuj się i zerknij na produkty.',
    },
    boosts: {
      title: 'Dzięki Za Boosta',
      lead: '{user} właśnie **zboostował** serwer – wielkie dzięki! 💛',
      dm: '**Dzięki za boosta!** Trzymaj kod rabatowy na kolejne zakupy.',
    },
    reviews: {
      title: 'Opinie',
      lead: 'Kupiłeś coś? Daj znać innym, jak poszło.',
      cta: 'Kliknij przycisk – zajmie to 20 sekund.',
      button: 'Wystaw Opinię',
      thanks: '**Dzięki wielkie** za opinię! 💛 To dla nas serio dużo znaczy.',
      onlyClients: 'Opinię mogą wystawić **tylko klienci** – najpierw coś kup 😉',
      cooldown: 'Kolejną opinię wystawisz {czas}.',
      tooShort: 'Napisz **chociaż kilka słów** – minimum {min} znaków.',
    },
    drop: {
      title: 'Drop',
      lead: 'Kto pierwszy kliknie, ten zgarnia nagrodę ⚡',
      ended: '**Drop zakończony!** Gratulacje dla: {lista}',
      nobody: '**Nikt nie zdążył** – następnym razem szybciej!',
      won: '**Masz to!** 🎉 {nagroda}',
      already: 'Ten drop już **odebrałeś** – daj szansę innym!',
      over: 'Ten drop już się **skończył** – następnym razem szybciej!',
    },
    recruitment: {
      title: 'Rekrutacja',
      lead: 'Kodujesz, projektujesz albo ogarniasz klientów? Dołącz do nas.',
      cta: 'Wybierz stanowisko i wypełnij krótkie podanie.',
      placeholder: 'Wybierz stanowisko…',
      sent: '**Podanie wysłane!** Odpiszemy na PV – trzymamy kciuki 🤞',
      pending: 'Masz już **podanie w trakcie** – poczekaj na decyzję.',
      cooldown: 'Kolejne podanie złożysz {czas}.',
      closed: 'Rekrutacja na to stanowisko jest **zamknięta**.',
      accepted: '**Gratulacje!** 🎉 Przyjęliśmy Cię na stanowisko {stanowisko} w {marka}.',
      rejected: 'Tym razem **się nie udało** na stanowisko {stanowisko}. Spróbuj ponownie za jakiś czas!',
    },
    client: {
      title: 'Panel Klienta',
      lead: 'Twoje zamówienia, wydatki i ranga w jednym miejscu.',
      cta: 'Wybierz, co chcesz sprawdzić.',
      placeholder: 'Co chcesz sprawdzić?',
      none: 'Nie masz jeszcze **żadnych zamówień** – zajrzyj do {produkty}!',
      newRank: '**Level up!** 🚀 {user} wbił rangę {ranga} – dzięki, że jesteś z nami!',
    },
    errors: {
      generic: 'Ups, **coś się wysypało** 😬 Spróbuj za chwilę.',
      noPerm: 'Hola hola 😅 – to **tylko dla obsługi**.',
      notTicket: 'To działa **tylko w tickecie**.',
      noSetup: 'Najpierw wpisz **/setup** – brakuje ról albo kanałów.',
    },
  },
};
