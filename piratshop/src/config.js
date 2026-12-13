// 🏴‍☠️ PiratShop︲CAŁA konfiguracja i wszystkie teksty bota
// Zmieniasz tylko ten plik (i .env). Dane klientów i zamówień siedzą w MongoDB – nie w plikach.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// W tekstach działają wstawki w klamrach, np. {user}, {kwota} – bot podmienia je sam.
// Zasada wyglądu: w tekstach NIE MA zwykłych emotek – wszystkie ikonki to złote emotki z folderu emotki/.

const env = process.env;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'PiratShop',
  brandEmoji: '🏴‍☠️', // emotka w kategoriach i zapasowa w nagłówku (w ramce z kodem własne <:x:id> się nie pokazują)
  color: 0xf5a524, // kolor paska przy wiadomościach (pirackie złoto)
  year: 2026, // rok w stopce (null = bieżący)
  header: {
    tryb: 'fality', // **```👤PiratShop × PANEL KLIENTA```** – emotka zależy od panelu (klucz = tytuł małymi literami)
    emojis: {
      'panel klienta': '👤', 'twój profil': '👤', 'historia zakupów': '📜', 'topka klientów': '👑', 'twój nick mc': '⛏️', 'przenieś dane': '⚓',
      'nowy zakup': '🛒', 'zakup anulowany': '🔁', 'panel zarządzania': '⚙️', 'karta klienta': '🔍', statystyki: '📊', 'level up': '🚀', setup: '⚙️',
    },
  },
  brandText: 'PiratShop', // marka w tekście, stopce, nagłówku i kategoriach
  brandHeader: 'PiratShop',
  botNick: 'PıratShop︲Bot', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany
  channelLetters: { e: 'ɛ', E: 'Ɛ', i: 'ı' }, // podmiana liter w nazwach kanałów („panɛl·klıɛnta”)
  channelLettersStart: true,
  brandStyle: 'plain',
  titleStyle: 'caps', // tytuł w nagłówku zwykłymi WIELKIMI literami
  sep: '︲', // separator emotka︲tekst – po KAŻDEJ emotce (w tekście, przyciskach, menu, kanałach)
  quoteArrow: true, // każda linia akapitu zaczyna się złotą strzałką
  ctaGray: true, // wezwanie do akcji szarym tekstem (-#) na końcu panelu
  sepTight: true, // separator bez spacji dookoła („Emotka︲Tekst”) – pilnuje tego jedno miejsce w kodzie
  emojiWRamce: true, // gdyby gdzieś trafiła zwykła emotka – dostaje ramkę `…`
  footerMode: 'fality', // stopka „logo・PiratShop © 2026”
  footerSmall: true,
  sekcja: '###',
  menuOpisy: false, // opcje menu bez opisów (czyściej)
  channelPrefix: 'ǀǀ', // początek nazw kanałów („ǀǀ👤︲panɛl·klıɛnta”)
  channelSep: '︲',
  channelSpace: '',
  timezone: 'Europe/Warsaw',
  currency: 'PLN',

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Zwykłe emoji to tylko zapas – bot przy starcie podmienia je na ZŁOTE emotki z folderu emotki/ (emotki aplikacji).
  emojis: {
    logo: '🏴‍☠️', arrow: '➡️', strzalka: '➡️', diament: '💎', kilof: '⛏️', dolar: '💲', serwer: '🧱', kotwica: '⚓', skrzynia: '🧰', mapa: '🗺️',
    cart: '🛒', money: '💵', user: '👤', users: '👥', info: 'ℹ️', number: '🔢', time: '⏰', calendar: '📅', star: '⭐', ok: '✅', no: '❌',
    chart: '📊', crown: '👑', medal: '🏅', rocket: '🚀', key: '🔑', lock: '🔒', unlock: '🔓', trash: '🗑️', pencil: '✏️', settings: '⚙️',
    search: '🔍', scroll: '📜', refresh: '🔁', warn: '⚠️', plus: '➕', minus: '➖', left: '⬅️', right: '➡️', gift: '🎁', package: '📦', fire: '🔥',
  },
  appEmojis: {
    enabled: true,
    prefix: 'ps_',
    files: {
      logo: 'logo', arrow: 'arrow', strzalka: 'strzalka', diament: 'diament', kilof: 'kilof', dolar: 'dolar', serwer: 'serwer', kotwica: 'kotwica',
      skrzynia: 'skrzynia', mapa: 'mapa', cart: 'koszyk', money: 'kasa', user: 'osoba', users: 'members', info: 'info', number: 'zwoj', time: 'zegar',
      calendar: 'kalendarz', star: 'gwiazda', ok: 'check', no: 'x', chart: 'statystyki', crown: 'korona', medal: 'medal', rocket: 'rakieta',
      key: 'klodka_otwarta', lock: 'klodka', unlock: 'klodka_otwarta', trash: 'zakaz', pencil: 'olowek', settings: 'ustawienia', search: 'lupa',
      scroll: 'zwoj', refresh: 'odswiez', warn: 'ostrzezenie', plus: 'pos_plus', minus: 'zakaz', left: 'strzalka', right: 'strzalka', gift: 'prezent',
      package: 'paczka', fire: 'rakieta',
    },
  },

  // ───────────── BANERY ─────────────
  // Ścieżka do pliku (od folderu bota) albo link https://… – pusty = bez banera. Rozmiar 1200×400.
  banners: {
    klient: 'assets/banner-klient.png',
    admin: 'assets/banner-admin.png',
  },

  // ───────────── STATUS BOTA (zmienia się co 60 s, liczby prosto z bazy) ─────────────
  status: ['{klienci} klientów na pokładzie', '{zamowienia} zrealizowanych zamówień', 'Skarby MC tylko w {nazwa}!'],
  statusEvery: 60,

  // ───────────── KLIENCI ─────────────
  // serwery i tryby do wyboru przy dodawaniu zakupu (max 25) – „Inny” wpisujesz ręcznie w polu produktu
  serwery: ['Anarchia LifeSteal', 'Anarchia BoxPvP', 'Minestar Survival', 'Rapy LifeSteal', 'PykMC BoxPvP'],
  // rangi za wydaną kwotę (PLN) – nadają się i zdejmują same; klient ma zawsze tylko najwyższą
  ranks: [
    { key: 'rank1', name: 'Majtek', min: 50, color: 0xfde68a },
    { key: 'rank2', name: 'Bosman', min: 200, color: 0xfbbf24 },
    { key: 'rank3', name: 'Kapitan', min: 500, color: 0xf59e0b },
    { key: 'rank4', name: 'Legenda Mórz', min: 1000, color: 0xb45309 },
  ],
  klienci: {
    naStrone: 5, // ile zakupów na jednej stronie historii
    topka: 10, // ile osób w topce
    kluczGodz: 24, // ile godzin ważny jest klucz przenoszenia danych
    powiadomKlienta: true, // PV do klienta po dodaniu zakupu przez obsługę
    maxKwota: 100000, // największa kwota jednego zakupu (PLN) – ochrona przed literówką
  },

  // ───────────── /setup ─────────────
  setup: {
    roles: [
      { key: 'admin', name: 'Administracja', color: 0xb45309, hoist: true },
      { key: 'seller', name: 'Sprzedawca', color: 0xf5a524, hoist: true },
      { key: 'client', name: 'Klient', color: 0xfef3c7, hoist: true },
    ],
    categories: [
      { key: 'sklep', name: 'Sklep', channels: [{ key: 'client', emoji: '👤', name: 'panel klienta', type: 'public' }] },
      {
        key: 'zarzad',
        name: 'Administracja',
        private: true,
        channels: [
          { key: 'admin', emoji: '⚙️', name: 'panel zarządzania', type: 'staff' },
          { key: 'logs', emoji: '📁', name: 'logi', type: 'admin' },
        ],
      },
    ],
    panels: { client: 'client', admin: 'admin' }, // panel → kanał
  },

  // ───────────── TEKSTY ─────────────
  texts: {
    client: {
      title: 'Panel Klienta',
      p1: '**Ciekawi Cię**, ile już __wydałeś__ na **PiratShop**? A może chcesz zobaczyć **topkę** najlepszych __piratów__?',
      cta: '**Wybierz** opcję z menu __**poniżej**__ i sprawdź swój __skarbiec__!',
      placeholder: '💡︲Wybierz, Co Chcesz Sprawdzić!',
      profile: 'Twój Profil',
      history: 'Historia Zakupów',
      top: 'Topka Klientów',
      nick: 'Twój Nick MC',
      transfer: 'Przenieś Dane',
      profileP1: '**Tak wygląda** Twój skarbiec w **PiratShop** - wszystko liczy się __samo__!',
      historyP1: '**Twoje zakupy** - od __najnowszego__.',
      topP1: '**Najwięksi piraci** naszego sklepu - __wbijesz__ do topki?',
      maxRank: '**Masz najwyższą** rangę - jesteś __Legendą Mórz__!',
      noOrders: '**Jeszcze** nic u nas nie __kupiłeś__ - pierwszy skarb czeka na Ciebie!',
      noTop: '**Topka** jest jeszcze __pusta__ - bądź pierwszy!',
      noNick: 'nie podpięty',
      nickP1: '**Podepnij** swój nick z __Minecrafta__ - obsługa od razu wie, komu **wysłać** zakup.',
      nickSaved: '**Zapisane!** Twój nick MC to {nick}.',
      nickBad: 'Ups, coś tu nie gra - nick MC ma __3-16 znaków__: litery, cyfry i `_`.',
      transferP1: '**Zmieniasz konto** na Discordzie? **Przenieś** historię zakupów i rangę __na nowe konto__.',
      transferP2: '**Na starym** koncie kliknij __Wygeneruj Klucz__, a **na nowym** - __Użyj Klucza__ i wklej go.',
      transferWarn: 'Klucz działa **{godz} h** i tylko __raz__ - nikomu go nie dawaj!',
      keyNew: '**Twój klucz** przenoszenia - skopiuj go i użyj na __nowym koncie__:',
      keyNothing: 'Nie masz jeszcze **żadnych zakupów** - nie ma czego __przenosić__.',
      keyDeleted: 'Klucz **usunięty** - już nie zadziała.',
      keyNone: 'Nie masz **aktywnego** klucza.',
      keyBad: 'Ten klucz jest **zły** albo __wygasł__ - wygeneruj nowy na starym koncie.',
      keySelf: 'To klucz z **tego samego** konta - użyj go na __nowym__.',
      keyDone: '**Gotowe!** Przeniesiono {zakupy} na to konto - ranga i topka __przeliczone__.',
      keyDm: '**Twoje dane** z PiratShop zostały __przeniesione__ na konto {user}. To nie Ty? **Pisz do administracji!**',
    },
    admin: {
      title: 'Panel Zarządzania',
      p1: '**Dodawaj** i __anuluj__ zakupy klientów - profil, ranga i topka **liczą się same**.',
      cta: '**Wybierz**, co chcesz zrobić __**poniżej**__ • aktualizacja {czas}',
      placeholder: '⚙️︲Wybierz, Co Chcesz Zrobić!',
      add: 'Dodaj Zakup',
      cancel: 'Anuluj Zakup',
      check: 'Sprawdź Klienta',
      stats: 'Statystyki',
      refresh: 'Odśwież Panele',
      added: '**Dodane!** {kod} dla {user} - {kwota}.',
      cancelled: '**Anulowane!** {kod} - {kwota} zeszło z konta {user}.',
      notFound: 'Nie ma zamówienia {kod} - albo jest __już anulowane__.',
      badAmount: 'Ups, coś tu nie gra - kwotę wpisz __liczbą__, np. `25` albo `19,99` (max {max}).',
      badUser: 'Ups - **wybierz** klienta z listy (nie bota).',
      refreshed: '**Odświeżone!** Panele mają __świeże__ dane.',
      newOrderDm: '**Dzięki za zakup!** Twoje zamówienie {kod} jest __zrealizowane__ - sprawdź je w {panel}.',
    },
    levelUp: '**Level up!** {user} wbił rangę {ranga} - dzięki, że płyniesz z nami!',
    errors: {
      noPerm: 'Hola hola - to **tylko dla __obsługi__**.',
      noAdmin: 'Hola hola - to **tylko dla __administracji__**.',
      generic: 'Ups, **coś się wysypało** - spróbuj __za chwilę__, a jak dalej nie działa, pisz do administracji.',
      noDb: 'Baza danych **chwilowo nie odpowiada** - spróbuj __za minutę__.',
      noSetup: 'Najpierw **odpal** __/setup__ - brakuje kanałów albo ról.',
    },
  },
};
