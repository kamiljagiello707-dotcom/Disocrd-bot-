console.log('▶ Start bota ZelstaShop...');
try {
  require('dotenv').config({ path: require('path').join(__dirname, '.env') });
} catch {
  /* brak dotenv – token można wpisać niżej w config */
}
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  UserSelectMenuBuilder,
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  SlashCommandBuilder,
  PermissionFlagsBits,
  OverwriteType,
  ChannelType,
  REST,
  Routes,
  AttachmentBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SectionBuilder,
  ThumbnailBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  FileBuilder,
  MessageFlags,
  Options,
} = require('discord.js');

// ╭──────────────────────────────────────────────╮
// │          ZelstaShop ︲ konfiguracja            │
// ╰──────────────────────────────────────────────╯

// Emotki serwerowe (bot musi być na serwerze, z którego pochodzą)
const E = {
  e2: '<:emoji_2:1575993715942498486>',
  e4: '<:emoji_4:1575993758376267896>',
  e8: '<:emoji_8:1575993871891038348>',
  e10: '<:emoji_10:1575994490521526413>',
  e12: '<:emoji_12:1575994530140922026>',
  e13: '<:emoji_13:1575994546918137947>',
  e16: '<:emoji_16:1575994582234169364>',
  e23: '<:emoji_23:1575994740070031454>',
  e24: '<:emoji_24:1575994767257636974>',
  e25: '<:emoji_25:1575994805652295703>',
};

const config = {
  shopName: 'ZelstaShop',
  sep: '︲',
  // Kolor paska kontenera (null = brak paska)
  color: 0x2b2d31,
  transcriptColor: '#22c55e',
  // Ile spacji przed tekstem w dużych nagłówkach (jak na wzorze)
  headerPad: 10,

  // Banery pod panelami: nazwa pliku obok index.js albo link https://...
  banners: {
    domyslny: 'banner.jpg',
    tickety: 'banner-tickety.jpg',
    witamy: 'banner-witamy.jpg',
    cennik: 'banner-cennik.jpg',
    kalkulator: 'banner-kalkulator.jpg',
    klient: 'banner-klient.jpg',
    podsumowanie: 'banner-podsumowanie.jpg',
    opinie: 'banner-opinie.jpg',
    // bez własnego banera – używają domyślnego (wgraj plik i wpisz nazwę, żeby zmienić)
    weryfikacja: '',
    blacklista: '',
    rekrutacja: '',
    konkurs: '',
  },

  // Kanały (PPM na kanał → Kopiuj ID)
  channels: {
    weryfikacja: '1524897873962209362',
    lobby: '1524900134486544384', // powitania
    regulamin: '1524900478276603955',
    konkursy: '1576236014161363036',
    oszusci: '1576236077876908082',
    blacklista: '1576236148517376172',
    legitCheck: '1576236429338476835', // legit check po każdym zrealizowanym zakupie + licznik w nazwie
    dzienneLc: '1576236759740850437', // dzienny licznik w nazwie
    opinie: '1576236507432493056',
    panelKlienta: '1576237203141427470',
    drop: '1576237272536457448',
    kalkulator: '1576238393430384730',
    cennik: '1576238843244449892', // anarchia-lf
    tickety: '1576237877942288555', // stwórz-ticket
    metodyPlatnosci: '1576238226086170694',
    podania: '1576293948249473266', // aplikacje (administracja) – tu trafiają podania z rekrutacji
    logi: '', // puste = bot sam utworzy „📁︲logi-ticketów” w kategorii administracji
  },
  adminCategoryId: '1576293747346509834',

  // Role
  roles: {
    admin: ['1576310136073486457', '1576310181095022764', '1576310238577959072', '1576310279728533674', '1576310364294094989'],
    seller: ['1576310533756297486', '1576310498641838211'], // Sprzedawca, Obsługa Sklepu
    support: ['1576310380207276222', '1576310411219968141', '1576310447320203355'], // Mł. Admin, Moderator, Pomocnik
    verified: '1576310729169178844', // ・ Użytkownik – dostaje po weryfikacji
    unverified: '1576362556623429753', // Niezwerfikowany – dostaje po wejściu, zabierana po weryfikacji
    client: '1576310671119749222', // ・ Klient – dostaje po pierwszym zrealizowanym zakupie
    acceptSeller: '1576310533756297486', // rola po przyjęciu na Sprzedawcę
    acceptHelper: '1576310447320203355', // rola po przyjęciu na Pomocnika
  },

  // Cennik i kalkulator: ile waluty za 1 zł
  price: { server: 'anarchia lf', perZl: 12000 },

  // /drop – szanse (waga) i nagrody; amount: null = nic
  drop: {
    cooldownMinutes: 60,
    table: [
      { weight: 60, amount: null },
      { weight: 20, amount: '1k' },
      { weight: 12, amount: '5k' },
      { weight: 6, amount: '10k' },
      { weight: 2, amount: '50k' },
    ],
  },

  maxOpenTickets: 1,

  // Kategorie ticketów. parent = ID kategorii Discorda, staff = kto obsługuje (admin zawsze)
  categories: {
    zakup: {
      label: 'Zakup',
      emoji: E.e25,
      prefix: '🛒',
      title: 'Zakup waluty',
      parent: '1576312096545841212',
      staff: ['seller'],
      questions: [
        {
          id: 'serwer',
          type: 'select',
          label: 'Na jakim serwerze chcesz kupić walutę?',
          name: 'Serwer',
          placeholder: 'Wybierz serwer',
          options: [
            { label: 'anarchia.gg', emoji: E.e24 },
            { label: 'minestar.gg', emoji: E.e24 },
            { label: 'Rapy.gg', emoji: E.e24 },
          ],
        },
        { id: 'ilosc', label: 'Ile waluty chcesz kupić?', name: 'Ilość waluty', placeholder: 'np. 100k' },
        { id: 'nick', label: 'Twój nick w Minecraft', name: 'Nick w Minecraft', placeholder: 'np. Steve', max: 32 },
        {
          id: 'platnosc',
          type: 'select',
          label: 'Metoda płatności',
          name: 'Metoda płatności',
          placeholder: 'Wybierz metodę płatności',
          options: [
            { label: 'Blik', emoji: E.e10 },
            { label: 'PSC', emoji: E.e13 },
            { label: 'LTC', emoji: E.e12 },
            { label: 'PayPal', emoji: E.e16 },
          ],
        },
        { id: 'kod', label: 'Kod rabatowy (opcjonalnie)', name: 'Kod rabatowy', placeholder: 'Jeśli masz kod, wpisz go tutaj', required: false },
      ],
    },
    reklamacja: {
      label: 'Reklamacja / Zwrot',
      emoji: E.e4,
      prefix: '⚠️',
      title: 'Reklamacja / Zwrot',
      parent: '1576312156436303882',
      staff: ['seller', 'support'],
      questions: [
        { id: 'nick', label: 'Twój nick w Minecraft', name: 'Nick w Minecraft', placeholder: 'np. Steve', max: 32 },
        { id: 'zamowienie', label: 'Czego dotyczy reklamacja?', name: 'Czego dotyczy', placeholder: 'np. 100k na anarchia.gg z 27.11' },
        { id: 'opis', type: 'paragraph', label: 'Opisz problem', name: 'Opis problemu', placeholder: 'Co poszło nie tak?', max: 1000 },
      ],
    },
    pomoc: {
      label: 'Pomoc Ogólna',
      emoji: E.e24,
      prefix: '❓',
      title: 'Pomoc Ogólna',
      parent: '1576312156436303882',
      staff: ['support', 'seller'],
      questions: [
        { id: 'nick', label: 'Twój nick w Minecraft', name: 'Nick w Minecraft', placeholder: 'np. Steve', max: 32 },
        { id: 'opis', type: 'paragraph', label: 'W czym możemy pomóc?', name: 'Opis', placeholder: 'Opisz swoją sprawę...', max: 1000 },
      ],
    },
    // Odwołanie od blacklisty (nie ma go w menu – otwiera się przyciskiem na blackliście)
    odwolanie: {
      label: 'Odwołanie od Blacklisty',
      emoji: E.e8,
      prefix: '⛔',
      title: 'Odwołanie od Blacklisty',
      parent: '1576312205907984555',
      staff: [],
      hidden: true,
      questions: [
        { id: 'odwolanie', type: 'paragraph', label: 'Dlaczego mamy usunąć Twoją blacklistę?', name: 'Odwołanie', placeholder: 'Napisz swoją wersję...', max: 1000 },
      ],
    },
  },

  // Regulamin (każda sekcja to osobny blok w panelu)
  regulamin: [
    {
      title: 'Postanowienia ogólne',
      rules: [
        'Wchodząc na serwer, akceptujesz regulamin.',
        'Nieznajomość regulaminu nie zwalnia z jego przestrzegania.',
        'Administracja może zmienić regulamin w każdej chwili.',
      ],
    },
    {
      title: 'Zakupy',
      rules: [
        'Zakupy realizujemy **tylko przez Ticket** – nie odpisujemy na PV.',
        'Płatność następuje **przed** wydaniem waluty, chyba że sprzedawca zdecyduje inaczej.',
        'Przed zakupem upewnij się, że podałeś poprawny nick i serwer.',
        'Czas realizacji zależy od dostępności sprzedawców.',
      ],
    },
    {
      title: 'Reklamacje i zwroty',
      rules: [
        'Reklamację zgłaszasz przez Ticket w kategorii **Reklamacja / Zwrot**.',
        'Zwrot jest możliwy, tylko jeśli zamówienie nie zostało zrealizowane.',
        'Chargeback / cofnięcie płatności = **blacklista**.',
      ],
    },
    {
      title: 'Zachowanie',
      rules: [
        'Szanuj innych – zakaz obrażania, spamu i reklam.',
        'Zakaz podszywania się pod administrację i sprzedawców.',
        'Próba oszustwa kończy się **blacklistą** i banem.',
      ],
    },
  ],

  // Token bota. Najlepiej w pliku .env (TOKEN=...), albo wklej go tutaj między ''.
  token: '',
};

const S = config.sep;
const SHOP = config.shopName;
const C = config.channels;
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.Ephemeral | MessageFlags.IsComponentsV2;

// Minimalny cache = minimalne zużycie RAM
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages],
  makeCache: Options.cacheWithLimits({
    ...Options.DefaultMakeCacheSettings,
    MessageManager: 0,
    GuildMemberManager: { maxSize: 0, keepOverLimit: (m) => m.id === m.client.user.id },
    UserManager: { maxSize: 0, keepOverLimit: (u) => u.id === u.client.user.id },
    PresenceManager: 0,
    ReactionManager: 0,
    GuildEmojiManager: 0,
    GuildStickerManager: 0,
    VoiceStateManager: 0,
    ThreadManager: 0,
    GuildScheduledEventManager: 0,
    StageInstanceManager: 0,
    AutoModerationRuleManager: 0,
    GuildInviteManager: 0,
    GuildBanManager: 0,
  }),
});

// ───────────── pomocnicze ─────────────
const text = (c) => new TextDisplayBuilder().setContent(c);
const sep = () => new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small);
// duży nagłówek 1:1 jak na wzorze: tytuł (#) + blok kodu, spacje z przodu, WIELKIE litery, E → Ɛ
const fancy = (s) => s.toUpperCase().replace(/[EĘ]/g, 'Ɛ').replace(/`/g, 'ˋ');
const head = (t) => text('# ```' + ' '.repeat(config.headerPad) + fancy(t) + '```');
const foot = (t) => text(`-# © ${new Date().getFullYear()} ${SHOP}™ × ${t}`);
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').trim();
const pad = (n) => String(n).padStart(4, '0');
const now = () => Math.floor(Date.now() / 1000);
const zl = (n) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const randomId = (len = 8) => Array.from(crypto.randomBytes(len), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789'[b % 34]).join('');
const isId = (s) => /^\d{17,20}$/.test(String(s || ''));
const stars = (n) => '⭐'.repeat(Number(n) || 0) + ` \`${n}/5\``;
const fmtK = (n) => (n >= 1e6 ? `${+(n / 1e6).toFixed(2)}kk` : `${+(n / 1000).toFixed(1)}k`);
const priceLabel = () => `1 zł - ${fmtK(config.price.perZl)}`;
// '<:nazwa:id>' → { id, name } do przycisków / menu
const ce = (s) => {
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s || '');
  return m ? { id: m[3], name: m[2], animated: !!m[1] } : { name: s };
};
const btn = (id, label, emoji, style = ButtonStyle.Secondary) => {
  const b = new ButtonBuilder().setCustomId(id).setStyle(style).setLabel(label);
  if (emoji) b.setEmoji(ce(emoji));
  return b;
};
const row = (...c) => new ActionRowBuilder().addComponents(...c);

// baner danego panelu (gdy brak pliku – baner domyślny)
function bannerOf(key = 'domyslny') {
  for (const v of [config.banners[key], config.banners.domyslny]) {
    if (!v) continue;
    if (/^https?:\/\//.test(v)) return { url: v };
    const file = path.join(__dirname, v);
    if (fs.existsSync(file)) return { file, name: path.basename(v) };
  }
  return null;
}
const bannerFiles = (key) => {
  const b = bannerOf(key);
  return b?.file ? [new AttachmentBuilder(b.file, { name: b.name })] : [];
};
const bannerSrc = (key) => {
  const b = bannerOf(key);
  return b ? b.url || `attachment://${b.name}` : null;
};
function addBanner(c, key) {
  const src = bannerSrc(key);
  if (!src) return false;
  c.addSeparatorComponents(sep());
  c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(src)));
  return true;
}

