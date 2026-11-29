// 🛍️ Vinted Shop ︲ USTAWIENIA BOTA
// Kanały i role możesz zostawić puste – komenda /setup sama zbuduje serwer i zapamięta ID.
// Wpisz ID tutaj tylko wtedy, gdy chcesz użyć swoich istniejących kanałów / ról.
// Po zmianie wystarczy restart bota.

module.exports = {
  shopName: 'Vinted Shop',
  shopEmoji: '🛍️',
  currency: 'zł',

  // kolory pasków przy panelach
  colors: {
    main: 0x09b1ba, // turkus Vinted
    ok: 0x2ecc71,
    warn: 0xf5b700,
    danger: 0xe03a3e,
    dark: 0x2b2d31,
    orange: 0xf06a1d,
    xmas: 0xe52830,
  },

  // ── kanały (puste = z /setup) ──
  channels: {
    regulamin: '',
    powitania: '',
    katalog: '',
    produkty: '',
    opinie: '',
    klient: '',
    tickety: '',
    blacklista: '',
    oszusci: '',
    konkursy: '',
    panelProduktow: '', // prywatny – dodawanie produktów
    zgloszenia: '', // prywatny – zgłoszenia oszustów do sprawdzenia
    logi: '', // prywatny – transkrypty i logi
  },
  categories: {
    tickety: '', // kategoria, w której tworzą się tickety
  },
  // ── role (puste = z /setup) ──
  roles: {
    obsluga: '', // zespół – widzi tickety i panel produktów
    klient: '', // dostaje się po pierwszym zakupie
    zweryfikowany: '', // po akceptacji regulaminu
    dropy: '', // powiadomienia o nowych produktach
    blacklista: '', // osoby z blacklisty
  },
  staffRoleIds: [], // dodatkowe role zespołu, np. ['123456789012345678']

  // ── zakupy ──
  payments: [
    { emoji: '📱', name: 'BLIK' },
    { emoji: '🏦', name: 'Przelew' },
    { emoji: '💳', name: 'PayPal' },
    { emoji: '🎟️', name: 'Paysafecard' },
    { emoji: '🪙', name: 'Krypto' },
  ],
  delivery: [
    { emoji: '📦', name: 'InPost Paczkomat' },
    { emoji: '🚚', name: 'Kurier' },
    { emoji: '📮', name: 'Poczta Polska' },
    { emoji: '🤝', name: 'Odbiór osobisty' },
  ],

  // ── tickety ──
  tickets: {
    maxOpen: 2, // ile ticketów naraz może mieć jedna osoba
    hours: '10:00 – 22:00',
    categories: {
      zakup: { emoji: '🛒', label: 'Zakup produktu', desc: 'Kupno z katalogu albo na zamówienie' },
      pytanie: { emoji: '💬', label: 'Pytanie', desc: 'Rozmiar, stan, wysyłka – pytaj śmiało' },
      reklamacja: { emoji: '📦', label: 'Problem z zamówieniem', desc: 'Paczka, zwrot, reklamacja' },
      wspolpraca: { emoji: '🤝', label: 'Współpraca', desc: 'Hurt, partnerstwo, reklama' },
    },
    // przypomnienia w ticketach
    reminders: {
      staffAfterMin: 20, // klient czeka tyle minut bez odpowiedzi → przycisk „Zawołaj obsługę”
      clientAfterH: 12, // obsługa odpisała, klient milczy → przypomnienie dla klienta (+ PV)
      closeWarnAfterH: 24, // dalej cisza po przypomnieniu → ostrzeżenie o zamknięciu
      closeAfterWarnH: 2, // po ostrzeżeniu → automatyczne zamknięcie
      unpaidAfterH: 3, // „czeka na płatność” → przypomnienie o płatności
      callCooldownMin: 15, // jak często klient może wołać obsługę
    },
  },

  // ── poziomy lojalności (suma zakupów) ──
  loyalty: [
    { emoji: '🌱', name: 'Nowy klient', min: 0, perk: 'Witamy w gronie klientów!' },
    { emoji: '🥉', name: 'Brąz', min: 100, perk: '-3% na kolejne zakupy', roleId: '' },
    { emoji: '🥈', name: 'Srebro', min: 300, perk: '-5% na kolejne zakupy', roleId: '' },
    { emoji: '🥇', name: 'Złoto', min: 700, perk: '-8% i pierwszeństwo przy dropach', roleId: '' },
    { emoji: '💎', name: 'Diament', min: 1500, perk: '-12% i prywatne dropy', roleId: '' },
  ],

  opinions: {
    cooldownHours: 12,
    onlyClients: false, // true = opinię wystawi tylko ktoś z zakupem albo rolą Klient
    counterInName: true, // licznik w nazwie kanału, np. „⭐・opinie-128”
  },

  // ── regulamin (panel z akceptacją) ──
  rules: [
    { emoji: '🤝', title: 'Szacunek', text: 'Bez obrażania, spamu i reklam innych serwerów.' },
    { emoji: '🛒', title: 'Zakupy', text: 'Każdy zakup tylko przez ticket. Płatność przed wysyłką, chyba że ustalimy inaczej.' },
    { emoji: '📦', title: 'Wysyłka', text: 'Wysyłamy w ciągu 1–2 dni roboczych od płatności. Numer przesyłki dostaniesz w tickecie.' },
    { emoji: '↩️', title: 'Reklamacje', text: 'Problem z paczką zgłaszasz do 7 dni od odbioru – ze zdjęciami.' },
    { emoji: '🚨', title: 'Oszustwa', text: 'Próba oszustwa = blacklista. Fałszywe zgłoszenia też.' },
  ],

  // Token bota – najlepiej w pliku .env (TOKEN=...)
  token: '',
};
