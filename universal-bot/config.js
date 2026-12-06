// ╭──────────────────────────────────────────────────────────╮
// │                  Konfiguracja bota                        │
// ╰──────────────────────────────────────────────────────────╯
// Token bota trzymaj WYŁĄCZNIE w pliku .env (DISCORD_TOKEN).
// Nazwa serwera w nagłówku i stopce jest pobierana automatycznie z Discorda.

require('dotenv').config();

module.exports = {
  // ── Dane bota ─────────────────────────────────────────────
  token: process.env.DISCORD_TOKEN,

  // ID aplikacji (Developer Portal → General Information → Application ID)
  applicationId: process.env.APPLICATION_ID || 'WPISZ_ID_APLIKACJI',

  // ID serwera, na którym działa bot (PPM na serwer → Kopiuj ID serwera)
  guildId: process.env.GUILD_ID || 'WPISZ_ID_SERWERA',

  // Nazwa bota – używana w logach oraz jako nazwa „serwera” w wiadomościach
  // wysyłanych poza serwerem (np. w wiadomościach prywatnych).
  botName: 'LeafShop',

  // Role obsługi (sprzedawcy / support). Administratorzy mają dostęp zawsze.
  staffRoleIds: ['ID_ROLI_OBSLUGI'],

  // ── Design wiadomości (Components V2) ─────────────────────
  design: {
    // Domyślna emotka nagłówka. Nagłówek jest blokiem kodu, więc używaj
    // emotek Unicode (emotka serwerowa w bloku kodu wyświetli się jako tekst).
    // Każda funkcja może ustawić własną emotkę nagłówka.
    headerEmoji: '🍃',

    // Emotka stopki – może być serwerowa, np. '<:logo:123456789012345678>'
    // albo animowana '<a:logo:123456789012345678>'. Pusty tekst = brak emotki.
    footerEmoji: '🍃',

    // Kolor paska kontenera, np. 0x5865f2. null = domyślny wygląd bez paska.
    accentColor: 0x3ba55d,
  },

  // ── Komendy slash ─────────────────────────────────────────
  commands: {
    // true = bot rejestruje komendy sam przy każdym starcie
    registerOnStart: false,
    // 'guild' = komendy tylko na serwerze guildId (działają od razu)
    // 'global' = komendy na wszystkich serwerach (propagacja do ~1h)
    scope: 'guild',
  },

  // ── Baza danych ───────────────────────────────────────────
  // Katalog z plikami JSON (po jednym na funkcję).
  dataDir: './data',

  // ── Ustawienia funkcji ────────────────────────────────────
  // Klucz = nazwa funkcji (pole `name` w features/<funkcja>/index.js).
  // `enabled: false` wyłącza funkcję bez usuwania jej kodu.
  // Pozostałe pola trafiają do funkcji jako ctx.settings.
  // Pola zdjęć (image) przyjmują link https://... albo ścieżkę do pliku, np. 'assets/banner.png'.
  features: {
    // 🎫 Tickety z systemem Legit Check
    tickets: {
      enabled: true,
      categoryId: 'ID_KATEGORII_TICKETOW', // kategoria, w której powstają kanały ticketów
      logChannelId: 'ID_KANALU_LOGOW',     // logi otwarcia / zamknięcia / LC ('' = brak)
      maxOpenPerUser: 1,
      closeDelaySeconds: 5,
      panelImage: '',
      panelText: [
        'Potrzebujesz pomocy lub chcesz coś kupić?',
        'Wybierz kategorię poniżej – otworzymy dla Ciebie prywatny ticket.',
      ],
      // Kategorie ticketów. `sale: true` = ticket sprzedaży (opcja „Zrealizowane” + LC).
      // Pytanie z `discountCode: true` sprawdza kod z nagród za boosty.
      categories: [
        {
          id: 'zakup',
          label: 'Zakup',
          emoji: '🛒',
          description: 'Chcesz coś kupić? Złóż zamówienie.',
          sale: true,
          questions: [
            { id: 'produkt', label: 'Produkt', placeholder: 'np. Konto Premium 30 dni', style: 'short' },
            { id: 'ilosc', label: 'Ilość', placeholder: 'np. 1', style: 'short' },
            { id: 'platnosc', label: 'Metoda płatności', placeholder: 'BLIK / PSC / PayPal / Krypto', style: 'short' },
            { id: 'kod', label: 'Kod rabatowy (opcjonalnie)', placeholder: 'np. LEAF-AB12CD', style: 'short', required: false, discountCode: true },
          ],
        },
        {
          id: 'pomoc',
          label: 'Pomoc',
          emoji: '🆘',
          description: 'Masz problem lub pytanie?',
          questions: [
            { id: 'temat', label: 'Temat', placeholder: 'np. Problem z zamówieniem', style: 'short' },
            { id: 'opis', label: 'Opis', placeholder: 'Opisz dokładnie, w czym możemy pomóc...', style: 'paragraph' },
          ],
        },
        {
          id: 'partnerstwo',
          label: 'Partnerstwo',
          emoji: '🤝',
          description: 'Chcesz nawiązać współpracę?',
          questions: [
            { id: 'serwer', label: 'Link do serwera', placeholder: 'https://discord.gg/...', style: 'short' },
            { id: 'opis', label: 'Propozycja', placeholder: 'Opisz swoją propozycję...', style: 'paragraph' },
          ],
        },
      ],
      // Legit Check
      lc: {
        channelId: 'ID_KANALU_LC', // kanał, na którym klienci wystawiają LC
        // Wymagany fragment wiadomości LC ('' = każda wiadomość klienta zamyka ticket)
        keyword: '+rep',
        // Wzór LC wysyłany w tickecie. Zmienne: {seller} {product} {price} {customer}
        template: '+rep {seller} | {product} | {price}',
      },
    },

    // ✅ Weryfikacja (przycisk nadaje rolę)
    verification: {
      enabled: true,
      roleId: 'ID_ROLI_ZWERYFIKOWANY',
      removeRoleId: '', // rola zabierana po weryfikacji ('' = brak)
      image: '',
      message: [
        'Witaj na serwerze! Aby uzyskać dostęp do kanałów, kliknij przycisk poniżej.',
        '',
        '> Klikając, akceptujesz regulamin serwera.',
      ],
    },

    // 👋 Powitalnia
    welcome: {
      enabled: true,
      channelId: 'ID_KANALU_POWITAN',
      image: '',
      // Zmienne: {user} {username} {server} {memberCount}
      message: [
        'Hej {user}, witaj na **{server}**! 🍃',
        '',
        '> Jesteś naszym **{memberCount}.** członkiem.',
        '> Zapoznaj się z regulaminem i zajrzyj do naszych produktów!',
      ],
    },

    // 🛍️ Nasze produkty
    products: {
      enabled: true,
      image: '',
      orderCategory: 'zakup', // kategoria ticketu otwieranego przy zamówieniu produktu
      description: 'Wybierz produkt z listy poniżej, aby złożyć zamówienie.',
    },

    // 💎 Nagrody za boosty
    boosts: {
      enabled: true,
      channelId: 'ID_KANALU_PODZIEKOWAN',
      image: '',
      discountPercent: 10,
      codePrefix: 'LEAF',
      codeValidDays: 30, // 0 = bezterminowo
    },

    // ⛔ Blacklista (blokuje tickety, zamówienia i konkursy)
    blacklist: {
      enabled: true,
      logChannelId: '',
    },

    // 🎉 Konkursy
    giveaways: {
      enabled: true,
      pingRoleId: '', // rola oznaczana przy starcie konkursu ('' = brak)
    },
  },
};
