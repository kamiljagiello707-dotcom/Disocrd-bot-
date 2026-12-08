// ╭──────────────────────────────────────────────────────────╮
// │              Konfiguracja bota SticExchange               │
// ╰──────────────────────────────────────────────────────────╯
// Token bota trzymaj WYŁĄCZNIE w pliku .env (DISCORD_TOKEN).
// Nazwa serwera w nagłówku i stopce jest pobierana automatycznie z Discorda.
//
// Ikonki w tekstach: wpisz :nazwa: (np. :osoba:, :blik:, :legit_check:),
// a bot podmieni ją na zieloną emotkę z assets/emojis. Pełna lista – README.md.

require('dotenv').config();

module.exports = {
  // ── Dane bota ─────────────────────────────────────────────
  token: process.env.DISCORD_TOKEN,

  // ID aplikacji (Developer Portal → General Information → Application ID)
  applicationId: process.env.APPLICATION_ID || 'WPISZ_ID_APLIKACJI',

  // ID serwera (PPM na serwer → Kopiuj ID serwera)
  guildId: process.env.GUILD_ID || 'WPISZ_ID_SERWERA',

  // Nazwa używana w logach, transkryptach i wiadomościach poza serwerem (np. w DM).
  botName: 'SticExchange',

  // Role exchangerów / obsługi – widzą wszystkie tickety, przejmują je i realizują wymiany.
  // Administratorzy mają dostęp zawsze.
  staffRoleIds: ['ID_ROLI_EXCHANGERA'],

  // ── Wygląd wiadomości (Components V2) ─────────────────────
  design: {
    // Emotka nagłówka. Nagłówek jest blokiem kodu – działa tylko emotka Unicode.
    headerEmoji: '💱',
    // Ikonka stopki: nazwa ikonki z assets/emojis albo emotka '<:nazwa:id>'.
    footerIcon: 'strzalki',
    // Kolor paska kontenera – szmaragdowa zieleń, jak emotki.
    accentColor: 0x18c470,
  },

  // ── Emotki ────────────────────────────────────────────────
  emojis: {
    // true = przy starcie bot sam wgrywa ikonki z assets/emojis jako emotki aplikacji.
    autoUpload: true,
    // Przedrostek nazw emotek aplikacji (np. sx_osoba).
    prefix: 'sx_',
    // Ręczne nadpisanie ikonek własnymi emotkami, np. osoba: '<:osoba:123456789012345678>'
    custom: {},
  },

  // ── Komendy slash ─────────────────────────────────────────
  commands: {
    registerOnStart: false, // true = rejestracja komend przy każdym starcie
    scope: 'guild', // 'guild' (od razu) lub 'global' (do ~1h)
  },

  // ── Baza danych ───────────────────────────────────────────
  dataDir: './data',

  // ── Funkcje ───────────────────────────────────────────────
  features: {
    // 🎫 Tickety wymian
    tickets: {
      enabled: true,
      categoryId: 'ID_KATEGORII_TICKETOW', // kategoria, w której powstają kanały ticketów
      logChannelId: 'ID_KANALU_LOGOW', // logi ticketów ('' = brak)
      maxOpenPerUser: 1,
      closeDelaySeconds: 10, // po ilu sekundach od zamknięcia kanał jest usuwany
      // Baner ticketów: ścieżka (np. 'assets/banners/tickety.png') albo link https:// ('' = bez baneru)
      banner: '',

      // Nazwy kanałów. Zmienne: {emoji} {category} {user} {staff} {from} {to} {code}
      // Discord pozwala zmienić nazwę kanału 2 razy na 10 minut.
      channelNames: {
        open: '{emoji}︲{category}-{user}', // np. ❓︲pomoc-kacper
        exchange: '💱︲{from}➔{to}-{user}', // ticket wymiany, np. 💱︲blik➔litecoin-kacper
        claimed: '🔒︲{staff}-{user}', // po przejęciu, np. 🔒︲drax-kacper
        completed: '✅︲zrealizowane-{user}', // po „Wymiana zrealizowana”
      },

      // Metody wymiany – lista w formularzu „Z czego” / „Na co” (maks. 25).
      //  icon – ikonka z assets/emojis
      //  crypto: true – kryptowaluta (grupa 'crypto' w prowizjach)
      //  roleIds – exchangerzy obsługujący tę metodę: dostają ping i dostęp do ticketu
      methods: [
        { id: 'blik', label: 'BLIK', icon: 'blik', roleIds: [] },
        { id: 'kod_blik', label: 'KOD BLIK', icon: 'blik', roleIds: [] },
        { id: 'paypal', label: 'PayPal', icon: 'paypal', roleIds: [] },
        { id: 'psc', label: 'PaySafeCard', icon: 'psc', roleIds: [] },
        { id: 'przelew', label: 'Przelew bankowy', icon: 'pln', roleIds: [] },
        { id: 'revolut', label: 'Revolut', icon: 'karta', roleIds: [] },
        { id: 'usdt', label: 'USDT', icon: 'usdt', crypto: true, roleIds: [] },
        { id: 'btc', label: 'Bitcoin', icon: 'bitcoin', crypto: true, roleIds: [] },
        { id: 'ltc', label: 'Litecoin', icon: 'litecoin', crypto: true, roleIds: [] },
        { id: 'eth', label: 'Ethereum', icon: 'ethereum', crypto: true, roleIds: [] },
        { id: 'sol', label: 'Solana', icon: 'solana', crypto: true, roleIds: [] },
      ],

      // Waluty w formularzu wymiany.
      currencies: [
        { id: 'PLN', label: 'Polski złoty', icon: 'pln' },
        { id: 'EUR', label: 'Euro', icon: 'eur' },
        { id: 'USD', label: 'Dolar amerykański', icon: 'usd' },
      ],

      // 💸 Prowizje – z nich bot liczy „Otrzymasz” w tickecie.
      // ⚠️ To PRZYKŁADOWE stawki – wpisz swoje.
      fees: {
        default: 6, // % – gdy para metod nie ma własnej stawki
        minimum: { PLN: 1.8, EUR: 0.5, USD: 0.5 }, // minimalna prowizja w danej walucie
        // Stawki w % dla pary „z czego>na co”. Zamiast id metody możesz wpisać
        // 'crypto' (każda kryptowaluta) albo '*' (dowolna metoda). Wygrywa najdokładniejsza para.
        pairs: {
          'blik>crypto': 7,
          'blik>paypal': 6,
          'kod_blik>*': 8,
          'paypal>*': 8,
          'psc>*': 15,
          'crypto>*': 4,
        },
      },

      // 🔔 Powiadamianie exchangerów
      notify: {
        roleIds: ['ID_ROLI_EXCHANGERA'], // ping, gdy metoda nie ma własnych ról
        pingOnOpen: true, // ping exchangerów od razu po otwarciu ticketu wymiany
        remindAfterMinutes: 15, // brak przejęcia po tym czasie → przypomnienie z przyciskiem „Powiadom exchangerów”
        cooldownMinutes: 15, // jak często klient może wzywać exchangerów
      },

      // 📜 Transkrypt – zapis całej rozmowy w pliku HTML.
      transcript: {
        channelId: 'ID_KANALU_TRANSKRYPTOW', // tu trafia transkrypt po zamknięciu ('' = kanał logów)
        sendToOwner: true, // wyślij transkrypt klientowi w wiadomości prywatnej
        maxMessages: 2000, // maks. liczba wiadomości w transkrypcie
      },

      // Po Legit Checku klienta ticket zamyka się sam po tylu sekundach (0 = zostaje otwarty).
      closeAfterLcSeconds: 60,

      panelText: [
        '> :strzalki: ︲ Chcesz **wymienić środki**, potrzebujesz **pomocy** albo chcesz __dołączyć do zespołu__?',
        '> :tarcza: ︲ Każda wymiana ma **ID transakcji**, a prowizję liczymy __od razu__ w tickecie.',
        '',
        '> :strzalka: ︲ __Wybierz__ kategorię z listy poniżej, aby **stworzyć ticket**!',
      ],

      // Kategorie ticketów (maks. 25).
      //  icon – ikonka z assets/emojis, emoji – emotka Unicode w nazwie kanału
      //  exchange: true – ticket wymiany (metody, kwota, „Wymiana zrealizowana”, Legit Check)
      // Pytania formularza (maks. 5 na kategorię):
      //  { id, label, description, placeholder, style: 'short'|'paragraph', required }
      //  { id, label, description, type: 'select', options: ['A', 'B'] }  ← lista wyboru
      //  { id, label, type: 'method' }                                    ← lista metod wymiany
      //  { id, label, type: 'currency' }                                  ← lista walut
      // Kategoria wymiany (exchange: true) musi mieć pytania o id: waluta, kwota, from, to.
      categories: [
        {
          id: 'wymiana',
          label: 'Wymiana',
          icon: 'strzalki',
          emoji: '💱',
          exchange: true,
          description: 'BLIK, PayPal, PSC, przelew albo krypto',
          questions: [
            { id: 'waluta', label: 'Waluta', type: 'currency', description: 'Wybierz walutę, w której podajesz kwotę.' },
            { id: 'kwota', label: 'Kwota', description: 'Wpisz kwotę w walucie wybranej powyżej.', placeholder: 'np. 150', style: 'short' },
            { id: 'from', label: 'Z czego', type: 'method', description: 'Wybierz metodę, z której wysyłasz środki.' },
            { id: 'to', label: 'Na co', type: 'method', description: 'Wybierz metodę, na którą chcesz dostać środki.' },
            {
              id: 'dane',
              label: 'Dodatkowe informacje',
              description: 'Opcjonalnie: sieć krypto, kraj konta, termin...',
              placeholder: 'np. USDT w sieci TRC20',
              style: 'paragraph',
              required: false,
            },
          ],
        },
        {
          id: 'pomoc',
          label: 'Pomoc',
          icon: 'support',
          emoji: '❓',
          description: 'Pytanie o kurs, limity albo działanie wymian',
          questions: [
            { id: 'temat', label: 'Temat', placeholder: 'np. Jaki jest kurs USDT?', style: 'short' },
            { id: 'opis', label: 'Opisz sprawę', style: 'paragraph' },
          ],
        },
        {
          id: 'reklamacja',
          label: 'Reklamacja',
          icon: 'reklamacja',
          emoji: '📝',
          description: 'Problem z wymianą? Podaj ID transakcji',
          questions: [
            { id: 'kod', label: 'ID transakcji', description: 'Znajdziesz je w tickecie i transkrypcie.', placeholder: 'np. SX-7K2Q9M', style: 'short' },
            { id: 'opis', label: 'Co poszło nie tak?', style: 'paragraph' },
          ],
        },
        {
          id: 'wspolpraca',
          label: 'Współpraca',
          icon: 'partner',
          emoji: '🤝',
          description: 'Partnerstwo albo zostań exchangerem',
          questions: [
            { id: 'rodzaj', label: 'Rodzaj współpracy', type: 'select', options: ['Partnerstwo serwerów', 'Chcę zostać exchangerem', 'Inne'] },
            { id: 'opis', label: 'Opisz propozycję', style: 'paragraph' },
          ],
        },
      ],
    },

    // ✅ Legit Check – wiadomości klientów zostają na kanale, bot pilnuje formatu i liczy LC.
    legitcheck: {
      enabled: true,
      channelId: 'ID_KANALU_LEGIT_CHECK',
      banner: '', // baner panelu ze wzorem, np. 'assets/banners/legit-check.png'
      keyword: '+rep', // wiadomość LC musi zaczynać się od tego słowa
      // Wzór LC. Zmienne: {exchanger} {from} {to} {amount}
      // Strzałkę można wpisać jako →, ->, > albo „na”. Kwota w nawiasie [ ].
      template: '+rep {exchanger} {from} → {to} [{amount}]',
      // Licznik LC w nazwie kanału ('' = bez licznika). Zmienna: {count}
      // Nazwa zmienia się najwyżej raz na 5 minut (limit Discorda).
      channelName: '✅︲legit-check→{count}',
      startCount: 0, // od ilu liczyć, jeśli kanał ma już Legit Checki sprzed bota
      stickyPanel: true, // panel ze wzorem zawsze na dole kanału
      invalidDeleteSeconds: 15, // po ilu sekundach znika podpowiedź o złym formacie
      panelText: ['> :legit_check: ︲ **Wymiana zakończona?** Wystaw __Legit Checka__ – gotowy wzór dostaniesz w **tickecie**.'],
    },
  },
};