function newContainer() {
  const c = new ContainerBuilder();
  if (config.color != null) c.setAccentColor(config.color);
  return c;
}
function notice(msg, ok = false) {
  return { components: [newContainer().addTextDisplayComponents(text(`${ok ? '✅' : '❌'} ${S} ${msg}`))], flags: EPH, allowedMentions: { parse: [] } };
}
// do interaction.update() – bez flagi Ephemeral
const asUpdate = (p) => ({ components: p.components, flags: V2, allowedMentions: { parse: [] } });
// prosty panel: nagłówek + linie (+ stopka)
function simplePanel(title, lines, footer) {
  const c = newContainer();
  c.addTextDisplayComponents(head(title));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(lines.join('\n')));
  if (footer) {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(foot(footer));
  }
  return { components: [c], flags: V2 };
}

// ───────────── uprawnienia ─────────────
const hasAnyRole = (member, ids) => ids.some((r) => member?.roles?.cache?.has(r));
const isAdmin = (member) => member?.permissions?.has(PermissionFlagsBits.Administrator) || hasAnyRole(member, config.roles.admin);
const isSeller = (member) => isAdmin(member) || hasAnyRole(member, config.roles.seller);
const staffRolesOf = (catId) => [...new Set([...config.roles.admin, ...config.categories[catId].staff.flatMap((g) => config.roles[g] || [])])];
const canHandle = (member, catId) => isAdmin(member) || hasAnyRole(member, staffRolesOf(catId));

// ───────────── zapis danych (pliki .json obok index.js) ─────────────
function jsonDb(file, empty) {
  const full = path.join(__dirname, file);
  let data;
  try {
    data = { ...empty, ...JSON.parse(fs.readFileSync(full, 'utf8')) };
  } catch {
    data = empty;
  }
  Object.defineProperty(data, 'save', {
    enumerable: false,
    value: () => {
      try {
        fs.writeFileSync(full, JSON.stringify(data, null, 2));
      } catch (e) {
        console.error(`❌ Nie udało się zapisać ${file}:`, e.message);
      }
    },
  });
  return data;
}
const db = jsonDb('zakupy.json', { counter: 0, purchases: [] });
const tdb = jsonDb('tickety.json', { tickets: {}, sellers: {} });
const ddb = jsonDb('dane.json', {
  blacklist: {},
  giveaways: {},
  drops: {},
  applications: {},
  sticky: {},
  lc: { total: 0, day: '', today: 0 },
});

const purchasesOf = (userId, guildId) => db.purchases.filter((p) => p.clientId === userId && p.guildId === guildId);
function addPurchase({ guildId, clientId, sellerId, amount, note, ticketId }) {
  db.counter += 1;
  const p = { number: db.counter, guildId, clientId, sellerId, amount, note: note || '', ticketId, createdAt: now() };
  db.purchases.push(p);
  db.save();
  return p;
}
const sellerEarnings = (sellerId, guildId) =>
  db.purchases.filter((p) => p.sellerId === sellerId && p.guildId === guildId).reduce((s, p) => s + p.amount, 0);
const sellerCompleted = (sellerId) => tdb.sellers[sellerId]?.completed || 0;
const getTicket = (channelId) => {
  const t = tdb.tickets[channelId];
  return t && !t.closed ? t : null;
};

// ───────────── czas (Europe/Warsaw) ─────────────
function warsawOffsetMs(utcMs) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Europe/Warsaw',
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(new Date(utcMs))
      .map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - utcMs;
}
const warsawDay = () => new Date(Date.now() + warsawOffsetMs(Date.now())).toISOString().slice(0, 10);
// „1d 12h”, „30m”, „2h30m” albo „30.11.2026 20:00” / „30.11 20:00” → timestamp ms
function parseEnd(input) {
  const s = String(input || '').trim().toLowerCase();
  const d = /^(\d{1,2})[.\-/](\d{1,2})(?:[.\-/](\d{2,4}))?(?:\s+(\d{1,2})[:.](\d{2}))?$/.exec(s);
  if (d) {
    let year = d[3] ? +d[3] : new Date().getFullYear();
    if (year < 100) year += 2000;
    const guess = Date.UTC(year, +d[2] - 1, +d[1], d[4] ? +d[4] : 20, d[5] ? +d[5] : 0);
    return guess - warsawOffsetMs(guess);
  }
  const units = { d: 86400000, dni: 86400000, dzien: 86400000, dzień: 86400000, h: 3600000, g: 3600000, godz: 3600000, m: 60000, min: 60000 };
  let total = 0;
  for (const [, n, u] of s.matchAll(/(\d+)\s*(dni|dzień|dzien|d|godz|h|g|min|m)/g)) total += +n * units[u];
  return total ? Date.now() + total : null;
}

// ───────────── kanały: tworzenie gdy brak ─────────────
const VIEW = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];
const roleOverwrites = (ids) => ids.filter(isId).map((id) => ({ id, type: OverwriteType.Role, allow: VIEW }));
const botOverwrite = (guild) => ({ id: guild.members.me.id, type: OverwriteType.Member, allow: [...VIEW, PermissionFlagsBits.ManageChannels] });

async function findOrCreate(guild, id, name, type, extra = {}, staffIds = config.roles.admin) {
  if (isId(id)) {
    const ch = await guild.channels.fetch(id).catch(() => null);
    if (ch) return ch;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === type && c.name === name);
  if (found) return found;
  const created = await guild.channels.create({
    name,
    type,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      botOverwrite(guild),
      ...roleOverwrites(staffIds),
    ],
    ...extra,
  });
  console.log(`✅ Utworzono: ${created.name}`);
  return created;
}
const getLogChannel = (guild) =>
  findOrCreate(guild, C.logi, '📁︲logi-ticketów', ChannelType.GuildText, isId(config.adminCategoryId) ? { parent: config.adminCategoryId } : {});
const fetchChannel = (guild, id) => (isId(id) ? guild.channels.fetch(id).catch(() => null) : Promise.resolve(null));

// ╭──────────────────────────────────────────────╮
// │           PANELE INFORMACYJNE                 │
// ╰──────────────────────────────────────────────╯
function buildVerifyPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`✅${S}${SHOP} × Weryfikacja`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${E.e2}${S}Heja! __Zweryfikuj__ się na naszym serwerze, używając przycisku poniżej`));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(row(btn('verify', `${S}Weryfikacja`, '🔍')));
  addBanner(c, 'weryfikacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Weryfikacja'));
  return { components: [c], files: bannerFiles('weryfikacja'), flags: V2 };
}

function buildRulesPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`📕${S}${SHOP} × Regulamin`));
  config.regulamin.forEach((sec, i) => {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(
      text(`### ${E.e24}${S}${i + 1}. ${sec.title}\n` + sec.rules.map((r, j) => `> ${E.e2}${S}**${i + 1}.${j + 1}** ${r}`).join('\n')),
    );
  });
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Regulamin'));
  return { components: [c], flags: V2 };
}

function buildPaymentsPanel() {
  return simplePanel(`💸${S}${SHOP} × Metody Płatności`, [
    `> ${E.e10}${S}Blik`,
    `> ${E.e13}${S}PSC`,
    `> ${E.e12}${S}LTC`,
    `> ${E.e16}${S}PayPal`,
  ]);
}

function buildPricePanel() {
  const p = simplePanel(`📁${S}${SHOP} × Cennik`, [`${E.e2}${S}Obecny cennik na ${config.price.server} wynosi **${priceLabel()}**`]);
  addBanner(p.components[0], 'cennik');
  p.components[0].addSeparatorComponents(sep()).addTextDisplayComponents(foot('Cennik'));
  return { ...p, files: bannerFiles('cennik') };
}

function buildCalcPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`💳${S}${SHOP} × Kalkulator`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${E.e2}${S}Policz, ile waluty dostaniesz za swoje złotówki albo ile zapłacisz za walutę!\n` +
        `> ${E.e2}${S}Aktualny kurs na ${config.price.server}: **${priceLabel()}**`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(row(btn('calc:zl', `${S}Mam złotówki`, '💸'), btn('calc:k', `${S}Chcę walutę`, '💰')));
  addBanner(c, 'kalkulator');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Kalkulator'));
  return { components: [c], files: bannerFiles('kalkulator'), flags: V2 };
}
function buildCalcModal(mode) {
  return new ModalBuilder()
    .setCustomId(`calcm:${mode}`)
    .setTitle('Kalkulator')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel(mode === 'zl' ? 'Ile masz złotówek?' : 'Ile waluty chcesz kupić?')
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId('ile')
            .setStyle(TextInputStyle.Short)
            .setPlaceholder(mode === 'zl' ? 'np. 10' : 'np. 120k albo 1.5kk')
            .setMaxLength(15),
        ),
    );
}
function parseK(s) {
  const m = /^([\d.,]+)\s*(kk|m|k)?$/i.exec(String(s).trim());
  if (!m) return null;
  let v = parseFloat(m[1].replace(',', '.'));
  const u = (m[2] || 'k').toLowerCase();
  v *= u === 'k' ? 1e3 : 1e6;
  return v > 0 ? v : null;
}

// ╭──────────────────────────────────────────────╮
// │            POWITANIA I WERYFIKACJA            │
// ╰──────────────────────────────────────────────╯
function buildWelcome(member) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`📕${S}${SHOP} × Witamy`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${E.e4}${S}Witamy <@${member.id}> na serwerze **${SHOP}**! Mamy nadzieję, że na niejednym zakupie u nas się skończy\n` +
        `> ${E.e4}${S}Kup swoje pierwsze 100k na anarchia.gg!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${E.e24}ヽ Obczaj nasz regulamin\n` +
        `> -# Hola hola hola, przed zakupem u nas na serwerze sprawdź __nasz__ **regulamin**, abyś wiedział co i jak!`,
    ),
  );
  if (isId(C.regulamin)) {
    c.addActionRowComponents(
      row(
        new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setURL(`https://discord.com/channels/${member.guild.id}/${C.regulamin}`)
          .setEmoji(ce(E.e2))
          .setLabel('ヽSprawdź regulamin'),
      ),
    );
  }
  addBanner(c, 'witamy');
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    row(btn('welcome_count', `ヽJesteś naszym ${member.guild.memberCount} użytkownikiem`, E.e2).setDisabled(true)),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Witamy'));
  return { components: [c], files: bannerFiles('witamy'), flags: V2, allowedMentions: { users: [member.id] } };
}

// ╭──────────────────────────────────────────────╮
// │                PANEL KLIENTA                  │
// ╰──────────────────────────────────────────────╯
function buildPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`📁${S}Panel Klienta × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${E.e2}${S}Hejka, jeśli chcesz skorzystać z panelu Klienta, wybierz __opcję__ poniżej!`));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    row(
      new StringSelectMenuBuilder()
        .setCustomId('vs_panel')
        .setPlaceholder(`🌐${S}Wybierz Sekcję`)
        .addOptions(
          { label: `${S}Sprawdź ile wydałeś`, value: 'wydane', emoji: ce(E.e24) },
          { label: `${S}Sprawdź swoją Historię`, value: 'historia', emoji: ce(E.e25) },
        ),
    ),
  );
  addBanner(c, 'klient');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Panel Klienta'));
  return { components: [c], files: bannerFiles('klient'), flags: V2 };
}

function buildSpent(userId, guildId) {
  const mine = purchasesOf(userId, guildId);
  const total = mine.reduce((sum, p) => sum + p.amount, 0);
  const c = newContainer();
  c.addTextDisplayComponents(head(`📕${S}Ile wydałeś × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${E.e4}${S}**__Twoje Statystyki__**`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      mine.length
        ? `> ${E.e2}${S}W naszym sklepie wydałeś okrągłe \`${zl(total)}\`\n> ${E.e23}${S}Liczba zakupów: \`${mine.length}\``
        : `> ${E.e2}${S}Nie masz jeszcze żadnych zakupów w naszym sklepie.`,
    ),
  );
  return { components: [c], flags: EPH };
}

