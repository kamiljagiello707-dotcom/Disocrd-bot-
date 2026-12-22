// 💧 FastBuy™︲CAŁA konfiguracja i wszystkie teksty paneli
// Zmieniasz tylko ten plik (i .env). Dane (checki, werdykty, oszuści, tickety, LC, sprzedawcy, rozliczenia…) siedzą w MongoDB.
// ID kanałów i ról możesz zostawić puste – /setup sam je utworzy i zapisze w bazie (kolekcja guilds).
// Teksty na serwerze są po angielsku (firmowo), komentarze po polsku. Wstawki w klamrach, np. {when} – bot podmienia sam.

const env = process.env;

// 🏖️ wakacyjne emotki: klucz = nazwa pliku w emotki/ (np. emotki/legit.png), po prawej zwykłe emoji na zapas
const IKONY = {
  logo: '💧', arrow: '»', next: '➡️', ok: '✅', no: '❌', info: 'ℹ️', question: '❓', plus: '➕', legit: '✅', warn: '⚠️', ban: '⛔',
  user: '👤', person: '🙋', users: '👥', bot: '🤖', id: '🪪',
  bag: '🛍️', money: '💵', dolar: '💲', card: '💳', blik: '📱', paypal: '🅿️', ltc: '🪙', crypto: '🪙', psc: '🎟️', revolut: '💳', bank: '🏦',
  package: '🧳', castle: '🏰', time: '⏰', calendar: '📅', chart: '📊', list: '📋', scroll: '📜', refresh: '🔁', map: '🗺️', compass: '🧭', globe: '🌍',
  settings: '⚙️', search: '🔎', binoculars: '🔭', pencil: '✏️', lock: '🔒', unlock: '🔓', support: '🛟', shield: '🛡️', anchor: '⚓',
  whistle: '📣', bell: '🔔', megaphone: '📢', chat: '💬', review: '📝', star: '⭐', proof: '📸', link: '🔗', folder: '📁', ticket: '🎫',
  crown: '👑', medal: '🏅', plane: '✈️', gift: '🎁', chest: '🧰', cocktail: '🍹', flower: '🌺', heart: '💙', pearl: '🦪', handshake: '🤝',
  palm: '🌴', umbrella: '⛱️', sun: '☀️', wave: '🌊', shark: '🦈', pirate: '🏴‍☠️', leave: '🩴',
  safe: '🟢', caution: '🟡', scam: '🔴', // flagi na plaży: zielona = Legit, żółta = Suspicious, czerwona = Scam
};
const baner = (plik) => `assets/banery/${plik}.jpg`;

