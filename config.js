// Konfiguracja bota. Token jest tylko w pliku .env (DISCORD_TOKEN).
// Nazwy serwera tu nie ma: bot zawsze pobiera ją z Discorda.
// W tekstach możesz pisać :nazwa: – bot podmieni to na emotkę z assets/emojis.

module.exports = {
  clientId: '',          // ID aplikacji (Developer Portal → General Information)
  guildId: '',           // ID serwera
  botName: 'Community Bot',

  // Emotka nagłówka stoi w bloku kodu, gdzie emotki własne się nie wyświetlają,
  // dlatego nagłówki używają emotek Unicode.
  headerEmoji: '💬',
  footerEmoji: ':gwiazda:',
  accentColor: 0xc0c4cc, // srebrny, pod kolor zestawu ikon
  emojiPrefix: 'cb_',    // prefiks emotek aplikacji (np. cb_ticket)

  // Zapasowe emotki Unicode, gdy brakuje pliku PNG w assets/emojis.
  emojiFallbacks: {
    gwiazda: '⭐', ticket: '🎫', weryfikacja: '✅', tarcza: '🛡️', tak: '✅', nie: '❌',
    support: '🎧', osoba: '👤', osoby: '👥', czat: '💬', lista: '📋', olowek: '✏️',
    info: 'ℹ️', zegar: '🕒', kalendarz: '📅', klodka_zamknieta: '🔒', klodka_otwarta: '🔓',
    folder: '📁', plus: '➕', mlotek: '🔨', ostrzezenie: '⚠️', strzalka_prawo: '➡️',
    hashtag: '#️⃣', partner: '🤝', pytajnik: '❓', reklamacja: '📢', koperta: '✉️',
    klucz: '🔑', konto: '🪪', paragon: '🧾', zakaz: '⛔', link: '🔗', dzwonek: '🔔',
    strzalka_dol: '⬇️', regulamin: '📜', machanie: '👋', pinezka: '📌', klepsydra: '⏳',
  },

  // ─── Funkcja: Tickety ───────────────────────────────────────────────
  tickets: {
    panelChannelId: '',   // kanał z panelem ticketów (bot sam wyśle i odświeża panel)
    categoryId: '',       // kategoria, w której powstają kanały ticketów
    logChannelId: '',     // kanał logów (otwarcie, zamknięcie, transkrypt)
    staffRoleIds: [],     // role obsługi
    maxOpenPerUser: 1,
    closeDelaySeconds: 5,
    sendTranscriptDm: true,
    banner: '',           // link https://… albo plik, np. assets/banners/tickety.png
    categories: [
      {
        id: 'pomoc',
        label: 'Pomoc',
        description: 'Pytania i problemy związane z serwerem.',
        icon: 'support',
        fields: [
          { id: 'temat', label: 'Temat', description: 'Krótko: czego dotyczy sprawa?', style: 'short', min: 3, max: 100, placeholder: 'Np. nie widzę kanału' },
          { id: 'opis', label: 'Opis', description: 'Opisz problem. Im więcej szczegółów, tym szybciej pomożemy.', style: 'paragraph', min: 10, max: 1000 },
        ],
      },
      {
        id: 'zgloszenie',
        label: 'Zgłoszenie użytkownika',
        description: 'Zgłoś osobę, która łamie regulamin.',
        icon: 'reklamacja',
        reportUser: true, // w formularzu pojawi się wybór zgłaszanej osoby
        fields: [
          { id: 'opis', label: 'Co się stało?', description: 'Opisz sytuację i podaj kanał, na którym do niej doszło.', style: 'paragraph', min: 10, max: 1000 },
          { id: 'dowody', label: 'Dowody', description: 'Linki do zrzutów ekranu lub wiadomości (opcjonalnie).', style: 'paragraph', required: false, max: 500 },
        ],
      },
      {
        id: 'wspolpraca',
        label: 'Współpraca',
        description: 'Partnerstwa i propozycje współpracy.',
        icon: 'partner',
        fields: [
          { id: 'zaproszenie', label: 'Zaproszenie na serwer', description: 'Stałe zaproszenie, np. discord.gg/abc123', style: 'short', max: 100, validate: 'invite' },
          { id: 'opis', label: 'Propozycja', description: 'Opisz, co proponujesz.', style: 'paragraph', min: 10, max: 1000 },
        ],
      },
      {
        id: 'inne',
        label: 'Inne',
        description: 'Sprawy, które nie pasują do pozostałych kategorii.',
        icon: 'pytajnik',
        fields: [
          { id: 'temat', label: 'Temat', description: 'Krótko: czego dotyczy sprawa?', style: 'short', min: 3, max: 100 },
          { id: 'opis', label: 'Opis', description: 'Opisz swoją sprawę.', style: 'paragraph', min: 10, max: 1000 },
        ],
      },
    ],
    priorities: [
      { id: 'niski', label: 'Niski', description: 'Sprawa może poczekać.', icon: 'strzalka_dol' },
      { id: 'normalny', label: 'Normalny', description: 'Zwykła sprawa.', icon: 'strzalka_prawo', default: true },
      { id: 'wysoki', label: 'Wysoki', description: 'Pilna sprawa.', icon: 'ostrzezenie' },
    ],
  },

  // ─── Funkcja: Weryfikacja ───────────────────────────────────────────
  verification: {
    panelChannelId: '',   // kanał z panelem weryfikacji (bot sam wyśle i odświeża panel)
    logChannelId: '',     // kanał logów weryfikacji (puste = bez logów)
    verifiedRoleId: '',   // rola nadawana po weryfikacji
    unverifiedRoleId: '', // rola nadawana po wejściu i zdejmowana po weryfikacji (puste = wyłączone)
    rulesChannelId: '',   // kanał regulaminu – link w panelu (puste = bez linku)
    minAccountAgeDays: 0, // minimalny wiek konta w dniach (0 = wyłączone)
    maxAttempts: 3,       // błędne odpowiedzi przed blokadą
    cooldownSeconds: 60,  // czas blokady po wyczerpaniu prób
    banner: '',
  },
};