const HISTORY_LIMIT = 10;
function buildHistory(userId, guildId) {
  const mine = purchasesOf(userId, guildId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`💸${S}Twoja Historia × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`# ${E.e24}${S}__Historia zakupów__`));
  c.addSeparatorComponents(sep());
  if (!mine.length) {
    c.addTextDisplayComponents(text(`> ${E.e23}${S}Brak zakupów.`));
  } else {
    const lines = mine
      .slice(-HISTORY_LIMIT)
      .reverse()
      .map(
        (p) =>
          `> ${E.e23}${S}Zakup za \`${zl(p.amount)}\` • <t:${p.createdAt}:f> • Sprzedał: <@${p.sellerId}>` +
          `\n> -# #${pad(p.number)}${p.note ? ` • ${clean(p.note).slice(0, 80)}` : ''}`,
      );
    if (mine.length > HISTORY_LIMIT) lines.push(`-# …i ${mine.length - HISTORY_LIMIT} starszych zakupów`);
    c.addTextDisplayComponents(text(lines.join('\n')));
  }
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────────────────────────────────────╮
// │                   TICKETY                     │
// ╰──────────────────────────────────────────────╯
function buildTicketPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`🌐${S}${SHOP} × Tickety`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(`> ${E.e25}${S}Heja! Chcesz kupić __Walutę__ na anarchia.gg lub coś innego? A może masz problem? Stwórz Ticketa **poniżej**!`),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    row(
      new StringSelectMenuBuilder()
        .setCustomId('vs_ticket')
        .setPlaceholder(`🔍${S}Wybierz odpowiednią kategorię`)
        .addOptions(
          Object.entries(config.categories)
            .filter(([, cat]) => !cat.hidden)
            .map(([id, cat]) => ({ label: `${S}${cat.label}`, value: id, emoji: ce(cat.emoji) })),
        ),
    ),
  );
  addBanner(c, 'tickety');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`-# 🔍${S}Panel Tickets`));
  return { components: [c], files: bannerFiles('tickety'), flags: V2 };
}

function buildTicketModal(catId) {
  const cat = config.categories[catId];
  const modal = new ModalBuilder().setCustomId(`tm:${catId}`).setTitle(cat.title.slice(0, 45));
  for (const q of cat.questions.slice(0, 5)) {
    const label = new LabelBuilder().setLabel(q.label.slice(0, 45));
    if (q.type === 'select') {
      label.setStringSelectMenuComponent(
        new StringSelectMenuBuilder()
          .setCustomId(q.id)
          .setPlaceholder(q.placeholder || 'Wybierz')
          .setRequired(q.required !== false)
          .addOptions(q.options.map((o) => ({ label: `${S}${o.label}`, value: o.label, ...(o.emoji ? { emoji: ce(o.emoji) } : {}) }))),
      );
    } else {
      label.setTextInputComponent(
        new TextInputBuilder()
          .setCustomId(q.id)
          .setStyle(q.type === 'paragraph' ? TextInputStyle.Paragraph : TextInputStyle.Short)
          .setPlaceholder((q.placeholder || '').slice(0, 100))
          .setRequired(q.required !== false)
          .setMaxLength(q.max || 100),
      );
    }
    modal.addLabelComponents(label);
  }
  return modal;
}

function readAnswers(interaction, catId) {
  const out = {};
  for (const q of config.categories[catId].questions) {
    try {
      out[q.id] = q.type === 'select' ? interaction.fields.getStringSelectValues(q.id)[0] || '' : interaction.fields.getTextInputValue(q.id) || '';
    } catch {
      out[q.id] = '';
    }
  }
  return out;
}

function buildTicketCreated(channelId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`✅${S}Ticket Utworzony × Powiadomienie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${E.e2}${S}Pomyślnie utworzyłeś Ticketa! Ticket znajduje się na kanale <#${channelId}>`));
  return { components: [c], flags: EPH };
}

function buildSummary(t) {
  const cat = config.categories[t.category];
  const c = newContainer();
  c.addTextDisplayComponents(head(`⚙️${S}${SHOP} × Podsumowanie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `# ${E.e4}${S}Informacje o Użytkowniku\n` +
        `> • ${E.e2}${S}**Ping:** <@${t.ownerId}>\n` +
        `> • ${E.e2}${S}**Tag:** \`${clean(t.ownerTag)}\`\n` +
        `> • ${E.e2}${S}**ID użytkownika:** \`${t.ownerId}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  const lines = [
    `# ${E.e23}${S}Informacje o zleceniu`,
    `> • ${E.e2}${S}**ID zlecenia:** \`${t.id}\``,
    `> • ${E.e2}${S}**Kategoria Ticketa:** \`${cat.label}\``,
  ];
  for (const [name, val] of t.extra || []) lines.push(`> • ${E.e2}${S}**${name}:** ${val}`);
  for (const q of cat.questions) {
    const val = clean(t.answers[q.id]) || 'Brak';
    lines.push(
      q.type === 'paragraph'
        ? `> • ${E.e2}${S}**${q.name}:**\n> \`\`\`${val.slice(0, 900).replace(/\n/g, ' ')}\`\`\``
        : `> • ${E.e2}${S}**${q.name}:** \`${val.slice(0, 100)}\``,
    );
  }
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    row(btn('vs_close', `${S}Zamknij Ticketa`, E.e8)),
    row(btn('vs_claim', `${S}Przejmij Ticketa`, E.e4)),
    row(btn('vs_settings', `${S}Ustawienia Ticketa`, E.e24)),
  );
  addBanner(c, 'podsumowanie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Podsumowanie Ticketa'));
  return { components: [c], files: bannerFiles('podsumowanie'), flags: V2 };
}

function buildClaimNotice(t, sellerId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`⚙️${S}${SHOP} × Powiadomienie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${E.e2}${S}**Ticketa przejął:** <@${sellerId}>\n` +
        `> • ${E.e2}${S}**Zarobek sprzedawcy:** \`${zl(sellerEarnings(sellerId, t.guildId))}\`\n` +
        `> • ${E.e2}${S}**Zrealizował ticketów:** \`${sellerCompleted(sellerId)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${E.e2}${S}Od teraz ten sprzedawca będzie zajmował się Twoim Ticketem`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Przejęto Ticketa'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildSettings() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`⚙️${S}${SHOP} × Ustawienia Ticketa`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${E.e2}${S}Chcesz kogoś dodać lub wyrzucić z Ticketa? Zrób to poniżej`));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    row(
      new StringSelectMenuBuilder()
        .setCustomId('vs_set')
        .setPlaceholder(`🔍${S}Wybierz Akcję Ticketa`)
        .addOptions(
          { label: `${S}Dodaj do Ticketa`, value: 'add', emoji: ce(E.e2) },
          { label: `${S}Usuń z Ticketa`, value: 'remove', emoji: ce(E.e2) },
          { label: `${S}Wezwij na Ticket`, value: 'summon', emoji: ce(E.e2) },
          { label: `${S}Oznacz jako zrealizowane`, value: 'done', emoji: ce(E.e2) },
        ),
    ),
  );
  return { components: [c], flags: EPH };
}

function buildUserPick(action) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`⚙️${S}${SHOP} × Ustawienia Ticketa`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${E.e2}${S}Wybierz osoby, które chcesz **${action === 'add' ? 'dodać do' : 'usunąć z'}** Ticketa`));
  c.addActionRowComponents(
    row(
      new UserSelectMenuBuilder()
        .setCustomId(`vs_${action}`)
        .setPlaceholder(action === 'add' ? '➕ Wybierz kogo dodać' : '➖ Wybierz kogo usunąć')
        .setMinValues(1)
        .setMaxValues(5),
    ),
  );
  return { components: [c], flags: EPH };
}

function buildSummonDm(t, sellerId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`🛒${S}${SHOP} × Wezwanie na Ticket`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(`${E.e2}${S}Hej, zostałeś wezwany na Ticketa! Wezwał cię <@${sellerId}>\n${E.e2}${S}Aby przejść do kanału, skorzystaj z przycisku poniżej`),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    row(
      new ButtonBuilder()
        .setStyle(ButtonStyle.Link)
        .setURL(`https://discord.com/channels/${t.guildId}/${t.channelId}`)
        .setEmoji(ce(E.e2))
        .setLabel(`${S}Przejdź do Ticketa`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Wezwanie na Ticket'));
  return { components: [c], flags: V2 };
}

function buildDoneModal(t) {
  const note = t.category === 'zakup' ? `${t.answers.ilosc || ''} • ${t.answers.serwer || ''}`.slice(0, 100) : '';
  const opis = new TextInputBuilder()
    .setCustomId('opis')
    .setStyle(TextInputStyle.Short)
    .setPlaceholder('np. 100k waluty • anarchia.gg')
    .setRequired(false)
    .setMaxLength(100);
  if (note) opis.setValue(note);
  return new ModalBuilder()
    .setCustomId('vsm_done')
    .setTitle('Oznacz jako zrealizowane')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Kwota zakupu (zł)')
        .setTextInputComponent(new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setPlaceholder('np. 25.50').setMaxLength(12)),
      new LabelBuilder().setLabel('Opis zakupu').setTextInputComponent(opis),
    );
}

