// Konfiguracja bota ChristmasShop. Token jest tylko w pliku .env (DISCORD_TOKEN).
// Nazwy serwera tu nie ma: bot zawsze pobiera ją z Discorda.
// W tekstach możesz pisać :nazwa: – bot podmieni to na emotkę z assets/emojis (podmień PNG na swoje czerwone).
// Puste ID = dana część jest wyłączona (np. brak kanału logów = brak logów).

module.exports = {
  clientId: '',
  guildId: '',
  botName: 'ChristmasShop',

  // Nagłówek to blok kodu – Discord nie pokazuje w nim emotek własnych, tylko Unicode.
  headerEmoji: '🎄',
  footerEmoji: ':gwiazda:',
  accentColor: 0xd62828, // świąteczna czerwień
  emojiPrefix: 'cs_',

  // Role używane przez wiele funkcji.
  roles: {
    staff: [],    // obsługa ticketów, panel zarządzania
    admin: [],    // akceptacja wypłat, blacklista
    seller: [],   // sprzedawcy (legit checki, kadra)
  },

  logs: {
    adminChannelId: '', // logi administracyjne (zamówienia ręczne, przeniesienia rang, blacklista)
  },

  // Metody płatności – używane w sklepie, formularzach i panelu informacji.
  paymentMethods: [
    { id: 'blik', label: 'BLIK', icon: 'blik', fee: 0 },
    { id: 'paypal', label: 'PayPal', icon: 'paypal', fee: 0 },
    { id: 'litecoin', label: 'Litecoin', icon: 'litecoin', fee: 0 },
    { id: 'crypto', label: 'Inne krypto', icon: 'crypto', fee: 0 },
    { id: 'psc', label: 'Paysafecard', icon: 'psc', fee: 15 },
    { id: 'mypsc', label: 'MyPaysafe', icon: 'mypsc', fee: 20, min: 30 },
  ],

  // Zapasowe emotki, gdy brakuje pliku w assets/emojis.
  emojiFallbacks: {
    gwiazda: '⭐', ticket: '🎫', weryfikacja: '✅', tak: '✅', nie: '❌', support: '🎧', osoba: '👤',
    osoby: '👥', lista: '📋', olowek: '✏️', info: 'ℹ️', zegar: '🕒', kalendarz: '📅', klodka_zamknieta: '🔒',
    folder: '📁', plus: '➕', mlotek: '🔨', ostrzezenie: '⚠️', strzalka_prawo: '➡️', strzalka_lewo: '⬅️',
    hashtag: '#️⃣', partner: '🤝', pytajnik: '❓', reklamacja: '📢', konto: '🪪', zakaz: '⛔', regulamin: '📜',
    koszyk: '🛒', sklep: '🏪', paragon: '🧾', portfel: '👛', pieniadze: '💸', cena: '🏷️', paczka: '📦',
    prezent: '🎁', klucz: '🔑', topka: '🏆', nr1: '🥇', nr2: '🥈', nr3: '🥉', medal: '🏅', statystyki: '📊',
    zaproszenie: '📨', legit_check: '✔️', opinie: '⭐', machanie: '👋', dzwonek: '🔔', odswiez: '🔄',
    ustawienia: '⚙️', lupa: '🔍', kopiuj: '📋', members: '👥', giveaway: '🎉', gwarancja: '🛡️', hot: '🔥', klepsydra: '⏳', serce: '❤️', link: '🔗',
  },

  // ─── Tickety ────────────────────────────────────────────────────────
  tickets: {
    panelChannelId: '',
    categoryId: '',
    logChannelId: '',
    maxOpenPerUser: 1,
    closeDelaySeconds: 5,
    sendTranscriptDm: true,
    banner: '',
    // field.type: 'short' | 'paragraph' | 'payment' (wybór metody płatności)
    categories: [
      {
        id: 'zakup', label: 'Zakup', description: 'Kup produkt z naszej oferty.', icon: 'koszyk', priority: false,
        fields: [
          { id: 'produkt', label: 'Produkt', description: 'Co chcesz kupić?', type: 'short', min: 2, max: 100, placeholder: 'Np. Nitro Boost 1M' },
          { id: 'ilosc', label: 'Ilość', description: 'Ile sztuk?', type: 'short', max: 3, value: '1', validate: 'quantity' },
          { id: 'metoda', label: 'Metoda płatności', description: 'Jak chcesz zapłacić?', type: 'payment' },
        ],
      },
      {
        id: 'pomoc', label: 'Pomoc', description: 'Pytania o produkty i serwer.', icon: 'support',
        fields: [
          { id: 'temat', label: 'Temat', description: 'Krótko: czego dotyczy sprawa?', type: 'short', min: 3, max: 100 },
          { id: 'opis', label: 'Opis', description: 'Opisz sprawę – im więcej szczegółów, tym szybciej pomożemy.', type: 'paragraph', min: 10, max: 1000 },
        ],
      },
      {
        id: 'reklamacja', label: 'Reklamacja', description: 'Produkt nie działa? Skorzystaj z gwarancji.', icon: 'gwarancja',
        fields: [
          { id: 'produkt', label: 'Produkt', description: 'Który produkt reklamujesz?', type: 'short', min: 2, max: 100 },
          { id: 'opis', label: 'Co się stało?', description: 'Opisz problem i podaj datę zakupu.', type: 'paragraph', min: 10, max: 1000 },
        ],
      },
      {
        id: 'nagroda', label: 'Odbiór nagrody', description: 'Odbierz nagrodę z konkursu lub za zaproszenia.', icon: 'prezent', priority: false,
        fields: [
          { id: 'nagroda', label: 'Nagroda', description: 'Jaką nagrodę odbierasz?', type: 'short', min: 2, max: 100 },
          { id: 'skad', label: 'Skąd nagroda?', description: 'Np. konkurs z 24.12 albo zaproszenia.', type: 'short', min: 2, max: 100 },
        ],
      },
      {
        id: 'partnerstwo', label: 'Partnerstwo', description: 'Propozycja partnerstwa.', icon: 'partner', hidden: true, priority: false,
        fields: [
          { id: 'zaproszenie', label: 'Zaproszenie na serwer', description: 'Stałe zaproszenie, np. discord.gg/abc123', type: 'short', max: 100, validate: 'invite' },
          { id: 'osoby', label: 'Liczba osób', description: 'Ile osób jest na Twoim serwerze?', type: 'short', max: 7, validate: 'quantity' },
          { id: 'opis', label: 'Propozycja', description: 'Co proponujesz?', type: 'paragraph', min: 10, max: 1000 },
        ],
      },
      {
        id: 'odwolanie', label: 'Odwołanie od blacklisty', description: 'Odwołanie od blacklisty.', icon: 'zakaz', hidden: true, priority: false, allowBlacklisted: true,
        fields: [
          { id: 'opis', label: 'Dlaczego mamy zdjąć blokadę?', description: 'Opisz sytuację.', type: 'paragraph', min: 20, max: 1000 },
        ],
      },
    ],
    priorities: [
      { id: 'niski', label: 'Niski', description: 'Sprawa może poczekać.', icon: 'strzalka_dol' },
      { id: 'normalny', label: 'Normalny', description: 'Zwykła sprawa.', icon: 'strzalka_prawo', default: true },
      { id: 'wysoki', label: 'Wysoki', description: 'Pilna sprawa.', icon: 'ostrzezenie' },
    ],
  },

  // ─── Nasze produkty ─────────────────────────────────────────────────
  shop: {
    panelChannelId: '',
    banner: '',
    productsPerPage: 5,
    // Ceny i stany możesz też zmieniać w Panelu zarządzania (nadpisują te wartości).
    categories: [
      {
        id: 'nitro', label: 'Nitro', description: 'Nitro, boosty serwerów i dekoracje.', icon: 'nitro',
        subcategories: [
          { id: 'nitro_gift', label: 'Nitro Gift', description: 'Prezenty Nitro na Twoje konto.', icon: 'nitro', products: [
            { id: 'nitro_basic_1m', name: 'Nitro Basic 1M', duration: '1 miesiąc', price: 6.99, stock: 10 },
            { id: 'nitro_boost_1m', name: 'Nitro Boost 1M', duration: '1 miesiąc', price: 19.99, stock: 5 },
            { id: 'nitro_boost_1y', name: 'Nitro Boost 1Y', duration: '1 rok', price: 149.99, stock: 2 },
          ] },
          { id: 'server_boost', label: 'Server Boost', description: 'Boosty dla Twojego serwera.', icon: 'boost', products: [
            { id: 'boost_14x_1m', name: '14x Server Boost 1M', duration: '1 miesiąc', price: 24.99, stock: 3 },
          ] },
        ],
      },
      {
        id: 'streaming', label: 'Streaming', description: 'Filmy, seriale i muzyka.', icon: 'netflix',
        subcategories: [
          { id: 'filmy', label: 'Filmy i seriale', description: 'Netflix, Disney+, HBO Max.', icon: 'netflix', products: [
            { id: 'netflix_1m', name: 'Netflix Premium 1M', duration: '1 miesiąc', price: 12.99, stock: 8 },
            { id: 'disney_1m', name: 'Disney+ 1M', duration: '1 miesiąc', price: 9.99, stock: 4 },
            { id: 'hbo_1m', name: 'HBO Max 1M', duration: '1 miesiąc', price: 9.99, stock: 0 },
          ] },
          { id: 'muzyka', label: 'Muzyka', description: 'Spotify Premium.', icon: 'spotify', products: [
            { id: 'spotify_3m', name: 'Spotify Premium 3M', duration: '3 miesiące', price: 14.99, stock: 6 },
          ] },
        ],
      },
      {
        id: 'gry', label: 'Gry', description: 'Waluty i doładowania do gier.', icon: 'steam',
        subcategories: [
          { id: 'waluty', label: 'Waluty w grach', description: 'V-Bucks, Robux, Valorant Points.', icon: 'vbucks', products: [
            { id: 'vbucks_1000', name: '1 000 V-Bucks', duration: 'jednorazowo', price: 29.99, stock: 10 },
            { id: 'robux_800', name: '800 Robux', duration: 'jednorazowo', price: 34.99, stock: 10 },
            { id: 'vp_1000', name: '1 000 Valorant Points', duration: 'jednorazowo', price: 39.99, stock: 5 },
          ] },
        ],
      },
      {
        id: 'ai', label: 'AI i VPN', description: 'Asystenci AI i VPN-y.', icon: 'chatgpt',
        subcategories: [
          { id: 'asystenci', label: 'Asystenci AI', description: 'ChatGPT, Claude, Gemini.', icon: 'chatgpt', products: [
            { id: 'chatgpt_plus_1m', name: 'ChatGPT Plus 1M', duration: '1 miesiąc', price: 39.99, stock: 3 },
            { id: 'gemini_pro_12m', name: 'Gemini Pro 12M', duration: '12 miesięcy', price: 49.99, stock: 2 },
          ] },
          { id: 'vpn', label: 'VPN', description: 'Prywatność w sieci.', icon: 'nordvpn', products: [
            { id: 'nordvpn_1y', name: 'NordVPN 1Y', duration: '1 rok', price: 29.99, stock: 4 },
          ] },
        ],
      },
    ],
    // Rangi klientów nadawane automatycznie za sumę wydatków (przenoszone w Panelu klienta).
    clientRanks: [
      { roleId: '', minSpent: 50, label: 'Klient' },
      { roleId: '', minSpent: 250, label: 'Stały klient' },
      { roleId: '', minSpent: 1000, label: 'VIP' },
    ],
  },

  // ─── Legit checki i dzienne LC ──────────────────────────────────────
  legitcheck: {
    channelId: '',          // kanał opinii (+rep)
    dailyChannelId: '',     // kanał dziennego podsumowania LC (puste = kanał opinii)
    dailyTime: '23:55',     // godzina podsumowania (czas serwera bota)
    channelNameTemplate: 'opinie➜{count}', // nazwa kanału z licznikiem (puste = bez zmiany nazwy)
    banner: '',
  },

  // ─── Panele informacyjne ────────────────────────────────────────────
  staffPanel: { panelChannelId: '', banner: '' },        // Nasza kadra
  clientPanel: { panelChannelId: '', banner: '' },       // Panel klienta
  stats: { panelChannelId: '', refreshMinutes: 5 },       // Nasze statystyki
  payments: { panelChannelId: '', banner: '' },          // Metody płatności
  rules: {
    panelChannelId: '',
    banner: '',
    sections: [
      { title: 'Zakupy', lines: ['Płatność następuje **przed** realizacją zamówienia.', 'Produkt otrzymasz w tickecie albo w wiadomości prywatnej.', 'Zachowaj potwierdzenie płatności do końca gwarancji.'] },
      { title: 'Gwarancja', lines: ['Gwarancja obejmuje produkty oznaczone jako **z gwarancją**.', 'Reklamację zgłaszasz w tickecie **Reklamacja**.', 'Zmiana danych konta bez naszej zgody **unieważnia** gwarancję.'] },
      { title: 'Zachowanie', lines: ['Szanuj innych użytkowników i obsługę.', 'Próba oszustwa kończy się **blacklistą**.', 'Reklamowanie innych sklepów jest zabronione.'] },
    ],
  },

  // ─── Blacklista ─────────────────────────────────────────────────────
  blacklist: { channelId: '', banner: '' },

  // ─── Powitalnia ─────────────────────────────────────────────────────
  welcome: { channelId: '', banner: '', rulesChannelId: '', shopChannelId: '' },

  // ─── Weryfikacja ────────────────────────────────────────────────────
  verification: {
    panelChannelId: '',
    logChannelId: '',
    verifiedRoleId: '',
    unverifiedRoleId: '',
    rulesChannelId: '',
    minAccountAgeDays: 0,
    maxAttempts: 3,
    cooldownSeconds: 60,
    banner: '',
  },

  // ─── Zaznacz role (powiadomienia) ───────────────────────────────────
  roleSelect: {
    panelChannelId: '',
    banner: '',
    roles: [
      { roleId: '', label: 'Dostawy', description: 'Ping, gdy produkty wrócą na stan.', icon: 'dostawa' },
      { roleId: '', label: 'Promocje', description: 'Ping przy zniżkach i promocjach.', icon: 'hot' },
      { roleId: '', label: 'Konkursy', description: 'Ping przy nowych konkursach.', icon: 'giveaway' },
      { roleId: '', label: 'Ogłoszenia', description: 'Ping przy ważnych ogłoszeniach.', icon: 'ogloszenie' },
    ],
  },

  // ─── Zaproszenia ────────────────────────────────────────────────────
  invites: {
    panelChannelId: '',
    logChannelId: '',
    fakeAccountDays: 7, // konto młodsze niż tyle dni = zaproszenie „fałszywe”
    banner: '',
    rewards: [
      { invites: 5, reward: 'Nitro Basic 1M' },
      { invites: 15, reward: 'Nitro Boost 1M' },
    ],
  },

  // ─── Partnerstwa ────────────────────────────────────────────────────
  partnerships: {
    panelChannelId: '',     // panel „Chcesz partnerstwa?”
    channelId: '',          // kanał, na którym realizatorzy wstawiają reklamy
    logChannelId: '',
    makerRoleIds: [],       // realizatorzy partnerstw
    ratePerPartnership: 1.0, // zł za jedno partnerstwo (trafia do rozliczeń)
    duplicateDays: 7,       // ten sam serwer liczony raz na tyle dni
    banner: '',
    requirements: ['Minimum **100 osób** na serwerze.', 'Serwer zgodny z zasadami Discorda.', 'Nasza reklama na kanale partnerstw.'],
  },

  // ─── Rozliczenia ────────────────────────────────────────────────────
  settlements: {
    panelChannelId: '',
    requestsChannelId: '',  // kanał, na który trafiają prośby o wypłatę (dla administracji)
    minPayout: 10,
    sellerCommissionPercent: 0, // % od potwierdzonych zamówień dla sprzedawcy (0 = wyłączone)
    banner: '',
  },

  // ─── Panel zarządzania ──────────────────────────────────────────────
  adminPanel: { panelChannelId: '' },
};
