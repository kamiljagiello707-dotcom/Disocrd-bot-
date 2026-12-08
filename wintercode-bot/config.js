// ╭──────────────────────────────────────────────────────────╮
// │              Konfiguracja bota WinterCode                 │
// ╰──────────────────────────────────────────────────────────╯
// Token bota trzymaj WYŁĄCZNIE w pliku .env (DISCORD_TOKEN).
// Nazwa serwera w nagłówku i stopce jest pobierana automatycznie z Discorda.
//
// Ikonki w tekstach: wpisz :nazwa: (np. :osoba:, :ticket:, :strzalka:),
// a bot podmieni ją na emotkę z assets/emojis. Pełna lista – README.md.

require('dotenv').config();

module.exports = {
  // ── Dane bota ─────────────────────────────────────────────
  token: process.env.DISCORD_TOKEN,

  // ID aplikacji (Developer Portal → General Information → Application ID)
  applicationId: process.env.APPLICATION_ID || 'WPISZ_ID_APLIKACJI',

  // ID serwera (PPM na serwer → Kopiuj ID serwera)
  guildId: process.env.GUILD_ID || 'WPISZ_ID_SERWERA',

  // Nazwa używana w logach i w wiadomościach wysyłanych poza serwerem.
  botName: 'WinterCode',

  // Role obsługi (realizacja zamówień, tickety). Administratorzy mają dostęp zawsze.
  staffRoleIds: ['ID_ROLI_OBSLUGI'],

  // ── Wygląd wiadomości (Components V2) ─────────────────────
  design: {
    // Emotka nagłówka. Nagłówek jest blokiem kodu – działa tylko emotka Unicode.
    headerEmoji: '❄️',
    // Ikonka stopki: nazwa ikonki z assets/emojis (np. 'logo') albo emotka '<:nazwa:id>'.
    footerIcon: 'logo',
    // Kolor paska kontenera – lodowy błękit z logo WinterCode.
    accentColor: 0x5dadec,
  },

  // ── Emotki ────────────────────────────────────────────────
  emojis: {
    // true = przy starcie bot sam wgrywa ikonki z assets/emojis jako emotki aplikacji
    // (Developer Portal → Emojis). Wgrywa tylko brakujące – kolejne starty są szybkie.
    autoUpload: true,
    // Przedrostek nazw emotek aplikacji (np. wc_osoba).
    prefix: 'wc_',
    // Ręczne nadpisanie ikonek własnymi emotkami, np.:
    //   osoba: '<:osoba:123456789012345678>',
    //   strzalka: '<a:strzalka:123456789012345678>',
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
  // Klucz = nazwa funkcji. `enabled: false` wyłącza funkcję.
  // `banner` przyjmuje ścieżkę do pliku (np. 'assets/banners/tickety.png') albo link https://.
  features: {
    // 🎫 Tickety z systemem Legit Check
    tickets: {
      enabled: true,
      categoryId: 'ID_KATEGORII_TICKETOW', // kategoria kanałów ticketów
      logChannelId: 'ID_KANALU_LOGOW', // logi ticketów ('' = brak)
      maxOpenPerUser: 1,
      closeDelaySeconds: 5, // po ilu sekundach od zamknięcia kanał jest usuwany
      closeAfterLcSeconds: 30, // to samo po wystawieniu Legit Checka (czas na przeczytanie podsumowania)
      banner: 'assets/banners/tickety.png',
      // Nazwy kanałów ticketów. Zmienne: {emoji} (emotka kategorii), {category}, {user} (klient),
      // {staff} (kto przejął), {number}. Discord pozwala zmienić nazwę kanału 2 razy na 10 minut –
      // kolejna zmiana wykona się sama, gdy minie limit.
      channelNames: {
        open: '{emoji}︲{category}-{user}', // np. 🛒︲zamowienie-kacper
        claimed: '🔒︲{staff}-{user}', // po przejęciu, np. 🔒︲snowdev-kacper
        completed: '✅︲zrealizowane-{user}', // po „Oznacz jako zrealizowane”
      },
      panelText: [
        '> :koszyk: ︲ **Chcesz bota, skrypt albo stronę?** A może potrzebujesz __pomocy z kodem__?',
        '> :strzalka: ︲ Wybierz kategorię z menu poniżej – resztą **zajmiemy się my**!',
      ],
      // Kategorie ticketów (maks. 25).
      //  icon – ikonka z assets/emojis, emoji – emotka Unicode w nazwie kanału,
      //  sale: true – ticket zamówienia (opcja „Zrealizowane” + Legit Check)
      // Pytania formularza (maks. 5 na kategorię):
      //  { id, label, description, placeholder, style: 'short'|'paragraph', required }
      //  { id, label, description, type: 'select', options: ['A', 'B'] }  ← lista wyboru
      categories: [
        {
          id: 'zamowienie',
          label: 'Zamówienie',
          icon: 'bot',
          emoji: '🛒',
          description: 'Zamów bota, skrypt lub stronę',
          sale: true,
          questions: [
            {
              id: 'usluga',
              label: 'Co chcesz zamówić?',
              description: 'Wybierz rodzaj usługi.',
              type: 'select',
              options: ['Bot Discord', 'Strona WWW', 'Skrypt / automatyzacja', 'Poprawki w kodzie', 'Inne'],
            },
            {
              id: 'opis',
              label: 'Opis projektu',
              description: 'Co ma robić bot / skrypt? Im więcej szczegółów, tym lepiej.',
              placeholder: 'np. bot z ticketami, weryfikacją i powitaniami...',
              style: 'paragraph',
            },
            { id: 'budzet', label: 'Budżet', placeholder: 'np. 100 zł', style: 'short', required: false },
            { id: 'termin', label: 'Termin', placeholder: 'np. do końca tygodnia', style: 'short', required: false },
            {
              id: 'platnosc',
              label: 'Metoda płatności',
              type: 'select',
              options: ['BLIK', 'PayPal', 'PaySafeCard', 'Kryptowaluty'],
            },
          ],
        },
        {
          id: 'pomoc',
          label: 'Pomoc techniczna',
          icon: 'support',
          emoji: '🛠️',
          description: 'Problem z botem lub kodem?',
          questions: [
            { id: 'temat', label: 'Temat', placeholder: 'np. Bot nie odpowiada na komendy', style: 'short' },
            {
              id: 'opis',
              label: 'Opis problemu',
              description: 'Co się dzieje i kiedy? Co już próbowałeś?',
              style: 'paragraph',
            },
            {
              id: 'blad',
              label: 'Treść błędu / fragment kodu',
              placeholder: 'Wklej błąd z konsoli (opcjonalnie)',
              style: 'paragraph',
              required: false,
            },
          ],
        },
        {
          id: 'pytanie',
          label: 'Pytanie',
          icon: 'pytajnik',
          emoji: '❓',
          description: 'Masz pytanie do administracji?',
          questions: [{ id: 'pytanie', label: 'Twoje pytanie', style: 'paragraph' }],
        },
        {
          id: 'wspolpraca',
          label: 'Współpraca',
          icon: 'partner',
          emoji: '🤝',
          description: 'Chcesz nawiązać współpracę?',
          questions: [
            { id: 'link', label: 'Link do serwera / projektu', placeholder: 'https://discord.gg/...', style: 'short' },
            { id: 'propozycja', label: 'Propozycja', style: 'paragraph' },
          ],
        },
      ],
    },

    // ✅ Legit Check
    legitcheck: {
      enabled: true,
      channelId: 'ID_KANALU_LEGIT_CHECK',
      banner: 'assets/banners/legit-check.png',
      keyword: '+rep', // wiadomość LC musi zaczynać się od tego słowa
      // Wzór LC. Zmienne: {seller} {product} {price} {payment}
      // Kwota i metoda płatności w nawiasach [ ], np. +rep @realizator Bot Discord [150 PLN] [BLIK]
      template: '+rep {seller} {product} [{price}] [{payment}]',
      deleteOriginal: true, // usuwa wiadomość klienta i wysyła ją w ładnej formie
      stickyPanel: true, // panel z instrukcją zawsze na dole kanału
      invalidDeleteSeconds: 15, // po ilu sekundach znika podpowiedź o złym formacie
      panelText: [
        '> :legit_check: ︲ **Zamówienie zrealizowane?** Wystaw __Legit Checka__ – pokaż innym, że **WinterCode** dowozi!',
        '> :strzalka: ︲ Gotowy wzór z Twoimi danymi dostaniesz w **tickecie**.',
      ],
    },

    // 👋 Powitalnia
    welcome: {
      enabled: true,
      channelId: 'ID_KANALU_POWITAN',
      rulesChannelId: 'ID_KANALU_REGULAMINU', // przycisk „Regulamin” ('' = bez przycisku)
      verificationChannelId: 'ID_KANALU_WERYFIKACJI', // przycisk „Weryfikacja” ('' = bez przycisku)
      banner: 'assets/banners/powitalnia.png',
      // Zmienne: {user} {username} {server} {memberCount}
      // Powitanie (obok avatara)
      message: [
        '> :machanie: ︲ **Hejka** {user}! Miło Cię u nas __widzieć__!',
        '> :iskry: ︲ **Fajnie**, że jesteś na **{server}**. Rozgość się!',
      ],
      // Mała szara linia pod powitaniem ('' = brak)
      reminder: '-# :pinezka: ︲ **Przypominamy**, że łamanie __regulaminu__ może skończyć się karą.',
      // Blok z przyciskami regulaminu i weryfikacji
      rulesText: [
        '### :regulamin: ︲ Sprawdź nasz regulamin',
        'Zanim otworzysz __ticket__, zajrzyj do **regulaminu** i zweryfikuj się.',
      ],
    },

    // 🛡️ Weryfikacja (przycisk nadaje rolę)
    verification: {
      enabled: true,
      roleId: 'ID_ROLI_ZWERYFIKOWANY',
      removeRoleId: '', // rola zabierana po weryfikacji ('' = brak)
      banner: 'assets/banners/weryfikacja.png',
      message: [
        '> :weryfikacja: ︲ **Kliknij** przycisk poniżej i odblokuj __wszystkie kanały__ serwera!',
        '> :strzalka: ︲ Weryfikując się, akceptujesz **regulamin** WinterCode.',
      ],
    },

    // 💰 Cennik (pozycje dodajesz komendą /cennik)
    pricing: {
      enabled: true,
      banner: 'assets/banners/cennik.png',
      // Kategoria ticketu otwieranego po wybraniu usługi z cennika ('' = bez zamawiania)
      orderCategory: 'zamowienie',
      panelText: [
        '> :cena: ︲ **Boty Discord, strony i skrypty** – sprawdź nasze __aktualne ceny__!',
        '> :strzalka: ︲ Wybierz kategorię z menu, a pokażemy Ci **pełny cennik**.',
      ],
    },

    // ⭐ Opinie
    reviews: {
      enabled: true,
      channelId: 'ID_KANALU_OPINII', // tu trafiają opinie (i tu wyślij panel)
      banner: 'assets/banners/opinie.png',
      cooldownHours: 24, // jak często jedna osoba może wystawić opinię (0 = bez limitu)
      stickyPanel: true, // panel „Wystaw opinię” zawsze pod ostatnią opinią
      // Dodatkowe oceny w formularzu (maks. 2) – ocena ogólna jest wybierana z menu na panelu.
      ratings: [
        { id: 'czas', label: 'Czas realizacji', icon: 'zegar' },
        { id: 'kontakt', label: 'Kontakt z realizatorem', icon: 'czat' },
      ],
      panelText: [
        '> :opinie: ︲ **Byłeś u nas klientem?** Zostaw __opinię__ – pomagasz innym i nam! :serce:',
        '> :olowek: ︲ Wybierz ocenę z menu poniżej i opisz swoje wrażenia.',
      ],
    },
  },
};