function buildCloseDm(t, guild, fileName, buffer) {
  const cat = config.categories[t.category];
  const c = newContainer();
  const thumb = guild?.iconURL({ size: 256 }) || client.user?.displayAvatarURL({ size: 256 });
  const top = new SectionBuilder().addTextDisplayComponents(head(`🔒${S}${SHOP}™ × Ticket Zamknięty`));
  if (thumb) {
    top.setThumbnailAccessory(new ThumbnailBuilder().setURL(thumb));
    c.addSectionComponents(top);
  } else c.addTextDisplayComponents(head(`🔒${S}${SHOP}™ × Ticket Zamknięty`));
  c.addTextDisplayComponents(
    text(`${E.e25}${S}**Hejka <@${t.ownerId}>!** Twój ticket został __**zamknięty**__. Dziękujemy za **zaufanie** i skorzystanie z usług **${SHOP}™**!`),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${E.e4}${S}Informacje o Tickecie:\n` +
        `> - ${E.e2}${S}**ID Ticketa:** \`${t.id}\`\n` +
        `> - ${E.e2}${S}**Kategoria Ticketa:** \`${cat?.label || t.category}\`\n` +
        `> - ${E.e2}${S}**Zamknięto Ticketa:** <t:${t.closedAt}:F>\n` +
        `> - ${E.e2}${S}**Zamknięto przez:** <@${t.closedBy}>\n` +
        `> - ${E.e2}${S}**Powód:** \`${clean(t.closeReason)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addFileComponents(new FileBuilder().setURL(`attachment://${fileName}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zamknięto Twojego Ticketa'));
  return { components: [c], files: [new AttachmentBuilder(buffer, { name: fileName })], flags: V2, allowedMentions: { parse: [] } };
}

function buildCloseLog(t, fileName, buffer, messageCount) {
  const cat = config.categories[t.category];
  const c = newContainer();
  c.addTextDisplayComponents(head(`📁${S}${SHOP} × Log Ticketa`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> - ${E.e2}${S}**ID Ticketa:** \`${t.id}\`\n` +
        `> - ${E.e2}${S}**Kategoria:** \`${cat?.label || t.category}\`\n` +
        `> - ${E.e2}${S}**Klient:** <@${t.ownerId}> \`${clean(t.ownerTag)}\`\n` +
        `> - ${E.e2}${S}**Przejął:** ${t.claimedBy ? `<@${t.claimedBy}>` : '`Nikt`'}\n` +
        `> - ${E.e2}${S}**Zrealizowane:** ${t.completed ? `\`Tak\`${t.amount ? ` • \`${zl(t.amount)}\`` : ''}` : '`Nie`'}\n` +
        `> - ${E.e2}${S}**Otwarto:** <t:${t.createdAt}:f>\n` +
        `> - ${E.e2}${S}**Zamknięto:** <t:${t.closedAt}:f> przez <@${t.closedBy}>\n` +
        `> - ${E.e2}${S}**Powód:** \`${clean(t.closeReason)}\`\n` +
        `> - ${E.e2}${S}**Wiadomości:** \`${messageCount}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addFileComponents(new FileBuilder().setURL(`attachment://${fileName}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Log Ticketa'));
  return { components: [c], files: [new AttachmentBuilder(buffer, { name: fileName })], flags: V2, allowedMentions: { parse: [] } };
}

async function openTicketsOf(guild, userId) {
  const open = Object.values(tdb.tickets).filter((t) => !t.closed && t.ownerId === userId && t.guildId === guild.id);
  const alive = [];
  for (const t of open) {
    const ch = await guild.channels.fetch(t.channelId).catch(() => null);
    if (ch) alive.push(t);
    else t.closed = true;
  }
  if (alive.length !== open.length) tdb.save();
  return alive;
}

async function createTicket(interaction, catId, extra = {}) {
  const guild = interaction.guild;
  const cat = config.categories[catId];
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  if (catId !== 'odwolanie' && ddb.blacklist[interaction.user.id]) {
    return interaction.editReply(notice(`Jesteś na blackliście – możesz się tylko odwołać na kanale <#${C.blacklista}>.`));
  }
  const open = await openTicketsOf(guild, interaction.user.id);
  if (open.length >= config.maxOpenTickets) return interaction.editReply(notice(`Masz już otwarty ticket: <#${open[0].channelId}>`));

  const answers = readAnswers(interaction, catId);
  const nick = (answers.nick || interaction.user.username).replace(/[^\p{L}\p{N}_-]/gu, '').slice(0, 32) || interaction.user.username;
  const parent = isId(cat.parent) ? await guild.channels.fetch(cat.parent).catch(() => null) : null;
  const staffIds = staffRolesOf(catId);

  const channel = await guild.channels.create({
    name: `${cat.prefix}${S}${nick}`.slice(0, 95),
    type: ChannelType.GuildText,
    ...(parent ? { parent: parent.id } : {}),
    topic: `Ticket ${cat.label} • ${interaction.user.username} (${interaction.user.id})`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      botOverwrite(guild),
      { id: interaction.user.id, type: OverwriteType.Member, allow: VIEW },
      ...roleOverwrites(staffIds),
    ],
  });

  const t = {
    id: randomId(),
    channelId: channel.id,
    guildId: guild.id,
    ownerId: interaction.user.id,
    ownerTag: interaction.user.username,
    category: catId,
    answers,
    extra: extra.lines || [],
    createdAt: now(),
    claimedBy: null,
    completed: false,
  };
  tdb.tickets[channel.id] = t;
  tdb.save();

  await channel.send({ ...buildSummary(t), allowedMentions: { users: [t.ownerId] } });
  // powiadomienie dla obsługi (ping znika od razu)
  const pingRoles = catId === 'odwolanie' ? config.roles.admin : cat.staff.flatMap((g) => config.roles[g] || []);
  if (pingRoles.length) {
    channel
      .send({ content: pingRoles.map((r) => `<@&${r}>`).join(' '), allowedMentions: { roles: pingRoles } })
      .then((m) => setTimeout(() => m.delete().catch(() => {}), 1500))
      .catch(() => {});
  }
  console.log(`🎫 Nowy ticket ${t.id} (${cat.label}) od ${interaction.user.username}`);
  return interaction.editReply(buildTicketCreated(channel.id));
}

// ───────────── transkrypt HTML ─────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtDate = (d) =>
  d.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

function flatten(comps, out = []) {
  for (const c of comps || []) {
    if (c.type === 10 && c.content) out.push({ kind: 'text', content: c.content });
    else if (c.type === 14) out.push({ kind: 'sep' });
    else if (c.type === 12) for (const it of c.items || []) out.push({ kind: 'img', url: it.media?.url });
    else if (c.type === 13) out.push({ kind: 'file', url: c.file?.url });
    else if (c.type === 3 || c.type === 5) out.push({ kind: 'select', label: c.placeholder || 'Menu' });
    else if (c.type === 2) out.push({ kind: 'button', label: c.label || '', emoji: c.emoji });
    if (c.type === 17) out.push({ kind: 'container', items: flatten(c.components) });
    else if (c.components) flatten(c.components, out);
  }
  return out;
}

function makeMd(names) {
  const emojiImg = (id, name, a) => `<img class="emoji" src="https://cdn.discordapp.com/emojis/${id}.${a ? 'gif' : 'png'}" alt=":${esc(name)}:">`;
  const inline = (s) => {
    let h = esc(s);
    const codes = [];
    const emojis = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => {
      codes.push(c);
      return `\u0000${codes.length - 1}\u0000`;
    });
    h = h.replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, n, id) => {
      emojis.push(emojiImg(id, n, a));
      return `\u0001${emojis.length - 1}\u0001`;
    });
    h = h
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/~~(.+?)~~/g, '<s>$1</s>')
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(names.get(id) || id)}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, () => `<span class="mention">@rola</span>`)
      .replace(/&lt;#(\d+)&gt;/g, (_, id) => `<span class="mention">#${esc(names.get('c' + id) || 'kanał')}</span>`)
      .replace(/&lt;t:(\d+)(?::[a-zA-Z])?&gt;/g, (_, ts) => `<span class="ts">${fmtDate(new Date(ts * 1000))}</span>`)
      .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>');
    return h.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${codes[i]}</code>`).replace(/\u0001(\d+)\u0001/g, (_, i) => emojis[i]);
  };
  const line = (l) => {
    if (l.startsWith('\u0003')) return `<pre class="hb">${esc(l.slice(1))}</pre>`;
    if (/^-#\s/.test(l)) return `<div class="sub">${inline(l.slice(3))}</div>`;
    if (/^#{1,3}\s/.test(l)) return `<div class="h">${inline(l.replace(/^#+\s/, ''))}</div>`;
    if (/^[-*]\s/.test(l)) return `<div>• ${inline(l.slice(2))}</div>`;
    return `<div>${inline(l)}</div>`;
  };
  return (src) => {
    const out = [];
    String(src)
      .replace(/^#{1,3}\s*```([^`\n]*)```\s*$/gm, (_, t) => '\u0003' + t)
      .split(/```(?:\w*\n)?([\s\S]*?)```/g)
      .forEach((p, idx) => {
        if (idx % 2) return out.push(`<pre>${esc(p.replace(/\n$/, ''))}</pre>`);
        let quote = [];
        const flushQ = () => {
          if (quote.length) out.push(`<blockquote>${quote.join('')}</blockquote>`);
          quote = [];
        };
        for (const l of p.split('\n')) {
          if (/^>\s?/.test(l)) {
            quote.push(line(l.replace(/^>\s?/, '')));
            continue;
          }
          flushQ();
          if (l.trim()) out.push(line(l));
        }
        flushQ();
      });
    return out.join('');
  };
}

function renderItems(items, md) {
  return items
    .map((it) => {
      if (it.kind === 'text') return `<div class="td">${md(it.content)}</div>`;
      if (it.kind === 'sep') return '<hr>';
      if (it.kind === 'img') return it.url ? `<img class="media" src="${esc(it.url)}" alt="">` : '';
      if (it.kind === 'file') return `<a class="file" href="${esc(it.url || '#')}">📄 ${esc((it.url || 'plik').split('/').pop().split('?')[0])}</a>`;
      if (it.kind === 'select') return `<div class="select"><span>${md(it.label)}</span><span>⌄</span></div>`;
      if (it.kind === 'button') {
        const em = it.emoji?.id ? `<img class="emoji" src="https://cdn.discordapp.com/emojis/${it.emoji.id}.png" alt="">` : esc(it.emoji?.name || '');
        return `<span class="btn">${em}${esc(it.label)}</span>`;
      }
      if (it.kind === 'container') return `<div class="container">${renderItems(it.items, md)}</div>`;
      return '';
    })
    .join('');
}

function renderTranscript({ guild, channel, messages, ticket }) {
  const names = new Map();
  for (const m of messages) {
    names.set(m.author.id, m.author.globalName || m.author.username);
    for (const u of m.mentions?.users?.values?.() || []) names.set(u.id, u.globalName || u.username);
  }
  names.set(ticket.ownerId, names.get(ticket.ownerId) || ticket.ownerTag);
  names.set('c' + channel.id, channel.name);
  const md = makeMd(names);
  const cat = config.categories[ticket.category];
  let last = null;
  const rows = messages.map((m) => {
    const a = m.author;
    const grouped = last && last.author.id === a.id && m.createdTimestamp - last.createdTimestamp < 5 * 60000;
    last = m;
    let body = m.content ? `<div class="content">${md(m.content)}</div>` : '';
    for (const e of m.embeds || []) {
      body += `<div class="container">${e.title ? `<div class="h">${esc(e.title)}</div>` : ''}${e.description ? `<div class="td">${md(e.description)}</div>` : ''}${(e.fields || []).map((f) => `<div class="td"><b>${esc(f.name)}</b>${md(f.value)}</div>`).join('')}</div>`;
    }
    body += renderItems(flatten((m.components || []).map((c) => (c.toJSON ? c.toJSON() : c))), md);
    for (const att of m.attachments?.values?.() || []) {
      const isImg = att.contentType?.startsWith('image/') || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(att.url);
      body += isImg ? `<a href="${esc(att.url)}"><img class="media" src="${esc(att.url)}" alt=""></a>` : `<a class="file" href="${esc(att.url)}">📄 ${esc(att.name || 'plik')}</a>`;
    }
    const name = a.globalName || a.username;
    return grouped
      ? `<div class="msg g"><span class="gt">${m.createdAt.toLocaleTimeString('pl-PL', { timeZone: 'Europe/Warsaw', hour: '2-digit', minute: '2-digit' })}</span><div class="body">${body}</div></div>`
      : `<div class="msg"><img class="av" src="${esc(a.displayAvatarURL({ size: 64 }))}" alt=""><div class="body"><div class="meta"><span class="name">${esc(name)}</span>${a.bot ? '<span class="tag">APL.</span>' : ''}<span class="time">${fmtDate(m.createdAt)}</span></div>${body}</div></div>`;
  });
  const stat = (k, v) => `<div class="stat"><span>${k}</span><b>${esc(v)}</b></div>`;
  const icon = guild?.iconURL({ size: 128 }) || client.user?.displayAvatarURL({ size: 128 }) || '';
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Transkrypt ${esc(ticket.id)} × ${esc(SHOP)}</title>
<style>
:root{--bg:#313338;--panel:#2b2d31;--deep:#1e1f22;--line:#3f4147;--text:#dbdee1;--dim:#949ba4;--accent:${config.transcriptColor}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 "gg sans","Noto Sans",Helvetica,Arial,sans-serif}
a{color:#00a8fc;text-decoration:none}a:hover{text-decoration:underline}
header{background:linear-gradient(120deg,#052e16,#0b0f0c 70%);border-bottom:3px solid var(--accent);padding:26px 20px}
.hw{max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between}
.id{display:flex;gap:14px;align-items:center}.logo{width:64px;height:64px;border-radius:16px;background:var(--deep)}
.brand{font:800 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em;color:#86efac}
h1{margin:6px 0 0;color:#fff;font-size:26px}h1 small{color:var(--dim);font-size:15px;font-weight:500}
.stats{display:flex;flex-wrap:wrap;gap:10px}.stat{background:rgba(0,0,0,.3);border:1px solid rgba(34,197,94,.35);border-radius:10px;padding:8px 12px;min-width:110px}
.stat span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim)}.stat b{color:#fff;font-size:14px}
main{max-width:980px;margin:0 auto;padding:16px 20px 40px}
.msg{display:flex;gap:16px;padding:6px 8px;border-radius:6px;margin-top:12px}.msg:hover{background:#2e3035}
.msg.g{margin-top:0;padding-top:1px;padding-bottom:1px}.gt{width:40px;flex:none;font-size:11px;color:transparent;text-align:right;padding-top:4px}.msg.g:hover .gt{color:var(--dim)}
.av{width:40px;height:40px;border-radius:50%;flex:none;background:var(--deep)}
.body{min-width:0;flex:1}.meta{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.name{font-weight:600;color:#f2f3f5}.time{font-size:12px;color:var(--dim)}
.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:600;padding:1px 5px;border-radius:4px}
.content,.td{overflow-wrap:anywhere}.td+.td{margin-top:6px}
.container{background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:12px 14px;margin-top:6px;max-width:560px}
hr{border:0;border-top:1px solid var(--line);margin:10px 0}
pre{background:#1e1f22;border:1px solid #232428;border-radius:6px;padding:9px 12px;margin:4px 0;font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;color:#dbdee1;white-space:pre-wrap}
code{background:#1e1f22;border-radius:4px;padding:0 4px;font:13px ui-monospace,Menlo,Consolas,monospace}
blockquote{margin:2px 0;border-left:4px solid #4e5058;padding-left:12px;line-height:1.6}
b{color:#f2f3f5}.sub{font-size:12px;color:var(--dim)}.h{font-weight:700;color:#fff;font-size:18px;margin:2px 0}
.hb{font-size:20px;font-weight:700;padding:12px 14px;color:#fff}
.emoji{width:20px;height:20px;vertical-align:-4px;object-fit:contain}.h .emoji{width:26px;height:26px;vertical-align:-6px}
.mention{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}
.ts{background:rgba(255,255,255,.06);border-radius:3px;padding:0 3px}
.select{background:var(--deep);border:1px solid #45474e;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;color:var(--dim)}
.btn{display:flex;width:max-content;align-items:center;gap:4px;margin:6px 0 0;padding:6px 14px;border-radius:8px;color:#fff;font-size:14px;background:#4e5058}
.media{display:block;max-width:100%;border-radius:8px;margin-top:6px;max-height:340px}
.file{display:inline-flex;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-top:6px}
footer{max-width:980px;margin:0 auto;padding:16px 20px 30px;color:var(--dim);font-size:12px;border-top:1px solid var(--line)}
</style></head><body>
<header><div class="hw"><div class="id">${icon ? `<img class="logo" src="${esc(icon)}" alt="">` : ''}<div>
<div class="brand">${esc(SHOP.toUpperCase())}™ × TRANSKRYPT</div>
<h1>${esc(cat?.prefix || '🎫')} Ticket ${esc(ticket.id)} <small>#${esc(channel.name)}</small></h1>
</div></div><div class="stats">
${stat('Kategoria', cat?.label || '—')}
${stat('Klient', ticket.ownerTag)}
${stat('Przejął', ticket.claimedBy ? names.get(ticket.claimedBy) || ticket.claimedBy : 'Nikt')}
${stat('Zrealizowane', ticket.completed ? (ticket.amount ? zl(ticket.amount) : 'Tak') : 'Nie')}
${stat('Wiadomości', String(messages.length))}
</div></div></header>
<main>${rows.join('\n')}</main>
<footer>© ${new Date().getFullYear()} ${esc(SHOP)}™ × Otwarty ${fmtDate(new Date(ticket.createdAt * 1000))} × Zamknięty ${fmtDate(new Date((ticket.closedAt || now()) * 1000))} × Powód: ${esc(ticket.closeReason || 'Brak')}</footer>
</body></html>`;
}

async function fetchAllMessages(channel, max = 2000) {
  const all = [];
  let before;
  while (all.length < max) {
    const batch = await channel.messages.fetch({ limit: 100, before, cache: false });
    if (!batch.size) break;
    all.push(...batch.values());
    before = batch.last().id;
    if (batch.size < 100) break;
  }
  return all.reverse();
}

async function closeTicket(interaction, t, reason = 'Ticket zamknięty.') {
  const channel = interaction.channel;
  const started = Date.now();
  await interaction.reply(simplePanel(`🔒${S}${SHOP} × Zamykanie`, [`${E.e2}${S}Ticket zostanie zamknięty za **5 sekund**...`]));
  t.closed = true;
  t.closedAt = now();
  t.closedBy = interaction.user.id;
  t.closeReason = reason;
  tdb.save();

  const messages = await fetchAllMessages(channel).catch((e) => {
    console.error('Transkrypt:', e.message);
    return [];
  });
  const fileName = `transcript-${t.id}.html`;
  const buffer = Buffer.from(renderTranscript({ guild: interaction.guild, channel, messages, ticket: t }), 'utf8');

  const owner = await client.users.fetch(t.ownerId).catch(() => null);
  if (owner) await owner.send(buildCloseDm(t, interaction.guild, fileName, buffer)).catch(() => console.log(`ℹ️ ${t.ownerTag} ma zablokowane PV`));
  const log = await getLogChannel(interaction.guild).catch((e) => console.error('Logi:', e.message));
  if (log) await log.send(buildCloseLog(t, fileName, buffer, messages.length)).catch((e) => console.error('Logi:', e.message));

  await sleep(Math.max(0, 5000 - (Date.now() - started)));
  await channel.delete(`Ticket ${t.id} zamknięty`).catch((e) => console.error('Usuwanie kanału:', e.message));
  console.log(`🔒 Zamknięto ticket ${t.id}`);
}

// ───────────── legit check + liczniki w nazwach kanałów ─────────────
const renameState = {};
function queueRename(channelId, count) {
  if (!isId(channelId)) return;
  const st = (renameState[channelId] ||= { last: 0 });
  st.count = count;
  if (st.timer) return;
  // Discord pozwala zmienić nazwę kanału 2× na 10 minut
  const wait = Math.max(0, st.last + 5 * 60000 - Date.now());
  st.timer = setTimeout(async () => {
    st.timer = null;
    st.last = Date.now();
    const ch = await client.channels.fetch(channelId).catch(() => null);
    if (!ch) return;
    const name = /\d+$/.test(ch.name) ? ch.name.replace(/\d+$/, String(st.count)) : `${ch.name}-${st.count}`;
    if (name !== ch.name) await ch.setName(name).catch((e) => console.error('Zmiana nazwy kanału:', e.message));
  }, wait);
}
function bumpLegit() {
  const day = warsawDay();
  if (ddb.lc.day !== day) {
    ddb.lc.day = day;
    ddb.lc.today = 0;
  }
  ddb.lc.total += 1;
  ddb.lc.today += 1;
  ddb.save();
  queueRename(C.legitCheck, ddb.lc.total);
  queueRename(C.dzienneLc, ddb.lc.today);
  return ddb.lc.total;
}
function buildLegit(t, sellerId, amount, note, number) {
  return {
    ...simplePanel(
      `✅${S}${SHOP} × Legit Check #${number}`,
      [
        `> • ${E.e2}${S}**Klient:** <@${t.ownerId}>`,
        `> • ${E.e2}${S}**Sprzedawca:** <@${sellerId}>`,
        ...(amount ? [`> • ${E.e2}${S}**Kwota:** \`${zl(amount)}\``] : []),
        ...(note ? [`> • ${E.e2}${S}**Produkt:** \`${clean(note)}\``] : []),
        `> • ${E.e2}${S}**Data:** <t:${now()}:f>`,
      ],
      'Legit Check',
    ),
    allowedMentions: { parse: [] },
  };
}

async function markDone(interaction, t, amount, note) {
  const sellerId = t.claimedBy || interaction.user.id;
  t.completed = true;
  t.completedBy = sellerId;
  t.amount = amount || 0;
  tdb.sellers[sellerId] = { completed: sellerCompleted(sellerId) + 1 };
  tdb.save();
  if (amount) addPurchase({ guildId: t.guildId, clientId: t.ownerId, sellerId, amount, note, ticketId: t.id });

  await interaction.channel.send({
    ...simplePanel(
      `✅${S}${SHOP} × Zrealizowano`,
      [
        `> • ${E.e2}${S}**Zlecenie:** \`${t.id}\``,
        `> • ${E.e2}${S}**Zrealizował:** <@${sellerId}>`,
        ...(amount ? [`> • ${E.e2}${S}**Kwota:** \`${zl(amount)}\``] : []),
        ...(note ? [`> • ${E.e2}${S}**Opis:** \`${clean(note)}\``] : []),
        '',
        `${E.e2}${S}Dziękujemy <@${t.ownerId}> za zakupy w **${SHOP}**! Zostaw opinię na <#${C.opinie}> ⭐`,
      ],
      'Zlecenie zrealizowane',
    ),
    allowedMentions: { users: [t.ownerId] },
  });

  if (t.category === 'zakup') {
    // rola Klient
    if (isId(config.roles.client)) {
      const m = await interaction.guild.members.fetch(t.ownerId).catch(() => null);
      if (m) await m.roles.add(config.roles.client).catch((e) => console.error('Rola Klient:', e.message));
    }
    // legit check
    const lc = await fetchChannel(interaction.guild, C.legitCheck);
    if (lc) {
      const n = bumpLegit();
      await lc.send(buildLegit(t, sellerId, amount, note, n)).catch((e) => console.error('Legit check:', e.message));
    }
  }
}

// ╭──────────────────────────────────────────────╮
// │                  BLACKLISTA                   │
// ╰──────────────────────────────────────────────╯
function buildBlModal() {
  return new ModalBuilder()
    .setCustomId('blm')
    .setTitle('Wystaw Blacklistę')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Użytkownik z serwera')
        .setDescription('Wybierz osobę albo wpisz jej ID poniżej')
        .setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('user').setRequired(false).setMaxValues(1)),
      new LabelBuilder()
        .setLabel('ID użytkownika')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('userid').setStyle(TextInputStyle.Short).setPlaceholder('np. 123456789012345678').setRequired(false).setMaxLength(20),
        ),
      new LabelBuilder()
        .setLabel('Powód')
        .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setPlaceholder('np. Chargeback z PayPal').setMaxLength(500)),
    );
}

function buildBlEntry(b, removed) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`📁${S}${SHOP} × Blacklista`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${E.e2}${S}**Użytkownik:** <@${b.userId}> \`${clean(b.tag)}\`\n` +
        `> • ${E.e2}${S}**ID użytkownika:** \`${b.userId}\`\n` +
        `> • ${E.e2}${S}**Powód Bl:** \`${clean(b.reason)}\`\n` +
        `> • ${E.e2}${S}**Data wystawienia:** <t:${b.createdAt}:f>`,
    ),
  );
  c.addSeparatorComponents(sep());
  if (removed) {
    c.addTextDisplayComponents(text(`✅${S}**Blacklista usunięta** przez <@${removed.by}> • <t:${removed.at}:f>`));
  } else {
    c.addActionRowComponents(
      row(btn(`bl_rm:${b.userId}`, `${S}Kliknij aby usunąć Blacklistę`, E.e2), btn(`bl_appeal:${b.userId}`, `${S}Kliknij aby się odwołać od Blacklisty`, E.e2)),
    );
  }
  addBanner(c, 'blacklista');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Blacklista'));
  return { components: [c], files: bannerFiles('blacklista'), flags: V2, allowedMentions: { parse: [] } };
}

async function submitBlacklist(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  let userId = '';
  try {
    userId = interaction.fields.getSelectedUsers('user')?.first()?.id || '';
  } catch {
    /* brak wyboru */
  }
  if (!userId) userId = (interaction.fields.getTextInputValue('userid') || '').replace(/\D/g, '');
  if (!isId(userId)) return interaction.editReply(notice('Wybierz użytkownika albo wpisz poprawne ID.'));
  if (ddb.blacklist[userId]) return interaction.editReply(notice(`<@${userId}> jest już na blackliście.`));
  const user = await client.users.fetch(userId).catch(() => null);
  const b = {
    userId,
    tag: user?.username || 'nieznany',
    reason: interaction.fields.getTextInputValue('powod'),
    by: interaction.user.id,
    createdAt: now(),
  };
  const ch = await fetchChannel(interaction.guild, C.blacklista);
  if (!ch) return interaction.editReply(notice('Nie znaleziono kanału blacklisty – sprawdź ID w configu.'));
  const msg = await ch.send(buildBlEntry(b));
  b.channelId = ch.id;
  b.messageId = msg.id;
  ddb.blacklist[userId] = b;
  ddb.save();
  console.log(`🏴 Blacklista: ${b.tag} (${userId})`);
  return interaction.editReply(notice(`Dodano <@${userId}> do blacklisty: ${msg.url}`, true));
}

// ╭──────────────────────────────────────────────╮
// │                    OPINIE                     │
// ╰──────────────────────────────────────────────╯
function buildOpinionPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`⭐${S}Wystaw Opinię × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${E.e4}${S}Siemka! Chcesz ocenić nasz serwis lub po prostu ocenić zakup?`));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(row(btn('op_open', `${S}Wystaw opinię`, E.e23)));
  addBanner(c, 'opinie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`-# ⭐${S}Wystaw opinię × ${SHOP}`));
  return { components: [c], files: bannerFiles('opinie'), flags: V2 };
}
function buildOpinionModal() {
  const starSelect = (id) =>
    new StringSelectMenuBuilder()
      .setCustomId(id)
      .setPlaceholder('Wybierz ocenę')
      .addOptions([5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} (${n}/5)`, value: String(n) })));
  return new ModalBuilder()
    .setCustomId('opm')
    .setTitle('Wystaw opinię')
    .addLabelComponents(
      new LabelBuilder().setLabel('Czas realizacji').setStringSelectMenuComponent(starSelect('czas')),
      new LabelBuilder().setLabel('Przebieg realizacji').setStringSelectMenuComponent(starSelect('przebieg')),
      new LabelBuilder().setLabel('Produkt / jakość').setStringSelectMenuComponent(starSelect('jakosc')),
      new LabelBuilder()
        .setLabel('Treść opinii')
        .setTextInputComponent(new TextInputBuilder().setCustomId('tresc').setStyle(TextInputStyle.Paragraph).setPlaceholder('Jak oceniasz zakup?').setMaxLength(500)),
      new LabelBuilder()
        .setLabel('Co możemy poprawić?')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('poprawic').setStyle(TextInputStyle.Paragraph).setPlaceholder('Opcjonalnie').setRequired(false).setMaxLength(300),
        ),
    );
}
function buildOpinion(userId, o) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`⭐${S}Nowa Opinia × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${E.e4}${S}**Autor:** <@${userId}>\n` +
        `> • ${E.e2}${S}**Treść:** ${clean(o.tresc).replace(/\n/g, ' ')}\n` +
        `> • ${E.e2}${S}**Co możemy poprawić:** ${clean(o.poprawic).replace(/\n/g, ' ') || 'Brak'}\n\n` +
        `> • ${E.e2}${S}**Czas:** ${stars(o.czas)}\n` +
        `> • ${E.e2}${S}**Przebieg:** ${stars(o.przebieg)}\n` +
        `> • ${E.e2}${S}**Jakość produktu:** ${stars(o.jakosc)}`,
    ),
  );
  addBanner(c, 'opinie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Nowa Opinia'));
  return { components: [c], files: bannerFiles('opinie'), flags: V2, allowedMentions: { parse: [] } };
}
// panel z przyciskiem zawsze na dole kanału opinii
const stickyTimers = {};
function repostSticky(channel, delay = 2500) {
  clearTimeout(stickyTimers[channel.id]);
  stickyTimers[channel.id] = setTimeout(async () => {
    const old = ddb.sticky[channel.id];
    if (old) await channel.messages.delete(old).catch(() => {});
    const msg = await channel.send(buildOpinionPanel()).catch((e) => console.error('Panel opinii:', e.message));
    if (msg) {
      ddb.sticky[channel.id] = msg.id;
      ddb.save();
    }
  }, delay);
}

// ╭──────────────────────────────────────────────╮
// │                  REKRUTACJA                   │
// ╰──────────────────────────────────────────────╯
const RECRUIT = {
  sprzedawca: {
    label: 'Sprzedawcę',
    name: 'Sprzedawca',
    role: () => config.roles.acceptSeller,
    win: 'Obczaj kanały dla sprzedawców i zacznij sprzedawać już dzisiaj!',
    questions: [
      { id: 'imie', label: 'Jak masz na imię?', placeholder: 'np. Kuba' },
      { id: 'nick', label: 'Twój nick w Minecraft', placeholder: 'np. Steve', max: 32 },
      { id: 'limit', label: 'Jaki chcesz limit?', placeholder: 'np. 500k' },
      { id: 'czas', label: 'Ile czasu możesz poświęcić serwerowi?', placeholder: 'np. 3h dziennie' },
      { id: 'dlaczego', label: 'Dlaczego chcesz dołączyć do naszego zespołu?', placeholder: 'Napisz kilka zdań o sobie...', paragraph: true },
    ],
  },
  pomocnik: {
    label: 'Pomocnika',
    name: 'Pomocnik',
    role: () => config.roles.acceptHelper,
    win: 'Obczaj kanały dla administracji i zacznij pomagać już dzisiaj!',
    questions: [
      { id: 'imie', label: 'Jak masz na imię?', placeholder: 'np. Kuba' },
      { id: 'nick', label: 'Twój nick w Minecraft', placeholder: 'np. Steve', max: 32 },
      { id: 'doswiadczenie', label: 'Masz doświadczenie w moderacji?', placeholder: 'Gdzie i jak długo?', paragraph: true },
      { id: 'czas', label: 'Ile czasu możesz poświęcić serwerowi?', placeholder: 'np. 3h dziennie' },
      { id: 'dlaczego', label: 'Dlaczego chcesz dołączyć do naszego zespołu?', placeholder: 'Napisz kilka zdań o sobie...', paragraph: true },
    ],
  },
};

function buildRecruitPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`🔔${S}${SHOP} × Rekrutacja`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(`> ${E.e24}${S}Hej! Chciałbyś dołączyć do zespołu jako Sprzedawca lub Pomocnik? Zobacz dostępne rekrutacje poniżej`),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(row(btn('rk_open:sprzedawca', `${S}Rekrutacja na Sprzedawcę`, '🔍'), btn('rk_open:pomocnik', `${S}Rekrutacja na Pomocnika`, '📁')));
  addBanner(c, 'rekrutacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Rekrutacja'));
  return { components: [c], files: bannerFiles('rekrutacja'), flags: V2 };
}
function buildRecruitModal(type) {
  const r = RECRUIT[type];
  const modal = new ModalBuilder().setCustomId(`rkm:${type}`).setTitle(`Rekrutacja na ${r.label}`.slice(0, 45));
  for (const q of r.questions) {
    modal.addLabelComponents(
      new LabelBuilder()
        .setLabel(q.label.slice(0, 45))
        .setTextInputComponent(
          new TextInputBuilder()
            .setCustomId(q.id)
            .setStyle(q.paragraph ? TextInputStyle.Paragraph : TextInputStyle.Short)
            .setPlaceholder(q.placeholder)
            .setMaxLength(q.paragraph ? 1000 : q.max || 100),
        ),
    );
  }
  return modal;
}
function buildApplication(a, status) {
  const r = RECRUIT[a.type];
  const c = newContainer();
  c.addTextDisplayComponents(head(`📋${S}Podanie na ${r.name} × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${E.e2}${S}**Użytkownik:** <@${a.userId}> \`${clean(a.tag)}\`\n` +
        `> • ${E.e2}${S}**ID:** \`${a.userId}\`\n` +
        `> • ${E.e2}${S}**Wysłano:** <t:${a.createdAt}:f>`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      r.questions
        .map((q) => `> • ${E.e2}${S}**${q.label}**\n> ${clean(a.answers[q.id]).replace(/\n/g, ' ').slice(0, 400) || 'Brak'}`)
        .join('\n'),
    ),
  );
  c.addSeparatorComponents(sep());
  if (status) c.addTextDisplayComponents(text(status));
  else
    c.addActionRowComponents(
      row(btn(`rk_acc:${a.id}`, `${S}Zaakceptuj`, '✅', ButtonStyle.Success), btn(`rk_rej:${a.id}`, `${S}Odrzuć`, '✖️', ButtonStyle.Danger)),
    );
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}
function buildRecruitResult(a, accepted, reason) {
  const r = RECRUIT[a.type];
  return simplePanel(
    `✏️${S}Wynik Rekrutacji × ${SHOP}`,
    accepted
      ? [`${E.e4}${S}Brawo, udało się! Zostałeś przyjęty na **${r.name}**. ${r.win}`]
      : [`${E.e4}${S}Niestety, nie udało się dostać na **${r.name}**. Spróbuj następnym razem!`, `${E.e2}${S}**Powód:** \`${clean(reason)}\``],
    'Rekrutacja',
  );
}

// ╭──────────────────────────────────────────────╮
// │                   KONKURSY                    │
// ╰──────────────────────────────────────────────╯
function buildGiveawayModal() {
  const input = (id, label, placeholder, max = 100) =>
    new LabelBuilder()
      .setLabel(label)
      .setTextInputComponent(new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setPlaceholder(placeholder).setMaxLength(max));
  return new ModalBuilder()
    .setCustomId('gwm')
    .setTitle('Nowy Konkurs')
    .addLabelComponents(
      input('nagroda', 'Jaka nagroda?', 'np. 500k na anarchia.gg'),
      input('ilosc', 'Ilość wygranych', 'np. 1', 2),
      input('koniec', 'Data zakończenia', 'np. 1d 12h albo 30.11.2026 20:00', 30),
    );
}
function buildGiveaway(g) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`🎉${S}${SHOP} × ${g.ended ? 'Konkurs zakończony' : 'Nowy Konkurs'}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${E.e2}${S}**Nagroda:** ${clean(g.prize)}\n` +
        `> • ${E.e2}${S}**Data zakończenia:** <t:${Math.floor(g.endsAt / 1000)}:f> (<t:${Math.floor(g.endsAt / 1000)}:R>)\n` +
        `> • ${E.e2}${S}**Ilość wygranych:** \`${g.winners}\`` +
        (g.ended ? `\n> • ${E.e2}${S}**Wygrali:** ${g.result?.length ? g.result.map((id) => `<@${id}>`).join(', ') : 'Brak uczestników'}` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    row(btn(`gw_count:${g.id}`, `${S}W konkursie bierze udział: ${g.users.length}`, E.e2).setDisabled(true)),
    row(btn(`gw_join:${g.id}`, `${S}Weź udział w konkursie`, E.e2, ButtonStyle.Success).setDisabled(!!g.ended)),
  );
  addBanner(c, 'konkurs');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Konkurs'));
  return { components: [c], files: bannerFiles('konkurs'), flags: V2, allowedMentions: { parse: [] } };
}
async function endGiveaway(g) {
  g.ended = true;
  const pool = [...g.users];
  g.result = [];
  while (pool.length && g.result.length < g.winners) g.result.push(pool.splice(crypto.randomInt(pool.length), 1)[0]);
  ddb.save();
  const ch = await client.channels.fetch(g.channelId).catch(() => null);
  if (!ch) return;
  const msg = await ch.messages.fetch(g.messageId).catch(() => null);
  if (msg) await msg.edit({ ...buildGiveaway(g), attachments: [] }).catch(() => {});
  const winners = g.result.map((id) => `<@${id}>`).join(', ');
  await ch
    .send({
      ...simplePanel(`✅${S}${SHOP} × Koniec konkursu`, [
        g.result.length
          ? `${E.e23}${S}Koniec konkursu! Konkurs ${g.result.length > 1 ? 'wygrali' : 'wygrał/a'} ${winners}! Gratulacje, po odbiór zgłoś się na Ticket <#${C.tickety}>`
          : `${E.e23}${S}Koniec konkursu! Niestety nikt nie wziął udziału.`,
        `-# Nagroda: ${clean(g.prize)}`,
      ]),
      allowedMentions: { users: g.result },
    })
    .catch((e) => console.error('Konkurs:', e.message));
  console.log(`🎉 Koniec konkursu ${g.id}: ${g.result.join(', ') || 'brak'}`);
}

// ╭──────────────────────────────────────────────╮
// │                     DROP                      │
// ╰──────────────────────────────────────────────╯
function rollDrop() {
  const total = config.drop.table.reduce((s, x) => s + x.weight, 0);
  let r = crypto.randomInt(total);
  for (const x of config.drop.table) {
    if ((r -= x.weight) < 0) return x.amount;
  }
  return null;
}
function buildDrop(userId, amount) {
  return {
    ...simplePanel(`🔍${S}Wynik Dropu × ${SHOP}`, [
      amount
        ? `${E.e25}${S}Brawo <@${userId}>! Na dzień dzisiejszy wylosowałeś **${amount}**! Zrób SS, że wylosowałeś, otwórz Ticket i odbierz nagrodę!`
        : `${E.e25}${S}Niestety <@${userId}>, tym razem nie udało się trafić waluty. Spróbuj ponownie za godzinę!`,
      `-# Komendy /drop możesz używać co ${config.drop.cooldownMinutes} min.`,
    ]),
    allowedMentions: { parse: [] },
  };
}

// ╭──────────────────────────────────────────────╮
// │                   KOMENDY                     │
// ╰──────────────────────────────────────────────╯
const PANELS = {
  tickety: { name: 'Tickety', build: buildTicketPanel, channel: 'tickety' },
  klienta: { name: 'Panel Klienta', build: buildPanel, channel: 'panelKlienta' },
  weryfikacja: { name: 'Weryfikacja', build: buildVerifyPanel, channel: 'weryfikacja' },
  regulamin: { name: 'Regulamin', build: buildRulesPanel, channel: 'regulamin' },
  opinie: { name: 'Opinie', build: buildOpinionPanel, channel: 'opinie' },
  rekrutacja: { name: 'Rekrutacja', build: buildRecruitPanel },
  cennik: { name: 'Cennik', build: buildPricePanel, channel: 'cennik' },
  platnosci: { name: 'Metody płatności', build: buildPaymentsPanel, channel: 'metodyPlatnosci' },
  kalkulator: { name: 'Kalkulator', build: buildCalcPanel, channel: 'kalkulator' },
};

const commands = [
  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła wybrany panel na ten kanał')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('typ')
        .setDescription('Który panel?')
        .setRequired(true)
        .addChoices(...Object.entries(PANELS).map(([value, p]) => ({ name: p.name, value }))),
    ),
  new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Wysyła wszystkie panele na ich kanały z configu')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('wystaw_bl').setDescription('Wystaw blacklistę (administracja)'),
  new SlashCommandBuilder().setName('konkurs').setDescription('Utwórz nowy konkurs (administracja)'),
  new SlashCommandBuilder().setName('drop').setDescription('Spróbuj szczęścia – wylosuj walutę (co godzinę)'),
  new SlashCommandBuilder()
    .setName('zakup')
    .setDescription('Zakupy klientów (dla sprzedawców)')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj zakup klienta')
        .addUserOption((o) => o.setName('klient').setDescription('Kto kupił').setRequired(true))
        .addNumberOption((o) => o.setName('kwota').setDescription('Kwota w zł, np. 25.50').setRequired(true).setMinValue(0.01))
        .addStringOption((o) => o.setName('opis').setDescription('Co kupił, np. 100k waluty').setMaxLength(100)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń zakup (pomyłka)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zakupu, np. 12').setRequired(true).setMinValue(1)),
    ),
].map((c) => c.toJSON());

async function registerCommands(guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: commands })
    .then(() => console.log(`✅ Komendy dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

async function sendPanel(channel, key) {
  const msg = await channel.send(PANELS[key].build());
  if (key === 'opinie') {
    ddb.sticky[channel.id] = msg.id;
    ddb.save();
  }
  return msg;
}

// ╭──────────────────────────────────────────────╮
// │                 INTERAKCJE                    │
// ╰──────────────────────────────────────────────╯
const NO_PERMS = 'Nie masz uprawnień do tej akcji.';

async function handleCommand(interaction) {
  const name = interaction.commandName;

  if (name === 'panel') {
    const key = interaction.options.getString('typ');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await sendPanel(interaction.channel, key);
    return interaction.editReply(notice(`Wysłano panel: **${PANELS[key].name}**`, true));
  }

  if (name === 'setup') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const lines = [];
    for (const [key, p] of Object.entries(PANELS)) {
      if (!p.channel) {
        lines.push(`➖ ${p.name} – brak kanału w configu (użyj \`/panel\`)`);
        continue;
      }
      const ch = await fetchChannel(interaction.guild, C[p.channel]);
      if (!ch) {
        lines.push(`❌ ${p.name} – nie znaleziono kanału`);
        continue;
      }
      const ok = await sendPanel(ch, key).then(() => true).catch((e) => (console.error(`Setup ${key}:`, e.message), false));
      lines.push(`${ok ? '✅' : '❌'} ${p.name} → <#${ch.id}>`);
    }
    return interaction.editReply({ ...simplePanel(`⚙️${S}${SHOP} × Setup`, lines), flags: EPH });
  }

  if (name === 'wystaw_bl') {
    if (!isAdmin(interaction.member)) return interaction.reply(notice(NO_PERMS));
    return interaction.showModal(buildBlModal());
  }

  if (name === 'konkurs') {
    if (!isAdmin(interaction.member)) return interaction.reply(notice(NO_PERMS));
    return interaction.showModal(buildGiveawayModal());
  }

  if (name === 'drop') {
    if (isId(C.drop) && interaction.channelId !== C.drop) return interaction.reply(notice(`Komendy /drop możesz używać tylko na <#${C.drop}>.`));
    const last = ddb.drops[interaction.user.id] || 0;
    const next = last + config.drop.cooldownMinutes * 60000;
    if (Date.now() < next) return interaction.reply(notice(`Następny drop możesz odebrać <t:${Math.floor(next / 1000)}:R>.`));
    ddb.drops[interaction.user.id] = Date.now();
    ddb.save();
    return interaction.reply(buildDrop(interaction.user.id, rollDrop()));
  }

  if (name === 'zakup') {
    if (!isSeller(interaction.member)) return interaction.reply(notice(NO_PERMS));
    const sub = interaction.options.getSubcommand();
    if (sub === 'dodaj') {
      const klient = interaction.options.getUser('klient');
      const kwota = Math.round(interaction.options.getNumber('kwota') * 100) / 100;
      const opis = interaction.options.getString('opis') || '';
      const p = addPurchase({ guildId: interaction.guildId, clientId: klient.id, sellerId: interaction.user.id, amount: kwota, note: opis });
      const total = purchasesOf(klient.id, interaction.guildId).reduce((s, x) => s + x.amount, 0);
      return interaction.reply(
        notice(`Dodano zakup **#${pad(p.number)}**: <@${klient.id}> za \`${zl(kwota)}\`${opis ? ` (${clean(opis)})` : ''}.\n-# Klient wydał łącznie \`${zl(total)}\``, true),
      );
    }
    if (sub === 'usun') {
      const numer = interaction.options.getInteger('numer');
      const i = db.purchases.findIndex((p) => p.number === numer && p.guildId === interaction.guildId);
      if (i === -1) return interaction.reply(notice(`Nie ma zakupu #${pad(numer)}.`));
      const [p] = db.purchases.splice(i, 1);
      db.save();
      return interaction.reply(notice(`Usunięto zakup **#${pad(p.number)}** (<@${p.clientId}>, \`${zl(p.amount)}\`).`, true));
    }
  }
}

