// ╭──────────────────────────────────────────────────────────╮
// │  Bottly™ – WSZYSTKO do zmiany jest tutaj                 │
// │  marka • kolor • role • kanały • teksty • ceny • czasy   │
// ╰──────────────────────────────────────────────────────────╯
// Kwoty zawsze w GROSZACH: 4999 = 49.99 PLN.
// Klucze ikon (np. 'bot', 'kasa') to pliki z folderu emotki/ – bot wgrywa je sam.

module.exports = {
  // ─── Marka ────────────────────────────────────────────────
  marka: {
    nazwa: 'Bottly™', // w nagłówkach idzie WIELKIMI: BOTTLY™
    stylizowana: 'Bσttly™', // stopka i tekst
    emoji: '🤖', // zwykłe emoji do nagłówków w ramce
    prefiksEmotek: 'bt', // emotki aplikacji: bt_bot, bt_kasa, …
    kolor: 0x8b6cff,
    kolorOk: 0x3ba55c,
    kolorErr: 0xed4245,
    waluta: 'PLN',
    strefa: 'Europe/Warsaw',
    status: ['🎫 {otwarte} otwartych ticketów', '✅ {lc} Legit Checków', '🤖 Boty Discord na zamówienie'],
  },

  // ─── Role (tworzy /setup) ─────────────────────────────────
  role: {
    obsluga: { nazwa: 'Obsługa', emoji: '🛠️', kolor: 0x8b6cff },
    klient: { nazwa: 'Klient', emoji: '💎', kolor: 0x5bc0ff },
    zweryfikowany: { nazwa: 'Zweryfikowany', emoji: '✅', kolor: 0x99aab5 },
  },
  // Rangi za wydaną kaskę (nadawane same po każdym zamówieniu)
  rangi: [
    { klucz: 'braz', nazwa: 'Brąz', emoji: '🥉', od: 5000, kolor: 0xcd7f32 },
    { klucz: 'srebro', nazwa: 'Srebro', emoji: '🥈', od: 20000, kolor: 0xc0c0c0 },
    { klucz: 'zloto', nazwa: 'Złoto', emoji: '🥇', od: 50000, kolor: 0xffc83d },
    { klucz: 'diament', nazwa: 'Diament', emoji: '💠', od: 100000, kolor: 0x4fd1ff },
  ],

  // ─── Kategorie i kanały (tworzy /setup) ───────────────────
  // dostep: info (czyta każdy zweryfikowany) • lc (piszą zweryfikowani) • weryfikacja • admin • logi
  kategorie: {
    info: { nazwa: 'INFORMACJE', emoji: '📌' },
    sklep: { nazwa: 'SKLEP', emoji: '🤖' },
    tickety: { nazwa: 'TICKETY', emoji: '🎫' },
    admin: { nazwa: 'ADMINISTRACJA', emoji: '🔒' },
  },
  kanaly: {
    weryfikacja: { nazwa: 'weryfikacja', emoji: '🛡️', kategoria: 'info', dostep: 'weryfikacja' },
    powitalnia: { nazwa: 'powitalnia', emoji: '👋', kategoria: 'info', dostep: 'info' },
    statystyki: { nazwa: 'dzienne-lc', emoji: '📊', kategoria: 'info', dostep: 'info' },
    cennik: { nazwa: 'gotowe-boty', emoji: '🤖', kategoria: 'sklep', dostep: 'info' },
    tickety: { nazwa: 'tickety', emoji: '🎫', kategoria: 'sklep', dostep: 'info' },
    platnosci: { nazwa: 'płatności', emoji: '💳', kategoria: 'sklep', dostep: 'info' },
    lc: { nazwa: 'legit-checki', emoji: '✅', kategoria: 'sklep', dostep: 'lc', licznik: true },
    klient: { nazwa: 'panel-klienta', emoji: '👛', kategoria: 'sklep', dostep: 'info' },
    admin: { nazwa: 'panel-admina', emoji: '⚙️', kategoria: 'admin', dostep: 'admin' },
    log_tickety: { nazwa: 'logi-tickety', emoji: '🎫', kategoria: 'admin', dostep: 'logi' },
    log_transkrypty: { nazwa: 'logi-transkrypty', emoji: '📄', kategoria: 'admin', dostep: 'logi' },
    log_zamowienia: { nazwa: 'logi-zamówienia', emoji: '💵', kategoria: 'admin', dostep: 'logi' },
    log_lc: { nazwa: 'logi-lc', emoji: '✅', kategoria: 'admin', dostep: 'logi' },
    log_oceny: { nazwa: 'logi-oceny', emoji: '⭐', kategoria: 'admin', dostep: 'logi' },
    log_powiadomienia: { nazwa: 'logi-powiadomienia', emoji: '🔔', kategoria: 'admin', dostep: 'logi' },
    log_system: { nazwa: 'logi-system', emoji: '🧩', kategoria: 'admin', dostep: 'logi' },
  },

  // ─── Tickety ──────────────────────────────────────────────
  tickety: {
    limitOtwartych: 1, // ile otwartych ticketów naraz na osobę
    cooldownS: 30, // przerwa między otwieraniem ticketów
    usunKanalPoS: 6, // po zamknięciu
    przypomnijPoH: 24, // klient milczy X h po odpowiedzi obsługi → przypomnienie
    zamknijPoH: 72, // klient milczy X h → auto zamknięcie
    odpisujemyW: '15 min', // pokazywane, dopóki bot nie policzy realnego czasu
    // szare zdanie na karcie ticketu zmienia się z etapem zamówienia
    ctaEtap: {
      do_zaplaty: '**Zapłać** i daj __znać__ tutaj!',
      oplacone: '**Kodzimy** Twojego bota - __daj nam chwilę__!',
      zrealizowane: 'Po **+rep** ticket __zamknie się sam__!',
    },
    // Pytania: max 5 na formularz, pytanie max 6 słów, placeholder = przykład
    typy: [
      {
        id: 'zamowienie',
        label: 'Zamów Bota',
        tytul: 'ZAMÓWIENIE',
        opis: 'Bot pod Twój pomysł',
        ikona: 'kod',
        emoji: '💻',
        kanal: 'zamówienie',
        platnosc: true,
        cta: '**Opisz** pomysł dokładnie - **wycena** wpadnie __tutaj__!',
        pytania: [
          { id: 'bot', label: 'Jaki bot chcesz?', placeholder: 'np. Bot do ticketów z LC', max: 100 },
          { id: 'funkcje', label: 'Co ma umieć?', placeholder: 'np. tickety, transkrypty, oceny, logi', styl: 'dlugi', max: 1000 },
          { id: 'budzet', label: 'Jaki masz budżet?', placeholder: 'np. 100 PLN', max: 30, wymagane: false },
          { id: 'termin', label: 'Na kiedy?', placeholder: 'np. do piątku', max: 40, wymagane: false },
          { id: 'metoda', label: 'Jak zapłacisz?', typ: 'metoda' },
        ],
      },
      {
        id: 'gotowy',
        label: 'Kup Gotowca',
        tytul: 'GOTOWY  BOT',
        opis: 'Bot z cennika od ręki',
        ikona: 'koszyk',
        emoji: '🛒',
        kanal: 'zakup',
        platnosc: true,
        cta: '**Zapłać** i daj __znać__ - **bot** wjedzie od razu!',
        pytania: [
          { id: 'produkt', label: 'Który bot?', typ: 'produkt' },
          { id: 'serwer', label: 'Na jaki serwer?', placeholder: 'np. discord.gg/twojserwer', max: 100, wymagane: false },
          { id: 'metoda', label: 'Jak zapłacisz?', typ: 'metoda' },
        ],
      },
      {
        id: 'pomoc',
        label: 'Pomoc Z Botem',
        tytul: 'POMOC',
        opis: 'Coś nie śmiga w bocie',
        ikona: 'terminal',
        emoji: '🛠️',
        kanal: 'pomoc',
        platnosc: false,
        cta: '**Wrzuć** screena błędu - **ogarniemy** to __szybciej__!',
        pytania: [
          { id: 'bot', label: 'Który bot?', placeholder: 'np. Bot Ticketów', max: 60 },
          { id: 'problem', label: 'Co nie działa?', placeholder: 'np. panel nie odpowiada po restarcie', styl: 'dlugi', max: 1000 },
        ],
      },
      {
        id: 'pytanie',
        label: 'Pytanie',
        tytul: 'PYTANIE',
        opis: 'Zapytaj, zanim kupisz',
        ikona: 'czat',
        emoji: '💬',
        kanal: 'pytanie',
        platnosc: false,
        cta: '**Odpiszemy** __najszybciej__, jak się da!',
        pytania: [{ id: 'pytanie', label: 'O co chcesz zapytać?', placeholder: 'np. czy bot działa na 2 serwerach?', styl: 'dlugi', max: 1000 }],
      },
    ],
  },

  // ─── Powiadomienia (przycisk w tickecie) ──────────────────
  powiadomienia: {
    przycisk: 'Zawołaj tych jebańców', // jedyne miejsce z tą nazwą
    cooldownMin: 15, // jak często można wołać
    pvDoObslugi: true, // PV do przejmującego (albo do całej obsługi, max 10 osób)
  },

  // ─── Legit Checki ─────────────────────────────────────────
  lc: {
    wymagajRoliKlient: true, // +rep tylko z rolą Klient (daje ją „Zrealizuj”)
    cooldownS: 60,
    zamknijTicketPoS: 20, // po +rep ticket zamyka się sam
    autoLc: true, // brak +rep po X h od realizacji → bot wystawia Auto LC z danych zamówienia
    autoLcPoH: 24,
  },

  // ─── Płatności ────────────────────────────────────────────
  // prowizja w % doliczana do ceny • dane: pokazywane klientowi po wycenie (puste = nie pokazuj)
  platnosci: [
    { id: 'blik', nazwa: 'BLIK', ikona: 'blik', emoji: '📱', prowizja: 0, dane: '' },
    { id: 'przelew', nazwa: 'Przelew', ikona: 'przelew', emoji: '🏦', prowizja: 0, dane: '' },
    { id: 'paypal', nazwa: 'PayPal', ikona: 'paypal', emoji: '💲', prowizja: 5, dane: '' },
    { id: 'psc', nazwa: 'PaySafeCard', ikona: 'psc', emoji: '🧾', prowizja: 15, dane: '' },
    { id: 'krypto', nazwa: 'Krypto', ikona: 'krypto', emoji: '🪙', prowizja: 0, dane: '' },
  ],

  // ─── Gotowe boty (cennik) ─────────────────────────────────
  // opis: 2–5 słów (w menu) • funkcje: pigułki na karcie • custom: otwiera ticket „Zamów Bota”
  produkty: [
    { id: 'tickety', nazwa: 'Bot Ticketów', ikona: 'ticket', emoji: '🎫', cena: 4999, realizacja: '24h', opis: 'Tickety, transkrypty i oceny', funkcje: ['Tickety', 'Transkrypty', 'Oceny', 'Logi'] },
    { id: 'lc', nazwa: 'Bot Legit Checków', ikona: 'rep', emoji: '👍', cena: 2999, realizacja: '24h', opis: 'Legit checki z licznikiem', funkcje: ['+rep', 'Licznik LC', 'Dzienne LC', 'Auto LC'] },
    { id: 'weryfikacja', nazwa: 'Bot Weryfikacji', ikona: 'tarcza', emoji: '🛡️', cena: 1999, realizacja: '12h', opis: 'Captcha i auto rola', funkcje: ['Captcha', 'Auto Rola', 'Logi'] },
    { id: 'ekonomia', nazwa: 'Bot Ekonomii', ikona: 'kasa', emoji: '💵', cena: 5999, realizacja: '2 dni', opis: 'Waluta, sklep i ranking', funkcje: ['Waluta', 'Sklep', 'Ranking', 'Daily'] },
    { id: 'sklep', nazwa: 'Bot Sklepu All-In-One', ikona: 'paczka', emoji: '📦', cena: 14999, realizacja: '3 dni', opis: 'Cały sklep w jednym', funkcje: ['Tickety', 'LC', 'Cennik', 'Płatności', 'Panel Klienta'] },
    { id: 'custom', nazwa: 'Bot Na Zamówienie', ikona: 'kod', emoji: '💻', cena: 9999, realizacja: '3-7 dni', opis: 'Twój pomysł, nasz kod', funkcje: ['Dowolne Funkcje', 'Twój Wygląd'], custom: true, od: true },
  ],
  wZestawie: ['Konfiguracja', 'Wsparcie 30 Dni'],

  // ─── Weryfikacja ──────────────────────────────────────────
  weryfikacja: {
    wlaczona: true, // true = bez roli Zweryfikowany widać tylko #weryfikacja
  },

  // ─── Teksty (krótko! limity w README) ─────────────────────
  teksty: {
    tickety: {
      zaczepka: '**Chcesz kupić** bota albo **potrzebujesz** __pomocy__?',
      cta: '**Wybierz** kategorię __**poniżej**__!',
      placeholder: 'Wybierz, czego potrzebujesz...',
    },
    cennik: {
      zaczepka: '**Szukasz bota** na __swój serwer__? **Mamy gotowce**!',
      cta: '**Wybierz** bota __**poniżej**__!',
      placeholder: 'Wybierz bota...',
    },
    platnosci: {
      zaczepka: '**Płać tak**, jak Ci __wygodnie__!',
      cta: 'Ile wyjdzie? **Kliknij** __**poniżej**__!',
    },
    lc: {
      zaczepka: '**Kupiłeś** u nas? **Wystaw** __Legit Checka__!',
      cta: 'Po **+rep** ticket __zamknie się sam__!',
    },
    statystyki: {
      zaczepka: '**Ile dziś** __poszło__? **Liczby** nie kłamią!',
      cta: '**Wystaw** swojego **+rep** __na kanale LC__!',
    },
    klient: {
      zaczepka: '**Chcesz zobaczyć**, ile __kaski__ u nas **wydałeś**?',
      cta: '**Wybierz** opcję __**poniżej**__!',
    },
    admin: {
      zaczepka: '**Cały sklep** __w jednym miejscu__.',
      cta: '**Wybierz** opcję __**poniżej**__.',
    },
    weryfikacja: {
      zaczepka: '**Hej!** **Zweryfikuj się** i odblokuj __cały serwer__!',
      cta: '**Kliknij** przycisk __**poniżej**__!',
      przycisk: 'Kliknij, aby się zweryfikować!',
    },
    // Odpowiedzi (1 zdanie, max 10 słów)
    odp: {
      brakUprawnien: 'Hola hola! To **tylko dla __administracji__**.',
      blad: 'Ups, **coś się wysypało**! Spróbuj __za chwilę__.',
      wolniej: (kiedy) => `Wolniej! Możesz znowu ${kiedy}.`,
    },
  },
};
