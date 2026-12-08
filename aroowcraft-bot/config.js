// ╭──────────────────────────────────────────────────────────╮
// │              Konfiguracja bota AroowCraft                 │
// ╰──────────────────────────────────────────────────────────╯
// Token bota trzymaj WYŁĄCZNIE w pliku .env (DISCORD_TOKEN).
// Nazwa serwera w nagłówku i stopce jest pobierana automatycznie z Discorda.
//
// Ikonki w tekstach: wpisz :nazwa: (np. :osoba:, :ticket:, :minecraft:),
// a bot podmieni ją na żółtą emotkę z assets/emojis. Pełna lista – README.md.

require('dotenv').config();

module.exports = {
  // ── Dane bota ─────────────────────────────────────────────
  token: process.env.DISCORD_TOKEN,

  // ID aplikacji (Developer Portal → General Information → Application ID)
  applicationId: process.env.APPLICATION_ID || 'WPISZ_ID_APLIKACJI',

  // ID serwera (PPM na serwer → Kopiuj ID serwera)
  guildId: process.env.GUILD_ID || 'WPISZ_ID_SERWERA',

  // Nazwa używana w logach i w wiadomościach wysyłanych poza serwerem (np. w DM).
  botName: 'AroowCraft',

  // Role obsługi ticketów (Helper, Moderator...). Administratorzy mają dostęp zawsze.
  staffRoleIds: ['ID_ROLI_SUPPORTU'],

  // ── Wygląd wiadomości (Components V2) ─────────────────────
  design: {
    // Emotka nagłówka. Nagłówek jest blokiem kodu – działa tylko emotka Unicode.
    headerEmoji: '🏹',
    // Ikonka stopki: nazwa ikonki z assets/emojis albo emotka '<:nazwa:id>'.
    footerIcon: 'minecraft',
    // Kolor paska kontenera – złoto-żółty, jak emotki.
    accentColor: 0xf2b408,
  },

  // ── Emotki ────────────────────────────────────────────────
  emojis: {
    // true = przy starcie bot sam wgrywa ikonki z assets/emojis jako emotki aplikacji.
    autoUpload: true,
    // Przedrostek nazw emotek aplikacji (np. ac_osoba).
    prefix: 'ac_',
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
    // 🎫 Tickety
    tickets: {
      enabled: true,
      categoryId: 'ID_KATEGORII_TICKETOW', // kategoria, w której powstają kanały ticketów
      logChannelId: 'ID_KANALU_LOGOW', // logi ticketów ('' = brak)
      maxOpenPerUser: 1,
      closeDelaySeconds: 10, // po ilu sekundach od zamknięcia kanał jest usuwany
      // Baner ticketów: ścieżka (np. 'assets/banners/tickety.png') albo link https:// ('' = bez baneru)
      banner: '',

      // Nazwy kanałów. Zmienne: {emoji} (emotka kategorii), {category}, {user} (nick z gry albo Discorda),
      // {staff} (kto przejął), {number}. Discord pozwala zmienić nazwę kanału 2 razy na 10 minut.
      channelNames: {
        open: '{emoji}︲{category}-{user}', // np. 🚨︲zglos-gracza-kacper-pl
        claimed: '🔒︲{staff}-{user}', // po przejęciu, np. 🔒︲drax-kacper-pl
      },

      // 🔔 Powiadom administrację – opcja w menu ticketu (klient i obsługa).
      notify: {
        roleIds: ['ID_ROLI_ADMINISTRACJI'], // kogo oznaczyć (role dostaną też dostęp do kanału)
        cooldownMinutes: 30, // jak często można wzywać administrację w jednym tickecie
      },

      // 📜 Transkrypt – zapis całej rozmowy w pliku HTML.
      transcript: {
        channelId: 'ID_KANALU_TRANSKRYPTOW', // tu trafia transkrypt po zamknięciu ('' = kanał logów)
        sendToOwner: true, // wyślij transkrypt klientowi w wiadomości prywatnej
        maxMessages: 1000, // maks. liczba wiadomości w transkrypcie
      },

      panelText: [
        '> :minecraft: ︲ **Potrzebujesz pomocy** na __AroowCraft__? Chcesz **zgłosić gracza** albo odwołać się od kary?',
        '> :strzalka: ︲ Wybierz kategorię z menu poniżej – administracja **odpisze najszybciej, jak się da**!',
      ],

      // Kategorie ticketów (maks. 25).
      //  icon – ikonka z assets/emojis, emoji – emotka Unicode w nazwie kanału
      // Pytania formularza (maks. 5 na kategorię):
      //  { id, label, description, placeholder, style: 'short'|'paragraph', required }
      //  { id, label, description, type: 'select', options: ['A', 'B'] }  ← lista wyboru
      // Pytanie o id 'nick' to nick z gry – trafia do nazwy kanału i podsumowania ticketu.
      categories: [
        {
          id: 'pomoc',
          label: 'Pomoc',
          icon: 'support',
          emoji: '❓',
          description: 'Masz problem albo pytanie?',
          questions: [
            { id: 'nick', label: 'Twój nick w grze', placeholder: 'np. Steve', style: 'short' },
            { id: 'tryb', label: 'Tryb / serwer', placeholder: 'np. Survival', style: 'short', required: false },
            { id: 'opis', label: 'Opisz problem', description: 'Co się stało? Im więcej szczegółów, tym szybciej pomożemy.', style: 'paragraph' },
          ],
        },
        {
          id: 'gracz',
          label: 'Zgłoś gracza',
          icon: 'zakaz',
          emoji: '🚨',
          description: 'Cheater, griefer albo oszust?',
          questions: [
            { id: 'nick', label: 'Twój nick w grze', placeholder: 'np. Steve', style: 'short' },
            { id: 'sprawca', label: 'Nick zgłaszanego gracza', style: 'short' },
            {
              id: 'powod',
              label: 'Powód zgłoszenia',
              type: 'select',
              options: ['Cheaty / X-Ray', 'Obraza / spam na czacie', 'Griefing / kradzież', 'Oszustwo przy wymianie', 'Inne'],
            },
            { id: 'opis', label: 'Co się stało?', description: 'Gdzie i kiedy? Opisz sytuację.', style: 'paragraph' },
            { id: 'dowody', label: 'Dowody', placeholder: 'Link: YouTube, Imgur, Streamable...', style: 'short', required: false },
          ],
        },
        {
          id: 'odwolanie',
          label: 'Odwołanie od kary',
          icon: 'mlotek',
          emoji: '🔨',
          description: 'Ban albo mute? Napisz odwołanie',
          questions: [
            { id: 'nick', label: 'Twój nick w grze', placeholder: 'np. Steve', style: 'short' },
            { id: 'kara', label: 'Rodzaj kary', type: 'select', options: ['Ban', 'Mute', 'Kick', 'Warn'] },
            { id: 'kto', label: 'Kto nadał karę?', placeholder: 'Nick administratora (jeśli wiesz)', style: 'short', required: false },
            { id: 'uzasadnienie', label: 'Dlaczego mamy zdjąć karę?', style: 'paragraph' },
          ],
        },
        {
          id: 'bug',
          label: 'Zgłoś błąd',
          icon: 'ostrzezenie',
          emoji: '🐛',
          description: 'Coś nie działa na serwerze?',
          questions: [
            { id: 'nick', label: 'Twój nick w grze', placeholder: 'np. Steve', style: 'short' },
            { id: 'gdzie', label: 'Gdzie występuje błąd?', placeholder: 'np. /spawn, sklep, komenda /home', style: 'short' },
            { id: 'opis', label: 'Opis błędu', style: 'paragraph' },
            { id: 'kroki', label: 'Jak go wywołać?', description: 'Krok po kroku (opcjonalnie).', style: 'paragraph', required: false },
          ],
        },
        {
          id: 'platnosci',
          label: 'Płatności i sklep',
          icon: 'koszyk',
          emoji: '🛒',
          description: 'Problem z zakupem rangi lub itemów?',
          questions: [
            { id: 'nick', label: 'Twój nick w grze', placeholder: 'np. Steve', style: 'short' },
            { id: 'zakup', label: 'Zakupiony produkt', placeholder: 'np. Ranga VIP', style: 'short' },
            { id: 'metoda', label: 'Metoda płatności', type: 'select', options: ['PaySafeCard', 'BLIK', 'Przelew', 'PayPal', 'SMS'] },
            { id: 'transakcja', label: 'ID transakcji / e-mail', style: 'short', required: false },
            { id: 'opis', label: 'Opis problemu', style: 'paragraph' },
          ],
        },
        {
          id: 'wspolpraca',
          label: 'Współpraca / Media',
          icon: 'partner',
          emoji: '🤝',
          description: 'YouTuber, streamer albo partner?',
          questions: [
            { id: 'nick', label: 'Twój nick w grze', placeholder: 'np. Steve', style: 'short', required: false },
            { id: 'link', label: 'Link do kanału / serwera', placeholder: 'https://youtube.com/@...', style: 'short' },
            { id: 'propozycja', label: 'Twoja propozycja', style: 'paragraph' },
          ],
        },
      ],
    },
  },
};