async function handle(interaction) {
  if (!interaction.inGuild()) return;
  if (interaction.isChatInputCommand()) return handleCommand(interaction);
  const id = interaction.customId || '';
  const [key, arg] = id.split(':');

  // ── weryfikacja ──
  if (id === 'verify') {
    const roles = config.roles;
    if (!isId(roles.verified)) return interaction.reply(notice('Rola weryfikacji nie jest ustawiona w configu.'));
    if (interaction.member.roles.cache.has(roles.verified)) return interaction.reply(notice('Jesteś już zweryfikowany!', true));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await interaction.member.roles.add(roles.verified);
    } catch (e) {
      console.error('❌ Weryfikacja – nie można nadać roli:', e.message);
      return interaction.editReply(
        notice('Nie udało się nadać roli. Administracja: przesuń rolę bota **wyżej** niż „Użytkownik” (Ustawienia serwera → Role).'),
      );
    }
    if (isId(roles.unverified)) await interaction.member.roles.remove(roles.unverified).catch(() => {});
    return interaction.editReply(notice(`Zweryfikowano! Witamy na **${SHOP}** 🎉`, true));
  }

  // ── panel klienta ──
  if (id === 'vs_panel') {
    const payload = interaction.values[0] === 'wydane' ? buildSpent(interaction.user.id, interaction.guildId) : buildHistory(interaction.user.id, interaction.guildId);
    await interaction.reply(payload);
    return interaction.message.edit({ ...buildPanel(), attachments: [] }).catch(() => {});
  }

  // ── kalkulator ──
  if (key === 'calc') return interaction.showModal(buildCalcModal(arg));
  if (key === 'calcm') {
    const raw = interaction.fields.getTextInputValue('ile');
    const rate = config.price.perZl;
    if (arg === 'zl') {
      const pln = parseFloat(raw.replace(',', '.').replace(/[^\d.]/g, ''));
      if (!pln || pln <= 0) return interaction.reply(notice('Podaj poprawną kwotę, np. `10`.'));
      return interaction.reply(notice(`Za **${zl(pln)}** dostaniesz **${fmtK(pln * rate)}** waluty na ${config.price.server} 💰`, true));
    }
    const k = parseK(raw);
    if (!k) return interaction.reply(notice('Podaj poprawną ilość, np. `120k` albo `1.5kk`.'));
    return interaction.reply(notice(`Za **${fmtK(k)}** waluty zapłacisz **${zl(Math.ceil((k / rate) * 100) / 100)}** 💸`, true));
  }

  // ── tickety: wybór kategorii → formularz ──
  if (id === 'vs_ticket') {
    const catId = interaction.values[0];
    if (!config.categories[catId]) return;
    if (ddb.blacklist[interaction.user.id]) {
      await interaction.reply(notice(`Jesteś na blackliście – możesz się tylko odwołać na kanale <#${C.blacklista}>.`));
    } else {
      const open = (await openTicketsOf(interaction.guild, interaction.user.id))[0];
      if (open && config.maxOpenTickets <= 1) await interaction.reply(notice(`Masz już otwarty ticket: <#${open.channelId}>`));
      else await interaction.showModal(buildTicketModal(catId));
    }
    return interaction.message.edit({ ...buildTicketPanel(), attachments: [] }).catch(() => {});
  }
  if (key === 'tm' && config.categories[arg]) {
    let extra = {};
    if (arg === 'odwolanie') {
      const b = ddb.blacklist[interaction.user.id];
      if (!b) return interaction.reply(notice('Nie jesteś na blackliście.'));
      extra = { lines: [['Powód blacklisty', `\`${clean(b.reason)}\``], ['Data blacklisty', `<t:${b.createdAt}:f>`]] };
    }
    return createTicket(interaction, arg, extra);
  }

  // ── blacklista ──
  if (id === 'blm') {
    if (!isAdmin(interaction.member)) return interaction.reply(notice(NO_PERMS));
    return submitBlacklist(interaction);
  }
  if (key === 'bl_rm') {
    if (!isAdmin(interaction.member)) return interaction.reply(notice(NO_PERMS));
    const b = ddb.blacklist[arg] || { userId: arg, tag: '?', reason: '?', createdAt: now() };
    delete ddb.blacklist[arg];
    ddb.save();
    await interaction.update({ ...buildBlEntry(b, { by: interaction.user.id, at: now() }), attachments: [] });
    const user = await client.users.fetch(arg).catch(() => null);
    if (user) {
      await user
        .send(simplePanel(`📁${S}${SHOP} × Blacklista`, [`${E.e2}${S}Twoja blacklista na **${SHOP}** została **usunięta**. Możesz znów robić zakupy!`]))
        .catch(() => {});
    }
    return;
  }
  if (key === 'bl_appeal') {
    if (interaction.user.id !== arg) return interaction.reply(notice('Możesz odwołać się tylko od swojej blacklisty.'));
    if (!ddb.blacklist[arg]) return interaction.reply(notice('Ta blacklista została już usunięta.', true));
    const open = (await openTicketsOf(interaction.guild, interaction.user.id))[0];
    if (open) return interaction.reply(notice(`Masz już otwarty ticket: <#${open.channelId}>`));
    return interaction.showModal(buildTicketModal('odwolanie'));
  }

  // ── opinie ──
  if (id === 'op_open') return interaction.showModal(buildOpinionModal());
  if (id === 'opm') {
    const o = {
      czas: interaction.fields.getStringSelectValues('czas')[0],
      przebieg: interaction.fields.getStringSelectValues('przebieg')[0],
      jakosc: interaction.fields.getStringSelectValues('jakosc')[0],
      tresc: interaction.fields.getTextInputValue('tresc'),
      poprawic: interaction.fields.getTextInputValue('poprawic') || '',
    };
    const ch = (await fetchChannel(interaction.guild, C.opinie)) || interaction.channel;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await ch.send(buildOpinion(interaction.user.id, o));
    repostSticky(ch, 500);
    return interaction.editReply(notice('Dziękujemy za opinię! ⭐', true));
  }

  // ── rekrutacja ──
  if (key === 'rk_open' && RECRUIT[arg]) {
    const pending = Object.values(ddb.applications).find((a) => a.userId === interaction.user.id && a.type === arg && a.status === 'pending');
    if (pending) return interaction.reply(notice(`Twoje podanie na **${RECRUIT[arg].label}** czeka na decyzję.`));
    return interaction.showModal(buildRecruitModal(arg));
  }
  if (key === 'rkm' && RECRUIT[arg]) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const a = {
      id: randomId(6),
      type: arg,
      userId: interaction.user.id,
      tag: interaction.user.username,
      answers: Object.fromEntries(RECRUIT[arg].questions.map((q) => [q.id, interaction.fields.getTextInputValue(q.id)])),
      createdAt: now(),
      status: 'pending',
    };
    const ch = await fetchChannel(interaction.guild, C.podania);
    if (!ch) return interaction.editReply(notice('Nie znaleziono kanału na podania – napisz do administracji.'));
    const msg = await ch.send(buildApplication(a));
    a.channelId = ch.id;
    a.messageId = msg.id;
    ddb.applications[a.id] = a;
    ddb.save();
    return interaction.editReply({
      ...simplePanel(`🔔${S}${SHOP} × Rekrutacja`, [
        `${E.e24}${S}Pomyślnie wysłano aplikację na **${RECRUIT[arg].label}**! O tym, czy zostaniesz przyjęty, czy też nie, zostaniesz poinformowany na PV`,
      ]),
      flags: EPH,
    });
  }
  if (key === 'rk_acc' || key === 'rk_rej' || key === 'rkm_rej') {
    if (!isAdmin(interaction.member)) return interaction.reply(notice(NO_PERMS));
    const a = ddb.applications[arg];
    if (!a || a.status !== 'pending') return interaction.reply(notice('To podanie zostało już rozpatrzone.'));
    if (key === 'rk_rej') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId(`rkm_rej:${a.id}`)
          .setTitle('Odrzuć podanie')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Powód odrzucenia')
              .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setMaxLength(500)),
          ),
      );
    }
    const accepted = key === 'rk_acc';
    const reason = accepted ? '' : interaction.fields.getTextInputValue('powod');
    a.status = accepted ? 'accepted' : 'rejected';
    a.decidedBy = interaction.user.id;
    a.reason = reason;
    ddb.save();
    if (accepted) {
      const roleId = RECRUIT[a.type].role();
      const m = isId(roleId) ? await interaction.guild.members.fetch(a.userId).catch(() => null) : null;
      if (m) await m.roles.add(roleId).catch((e) => console.error('Rola rekrutacji:', e.message));
    }
    const user = await client.users.fetch(a.userId).catch(() => null);
    const dmOk = user ? await user.send(buildRecruitResult(a, accepted, reason)).then(() => true).catch(() => false) : false;
    const status = `${accepted ? '✅' : '❌'}${S}**${accepted ? 'Zaakceptowane' : 'Odrzucone'}** przez <@${interaction.user.id}> • <t:${now()}:f>${reason ? `\n-# Powód: ${clean(reason)}` : ''}${dmOk ? '' : '\n-# ⚠️ Nie udało się wysłać PV (zablokowane wiadomości)'}`;
    const msg = interaction.message || (await interaction.channel.messages.fetch(a.messageId).catch(() => null));
    if (interaction.isButton()) return interaction.update(buildApplication(a, status));
    if (msg) await msg.edit(buildApplication(a, status)).catch(() => {});
    return interaction.reply(notice(`Odrzucono podanie <@${a.userId}>.`, true));
  }

  // ── konkursy ──
  if (id === 'gwm') {
    if (!isAdmin(interaction.member)) return interaction.reply(notice(NO_PERMS));
    const endsAt = parseEnd(interaction.fields.getTextInputValue('koniec'));
    const winners = parseInt(interaction.fields.getTextInputValue('ilosc'), 10);
    if (!endsAt || endsAt < Date.now() + 30000) return interaction.reply(notice('Zła data zakończenia. Wpisz np. `1d 12h`, `30m` albo `30.11.2026 20:00`.'));
    if (!winners || winners < 1 || winners > 50) return interaction.reply(notice('Ilość wygranych musi być od 1 do 50.'));
    const ch = (await fetchChannel(interaction.guild, C.konkursy)) || interaction.channel;
    const g = { id: randomId(6), prize: interaction.fields.getTextInputValue('nagroda'), winners, endsAt, users: [], channelId: ch.id, ended: false };
    const msg = await ch.send(buildGiveaway(g));
    g.messageId = msg.id;
    ddb.giveaways[g.id] = g;
    ddb.save();
    return interaction.reply(notice(`Konkurs utworzony: ${msg.url}`, true));
  }
  if (key === 'gw_join') {
    const g = ddb.giveaways[arg];
    if (!g || g.ended) return interaction.reply(notice('Ten konkurs już się zakończył.'));
    const i = g.users.indexOf(interaction.user.id);
    if (i === -1) g.users.push(interaction.user.id);
    else g.users.splice(i, 1);
    ddb.save();
    await interaction.update({ ...buildGiveaway(g), attachments: [] });
    return interaction.followUp(notice(i === -1 ? 'Bierzesz udział w konkursie! Powodzenia 🍀' : 'Wypisano Cię z konkursu.', i === -1));
  }

  // ── akcje w tickecie ──
  const ticketIds = ['vs_close', 'vs_claim', 'vs_settings', 'vs_set', 'vs_add', 'vs_remove', 'vsm_done'];
  if (!ticketIds.includes(id)) return;
  const t = getTicket(interaction.channelId);
  if (!t) return interaction.reply(notice('To nie jest aktywny ticket.'));
  if (!canHandle(interaction.member, t.category)) return interaction.reply(notice('Nie masz uprawnień do tej akcji – może to zrobić tylko obsługa sklepu.'));

  if (id === 'vs_close') return closeTicket(interaction, t);
  if (id === 'vs_claim') {
    if (t.claimedBy) return interaction.reply(notice(`Ten ticket już przejął <@${t.claimedBy}>.`));
    t.claimedBy = interaction.user.id;
    tdb.save();
    return interaction.reply(buildClaimNotice(t, interaction.user.id));
  }
  if (id === 'vs_settings') return interaction.reply(buildSettings());
  if (id === 'vs_set') {
    const action = interaction.values[0];
    if (action === 'add' || action === 'remove') return interaction.update(asUpdate(buildUserPick(action)));
    if (action === 'summon') {
      const owner = await client.users.fetch(t.ownerId).catch(() => null);
      const dmOk = owner ? await owner.send(buildSummonDm(t, interaction.user.id)).then(() => true).catch(() => false) : false;
      await interaction.channel.send({
        ...simplePanel(`🛒${S}${SHOP} × Wezwanie`, [`${E.e2}${S}<@${t.ownerId}>, zostałeś wezwany na Ticketa przez <@${interaction.user.id}>!`]),
        allowedMentions: { users: [t.ownerId] },
      });
      return interaction.update(asUpdate(notice(dmOk ? 'Wezwano klienta – dostał wiadomość na PV.' : 'Klient ma zablokowane PV – oznaczyłem go na kanale.', dmOk)));
    }
    if (action === 'done') {
      if (t.completed) return interaction.update(asUpdate(notice('Ten ticket jest już oznaczony jako zrealizowany.')));
      if (t.category === 'zakup') return interaction.showModal(buildDoneModal(t));
      await markDone(interaction, t, 0, '');
      return interaction.update(asUpdate(notice('Oznaczono ticket jako zrealizowany.', true)));
    }
    return;
  }
  if (id === 'vs_add' || id === 'vs_remove') {
    const adding = id === 'vs_add';
    const done = [];
    for (const user of interaction.users.values()) {
      if (user.bot || (!adding && user.id === t.ownerId)) continue;
      if (adding) {
        await interaction.channel.permissionOverwrites.edit(
          user.id,
          { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true, EmbedLinks: true },
          { type: OverwriteType.Member },
        );
      } else await interaction.channel.permissionOverwrites.delete(user.id).catch(() => {});
      done.push(user.id);
    }
    if (!done.length) return interaction.update(asUpdate(notice(adding ? 'Nikogo nie dodano.' : 'Nie można usunąć właściciela ticketa.')));
    const list = done.map((u) => `<@${u}>`).join(', ');
    await interaction.channel.send({
      ...simplePanel(`⚙️${S}${SHOP} × Ustawienia Ticketa`, [
        `${E.e2}${S}${list} ${adding ? 'został(a) dodany(a) do' : 'został(a) usunięty(a) z'} Ticketa przez <@${interaction.user.id}>`,
      ]),
      allowedMentions: { users: adding ? done : [] },
    });
    return interaction.update(asUpdate(notice(`${adding ? 'Dodano' : 'Usunięto'}: ${list}`, true)));
  }
  if (id === 'vsm_done') {
    if (t.completed) return interaction.reply(notice('Ten ticket jest już oznaczony jako zrealizowany.'));
    const amount = Math.round(parseFloat(interaction.fields.getTextInputValue('kwota').replace(',', '.').replace(/[^\d.]/g, '')) * 100) / 100;
    if (!amount || amount <= 0) return interaction.reply(notice('Podaj poprawną kwotę, np. `25.50`.'));
    const note = interaction.fields.getTextInputValue('opis') || '';
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await markDone(interaction, t, amount, note);
    return interaction.editReply(notice(`Zrealizowano! Dodano zakup za \`${zl(amount)}\` do historii klienta.`, true));
  }
}