module.exports = {
  // ───────────── MARKA ─────────────
  name: 'FastBuy',
  brandText: 'FastBuy', // marka w tekście i stopce („© 2026 FastBuy™ × Client Panel”)
  brandHeader: 'FASTBUY', // marka w nagłówku w ramce
  brandEmoji: '💧', // emotka w nagłówku (w ramce z kodem działają tylko zwykłe emoji), w kategoriach i rangach
  headerIndent: 14, // spacje przed emotką w dużym nagłówku – na telefonie emotka ląduje sama w 1. linii po prawej
  color: 0x29b6f6, // kolor paska przy wiadomościach
  year: null, // rok w stopce (null = bieżący)
  sep: '︲', // separator „emotka︲tekst” (bez spacji) – po KAŻDEJ emotce: w tekście, nagłówku, przyciskach, menu
  channelSep: '︲', // „🔎︲check·seller”
  ticketSep: '︲', // kanały ticketów „🔎︲nick”, po przejęciu „🔒︲nick”
  timezone: 'Europe/Warsaw',
  currency: 'PLN', // waluta w całym bocie – zmiana TYLKO tutaj (np. 'EUR', 'USD'); kurs LTC liczy się w tej samej walucie
  botNick: 'FastBuy™', // nick bota na serwerze (/setup ustawia go sam) – pusty = bez zmiany

  // ───────────── START (.env) ─────────────
  token: env.TOKEN || env.DISCORD_TOKEN || '',
  guildId: env.GUILD_ID || '',
  mongoUri: env.MONGODB_URI || env.MONGO_URI || '',

  // ID kanałów / ról – puste = bierze z bazy (po /setup)
  ids: { channels: {}, categories: {}, roles: {} },

  // ───────────── EMOTKI ─────────────
  // Bot przy starcie sam wgrywa emotki z folderu emotki/ jako emotki aplikacji. Chcesz swoją? Wpisz wyżej "<:nazwa:id>" – bot jej nie ruszy.
  emojis: IKONY,
  appEmojis: {
    enabled: true, // false = bot nie wgrywa emotek i zostaje przy zwykłych emoji
    prefix: 'fb_', // nazwy emotek aplikacji: fb_legit, fb_scam…
    files: Object.fromEntries(Object.keys(IKONY).map((k) => [k, k])),
  },

  // ───────────── BANERY ─────────────
  // Podmień plik w assets/banery/ (ta sama nazwa) albo wpisz tu link https://… Brak pliku = panel po prostu bez banera.
  banners: {
    verification: baner('verification'), rules: baner('rules'), welcome: baner('welcome'), goodbye: baner('goodbye'),
    announcement: baner('announcement'), notifications: baner('notifications'), payments: baner('payments'),
    check: baner('seller-check'), legit: baner('verdict-legit'), suspicious: baner('verdict-suspicious'), scam: baner('verdict-scam'),
    tickets: baner('tickets'), purchase: baner('purchase'), report: baner('report'), application: baner('application'), support: baner('support'),
    partnership: baner('partnership'), appeal: baner('appeal'), summons: baner('summons'), transcript: baner('transcript'),
    lc: baner('legit-check'), reviews: baner('reviews'), client: baner('client-panel'), sellers: baner('sellers'), seller: baner('seller-panel'),
    settlements: baner('settlements'), admin: baner('admin-panel'), owner: baner('owner-panel'), blacklist: baner('blacklist'), scammers: baner('scammers'),
    invites: baner('invites'), inviteTop: baner('top-invites'), giveaway: baner('giveaway'),
  },

  // ───────────── STATUS BOTA (rotuje co statusEvery s, żywe liczby) ─────────────
  status: ['💧 {name} × Buyer Protection', '🔎 Sellers checked: {checks}', '🚨 Scammers listed: {scammers}', '✅ Legit checks: {lc}', '👥 Members: {members}'],
  statusEvery: 60,

  // ───────────── ROLE (tworzy /setup) ─────────────
  roles: [
    // staff: true = rola dostaje „Timeout Members” – dzięki temu komendy zespołu (/warn, /summon, /scammer…) widzi tylko obsługa
    { key: 'owner', name: 'Owner', color: 0xffc312, hoist: true, staff: true },
    { key: 'admin', name: 'Administrator', color: 0xff5252, hoist: true, staff: true },
    { key: 'mod', name: 'Moderator', color: 0xff8a65, hoist: true, staff: true },
    { key: 'verifier', name: 'Seller Verifier', color: 0x26c6da, hoist: true, staff: true }, // wydaje werdykty Legit / Suspicious / Scam
    { key: 'support', name: 'Support', color: 0x4dd0e1, hoist: true, staff: true },
    { key: 'seniorSeller', name: 'Trusted Seller', color: 0x0288d1, hoist: true },
    { key: 'seller', name: 'Verified Seller', color: 0x29b6f6, hoist: true },
    { key: 'vacation', name: 'On Vacation', color: 0xffd180 },
    // rangi klientów za wydaną kwotę (config.clientRanks) – bot nadaje je sam po zrealizowanym zakupie
    { key: 'client', name: 'Client', color: 0xb3e5fc, hoist: true },
    { key: 'client50', name: 'Client 50+', color: 0x81d4fa, hoist: true },
    { key: 'client150', name: 'Client 150+', color: 0x4fc3f7, hoist: true },
    { key: 'client500', name: 'Client 500+', color: 0x03a9f4, hoist: true },
    { key: 'client1000', name: 'Client 1000+', color: 0x0277bd, hoist: true },
    { key: 'member', name: 'Member', color: 0x99aab5 },
    { key: 'blacklisted', name: 'Blacklisted', color: 0x2f3136 },
    { key: 'scammer', name: 'Scammer', color: 0xb71c1c },
    { key: 'inv5', name: 'Inviter 5+', color: 0xffe082 },
    { key: 'inv15', name: 'Inviter 15+', color: 0xffca28 },
    { key: 'inv30', name: 'Inviter 30+', color: 0xffa000 },
    // powiadomienia do wyboru (#notifications)
    { key: 'pingNews', name: 'Announcements Ping', color: 0x607d8b },
    { key: 'pingScam', name: 'Scam Alerts Ping', color: 0x607d8b },
    { key: 'pingSellers', name: 'New Sellers Ping', color: 0x607d8b },
    { key: 'pingGiveaway', name: 'Giveaways Ping', color: 0x607d8b },
  ],

  // ───────────── KATEGORIE I KANAŁY (tworzy /setup) ─────────────
  // typ: start = widzą wszyscy (bez pisania) • public = widzą zweryfikowani (bez pisania) • write = zweryfikowani piszą • lc = zweryfikowani piszą (+rep)
  //      appeals = widzą tylko osoby z listy (Blacklisted / Scammer) i administracja • team = obsługa + sprzedawcy czytają • teamWrite = piszą
  //      seller = sprzedawcy czytają • staff = obsługa czyta • admin = administracja • adminWrite = administracja pisze • owner = tylko właściciel
  categories: [
    { key: 'catStart', name: 'Start', type: 'start', channels: [
      { key: 'verify', emoji: '✅', name: 'verification', type: 'start' },
      { key: 'rules', emoji: '📋', name: 'rules', type: 'start' },
      { key: 'welcome', emoji: '👋', name: 'welcome', type: 'start' },
    ] },
    { key: 'catInfo', name: 'Information', type: 'public', channels: [
      { key: 'news', emoji: '📢', name: 'announcements', type: 'public' },
      { key: 'pings', emoji: '🔔', name: 'notifications', type: 'public' },
      { key: 'payments', emoji: '💳', name: 'payment methods', type: 'public' },
    ] },
    { key: 'catProtection', name: 'Buyer Protection', type: 'public', channels: [
      { key: 'check', emoji: '🔎', name: 'check seller', type: 'public' },
      { key: 'verdicts', emoji: '🛡️', name: 'verdicts', type: 'public', counter: 'checks' },
      { key: 'tickets', emoji: '🎫', name: 'create ticket', type: 'public' },
      { key: 'summons', emoji: '📣', name: 'summons', type: 'public' },
      { key: 'scam', emoji: '🚨', name: 'scammers', type: 'public', counter: 'scammers' },
      { key: 'blacklist', emoji: '⛔', name: 'blacklist', type: 'public' },
    ] },
    { key: 'catMarket', name: 'Marketplace', type: 'public', channels: [
      { key: 'sellers', emoji: '💼', name: 'verified sellers', type: 'public' },
      { key: 'lc', emoji: '✅', name: 'legit checks', type: 'lc', counter: 'lc' },
      { key: 'reviews', emoji: '⭐', name: 'reviews', type: 'public', counter: 'reviews' },
      { key: 'clientPanel', emoji: '👤', name: 'client panel', type: 'public' },
    ] },
    { key: 'catCommunity', name: 'Community', type: 'public', channels: [
      { key: 'chat', emoji: '💬', name: 'chat', type: 'write' },
      { key: 'giveaways', emoji: '🎁', name: 'giveaways', type: 'public' },
      { key: 'invites', emoji: '📨', name: 'invites', type: 'public' },
      { key: 'inviteTop', emoji: '🏆', name: 'top invites', type: 'public' },
    ] },
    { key: 'catAppeals', name: 'Appeals', type: 'appeals', channels: [{ key: 'appeals', emoji: '⚖️', name: 'appeals', type: 'appeals' }] },
    { key: 'catTeam', name: 'Team', type: 'team', channels: [
      { key: 'teamNews', emoji: '📢', name: 'team news', type: 'team' },
      { key: 'changes', emoji: '🔁', name: 'team changes', type: 'team' },
      { key: 'sellerPanel', emoji: '💰', name: 'seller panel', type: 'seller' },
      { key: 'settlements', emoji: '🧾', name: 'settlements', type: 'seller' },
      { key: 'teamChat', emoji: '💬', name: 'team chat', type: 'teamWrite' },
    ] },
    { key: 'catAdmin', name: 'Administration', type: 'admin', channels: [
      { key: 'adminChat', emoji: '💬', name: 'admin chat', type: 'adminWrite' },
      { key: 'adminPanel', emoji: '⚙️', name: 'admin panel', type: 'admin' },
      { key: 'ownerPanel', emoji: '👑', name: 'owner panel', type: 'owner' },
      { key: 'transcripts', emoji: '📜', name: 'transcripts', type: 'admin' },
      { key: 'settleAcc', emoji: '🧾', name: 'settlement requests', type: 'admin' },
      { key: 'vacations', emoji: '🌴', name: 'time off', type: 'admin' },
      { key: 'proofs', emoji: '📸', name: 'evidence', type: 'staff' },
    ] },
    { key: 'catLogs', name: 'Logs', type: 'admin', channels: [
      { key: 'logGeneral', emoji: '🗂️', name: 'general logs', type: 'admin' },
      { key: 'logTickets', emoji: '🎫', name: 'ticket logs', type: 'admin' },
      { key: 'logChecks', emoji: '🔎', name: 'check logs', type: 'admin' },
      { key: 'logLc', emoji: '✅', name: 'legit check logs', type: 'admin' },
      { key: 'logMoney', emoji: '💰', name: 'finance logs', type: 'admin' },
      { key: 'logPunish', emoji: '⚠️', name: 'moderation logs', type: 'admin' },
      { key: 'logInvites', emoji: '📨', name: 'invite logs', type: 'admin' },
      { key: 'logMembers', emoji: '👋', name: 'member logs', type: 'admin' },
      { key: 'logMessages', emoji: '💬', name: 'message logs', type: 'admin' },
      { key: 'logServer', emoji: '🛠️', name: 'server logs', type: 'admin' },
      { key: 'logTeam', emoji: '👥', name: 'team logs', type: 'admin' },
    ] },
  ],
  // kategorie na tickety (każdy typ ma swoją) – tworzy /setup; roles = kto widzi tickety w tej kategorii (oprócz autora i właściciela)
  ticketCategories: [
    { key: 'tkCheck', name: 'Tickets · Seller Checks', roles: ['admin', 'mod', 'verifier', 'support'] },
    { key: 'tkPurchase', name: 'Tickets · Purchases', roles: ['admin', 'mod', 'support', 'seller', 'seniorSeller'] },
    { key: 'tkReport', name: 'Tickets · Reports', roles: ['admin', 'mod', 'verifier'] },
    { key: 'tkSeller', name: 'Tickets · Applications', roles: ['admin'] },
    { key: 'tkSupport', name: 'Tickets · Support', roles: ['admin', 'mod', 'verifier', 'support'] },
    { key: 'tkPartner', name: 'Tickets · Partnerships', roles: ['admin'] },
    { key: 'tkAppeal', name: 'Tickets · Appeals', roles: ['admin', 'mod'] },
  ],
  // jaki panel na jaki kanał (/setup i /panel)
  panels: {
    verify: 'verify', rules: 'rules', pings: 'pings', payments: 'payments', check: 'check', tickets: 'tickets', summons: 'summons', scam: 'scam',
    blacklist: 'blacklist', sellers: 'sellers', lcInfo: 'lc', reviews: 'reviews', client: 'clientPanel', invites: 'invites', inviteTop: 'inviteTop',
    appeals: 'appeals', seller: 'sellerPanel', settlements: 'settlements', admin: 'adminPanel', owner: 'ownerPanel',
  },

  // ───────────── RANGI KLIENTÓW (za wydaną kwotę, od najniższej) ─────────────
  // min = ile trzeba wydać łącznie (zrealizowane zakupy). Bot daje najwyższą zdobytą, niższe zdejmuje (Client zostaje).
  clientRanks: [
    { key: 'client', min: 0 },
    { key: 'client50', min: 50 },
    { key: 'client150', min: 150 },
    { key: 'client500', min: 500 },
    { key: 'client1000', min: 1000 },
  ],

  // ───────────── ZESPÓŁ, AWANSE, RANGI ─────────────
  team: {
    ladders: [['support', 'verifier', 'mod', 'admin'], ['seller', 'seniorSeller']], // drabinki rang od najniższej: „Promote” / „Demote” zamienia rangę w obrębie jednej drabinki
    assignable: ['support', 'verifier', 'mod', 'client', 'client50', 'client150', 'client500', 'client1000', 'member', 'inv5', 'inv15', 'inv30'], // „Give Role” / „Remove Role” („Verified Seller” nadaje się z limitem: Admin Panel → Sellers And Balances → Add Seller)
    ownerOnly: ['admin', 'owner'],
    sellerRanks: ['seller', 'seniorSeller'], // te rangi sprzedają: mają limit w nicku, rozliczenia i Seller Panel
    verifierRanks: ['verifier', 'mod', 'admin', 'owner'], // te rangi wydają werdykty
    defaultLimit: 20, // podpowiedź w okienku „Add Seller”
    warnLimit: 3, // po tylu ostrzeżeniach zespołu osoba sama wylatuje
    warnDays: 60, // po tylu dniach ostrzeżenie zespołu znika samo
  },
  // ───────────── URLOPY SPRZEDAWCÓW ─────────────
  vacation: { daysPerMonth: 7, minAheadDays: 0, maxAheadDays: 60 }, // ile dni wolnego ma sprzedawca w miesiącu

  // ───────────── TICKETY ─────────────
  tickets: {
    maxOpen: 3, // ile ticketów naraz może mieć jedna osoba
    lockOnClaim: true, // 🔒 po przejęciu piszą tylko klient, osoba przejmująca, dodane osoby i administracja
    lockEmoji: '🔒', // emotka w nazwie kanału po przejęciu
    notifyAfterMin: 5, // nikt nie odpisał na nowy ticket przez tyle min → „Has no one replied to you yet?” z przyciskiem „Notify The Team”
    notifyAgainMin: 60, // to samo później: klient napisał, a przez tyle min nikt nie odpisał
    notifyCooldownMin: 30, // jak często można klikać „Notify The Team”
    clientRemindH: [12, 24], // przypomnienia, gdy klient milczy (kanał + PV)
    autoCloseH: 48, // samo zamknięcie po tylu h ciszy klienta (po przypomnieniach) – opłacone zakupy się nie zamykają
    autoLcH: 12, // po „Mark As Completed” – po tylu h bez +rep bot sam wystawia Auto LC (tylko zakupy)
    closeDelaySec: 5,
    proofRequired: false, // true = przy „Mark As Completed” screen jest obowiązkowy (trafia na #evidence)
    fallback: 'support', // typ, gdy ktoś kliknie coś, czego już nie ma w configu
    // own: true = formularz jest w osobnym module (checks.js, reports.js, appeals.js) • hidden: true = nie ma go w menu na #create-ticket
    // questions: max 5 na okienko; short = etykieta w podsumowaniu; type: text (domyślnie) | select | method | seller | amount | file
    types: [
      { id: 'check', label: 'Seller Check', emoji: 'search', chEmoji: '🔎', category: 'tkCheck', banner: 'check', footer: 'Seller Check', notify: ['verifier'], own: true },
      { id: 'purchase', label: 'Purchase', emoji: 'bag', chEmoji: '🛒', category: 'tkPurchase', banner: 'purchase', footer: 'Purchase', notify: ['seller', 'seniorSeller'], order: true,
        modalTitle: 'Purchase',
        questions: [
          { id: 'item', label: 'What Would You Like To Buy?', short: 'Product', placeholder: 'e.g. Discord Nitro - 1 month', max: 150 },
          { id: 'budget', label: 'What Is Your Budget?', short: 'Budget', placeholder: 'e.g. 20 PLN', max: 40 },
          { id: 'method', label: 'Which Payment Method Will You Use?', short: 'Payment Method', type: 'method' },
          { id: 'seller', label: 'Preferred Seller (Optional)', short: 'Preferred Seller', type: 'seller', required: false },
        ] },
      { id: 'report', label: 'Report A Scammer', emoji: 'pirate', chEmoji: '🚨', category: 'tkReport', banner: 'report', footer: 'Scam Report', notify: ['verifier', 'mod'], own: true },
      { id: 'seller', label: 'Become A Seller', emoji: 'handshake', chEmoji: '💼', category: 'tkSeller', banner: 'application', footer: 'Seller Application', notify: ['admin'],
        modalTitle: 'Seller Application',
        questions: [
          { id: 'offer', label: 'What Do You Want To Sell?', short: 'Offer', placeholder: 'e.g. Discord Nitro, game keys', max: 200 },
          { id: 'experience', label: 'What Is Your Experience?', short: 'Experience', style: 'paragraph', placeholder: 'e.g. 2 years, 150+ legit checks on other servers', max: 600 },
          { id: 'limit', label: 'What Limit Are You Applying For?', short: 'Requested Limit', type: 'amount', placeholder: 'e.g. 20', max: 10 },
          { id: 'proofs', label: 'Proof Of Reputation (Optional)', short: 'Evidence', type: 'file', required: false },
        ] },
      { id: 'support', label: 'Support', emoji: 'support', chEmoji: '❓', category: 'tkSupport', banner: 'support', footer: 'Support', notify: ['support'],
        modalTitle: 'Support',
        questions: [
          { id: 'text', label: 'How Can We Help You?', short: 'Request', style: 'paragraph', placeholder: 'Please describe your issue in detail', max: 900 },
          { id: 'code', label: 'Related Ticket ID (Optional)', short: 'Related Ticket', placeholder: 'e.g. Kq7TzR2mWx', required: false, max: 20 },
        ] },
      { id: 'partnership', label: 'Partnership', emoji: 'globe', chEmoji: '🤝', category: 'tkPartner', banner: 'partnership', footer: 'Partnership', notify: ['admin'],
        modalTitle: 'Partnership',
        questions: [
          { id: 'kind', label: 'What Type Of Partnership?', short: 'Type', type: 'select', options: ['Server Partnership', 'Advertising', 'Other'] },
          { id: 'text', label: 'What Do You Propose?', short: 'Proposal', style: 'paragraph', placeholder: 'e.g. mutual server promotion, 500+ members', max: 600 },
          { id: 'link', label: 'Link (Optional)', short: 'Link', placeholder: 'e.g. https://discord.gg/...', required: false, max: 200 },
        ] },
      { id: 'appeal', label: 'Appeal', emoji: 'compass', chEmoji: '⚖️', category: 'tkAppeal', banner: 'appeal', footer: 'Appeal', notify: ['admin'], own: true, hidden: true },
    ],
  },

  // ───────────── SELLER CHECK (sprawdzenie PRZED zakupem) ─────────────
  checks: {
    searchCooldownSec: 5, // Quick Search – jak często jedna osoba może szukać
    publishVerdicts: true, // werdykt trafia też publicznie na #verdicts (bez danych kupującego)
    reaction: '💧', // reakcja bota pod publicznym werdyktem (pusty = bez)
    // flagi z plaży: kolor paska i baner idą za werdyktem
    verdicts: {
      legit: { label: 'Legit', emoji: 'safe', color: 0x2ecc71, banner: 'legit', text: '**This seller is __legit__.** You may **proceed** with your purchase.' },
      suspicious: { label: 'Suspicious', emoji: 'caution', color: 0xf5b700, banner: 'suspicious', text: '**Proceed with caution.** We could not **confirm** that this seller is __trustworthy__.' },
      scam: { label: 'Scam', emoji: 'scam', color: 0xff4757, banner: 'scam', text: '**Do not buy** from this person. We have **confirmed** a __scam__.' },
    },
  },
  // ───────────── SUMMONS (wezwania) ─────────────
  summons: {
    defaultH: 24, // termin, gdy nikt nie wybierze innego
    hours: [1, 6, 12, 24, 48], // terminy do wyboru
    board: true, // karta wezwania z pingiem na #summons (znika, gdy osoba odpisze)
    remindBeforeMin: 60, // przypomnienie na PV tyle minut przed końcem terminu (tylko przy terminach od 6 h)
  },
  // ───────────── ODWOŁANIA ─────────────
  appeals: { cooldownDays: 7 }, // po odrzuconym odwołaniu – za ile dni można złożyć kolejne

  // ───────────── LEGIT CHECK ─────────────
  lc: {
    pattern: '+rep @seller [Product] [Price {currency}] [Payment Method]',
    example: '+rep @colaq Discord Nitro [20.00 {currency}] [BLIK]',
    patternCheck: '+rep {who} Seller Check', // po sprawdzeniu sprzedawcy (bez kwoty)
    reaction: '✅', // reakcja bota pod poprawnym LC
    errorDeleteSec: 12, // po ilu s znika wiadomość o złym wzorze
    notifySeller: true, // sprzedawca dostaje PV przy każdym LC na siebie
  },
  daily: { hour: 0, minute: 5 }, // o której wysłać podsumowanie poprzedniego dnia (na #legit-check-logs)

  // ───────────── OPINIE ─────────────
  reviews: {
    clientsOnly: true, // opinię wystawi tylko osoba z rangą Client albo po zakończonym zakupie / sprawdzeniu
    cooldownH: 24,
    reaction: '💙',
  },

  // ───────────── POWIADOMIENIA (#notifications) ─────────────
  pings: [
    { role: 'pingNews', label: 'Announcements', emoji: 'megaphone' },
    { role: 'pingScam', label: 'Scam Alerts', emoji: 'pirate' },
    { role: 'pingSellers', label: 'New Sellers', emoji: 'handshake' },
    { role: 'pingGiveaway', label: 'Giveaways', emoji: 'gift' },
  ],

  // ───────────── KONKURSY (/giveaway albo Admin Panel) ─────────────
  giveaway: { maxWinners: 20, minMinutes: 5, maxDays: 30 },

  // ───────────── METODY PŁATNOŚCI (fee = prowizja w %) ─────────────
  payments: [
    { id: 'blik', name: 'BLIK', emoji: 'blik', fee: 0 },
    { id: 'bank', name: 'Bank Transfer', emoji: 'bank', fee: 0 },
    { id: 'paypal', name: 'PayPal F&F', emoji: 'paypal', fee: 0 },
    { id: 'ltc', name: 'LTC', emoji: 'ltc', fee: 0 },
    { id: 'crypto', name: 'Other Crypto', emoji: 'crypto', fee: 0 },
    { id: 'psc', name: 'PSC', emoji: 'psc', fee: 15 },
    { id: 'revolut', name: 'Revolut', emoji: 'revolut', fee: 0 },
  ],

  // ───────────── WERYFIKACJA ─────────────
  verify: {
    captcha: true, // okienko z prostym działaniem (anty-boty)
    minAccountDays: 3, // młodsze konta nie przejdą weryfikacji (0 = wyłączone)
    maxTries: 3,
    cooldownMin: 5,
  },
  // ───────────── POWITALNIA ─────────────
  welcome: { dm: true, goodbye: true },
  // ───────────── ZAPROSZENIA ─────────────
  invites: {
    fakeDays: 7, // konto młodsze niż tyle dni = fałszywe zaproszenie
    top: 10, // ile osób na #top-invites
    rewards: [{ at: 5, role: 'inv5' }, { at: 15, role: 'inv15' }, { at: 30, role: 'inv30' }], // rangi za zaproszenia – bot daje je sam
  },

  // ───────────── SPRZEDAWCY, LIMITY I ROZLICZENIA ─────────────
  sellers: {
    nickFormat: '{nick} [LIMIT {limit}]', // nick sprzedawcy, np. „Colaq [LIMIT 20]” – bot ustawia go sam i pilnuje
    // opłata dla serwera = X% z ZAROBKU sprzedawcy, ale nie mniej niż minFee na jedno rozliczenie.
    // To wartości startowe – zmieniasz je w Owner Panel → Settlement Settings, a pojedynczej osobie w Admin Panel.
    feePct: 20,
    minFee: 5,
    blockOverLimit: true, // sprzedawca z wykorzystanym limitem nie przejmie zakupu, dopóki się nie rozliczy
    applyCooldownDays: 7, // po odrzuconym podaniu na sprzedawcę – za ile dni można złożyć kolejne
    remindDay: 1, // co tydzień w ten dzień (0 = niedziela, 1 = poniedziałek…) bot przypomina o rozliczeniu na PV
    remindHour: 18,
    payMethods: ['BLIK', 'Bank Transfer', 'PayPal', 'PSC', 'Revolut'], // ręczna wpłata (akceptuje administracja na #settlement-requests)
  },
  // ───────────── LTC (rozliczenia sprzedawców) ─────────────
  ltc: {
    address: env.LTC_ADDRESS || '',
    minConfirmations: 1,
    paymentValidMin: 30,
    tolerancePct: 1,
    recheckMin: 2,
    maxWaitH: 24,
    blockcypherToken: env.BLOCKCYPHER_TOKEN || '',
    explorer: 'https://litecoinspace.org/tx/',
  },
  // ───────────── OSTRZEŻENIA (członkowie serwera) ─────────────
  warns: {
    expireDays: 30,
    punish: [
      { at: 3, action: 'timeout', minutes: 60 },
      { at: 5, action: 'timeout', minutes: 1440 },
      { at: 7, action: 'kick' },
    ],
  },
  // ───────────── BLACKLIST I SCAMMERS ─────────────
  // Co robi bot z osobą z listy (przy dodaniu i przy wejściu): 'role' (ranga – widzi tylko #appeals) | 'kick' | 'ban' | 'none'
  lists: { blacklist: 'role', scammer: 'role' },
  // ───────────── LOGI SERWEROWE ─────────────
  serverLogs: { messages: true, members: true, roles: true, channels: true, bans: true, voice: true, nicks: true },

  // ───────────── REGULAMIN ─────────────
  rules: [
    { title: 'General', icon: 'anchor', lines: ['Treat every member with __respect__.', 'No __spam__ or advertising.', 'Follow the __Discord__ Terms of Service.'] },
    { title: 'Purchases', icon: 'bag', lines: ['Check the seller __before__ you pay.', 'Buy only through a __ticket__.', 'Never exceed the seller\'s __limit__.'] },
    { title: 'Reports', icon: 'shield', lines: ['Submit only __genuine__ evidence.', 'False reports result in a __blacklist__.', 'Every decision can be __appealed__.'] },
  ],

  // ───────────── TEKSTY ─────────────
  // Każdy panel: 1 zdanie-zaczepka na górze (body) + szare „Select… / Click…” na dole (cta).
  texts: {
    errors: {
      generic: '**Something went wrong.** Please try again __in a moment__ or open a ticket.',
      noDb: 'The database is **temporarily unavailable**. Please try again __in a minute__.',
      noAdmin: 'This action is **restricted** to __administrators__.',
      noOwner: 'This action is **restricted** to the __server owner__.',
      noStaff: 'This action is **restricted** to __staff members__.',
      noVerifier: 'This action is **restricted** to __seller verifiers__.',
      noSeller: 'This action is **restricted** to __verified sellers__.',
      cooldown: 'Please **slow down**. You can try again {when}.',
      blacklisted: 'Your access is **__restricted__**. You may submit an **appeal** on {appeals}.',
      notSetup: 'This feature **is not configured** yet. An administrator must run __/setup__.',
      closed: 'New **purchases** are __temporarily paused__. Please try again **later**.',
    },
    verify: {
      title: 'Verification',
      body: '**Welcome!** Please **verify** your account to gain access to __all channels__.',
      cta: '**Click** the button __**below**__ to **verify** your account.',
      button: 'Verify My Account',
    },
    rules: {
      title: 'Server Rules',
      body: '**By staying** on our __server__, you **agree** to follow our **__rules__**.',
      cta: '**Click** the button __**below**__ to **read** them.',
      read: 'Read The Rules',
      report: 'Report A Problem',
    },
    pings: {
      title: 'Notifications',
      body: '**Would you like** to be the first to know about __scam alerts__ and **new sellers**?',
      cta: '**Select** the notifications **you wish to __receive__**, below.',
      placeholder: 'Select your notifications...',
    },
    check: {
      title: 'Check A Seller',
      body: '**Buying** from someone you __do not know__? We **verify** the seller **before** you __send any money__.',
      cta: '**Click** the button __**below**__ to **request** a check.',
      button: 'Check A Seller',
      quick: 'Quick Search',
    },
    tickets: {
      title: 'Create Ticket',
      body: '**Planning a purchase** and need the seller __verified__? Or do you need **assistance** from our __team__?',
      cta: '**Select** a category __**below**__ and we will **take care of the rest**.',
      placeholder: 'Select a category...',
    },
    summons: {
      title: 'Summons',
      body: '**Have you been** __summoned__? Our team is **waiting** for your **__reply__**.',
      cta: '**Click** the button __**below**__ to **find** your ticket.',
      button: 'My Summons',
    },
    scam: {
      title: 'Scammers',
      body: '**Have you been** __scammed__? **Report** the person and help us **protect** others.',
      cta: '**Click** the button __**below**__ to **submit** a report.',
      button: 'Report A Scammer',
      quick: 'Quick Search',
    },
    blacklist: {
      title: 'Blacklist',
      body: '**Not sure** who you are __dealing with__? **Check** whether they are on our **__blacklist__**.',
      cta: '**Click** the button __**below**__ to **search** the list.',
      button: 'Search The List',
    },
    sellers: {
      title: 'Verified Sellers',
      body: '**Looking for** a seller you can __trust__? Our team has **verified** everyone on this **__list__**.',
      cta: '**Click** the button __**below**__ to start a **purchase**.',
      buy: 'Start A Purchase',
      apply: 'Become A Seller',
      empty: 'There are **no** verified sellers __yet__.',
    },
    lc: {
      title: 'Legit Check',
      body: '**Satisfied** with our __service__? **Confirm** it with a **__legit check__**.',
      done: '**Thank you** for your __legit check__.',
      bad: 'The format is **incorrect**. Please follow the __example__ and try again.',
    },
    payments: {
      title: 'Payment Methods',
      body: '**How** would you like to __pay__? We **accept** the following **__methods__**.',
    },
    reviews: {
      title: 'Leave A Review',
      body: '**How was** your __experience__ with us? Your **feedback** helps other **__buyers__**.',
      cta: '**Click** the button __**below**__ to **leave** a review.',
      button: 'Leave A Review',
    },
    client: {
      title: 'Client Panel',
      body: '**Would you like** to see __how much__ you have **spent** with us? Or view our **__top clients__**?',
      cta: '**Select** the option **you are __interested in__**, below.',
      placeholder: 'Select the option you are interested in...',
    },
    invites: {
      title: 'Invites',
      body: '**Would you like** to see __how many people__ you have **invited**?',
      cta: '**Select** the option **you are __interested in__**, below.',
      placeholder: 'Select the option you are interested in...',
    },
    inviteTop: {
      title: 'Top Invites',
      body: '**Who** has invited the __most people__? View the current **__ranking__**.',
      cta: '**Click** the button __**below**__ to see **your position**.',
      button: 'My Position',
    },
    appeals: {
      title: 'Appeal',
      body: '**Do you believe** your restriction is a __mistake__? **Submit** an appeal and we will **review** it.',
      cta: '**Click** the button __**below**__ to **submit** your appeal.',
      button: 'Submit An Appeal',
    },
    seller: {
      title: 'Seller Panel',
      body: '**Would you like** to review your __earnings__ or update your **payment details**?',
      cta: '**Select** an option from the menu __**below**__.',
      placeholder: 'Select an option...',
    },
    settlements: {
      title: 'Settlements',
      body: '**Do you have** an outstanding __balance__? **Settle it** to continue **selling**.',
      cta: '**Click** the button __**below**__ to make a **payment**.',
      empty: '**All settled.** There are no outstanding __balances__.',
    },
    admin: {
      title: 'Admin Panel',
      body: '**What would you like** to __manage__ today?',
      cta: '**Select** an option from the menu __**below**__.',
      placeholder: 'Select an option...',
    },
    owner: {
      title: 'Owner Panel',
      body: '**How much** has your __server__ **earned**?',
      cta: '**Select** an option from the menu __**below**__.',
      placeholder: 'Select an option...',
    },
  },
};