// ostrzeżenie, gdy rola bota jest za nisko, żeby nadawać role z configu
function checkRoleOrder(guild) {
  const top = guild.members.me?.roles?.highest;
  if (!top) return;
  const r = config.roles;
  for (const [name, id] of [['Użytkownik', r.verified], ['Niezwerfikowany', r.unverified], ['Klient', r.client], ['Sprzedawca', r.acceptSeller], ['Pomocnik', r.acceptHelper]]) {
    const role = isId(id) && guild.roles.cache.get(id);
    if (role && role.position >= top.position) {
      console.log(`⚠️ Rola bota „${top.name}” jest niżej niż „${role.name}” – bot nie nada tej roli. Przesuń rolę bota wyżej (Ustawienia serwera → Role).`);
    }
  }
}

// ───────────── zdarzenia ─────────────
client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go.');
  for (const guild of client.guilds.cache.values()) {
    await registerCommands(guild);
    checkRoleOrder(guild);
  }
  // konkursy + reset dziennego licznika
  setInterval(() => {
    for (const g of Object.values(ddb.giveaways)) if (!g.ended && Date.now() >= g.endsAt) endGiveaway(g).catch((e) => console.error('Konkurs:', e.message));
    if (ddb.lc.day && ddb.lc.day !== warsawDay() && ddb.lc.today) {
      ddb.lc.day = warsawDay();
      ddb.lc.today = 0;
      ddb.save();
      queueRename(C.dzienneLc, 0);
    }
  }, 20000);
});
client.on('guildCreate', registerCommands);

client.on('guildMemberAdd', async (member) => {
  if (isId(config.roles.unverified)) await member.roles.add(config.roles.unverified).catch(() => {});
  const lobby = await fetchChannel(member.guild, C.lobby);
  if (lobby) await lobby.send(buildWelcome(member)).catch((e) => console.error('Powitanie:', e.message));
});

client.on('messageCreate', (msg) => {
  // panel opinii zawsze na dole kanału
  if (msg.channelId === C.opinie && !msg.author.bot) repostSticky(msg.channel);
});

client.on('channelDelete', (ch) => {
  const t = tdb.tickets[ch.id];
  if (t && !t.closed) {
    t.closed = true;
    t.closedAt = now();
    t.closeReason = 'Kanał usunięty ręcznie';
    tdb.save();
  }
});

client.on('interactionCreate', async (interaction) => {
  try {
    await handle(interaction);
  } catch (e) {
    console.error(e);
    if (!interaction.isRepliable()) return;
    const msg = notice('Coś poszło nie tak, spróbuj ponownie.');
    if (interaction.deferred || interaction.replied) interaction.followUp(msg).catch(() => {});
    else interaction.reply(msg).catch(() => {});
  }
});

async function start() {
  const token = (process.env.TOKEN || config.token || '').trim();
  if (!token) {
    console.error("❌ Brak tokena! Wpisz TOKEN=... w pliku .env albo token: '...' na górze index.js");
    process.exit(1);
  }
  // sprawdzamy, które intenty są włączone w Developer Portal
  try {
    const r = await fetch('https://discord.com/api/v10/applications/@me', { headers: { Authorization: `Bot ${token}` } });
    if (r.ok) {
      const flags = (await r.json()).flags || 0;
      if (flags & ((1 << 14) | (1 << 15))) client.options.intents = client.options.intents.add(GatewayIntentBits.GuildMembers);
      else console.log('⚠️ Server Members Intent wyłączony – powitania i rola „Niezwerfikowany” nie zadziałają. Włącz go na discord.com/developers → Bot.');
      if (!(flags & ((1 << 18) | (1 << 19)))) console.log('⚠️ Message Content Intent wyłączony – transkrypty będą bez treści wiadomości. Włącz go na discord.com/developers → Bot.');
    }
  } catch {
    /* brak internetu do API – logujemy się bez dodatkowych intentów */
  }
  return client.login(token).catch((e) => {
    console.error('❌ Nie udało się zalogować:', e.message);
    if (/token/i.test(e.message)) console.error('   → Token jest zły. Zresetuj go na discord.com/developers → Bot → Reset Token.');
    process.exit(1);
  });
}

module.exports = {
  buildVerifyPanel,
  buildRulesPanel,
  buildPaymentsPanel,
  buildPricePanel,
  buildCalcPanel,
  buildWelcome,
  buildPanel,
  buildSpent,
  buildHistory,
  buildTicketPanel,
  buildTicketModal,
  buildSummary,
  buildClaimNotice,
  buildSettings,
  buildSummonDm,
  buildDoneModal,
  buildCloseDm,
  buildCloseLog,
  buildLegit,
  buildBlModal,
  buildBlEntry,
  buildOpinionPanel,
  buildOpinionModal,
  buildOpinion,
  buildRecruitPanel,
  buildRecruitModal,
  buildApplication,
  buildRecruitResult,
  buildGiveawayModal,
  buildGiveaway,
  buildDrop,
  renderTranscript,
  parseEnd,
  parseK,
  fmtK,
  _render: { makeMd },
  _handle: handle,
  start,
};
if (require.main === module) start();
