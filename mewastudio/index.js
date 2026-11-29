console.log('▶ Start bota MewaStudio...');
try {
  require('dotenv').config({ path: require('path').join(__dirname, '.env') });
} catch {
  /* brak dotenv – token można wpisać niżej w config */
}
const fs = require('fs');
const path = require('path');
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  LabelBuilder,
  TextInputBuilder,
  TextInputStyle,
  SlashCommandBuilder,
  PermissionFlagsBits,
  REST,
  Routes,
  AttachmentBuilder,
  FileBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SectionBuilder,
  UserSelectMenuBuilder,
  FileUploadBuilder,
  ChannelType,
  OverwriteType,
  ThumbnailBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  Options,
} = require('discord.js');

// ╭──────────────────────────────────────────────╮
// │          MewaStudio ︲ konfiguracja            │
// ╰──────────────────────────────────────────────╯

// Emotki serwerowe (bot musi być na serwerze, z którego pochodzą)
const E = {
  e3: '<:emoji_3:1576577031695499494>',
  e12: '<:emoji_12:1576577640112848987>',
  e22: '<:emoji_22:1576578341601804329>',
  e29: '<:emoji_29:1576579039299117127>',
  // kadra
  e8: '<:emoji_8:1576577451746922576>',
  e25: '<:emoji_25:1576578556937371840>',
  e27: '<:emoji_27:1576578743676444782>',
  // metody płatności
  e19: '<:emoji_19:1576578061359521922>',
  e21: '<:emoji_21:1576578213956554822>',
  e24: '<:emoji_24:1576578483675463750>',
  e30: '<:emoji_30:1576601451512332328>',
  e31: '<:emoji_31:1576602686663434380>',
  e32: '<:emoji_32:1576602751620751410>',
  e33: '<:emoji_33:1576602851520544948>',
};

const config = {
  shopName: 'MewaStudio',
  sep: '︲',
  // Kolor paska kontenera (czarny; null = brak paska)
  color: 0x010101,
  // Ile spacji przed tekstem w dużych nagłówkach
  headerPad: 10,

  // Banery: nazwa pliku obok index.js albo link https://...
  banners: {
    klient: 'banner-klient.jpg',
    platnosci: 'banner-platnosci.jpg',
    kadra: 'banner-kadra.jpg',
    opinie: 'banner-opinie.jpg',
    blacklista: 'banner-blacklista.jpg',
    rekrutacja: 'banner-rekrutacja.jpg',
    tickety: 'banner-tickety.jpg',
    konkurs: 'banner-konkurs.jpg',
    regulamin: 'banner-regulamin.jpg',
    legit: 'banner-legit.jpg',
    weryfikacja: 'banner-weryfikacja.jpg',
    witamy: 'banner-witamy.jpg',
    t_montaz: 'banner-t-montaz.jpg',
    t_grafika: 'banner-t-grafika.jpg',
    t_bot: 'banner-t-bot.jpg',
    t_strona: 'banner-t-strona.jpg',
    t_design: 'banner-t-design.jpg',
    t_pomoc: 'banner-t-pomoc.jpg',
    t_reklamacja: 'banner-t-reklamacja.jpg',
    t_profil: 'banner-t-profil.jpg',
  },

  // Kanały paneli – puste '' = panel wyśle się na kanale, na którym wpiszesz /panel
  channels: {
    klient: '1576629064674975846',
    platnosci: '1576629057368625255',
    kadra: '1576629081854976000',
    opinie: '1576629069028790367', // kanał opinii – tu trafiają opinie, a panel z przyciskiem zawsze wraca na dół
    blacklista: '1576629049550184650', // kanał blacklisty – puste = wpis trafi na kanał, na którym wpiszesz /wystaw_bl
    odwolania: '1576629108731805746', // kanał dla administracji z odwołaniami – puste = bot sam utworzy prywatny „⚖️︲odwołania-bl”
    rekrutacja: '1576629087605227761', // kanał z panelem „Dołącz do zespołu”
    weryfikacja: '1576628960538927134', // kanał z przyciskiem weryfikacji
    powitania: '1576628965227896883', // kanał z powitaniami nowych osób
    tickety: '1576629054939988069', // kanał z panelem ticketów
    konkursy: '1576629046870286529', // kanał konkursów – puste = konkurs wyśle się na kanale, gdzie wpiszesz /konkurs
    regulamin: '1576628972983423046',
    legit: '1576629076100259990', // kanał legit checków – panel ze wzorem zawsze na dole + licznik w nazwie (np. legit-checki→0)
    dowody: '1576629114146783422', // prywatny kanał, gdzie bot przechowuje screeny z dowodami – puste = bot sam utworzy „📁︲dowody-bl”
  },

  // Role systemowe
  roles: {
    verified: '1576628943216316456', // dostaje po weryfikacji (widzi serwer)
    unverified: '1576628946320101376', // dostaje po wejściu, zabierana po weryfikacji
    client: '1576628940414648351', // dostaje po pierwszym zrealizowanym zleceniu
  },

  // Tickety (zamówienia i pomoc). dept = stanowisko z rekrutacji – jego rola dostaje ping
  tickets: {
    parentId: '1576629116940329171', // kategoria na tickety – puste = bot sam utworzy „🎫︲Tickety”
    staffRoleIds: ['1576628911368831156', '1576628914002853939', '1576628920655290439'], // role, które widzą wszystkie tickety (np. Zarząd, Support)
    logChannelId: '1576629105858707607', // logi z transkryptami – puste = bot sam utworzy „📁︲logi-ticketów”
    remindAfterMinutes: 30, // po ilu min bez odpowiedzi pojawia się „Zespół nie odpisuje?”
    categories: {
      zakup: { label: 'Zakup', description: 'Zamów montaż, grafikę, bota, stronę…', emoji: 'koszyk', prefix: '🛒', service: true },
      reklamacja: { label: 'Reklamacja', description: 'Problem z zamówieniem', emoji: 'ostrzezenie', prefix: '⚠️', slug: 'reklamacja', dept: 'Support', banner: 't_reklamacja' },
      pomoc: { label: 'Pomoc', description: 'Pytanie lub problem', emoji: 'pos_support', prefix: '❓', slug: 'pomoc', dept: 'Support', banner: 't_pomoc' },
    },
    // co można kupić w kategorii „Zakup” (dept = stanowisko, którego rola dostaje ping)
    services: [
      { id: 'montaz', label: 'Montaż', description: 'Filmy, shorty, intro', emoji: 'pos_capcut', dept: 'Montażysta', banner: 't_montaz' },
      { id: 'grafika', label: 'Grafika', description: 'Logo, banery, miniaturki', emoji: 'pos_adobe', dept: 'Grafik', banner: 't_grafika' },
      { id: 'bot', label: 'Bot Discord', description: 'Bot na Twój serwer', emoji: 'pos_bot', dept: 'Bot Developer', banner: 't_bot' },
      { id: 'strona', label: 'Strona WWW', description: 'Strony i landing page', emoji: 'pos_komputer', dept: 'Web Developer', banner: 't_strona' },
      { id: 'design', label: 'Server Design', description: 'Kanały, role, uprawnienia', emoji: 'pos_discord', dept: 'Server Design', banner: 't_design' },
      { id: 'profil', label: 'Profil Design', description: 'Avatar, banner profilu', emoji: 'osoba', dept: 'Profil Design', banner: 't_profil' },
      { id: 'inne', label: 'Inne', description: 'Coś innego? Opisz w tickecie', emoji: 'pos_plus', dept: '', banner: 'tickety' },
    ],
  },

  // Regulamin (przycisk „Kliknij, aby zapoznać się z regulaminem”)
  rules: [
    { title: 'Postanowienia ogólne', rules: ['Bycie na serwerze oznacza akceptację regulaminu.', 'Nieznajomość regulaminu nie zwalnia z jego przestrzegania.', 'Administracja może zmienić regulamin w każdej chwili.'] },
    { title: 'Zamówienia', rules: ['Zamówienia składasz **tylko przez Ticket**.', 'Cenę ustala realizator po zapoznaniu się z opisem.', 'Prace startują po akceptacji wyceny i płatności (lub zaliczki).'] },
    { title: 'Płatności i zwroty', rules: ['Akceptujemy metody z kanału metod płatności (prowizje według cennika).', 'Zwrot możliwy, jeśli praca nie została rozpoczęta.', 'Chargeback / cofnięcie płatności = **blacklista**.'] },
    { title: 'Zachowanie', rules: ['Szanuj innych – zakaz obrażania, spamu i reklam.', 'Zakaz podszywania się pod zespół MewaStudio.', 'Próba oszustwa kończy się **blacklistą**.'] },
  ],

  // Rekrutacja
  recruit: {
    categoryId: '1576629119767281682', // kategoria na tickety rekrutacji – puste = bot sam utworzy „💼︲Rekrutacja”
    staffRoleIds: ['1576628911368831156', '1576628914002853939'], // role zarządu, które widzą tickety rekrutacji (administratorzy zawsze)
    // stanowiska: emotka z OE (klucz), opcjonalnie rola nadawana po przyjęciu
    positions: [
      { name: 'Montażysta', emoji: 'pos_capcut', roleId: '1576628923448426729' },
      { name: 'Grafik', emoji: 'pos_adobe', roleId: '1576628926342631586' },
      { name: 'Bot Developer', emoji: 'pos_bot', roleId: '1576628928968138925' },
      { name: 'Web Developer', emoji: 'pos_komputer', roleId: '1576628932042690560' },
      { name: 'Server Design', emoji: 'pos_discord', roleId: '1576628934643286026' },
      { name: 'Profil Design', emoji: 'osoba', roleId: '1576628937549680900' },
      { name: 'Support', emoji: 'pos_support', roleId: '1576628920655290439' },
      { name: 'Inne', emoji: 'pos_plus', roleId: '' },
    ],
  },

  // Blacklista
  blacklist: {
    color: 0x010101, // kolor paska przy wpisach (czarny, jak reszta)
    roleId: '', // opcjonalnie: rola nadawana osobom z blacklisty (np. bez dostępu do kanałów)
    appealCooldownHours: 24, // po odrzuceniu – po ilu godzinach można złożyć kolejne odwołanie
  },

  // Opinie
  opinions: {
    cooldownMinutes: 60, // jak często jedna osoba może wystawić opinię
    notifyCreator: true, // PV do twórcy, gdy dostanie opinię
  },

  // Metody płatności i prowizje
  payments: [
    { emoji: E.e30, name: 'BLIK', fee: '0%' },
    { emoji: E.e21, name: 'PSC', fee: '7%' },
    { emoji: E.e19, name: 'LTC', fee: '0%' },
    { emoji: E.e24, name: 'Crypto Waluta', fee: '0%' },
    { emoji: E.e33, name: 'GPay', fee: '5%' },
    { emoji: E.e31, name: 'PayPal', fee: '0%' },
    { emoji: E.e32, name: 'Visa', fee: '10%' },
  ],

  // Role, które mogą dodawać zakupy (/zakup). Administratorzy mogą zawsze. Np. ['123456789012345678']
  sellerRoleIds: ['1576628911368831156', '1576628914002853939'],

  // Token bota. Najlepiej w pliku .env (TOKEN=...), albo wklej go tutaj między ''.
  token: '',
};

// Emotki do opinii – bot sam wgra je jako swoje (emotki aplikacji) z folderu „emotki”.
// Dopóki się nie wgrają (albo gdyby się nie udało), używane są zwykłe emoji.
const OE = {
  gwiazda: '⭐',
  opinie: '📝',
  olowek: '✏️',
  osoba: '👤',
  members: '👥',
  paczka: '📦',
  czat: '💬',
  pomysl: '💡',
  serce: '🤍',
  dziekujemy: '💙',
  medal: '🏅',
  kalendarz: '📅',
  statystyki: '📊',
  like: '👍',
  zakaz: '⛔',
  // blacklista – szare emotki, arrow = animowana srebrna strzałka (GIF)
  arrow: '»',
  x: '✖️',
  check: '✔️',
  info: 'ℹ️',
  pytajnik: '❔',
  // rekrutacja
  ustawienia: '⚙️',
  klodka: '🔒',
  konfetti: '🎉',
  ticket: '🎫',
  pos_capcut: '🎬',
  pos_adobe: '🎨',
  pos_bot: '🤖',
  pos_komputer: '💻',
  pos_discord: '🖥️',
  pos_support: '🎧',
  pos_plus: '➕',
  // tickety, konkursy, regulamin, legit
  koszyk: '🛒',
  klodka_otwarta: '🔓',
  prezent: '🎁',
  zwoj: '📜',
  dzwonek: '🔔',
  zegar: '🕒',
  legit: '✅',
  mlotek: '🔨',
  lupa: '🔎',
  tarcza: '🛡️',
  ostrzezenie: '⚠️',
};
async function syncAppEmojis() {
  const dir = path.join(__dirname, 'emotki');
  try {
    // 1) emotki już wgrane na konto bota (działa nawet bez folderu „emotki” na hostingu)
    const existing = await client.application.emojis.fetch();
    let added = 0;
    for (const key of Object.keys(OE)) {
      const name = `ms_${key}`;
      let emoji = existing.find((e) => e.name === name);
      // 2) brakujące – dogrywamy z folderu „emotki”, jeśli jest
      if (!emoji) {
        const file = [`${key}.gif`, `${key}.png`].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
        if (file) {
          emoji = await client.application.emojis.create({ attachment: file, name });
          added += 1;
        }
      }
      if (emoji) OE[key] = `<${emoji.animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`;
    }
    const custom = Object.values(OE).filter((v) => String(v).startsWith('<')).length;
    console.log(`✅ Emotki bota: ${custom}/${Object.keys(OE).length} srebrnych${added ? ` (wgrano ${added} nowych)` : ''}`);
    if (custom < Object.keys(OE).length) console.log('⚠️ Część emotek to zwykłe emoji – wgraj folder „emotki” obok index.js i zrestartuj bota.');
  } catch (e) {
    console.error('⚠️ Nie udało się pobrać emotek bota – używam zwykłych emoji:', e.message);
  }
}

const S = config.sep;
const SHOP = config.shopName;
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.Ephemeral | MessageFlags.IsComponentsV2;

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
// duży nagłówek: tytuł (#) + blok kodu, spacje z przodu, WIELKIE litery, E → Ɛ
const fancy = (s) => s.toUpperCase().replace(/[EĘ]/g, 'Ɛ').replace(/`/g, 'ˋ');
const head = (t) => text('# ```' + ' '.repeat(config.headerPad) + fancy(t) + '```');
const foot = (t) => text(`-# ☁️${S}${SHOP} × ${t}`);
const clean = (s) => String(s ?? '').replace(/`/g, 'ˋ').trim();
const pad = (n) => String(n).padStart(4, '0');
const now = () => Math.floor(Date.now() / 1000);
const zl = (n) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(n);
const ce = (s) => {
  const m = /^<(a?):(\w+):(\d+)>$/.exec(s || '');
  return m ? { id: m[3], name: m[2], animated: !!m[1] } : { name: s };
};
const isId = (s) => /^\d{17,20}$/.test(String(s || ''));

function newContainer(color = config.color) {
  const c = new ContainerBuilder();
  if (color != null) c.setAccentColor(color);
  return c;
}
function notice(msg, ok = false) {
  return { components: [newContainer().addTextDisplayComponents(text(`${ok ? '✅' : '❌'} ${S} ${msg}`))], flags: EPH, allowedMentions: { parse: [] } };
}
function bannerOf(key) {
  const v = config.banners[key];
  if (!v) return null;
  if (/^https?:\/\//.test(v)) return { url: v };
  const file = path.join(__dirname, v);
  return fs.existsSync(file) ? { file, name: path.basename(v) } : null;
}
// linia + baner; zwraca pliki do wysłania
function addBanner(c, key) {
  const b = bannerOf(key);
  if (!b) return [];
  c.addSeparatorComponents(sep());
  c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.url || `attachment://${b.name}`)));
  return b.file ? [new AttachmentBuilder(b.file, { name: b.name })] : [];
}
const isSeller = (member) =>
  member?.permissions?.has(PermissionFlagsBits.Administrator) || config.sellerRoleIds.some((r) => member?.roles?.cache?.has(r));

// ───────────── zakupy (plik zakupy.json obok index.js) ─────────────
const DB_FILE = path.join(__dirname, 'zakupy.json');
let db;
try {
  db = { counter: 0, purchases: [], ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) };
} catch {
  db = { counter: 0, purchases: [] };
}
const saveDb = () => {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
  } catch (e) {
    console.error('❌ Nie udało się zapisać zakupy.json:', e.message);
  }
};
// kadra (plik kadra.json) – twórcy + wysłane panele, żeby je odświeżać
const KADRA_FILE = path.join(__dirname, 'kadra.json');
let kadra;
try {
  kadra = { members: {}, panels: [], ...JSON.parse(fs.readFileSync(KADRA_FILE, 'utf8')) };
} catch {
  kadra = { members: {}, panels: [] };
}
const saveKadra = () => {
  try {
    fs.writeFileSync(KADRA_FILE, JSON.stringify(kadra, null, 2));
  } catch (e) {
    console.error('❌ Nie udało się zapisać kadra.json:', e.message);
  }
};
// opinie (plik opinie.json)
const OPINIE_FILE = path.join(__dirname, 'opinie.json');
let opdb;
try {
  opdb = { counter: 0, opinions: [], sticky: {}, cooldowns: {}, ...JSON.parse(fs.readFileSync(OPINIE_FILE, 'utf8')) };
} catch {
  opdb = { counter: 0, opinions: [], sticky: {}, cooldowns: {} };
}
const saveOpinie = () => {
  try {
    fs.writeFileSync(OPINIE_FILE, JSON.stringify(opdb, null, 2));
  } catch (e) {
    console.error('❌ Nie udało się zapisać opinie.json:', e.message);
  }
};
// blacklista (plik blacklista.json)
const BL_FILE = path.join(__dirname, 'blacklista.json');
let bldb;
try {
  bldb = { counter: 0, entries: {}, appeals: {}, ...JSON.parse(fs.readFileSync(BL_FILE, 'utf8')) };
} catch {
  bldb = { counter: 0, entries: {}, appeals: {} };
}
const saveBl = () => {
  try {
    fs.writeFileSync(BL_FILE, JSON.stringify(bldb, null, 2));
  } catch (e) {
    console.error('❌ Nie udało się zapisać blacklista.json:', e.message);
  }
};
const blOf = (guildId, userId) => {
  const b = bldb.entries[`${guildId}:${userId}`];
  return b && !b.removed ? b : null;
};

// rekrutacja (plik rekrutacja.json)
const RK_FILE = path.join(__dirname, 'rekrutacja.json');
let rkdb;
try {
  rkdb = { tickets: {}, ...JSON.parse(fs.readFileSync(RK_FILE, 'utf8')) };
} catch {
  rkdb = { tickets: {} };
}
const saveRk = () => {
  try {
    fs.writeFileSync(RK_FILE, JSON.stringify(rkdb, null, 2));
  } catch (e) {
    console.error('❌ Nie udało się zapisać rekrutacja.json:', e.message);
  }
};

function opinionsOf(userId) {
  const mine = opdb.opinions.filter((o) => o.creatorId === userId);
  const avg = mine.length ? mine.reduce((s, o) => s + (Number(o.rating) || 0), 0) / mine.length : 0;
  return { count: mine.length, avg };
}

const purchasesOf = (userId, guildId) => db.purchases.filter((p) => p.clientId === userId && p.guildId === guildId);

// ╭──────────────────────────────────────────────╮
// │                PANEL KLIENTA                  │
// ╰──────────────────────────────────────────────╯
function buildPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`🔗${S}${SHOP} × Panel Klienta`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${E.e12}${S}Hejka! Chciałbyś sprawdzić, ile już u nas wydałeś? Wybierz opcję poniżej 👇`));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('ms_panel')
        .setPlaceholder(`🔍${S}Wybierz Odpowiednią Sekcję`)
        .addOptions(
          { label: `${S}Sprawdź ile wydałeś`, value: 'wydane', emoji: ce(E.e29) },
          { label: `${S}Historia zakupów`, value: 'historia', emoji: ce(E.e22) },
        ),
    ),
  );
  const files = addBanner(c, 'klient');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Panel Klienta'));
  return { components: [c], files, flags: V2 };
}

// ╭──────────────────────────────────────────────╮
// │               METODY PŁATNOŚCI                │
// ╰──────────────────────────────────────────────╯
function buildPayments() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`💸${S}Metody Płatności × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(config.payments.map((p) => `> • ${p.emoji}${S}${p.name} **${p.fee} prowizji**`).join('\n')));
  const files = addBanner(c, 'platnosci');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Metody Płatności'));
  return { components: [c], files, flags: V2 };
}

// ╭──────────────────────────────────────────────╮
// │                 NASZA KADRA                   │
// ╰──────────────────────────────────────────────╯
const staffList = (guildId) =>
  Object.values(kadra.members)
    .filter((m) => m.guildId === guildId)
    .sort((a, b) => a.since - b.since);

function buildKadra(guildId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`✏️${S}${SHOP} × Nasza Kadra`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(`> ${E.e8}${S}Hejka! Chciałbyś poznać naszą ekipę i zobaczyć, kto jest kim?\n> ${E.e29}${S}Wybierz twórcę poniżej i sprawdź go 👇`),
  );
  c.addSeparatorComponents(sep());
  const list = staffList(guildId).slice(0, 25);
  const menu = new StringSelectMenuBuilder().setCustomId('ms_kadra').setPlaceholder(`🔍${S}Wybierz twórcę`);
  if (list.length) {
    menu.addOptions(
      list.map((m) => ({ label: `${S}${m.name}`.slice(0, 100), value: m.userId, description: m.role.slice(0, 100), emoji: ce(E.e12) })),
    );
  } else {
    menu.addOptions({ label: 'Brak twórców', value: 'brak' }).setDisabled(true);
  }
  c.addActionRowComponents(new ActionRowBuilder().addComponents(menu));
  const files = addBanner(c, 'kadra');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Nasza Kadra'));
  return { components: [c], files, flags: V2 };
}

// karta twórcy (avatar w prawym górnym rogu)
function buildCreator(m, avatarUrl) {
  const c = newContainer();
  const top = new SectionBuilder().addTextDisplayComponents(head(`☁️${S}${SHOP} × Twórca`));
  if (avatarUrl) {
    top.setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl));
    c.addSectionComponents(top);
  } else c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Twórca`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${E.e27}${S}**Osoba:** <@${m.userId}>\n` +
        `> • ${E.e27}${S}**Stanowisko:** \`${clean(m.role)}\`\n` +
        `> • ${E.e27}${S}**W zespole od:** <t:${m.since}:D> (<t:${m.since}:R>)\n` +
        `> • ${E.e27}${S}**Status:** \`${clean(m.status || 'Aktywny')}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  const done = db.purchases.filter((p) => p.sellerId === m.userId && p.guildId === m.guildId).length;
  const op = opinionsOf(m.userId);
  c.addTextDisplayComponents(
    text(
      `${E.e25}${S}**__Statystyki__**\n` +
        `> • ${E.e27}${S}**Realizacje:** \`${done}\`\n` +
        `> • ${E.e27}${S}**Opinie:** \`${op.count}\`${op.count ? ` • średnio ${'⭐'.repeat(Math.round(op.avg))} \`${op.avg.toFixed(1)}/5\`` : ''}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Twórca'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// odświeża wszystkie wysłane panele kadry (po dodaniu / usunięciu twórcy)
async function refreshKadraPanels(guild) {
  const keep = [];
  for (const p of kadra.panels.filter((x) => x.guildId === guild.id)) {
    const ch = await guild.channels.fetch(p.channelId).catch(() => null);
    const msg = ch && (await ch.messages.fetch(p.messageId).catch(() => null));
    if (!msg) continue;
    await msg.edit({ ...buildKadra(guild.id), attachments: [] }).catch((e) => console.error('Panel kadry:', e.message));
    keep.push(p);
  }
  kadra.panels = [...kadra.panels.filter((x) => x.guildId !== guild.id), ...keep];
  saveKadra();
}

// „30.11.2026” → timestamp (s)
function parseDate(str) {
  const d = /^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/.exec(String(str || '').trim());
  if (!d) return null;
  const t = new Date(Date.UTC(+d[3], +d[2] - 1, +d[1], 12, 0));
  // odrzuca nieistniejące daty, np. 32.13.2026 albo 30.02.2026
  if (t.getUTCDate() !== +d[1] || t.getUTCMonth() !== +d[2] - 1 || t.getTime() > Date.now() + 86400000) return null;
  return Math.floor(t.getTime() / 1000);
}

// ╭──────────────────────────────────────────────╮
// │                    OPINIE                     │
// ╰──────────────────────────────────────────────╯
const stars = (n) => '⭐'.repeat(Number(n) || 0) + ` \`${n}/5\``;

function buildOpinionPanel(guildId) {
  const all = opdb.opinions.filter((o) => o.guildId === guildId);
  const avg = all.length ? all.reduce((s, o) => s + o.rating, 0) / all.length : 0;
  const c = newContainer();
  c.addTextDisplayComponents(head(`⭐${S}${SHOP} × Opinie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.serce}${S}**Wystawiając** nam __opinię__ dajesz **innym** znać, co Cię u nas __**zadowoliło**__! Będziemy **super** __wdzięczni__ za każdą __**wystawioną**__ opinię – to buduje __zaufanie__ do **${SHOP}**!\n\n` +
        `> ${OE.arrow}${S}**Kliknij** przycisk __poniżej__, aby **wystawić** opinię!` +
        (all.length ? `\n> ${OE.statystyki}${S}Średnia ocena studia: ${'⭐'.repeat(Math.round(avg))} \`${avg.toFixed(1)}/5\` • opinii: \`${all.length}\`` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('ms_op').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.olowek)).setLabel(`${S}Kliknij, aby wystawić opinię!`),
    ),
  );
  const files = addBanner(c, 'opinie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Opinie'));
  return { components: [c], files, flags: V2 };
}

function buildOpinionModal(guildId) {
  const team = staffList(guildId).slice(0, 24);
  const creator = new StringSelectMenuBuilder()
    .setCustomId('tworca')
    .setPlaceholder('Wybierz twórcę')
    .addOptions(
      ...team.map((m) => ({ label: m.name.slice(0, 100), value: m.userId, description: m.role.slice(0, 100), emoji: ce(OE.osoba) })),
      { label: `Cały zespół ${SHOP}`, value: 'zespol', emoji: ce(OE.members) },
    );
  const rating = new StringSelectMenuBuilder()
    .setCustomId('ocena')
    .setPlaceholder('Wybierz ocenę')
    .addOptions([5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} (${n}/5)`, value: String(n) })));
  const input = (id, style, placeholder, required = true, max = 100) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setRequired(required).setMaxLength(max);
  return new ModalBuilder()
    .setCustomId('ms_opm')
    .setTitle('Wystaw opinię')
    .addLabelComponents(
      new LabelBuilder().setLabel('Którego twórcę oceniasz?').setStringSelectMenuComponent(creator),
      new LabelBuilder().setLabel('Ocena').setStringSelectMenuComponent(rating),
      new LabelBuilder().setLabel('Co zamawiałeś?').setTextInputComponent(input('usluga', TextInputStyle.Short, 'np. Montaż filmu, Logo, Bot Discord')),
      new LabelBuilder().setLabel('Twoja opinia').setTextInputComponent(input('tresc', TextInputStyle.Paragraph, 'Jak oceniasz współpracę?', true, 600)),
      new LabelBuilder()
        .setLabel('Co możemy poprawić?')
        .setTextInputComponent(input('poprawic', TextInputStyle.Paragraph, 'Opcjonalnie', false, 300)),
    );
}

function buildOpinion(o, avatarUrl) {
  const team = o.creatorId !== 'zespol' && kadra.members[`${o.guildId}:${o.creatorId}`];
  const c = newContainer();
  const top = new SectionBuilder().addTextDisplayComponents(head(`⭐${S}Nowa Opinia × ${SHOP}`));
  if (avatarUrl) {
    top.setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl));
    c.addSectionComponents(top);
  } else c.addTextDisplayComponents(head(`⭐${S}Nowa Opinia × ${SHOP}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${OE.osoba}${S}**Autor:** <@${o.authorId}>\n` +
        `> • ${OE.members}${S}**Twórca:** ${o.creatorId === 'zespol' ? `Cały zespół **${SHOP}**` : `<@${o.creatorId}>${team ? ` • \`${clean(team.role)}\`` : ''}`}\n` +
        `> • ${OE.paczka}${S}**Zamówienie:** \`${clean(o.service)}\`\n` +
        `> • ${OE.gwiazda}${S}**Ocena:** ${stars(o.rating)}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.czat}${S}**__Opinia__**\n> ${clean(o.text).replace(/\n+/g, ' ')}` +
        (o.improve ? `\n${OE.pomysl}${S}**__Co możemy poprawić__**\n> ${clean(o.improve).replace(/\n+/g, ' ')}` : ''),
    ),
  );
  const files = addBanner(c, 'opinie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Opinia #${pad(o.number)}`));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

function buildCreatorNotice(o) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`⭐${S}Nowa Opinia o Tobie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.dziekujemy}${S}Hejka! Ktoś Cię właśnie ocenił – <@${o.authorId}> wystawił Ci opinię!\n` +
        `> • ${OE.gwiazda}${S}**Ocena:** ${stars(o.rating)}\n` +
        `> • ${OE.paczka}${S}**Zamówienie:** \`${clean(o.service)}\`\n` +
        `> • ${OE.czat}${S}**Opinia:** ${clean(o.text).replace(/\n+/g, ' ').slice(0, 300)}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Opinie'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

// panel z przyciskiem zawsze na dole kanału opinii
const stickyTimers = {};
function repostSticky(channel, delay = 2500) {
  clearTimeout(stickyTimers[channel.id]);
  stickyTimers[channel.id] = setTimeout(async () => {
    const old = opdb.sticky[channel.id];
    if (old) await channel.messages.delete(old).catch(() => {});
    const msg = await channel.send(buildOpinionPanel(channel.guildId)).catch((e) => console.error('Panel opinii:', e.message));
    if (msg) {
      opdb.sticky[channel.id] = msg.id;
      saveOpinie();
    }
  }, delay);
}

// ╭──────────────────────────────────────────────╮
// │                  BLACKLISTA                   │
// ╰──────────────────────────────────────────────╯
const BLC = () => config.blacklist.color;
const shortId = () => Math.random().toString(36).slice(2, 8).toUpperCase();

function buildBlModal() {
  return new ModalBuilder()
    .setCustomId('msbl_m')
    .setTitle('Wystaw Blacklistę')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Użytkownik')
        .setDescription('Wybierz osobę z serwera albo wpisz jej ID poniżej')
        .setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('user').setRequired(false).setMaxValues(1)),
      new LabelBuilder()
        .setLabel('ID użytkownika')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('userid').setStyle(TextInputStyle.Short).setPlaceholder('np. 123456789012345678').setRequired(false).setMaxLength(20),
        ),
      new LabelBuilder()
        .setLabel('Powód')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setPlaceholder('np. Brak płatności za zrealizowane zlecenie').setMaxLength(500),
        ),
      new LabelBuilder()
        .setLabel('Dowody – screeny')
        .setDescription('Wgraj zdjęcia z dowodami (do 10)')
        .setFileUploadComponent(new FileUploadBuilder().setCustomId('screeny').setRequired(false).setMaxValues(10)),
      new LabelBuilder()
        .setLabel('Dowody – linki / opis')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('dowody').setStyle(TextInputStyle.Paragraph).setPlaceholder('Opcjonalnie – linki do nagrań, opis').setRequired(false).setMaxLength(500),
        ),
    );
}

const blButton = (id, label, emoji, style = ButtonStyle.Secondary) =>
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(id).setStyle(style).setEmoji(ce(emoji)).setLabel(`${S}${label}`));

// wpis na blackliście – układ jak na wzorze: dane z avatarem obok, 3 przyciski pod sobą, baner, stopka
function buildBlEntry(b) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Blacklista`));
  c.addSeparatorComponents(sep());
  const info = text(
    `> ${OE.arrow}${S}**Ping:** <@${b.userId}>\n` +
      `> ${OE.arrow}${S}**ID:** \`${b.userId}\`\n` +
      `> ${OE.arrow}${S}**Data:** <t:${b.createdAt}:F>\n` +
      `> ${OE.arrow}${S}**Powód:** \`${clean(b.reason).replace(/\n+/g, ' ')}\``,
  );
  if (b.avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.avatar)));
  else c.addTextDisplayComponents(info);
  c.addSeparatorComponents(sep());
  if (b.removed) {
    c.addTextDisplayComponents(
      text(`${OE.check}${S}**Blacklista usunięta** przez <@${b.removed.by}> • <t:${b.removed.at}:f>` + (b.removed.note ? `\n-# ${OE.tarcza}${S}${clean(b.removed.note)}` : '')),
    );
    c.addActionRowComponents(blButton(`msbl_pr:${b.userId}`, 'Sprawdź Dodane Dowody', OE.info));
  } else {
    c.addActionRowComponents(
      blButton(`msbl_rm:${b.userId}`, 'Usuń z Blacklisty', OE.x),
      blButton(`msbl_pr:${b.userId}`, 'Sprawdź Dodane Dowody', OE.info),
      blButton(`msbl_ap:${b.userId}`, 'Odwołaj Się', OE.pytajnik),
    );
  }
  const files = addBanner(c, 'blacklista');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Blacklista #${pad(b.number)} | Wystawione przez: ${clean(b.byName || 'administracja')}`));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

// podgląd dowodów (dla administracji) – screeny w galerii na dole
function buildProofs(b, urls) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Dowody`));
  c.addSeparatorComponents(sep());
  const lines = [`> ${OE.arrow}${S}Dowody dodane do wpisu o <@${b.userId}>.`];
  if (b.proof) lines.push(`> ${OE.lupa}${S}${clean(b.proof).replace(/\n+/g, ' ')}`);
  if (!urls.length && !b.proof) lines[0] = `> ${OE.arrow}${S}Do wpisu o <@${b.userId}> nie dodano żadnych dowodów.`;
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Dowody'));
  if (urls.length) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...urls.slice(0, 10).map((u) => new MediaGalleryItemBuilder().setURL(u))));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

async function getProofChannel(guild) {
  if (isId(config.channels.dowody)) {
    const ch = await guild.channels.fetch(config.channels.dowody).catch(() => null);
    if (ch) return ch;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === ChannelType.GuildText && c.name === '📁︲dowody-bl');
  if (found) return found;
  return guild.channels.create({
    name: '📁︲dowody-bl',
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] },
    ],
  });
}

// PV dla osoby z blacklisty
function buildBlDm(b, guildId) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`⛔${S}${SHOP} × Blacklista`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.x}${S}Zostałeś wpisany na **blacklistę ${SHOP}**. Do odwołania współpraca z Tobą jest zablokowana.\n` +
        `> ${OE.arrow}${S}**Powód:** \`${clean(b.reason).replace(/\n+/g, ' ')}\`\n` +
        `> ${OE.arrow}${S}**Data:** <t:${b.createdAt}:F>\n` +
        `-# ${OE.ostrzezenie}${S}Jeśli uważasz, że to pomyłka, możesz złożyć odwołanie pod wpisem na blackliście.`,
    ),
  );
  if (b.channelId && b.messageId) {
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setURL(`https://discord.com/channels/${guildId}/${b.channelId}/${b.messageId}`)
          .setEmoji(ce(OE.tarcza))
          .setLabel(`${S}Przejdź do wpisu`),
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Blacklista'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function simpleBl(title, lines, footer = 'Blacklista') {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(title));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(footer));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildAppealModal(userId) {
  return new ModalBuilder()
    .setCustomId(`msbl_apm:${userId}`)
    .setTitle('Odwołanie od Blacklisty')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Dlaczego mamy usunąć Twoją blacklistę?')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('tresc').setStyle(TextInputStyle.Paragraph).setPlaceholder('Opisz rzeczowo swoją sytuację').setMinLength(20).setMaxLength(1000),
        ),
      new LabelBuilder()
        .setLabel('Dowody / dodatkowe informacje')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('dowody').setStyle(TextInputStyle.Paragraph).setPlaceholder('Opcjonalnie – linki do screenów').setRequired(false).setMaxLength(500),
        ),
    );
}

function buildAppeal(a, b, status) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`⚖️${S}${SHOP} × Odwołanie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.arrow}${S}**Użytkownik:** <@${a.userId}> \`${clean(b?.tag || '')}\`\n` +
        `> ${OE.arrow}${S}**Blacklista:** \`#${pad(b?.number || 0)}\` • <t:${b?.createdAt || now()}:D>\n` +
        `> ${OE.arrow}${S}**Powód blacklisty:** \`${clean(b?.reason || '?').replace(/\n+/g, ' ')}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.lupa}${S}**__Treść odwołania__**\n> ${clean(a.text).replace(/\n+/g, ' ')}` +
        (a.proof ? `\n${OE.lupa}${S}**__Dowody__**\n> ${clean(a.proof).replace(/\n+/g, ' ')}` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  if (status) c.addTextDisplayComponents(text(status));
  else {
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`msbl_acc:${a.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`${S}Uwzględnij i usuń BL`),
        new ButtonBuilder().setCustomId(`msbl_rej:${a.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`${S}Odrzuć`),
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Odwołanie ${a.id}`));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

async function getAppealChannel(guild) {
  if (isId(config.channels.odwolania)) {
    const ch = await guild.channels.fetch(config.channels.odwolania).catch(() => null);
    if (ch) return ch;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === ChannelType.GuildText && c.name === '⚖️︲odwołania-bl');
  if (found) return found;
  return guild.channels.create({
    name: '⚖️︲odwołania-bl',
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] },
    ],
  });
}

// zdejmuje blacklistę: edytuje wpis, zdejmuje rolę, wysyła PV
async function removeBlacklist(guild, b, byId, note, skipEdit = false) {
  b.removed = { by: byId, at: now(), note: note || '' };
  saveBl();
  if (!skipEdit) {
    const ch = b.channelId && (await guild.channels.fetch(b.channelId).catch(() => null));
    const msg = ch && (await ch.messages.fetch(b.messageId).catch(() => null));
    if (msg) await msg.edit({ ...buildBlEntry(b), attachments: [] }).catch(() => {});
  }
  if (isId(config.blacklist.roleId)) {
    const m = await guild.members.fetch(b.userId).catch(() => null);
    if (m) await m.roles.remove(config.blacklist.roleId).catch(() => {});
  }
  const user = await client.users.fetch(b.userId).catch(() => null);
  if (user) {
    await user
      .send(simpleBl(`✅${S}${SHOP} × Blacklista`, [`${OE.check}${S}Twoja blacklista w **${SHOP}** została **usunięta**. Współpraca z Tobą jest ponownie możliwa.`]))
      .catch(() => {});
  }
}

// ╭──────────────────────────────────────────────╮
// │                  REKRUTACJA                   │
// ╰──────────────────────────────────────────────╯
const posEmoji = (name) => OE[config.recruit.positions.find((p) => p.name === name)?.emoji] || OE.arrow;
const isRecruiter = (member) =>
  member?.permissions?.has(PermissionFlagsBits.Administrator) || config.recruit.staffRoleIds.some((r) => member?.roles?.cache?.has(r));
const stackBtn = (id, label, emoji) =>
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(id).setStyle(ButtonStyle.Secondary).setEmoji(ce(emoji)).setLabel(`${S}${label}`));

function buildRecruitPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Dołącz do zespołu`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.osoba}${S}**Chcesz tworzyć** z nami **montaże**, **grafiki** i **projekty**? Dołącz do zespołu **${SHOP}**!\n` +
        `> ${OE.arrow}${S}**Szukamy:** ${config.recruit.positions.filter((p) => p.name !== 'Inne').map((p) => `\`${p.name}\``).join(' . ')}\n\n` +
        `> ${OE.olowek}${S}**Kliknij** przycisk __poniżej__ – wybierzesz stanowiska (możesz kilka) i podasz portfolio. **Zarząd** odpisze na tickecie.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn('msrk_open', 'Złóż podanie', OE.olowek));
  const files = addBanner(c, 'rekrutacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Dołącz do zespołu'));
  return { components: [c], files, flags: V2 };
}

function buildRecruitModal() {
  const input = (id, style, placeholder, max = 300) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setMaxLength(max);
  return new ModalBuilder()
    .setCustomId('msrk_m')
    .setTitle('Rekrutacja')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Na jakie stanowisko aplikujesz?')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('stanowiska')
            .setPlaceholder('Wybierz stanowiska')
            .setMinValues(1)
            .setMaxValues(config.recruit.positions.length)
            .addOptions(config.recruit.positions.map((p) => ({ label: `${S}${p.name}`, value: p.name, emoji: ce(OE[p.emoji] || OE.arrow) }))),
        ),
      new LabelBuilder().setLabel('Czy masz portfolio? Jeśli tak – jakie?').setTextInputComponent(input('portfolio', TextInputStyle.Paragraph, 'Link do portfolio / prac')),
      new LabelBuilder().setLabel('Doświadczenie / o sobie').setTextInputComponent(input('omnie', TextInputStyle.Paragraph, 'Napisz coś o sobie i swoim doświadczeniu', 800)),
      new LabelBuilder().setLabel('Ile czasu tygodniowo możesz poświęcić?').setTextInputComponent(input('czas', TextInputStyle.Short, 'np. 15 godzin', 60)),
    );
}

function buildRecruitSummary(t) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Podsumowanie Ticketa`));
  c.addSeparatorComponents(sep());
  const userInfo = text(
    `### ${OE.osoba}${S}Informacje o Użytkowniku:\n` +
      `> - ${OE.arrow}${S}**Ping:** <@${t.userId}>\n` +
      `> - ${OE.arrow}${S}**TAG:** \`${clean(t.tag)}\`\n` +
      `> - ${OE.arrow}${S}**ID Użytkownika:** \`${t.userId}\``,
  );
  if (t.avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(userInfo).setThumbnailAccessory(new ThumbnailBuilder().setURL(t.avatar)));
  else c.addTextDisplayComponents(userInfo);
  c.addSeparatorComponents(sep());
  const a = t.answers;
  c.addTextDisplayComponents(
    text(
      `### ${OE.info}${S}Podanie do Zespołu:\n` +
        `> - ${OE.arrow}${S}**ID Ticketa:** \`${t.id}\`\n` +
        `> - ${OE.arrow}${S}**Kategoria Ticketa:** \`Rekrutacja\`\n` +
        `> - ${OE.arrow}${S}**Na jakie stanowisko aplikujesz?** ${a.positions.map((p) => `\`${p}\``).join(' ')}\n` +
        `> - ${OE.arrow}${S}**Czy masz portfolio? Jeśli tak – jakie?** \`${clean(a.portfolio).replace(/\n+/g, ' ')}\`\n` +
        `> - ${OE.arrow}${S}**Doświadczenie / o sobie:** \`${clean(a.about).replace(/\n+/g, ' ')}\`\n` +
        `> - ${OE.arrow}${S}**Ile czasu tygodniowo możesz poświęcić?** \`${clean(a.time)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    stackBtn('msrk_close', 'Zamknij Ticketa', OE.x),
    stackBtn('msrk_set', 'Ustawienia Ticketa', OE.ustawienia),
    stackBtn('msrk_claim', 'Przejmij Ticketa', OE.klodka),
    stackBtn('msrk_acc', 'Przyjmij do zespołu', OE.serce),
  );
  const files = addBanner(c, 'rekrutacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Podsumowanie Ticketa'));
  return { components: [c], files, flags: V2 };
}

function rkPanel(title, lines, footer = 'Rekrutacja') {
  const c = newContainer();
  c.addTextDisplayComponents(head(title));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(footer));
  return { components: [c], flags: V2 };
}

function buildNewPosition(t, position) {
  return rkPanel(
    `☁️${S}${SHOP} × Nowe Stanowisko`,
    [
      `### ${OE.gwiazda}${S}Gratulacje, ${clean(t.name)}!`,
      `> ${posEmoji(position)}${S}Masz nowe stanowisko w **${SHOP}**: **${position}**. Powodzenia w nowej roli!`,
      `> ${OE.arrow}${S}Od teraz jesteś widoczny w panelu **Nasza Kadra** – klienci zobaczą Twoje realizacje i opinie.`,
    ],
    'Zespół',
  );
}

async function getRecruitCategory(guild) {
  if (isId(config.recruit.categoryId)) {
    const c = await guild.channels.fetch(config.recruit.categoryId).catch(() => null);
    if (c) return c;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === ChannelType.GuildCategory && c.name === '💼︲Rekrutacja');
  if (found) return found;
  return guild.channels.create({
    name: '💼︲Rekrutacja',
    type: ChannelType.GuildCategory,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageChannels] },
      ...config.recruit.staffRoleIds.filter(isId).map((id) => ({ id, type: OverwriteType.Role, allow: [PermissionFlagsBits.ViewChannel] })),
    ],
  });
}

const RK_VIEW = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];

async function createRecruitTicket(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const guild = interaction.guild;
  const open = Object.values(rkdb.tickets).find((t) => !t.closed && t.userId === interaction.user.id && t.guildId === guild.id);
  if (open && (await guild.channels.fetch(open.channelId).catch(() => null))) {
    return interaction.editReply(notice(`Masz już otwarte podanie: <#${open.channelId}>`));
  }
  const positions = interaction.fields.getStringSelectValues('stanowiska');
  const parent = await getRecruitCategory(guild).catch((e) => console.error('Kategoria rekrutacji:', e.message));
  const slug = interaction.user.username.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || interaction.user.id;
  const channel = await guild.channels.create({
    name: `💼︲rekrutacja-${slug}`,
    type: ChannelType.GuildText,
    ...(parent ? { parent: parent.id } : {}),
    topic: `Rekrutacja • ${interaction.user.username} (${interaction.user.id}) • ${positions.join(', ')}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [...RK_VIEW, PermissionFlagsBits.ManageChannels] },
      { id: interaction.user.id, type: OverwriteType.Member, allow: RK_VIEW },
      ...config.recruit.staffRoleIds.filter(isId).map((id) => ({ id, type: OverwriteType.Role, allow: RK_VIEW })),
    ],
  });
  const t = {
    id: Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''),
    guildId: guild.id,
    channelId: channel.id,
    userId: interaction.user.id,
    tag: interaction.user.username,
    name: interaction.member?.displayName || interaction.user.globalName || interaction.user.username,
    avatar: interaction.member?.displayAvatarURL?.({ size: 256, extension: 'png' }) || interaction.user.displayAvatarURL({ size: 256, extension: 'png' }),
    answers: {
      positions,
      portfolio: interaction.fields.getTextInputValue('portfolio'),
      about: interaction.fields.getTextInputValue('omnie'),
      time: interaction.fields.getTextInputValue('czas'),
    },
    createdAt: now(),
  };
  rkdb.tickets[channel.id] = t;
  saveRk();
  await channel.send({ ...buildRecruitSummary(t), allowedMentions: { users: [t.userId] } });
  if (config.recruit.staffRoleIds.length) {
    channel
      .send({ content: config.recruit.staffRoleIds.map((r) => `<@&${r}>`).join(' '), allowedMentions: { roles: config.recruit.staffRoleIds } })
      .then((m) => setTimeout(() => m.delete().catch(() => {}), 1500))
      .catch(() => {});
  }
  console.log(`💼 Nowe podanie ${t.id}: ${t.tag} (${positions.join(', ')})`);
  return interaction.editReply(notice(`Ticket został utworzony: <#${channel.id}>`, true));
}

async function acceptRecruit(interaction, t, position) {
  const key = `${t.guildId}:${t.userId}`;
  const prev = kadra.members[key];
  const roles = prev ? [...new Set([...prev.role.split(', '), position])].join(', ') : position;
  kadra.members[key] = { guildId: t.guildId, userId: t.userId, name: t.name, role: roles, since: prev?.since || now(), status: 'Aktywny' };
  saveKadra();
  (t.accepted ||= []).push(position);
  saveRk();
  const roleId = config.recruit.positions.find((p) => p.name === position)?.roleId;
  if (isId(roleId)) {
    const m = await interaction.guild.members.fetch(t.userId).catch(() => null);
    if (m) await m.roles.add(roleId).catch((e) => console.error('Rola stanowiska:', e.message));
  }
  await refreshKadraPanels(interaction.guild).catch(() => {});
  const ch = await interaction.guild.channels.fetch(t.channelId).catch(() => null);
  if (ch) await ch.send({ ...buildNewPosition(t, position), allowedMentions: { users: [t.userId] } }).catch(() => {});
  const user = await client.users.fetch(t.userId).catch(() => null);
  if (user) await user.send(buildNewPosition(t, position)).catch(() => {});
}

// ╭──────────────────────────────────────────────╮
// │      DANE: tickety, konkursy, liczniki        │
// ╰──────────────────────────────────────────────╯
const SYS_FILE = path.join(__dirname, 'dane.json');
let sys;
try {
  sys = { ticketCounter: 0, tickets: {}, giveaways: {}, counters: {}, sticky: {}, ...JSON.parse(fs.readFileSync(SYS_FILE, 'utf8')) };
} catch {
  sys = { ticketCounter: 0, tickets: {}, giveaways: {}, counters: {}, sticky: {} };
}
const saveSys = () => {
  try {
    fs.writeFileSync(SYS_FILE, JSON.stringify(sys, null, 2));
  } catch (e) {
    console.error('❌ Nie udało się zapisać dane.json:', e.message);
  }
};
const TK = () => config.tickets;
const randomTicketId = () => Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join('');
const msPanel = (title, blocks, footer, color) => {
  const c = newContainer(color);
  c.addTextDisplayComponents(head(title));
  for (const b of blocks) {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(Array.isArray(b) ? b.join('\n') : b));
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(footer));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
};
function addPurchaseMs({ guildId, clientId, sellerId, amount, note }) {
  db.counter += 1;
  const p = { number: db.counter, guildId, clientId, sellerId, amount, note: note || '', createdAt: now() };
  db.purchases.push(p);
  saveDb();
  return p;
}

// czas Europe/Warsaw + „1d 12h” / „30.11.2026 20:00”
function warsawOffsetMs(utcMs) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'Europe/Warsaw', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(utcMs))
      .map((x) => [x.type, x.value]),
  );
  return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - utcMs;
}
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

// prywatny kanał tworzony, gdy brak w configu
async function privateChannel(guild, id, name, type = ChannelType.GuildText, extra = {}) {
  if (isId(id)) {
    const ch = await guild.channels.fetch(id).catch(() => null);
    if (ch) return ch;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === type && c.name === name);
  if (found) return found;
  return guild.channels.create({
    name,
    type,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [...RK_VIEW, PermissionFlagsBits.ManageChannels] },
      ...TK().staffRoleIds.filter(isId).map((r) => ({ id: r, type: OverwriteType.Role, allow: [PermissionFlagsBits.ViewChannel] })),
    ],
    ...extra,
  });
}

// liczniki w nazwach kanałów (np. „legit-checki→1010”) – Discord pozwala zmienić nazwę 2× / 10 min
const renameState = {};
function bumpCounter(channel, key) {
  sys.counters[key] = (sys.counters[key] || 0) + 1;
  saveSys();
  const st = (renameState[channel.id] ||= { last: 0 });
  if (st.timer) return;
  st.timer = setTimeout(async () => {
    st.timer = null;
    st.last = Date.now();
    const ch = await client.channels.fetch(channel.id).catch(() => null);
    if (!ch || !/\d+$/.test(ch.name)) return;
    const name = ch.name.replace(/\d+$/, String(sys.counters[key]));
    if (name !== ch.name) await ch.setName(name).catch((e) => console.error('Licznik kanału:', e.message));
  }, Math.max(0, st.last + 5 * 60000 - Date.now()));
}

// ╭──────────────────────────────────────────────╮
// │                   TICKETY                     │
// ╰──────────────────────────────────────────────╯
const serviceOf = (t) => TK().services.find((x) => x.id === t.service);
const ticketLabel = (t) => serviceOf(t)?.label || TK().categories[t.cat]?.label || t.cat;
const deptRoleOf = (t) => config.recruit.positions.find((p) => p.name === (serviceOf(t)?.dept ?? TK().categories[t.cat]?.dept))?.roleId;
const ticketStaffRoles = (t) => [...new Set([...TK().staffRoleIds, deptRoleOf(t)].filter(isId))];
const canHandleTicket = (member, t) =>
  member?.permissions?.has(PermissionFlagsBits.Administrator) || ticketStaffRoles(t).some((r) => member?.roles?.cache?.has(r));

function buildTicketPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Tickety`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.koszyk}${S}**Chcesz zamówić usługę** – __montaż__, __grafikę__, __bota__ czy __stronę__? Masz **problem** z zamówieniem albo potrzebujesz **pomocy** od __administracji__?\n\n` +
        `> ${OE.arrow}${S}**Skorzystaj** z menu __poniżej__ i wybierz odpowiednią kategorię, a my **zajmiemy się** resztą!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('mst_cat')
        .setPlaceholder(`🔍${S}Kliknij, aby wybrać, w czym możemy pomóc`)
        .addOptions(
          Object.entries(TK().categories).map(([id, cat]) => ({
            label: `${S}${cat.label}`,
            value: id,
            description: cat.description?.slice(0, 100),
            emoji: ce(OE[cat.emoji] || OE.ticket),
          })),
        ),
    ),
  );
  const files = addBanner(c, 'tickety');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Panel Ticketów'));
  return { components: [c], files, flags: V2 };
}

function buildTicketModal(catId) {
  const cat = TK().categories[catId];
  const modal = new ModalBuilder().setCustomId(`mst_m:${catId}`).setTitle(cat.label.slice(0, 45));
  const input = (id, style, placeholder, required = true, max = 1000) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setRequired(required).setMaxLength(max);
  if (catId === 'zakup') {
    modal.addLabelComponents(
      new LabelBuilder()
        .setLabel('Co chcesz kupić?')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('usluga')
            .setPlaceholder('Wybierz usługę')
            .addOptions(TK().services.map((x) => ({ label: `${S}${x.label}`, value: x.id, description: x.description?.slice(0, 100), emoji: ce(OE[x.emoji] || OE.koszyk) }))),
        ),
      new LabelBuilder().setLabel('Opisz, czego potrzebujesz').setTextInputComponent(input('opis', TextInputStyle.Paragraph, 'Im dokładniej, tym szybciej wycenimy')),
      new LabelBuilder()
        .setLabel('Jakiej metody płatności użyjesz?')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('platnosc')
            .setPlaceholder('Wybierz metodę płatności')
            .addOptions(config.payments.map((p) => ({ label: `${S}${p.name}`, value: p.name, description: `${p.fee} prowizji`, emoji: ce(p.emoji) }))),
        ),
      new LabelBuilder().setLabel('Budżet (PLN)').setTextInputComponent(input('budzet', TextInputStyle.Short, 'Opcjonalnie, np. 50', false, 20)),
    );
  } else if (catId === 'reklamacja') {
    modal.addLabelComponents(
      new LabelBuilder().setLabel('Czego dotyczy reklamacja?').setTextInputComponent(input('dotyczy', TextInputStyle.Short, 'ID zlecenia albo co zamawiałeś, np. #I6MZPT0B', true, 100)),
      new LabelBuilder().setLabel('Opisz problem').setTextInputComponent(input('opis', TextInputStyle.Paragraph, 'Co jest nie tak?')),
    );
  } else {
    modal.addLabelComponents(new LabelBuilder().setLabel('Opisz swój problem').setTextInputComponent(input('opis', TextInputStyle.Paragraph, 'W czym możemy pomóc?')));
  }
  return modal;
}

function buildTicketSummary(t) {
  const cat = TK().categories[t.cat];
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Podsumowanie Ticketa`));
  c.addSeparatorComponents(sep());
  const userInfo = text(
    `### ${OE.osoba}${S}Informacje o Użytkowniku:\n` +
      `> - ${OE.arrow}${S}**Ping:** <@${t.ownerId}>\n` +
      `> - ${OE.arrow}${S}**TAG:** \`${clean(t.ownerTag)}\`\n` +
      `> - ${OE.arrow}${S}**ID Użytkownika:** \`${t.ownerId}\``,
  );
  if (t.avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(userInfo).setThumbnailAccessory(new ThumbnailBuilder().setURL(t.avatar)));
  else c.addTextDisplayComponents(userInfo);
  c.addSeparatorComponents(sep());
  const a = t.answers;
  const lines = [
    `### ${OE.info}${S}Informacje o ${cat.service ? 'Zleceniu' : 'Zgłoszeniu'}:`,
    `> - ${OE.arrow}${S}**ID ${cat.service ? 'Zlecenia' : 'Ticketa'}:** \`${t.id}\``,
    `> - ${OE.arrow}${S}**Kategoria Ticketa:** \`${cat.label}\``,
  ];
  if (cat.service) lines.push(`> - ${OE.arrow}${S}**Usługa:** \`${ticketLabel(t)}\``);
  if (a.dotyczy) lines.push(`> - ${OE.arrow}${S}**Czego dotyczy:** \`${clean(a.dotyczy)}\``);
  lines.push(`> - ${OE.arrow}${S}**${cat.service ? 'Opisz, czego potrzebujesz' : t.cat === 'reklamacja' ? 'Opis problemu' : 'Problem'}:** \`${clean(a.opis).replace(/\n+/g, ' ').slice(0, 900)}\``);
  if (cat.service) {
    lines.push(`> - ${OE.arrow}${S}**Jakiej metody płatności użyjesz?** \`${clean(a.platnosc)}\``);
    if (a.budzet) lines.push(`> - ${OE.arrow}${S}**Budżet:** \`${clean(a.budzet)} PLN\``);
    lines.push(`> - ${OE.arrow}${S}**Do zapłaty:** \`${t.price ? `${t.price.toFixed(2)} PLN` : 'Do ustalenia'}\``);
  }
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    stackBtn('mst_close', 'Zamknij Ticketa', OE.x),
    stackBtn('mst_set', 'Ustawienia Ticketa', OE.ustawienia),
    t.claimedBy ? stackBtn('mst_unclaim', 'Odprzejmij Ticketa', OE.klodka_otwarta) : stackBtn('mst_claim', 'Przejmij Ticketa', OE.klodka),
  );
  const files = addBanner(c, serviceOf(t)?.banner || cat.banner || 'tickety');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Podsumowanie Ticketa'));
  return { components: [c], files, flags: V2 };
}

async function refreshSummary(channel, t) {
  const msg = t.summaryId && (await channel.messages.fetch(t.summaryId).catch(() => null));
  if (msg) await msg.edit({ ...buildTicketSummary(t), attachments: [] }).catch((e) => console.error('Podsumowanie:', e.message));
}

async function createTicket(interaction, catId) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const guild = interaction.guild;
  const cat = TK().categories[catId];
  const open = Object.values(sys.tickets).find((x) => !x.closed && x.ownerId === interaction.user.id && x.guildId === guild.id);
  if (open && (await guild.channels.fetch(open.channelId).catch(() => null))) return interaction.editReply(notice(`Masz już otwarty ticket: <#${open.channelId}>`));
  const answers = { opis: interaction.fields.getTextInputValue('opis') };
  let service = null;
  if (cat.service) {
    service = interaction.fields.getStringSelectValues('usluga')[0];
    answers.platnosc = interaction.fields.getStringSelectValues('platnosc')[0];
    answers.budzet = (interaction.fields.getTextInputValue('budzet') || '').replace(/[^\d.,]/g, '');
  }
  if (catId === 'reklamacja') answers.dotyczy = interaction.fields.getTextInputValue('dotyczy');
  const t = {
    id: randomTicketId(),
    cat: catId,
    service,
    guildId: guild.id,
    ownerId: interaction.user.id,
    ownerTag: interaction.user.username,
    ownerName: interaction.member?.displayName || interaction.user.globalName || interaction.user.username,
    avatar: interaction.member?.displayAvatarURL?.({ size: 256, extension: 'png' }) || interaction.user.displayAvatarURL({ size: 256, extension: 'png' }),
    answers,
    price: null,
    createdAt: now(),
    claimedBy: null,
  };
  const parent = await privateChannel(guild, TK().parentId, '🎫︲Tickety', ChannelType.GuildCategory).catch((e) => console.error('Kategoria ticketów:', e.message));
  const slug = interaction.user.username.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || interaction.user.id;
  const staff = ticketStaffRoles(t);
  const channel = await guild.channels.create({
    name: `${cat.prefix}︲${service || cat.slug || catId}-${slug}`,
    type: ChannelType.GuildText,
    ...(parent ? { parent: parent.id } : {}),
    topic: `${ticketLabel(t)} • ${interaction.user.username} (${interaction.user.id}) • #${t.id}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [...RK_VIEW, PermissionFlagsBits.ManageChannels] },
      { id: interaction.user.id, type: OverwriteType.Member, allow: RK_VIEW },
      ...staff.map((r) => ({ id: r, type: OverwriteType.Role, allow: RK_VIEW })),
    ],
  });
  t.channelId = channel.id;
  const msg = await channel.send({ ...buildTicketSummary(t), allowedMentions: { users: [t.ownerId] } });
  t.summaryId = msg.id;
  msg.pin().catch(() => {});
  sys.tickets[channel.id] = t;
  saveSys();
  if (staff.length) {
    channel
      .send({ content: staff.map((r) => `<@&${r}>`).join(' '), allowedMentions: { roles: staff } })
      .then((m) => setTimeout(() => m.delete().catch(() => {}), 1500))
      .catch(() => {});
  }
  console.log(`🎫 Ticket ${t.id} (${ticketLabel(t)}) od ${t.ownerTag}`);
  return interaction.editReply({
    components: [newContainer().addTextDisplayComponents(text(`${OE.check}${S}Ticket został utworzony: <#${channel.id}>`))],
    flags: EPH,
  });
}

function buildTicketSettings(t) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Ustawienia Ticketa`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Co chcesz zrobić z ticketem? Wybierz akcję poniżej.`));
  const opts = [
    { label: `${S}Dodaj do ticketa`, value: 'add', emoji: ce(OE.osoba) },
    { label: `${S}Usuń z ticketa`, value: 'remove', emoji: ce(OE.x) },
    { label: `${S}Wezwij klienta`, value: 'summon', emoji: ce(OE.dzwonek) },
  ];
  if (TK().categories[t.cat].service) {
    opts.push({ label: `${S}Ustaw cenę`, value: 'price', emoji: ce(OE.paczka) }, { label: `${S}Oznacz jako zrealizowane`, value: 'done', emoji: ce(OE.check) });
  }
  c.addActionRowComponents(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId('mst_setsel').setPlaceholder(`🔍${S}Wybierz akcję`).addOptions(opts)));
  return { components: [c], flags: EPH };
}

const repTemplate = (t, sellerName, amount) =>
  `+rep @${sellerName} ${ticketLabel(t)} [${(amount || t.price || 0).toFixed(2).replace(/\.00$/, '')} PLN] [${t.answers.platnosc || 'BLIK'}]`;

function buildDoneDm(t, sellerName, amount) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Zlecenie Zrealizowane`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.check}${S}Twoje zlecenie \`#${t.id}\` (**${ticketLabel(t)}**) zostało **zrealizowane**!\n` +
        `> ${OE.arrow}${S}Wystaw **Legit Checka**${isId(config.channels.legit) ? ` na <#${config.channels.legit}>` : ''} – wzór poniżej, wystarczy skopiować.\n` +
          `> ${OE.zegar}${S}Po wystawieniu legit checka ticket **zamknie się sam**.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${OE.olowek}${S}Wzór:\n\`\`\`\n${repTemplate(t, sellerName, amount)}\n\`\`\``));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(`https://discord.com/channels/${t.guildId}/${t.channelId}`).setEmoji(ce(OE.klodka)).setLabel(`${S}Przejdź do ticketa`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Wystaw Legit Checka'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildDoneInTicket(t, sellerName, amount) {
  return msPanel(
    `☁️${S}${SHOP} × Legit Check`,
    [
      [`> ${OE.serce}${S}**Dziękujemy** <@${t.ownerId}> za korzystanie **z naszych usług**.`, `> ${OE.serce}${S}Prosimy o **wystawienie legit checka**.`],
      [`${OE.olowek}${S}**Wzór:**`, '```', repTemplate(t, sellerName, amount), '```', `> ${OE.zegar}${S}Ticket **zamknie się automatycznie** po wystawieniu legit checka${isId(config.channels.legit) ? ` na <#${config.channels.legit}>` : ''}.`],
    ],
    'Wystaw Legit Checka',
  );
}

function buildSummonDm(t, staffId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Wezwanie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.dzwonek}${S}**Zostałeś wezwany** do swojego __ticketa__!\n\n` +
        `> - ${OE.arrow}${S}**Wezwał Cię:** <@${staffId}> \`${ticketLabel(t)}\`\n` +
        `> - ${OE.arrow}${S}**Kliknij** przycisk poniżej, aby __przejść__ do ticketa.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(`https://discord.com/channels/${t.guildId}/${t.channelId}`).setEmoji(ce(OE.klodka)).setLabel(`${S}Przejdź do ticketa`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Wezwanie'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildReminder(kind) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Zespół nie odpisuje?`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(`> ${OE.info}${S}**Nikt z zespołu** jeszcze Ci nie odpisał? Nadal **czekasz** na odpowiedź?\n> Kliknij przycisk **poniżej**, aby **powiadomić** zespół${kind === 'rk' ? ' **Zarząd**' : ''}.`),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn(`msn_ping:${kind}`, 'Powiadom zespół', OE.dzwonek));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zespół nie odpisuje?'));
  return { components: [c], flags: V2 };
}

// ───────────── transkrypt HTML ─────────────
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmtDate = (d) => d.toLocaleString('pl-PL', { timeZone: 'Europe/Warsaw', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
function flattenComps(comps, out = []) {
  for (const c of comps || []) {
    if (c.type === 10 && c.content) out.push({ kind: 'text', content: c.content });
    else if (c.type === 14) out.push({ kind: 'sep' });
    else if (c.type === 12) for (const it of c.items || []) out.push({ kind: 'img', url: it.media?.url });
    else if (c.type === 13) out.push({ kind: 'file', url: c.file?.url });
    else if (c.type === 3 || c.type === 5) out.push({ kind: 'select', label: c.placeholder || 'Menu' });
    else if (c.type === 2) out.push({ kind: 'button', label: c.label || '', emoji: c.emoji });
    if (c.type === 17) out.push({ kind: 'container', items: flattenComps(c.components) });
    else if (c.components) flattenComps(c.components, out);
  }
  return out;
}
function makeMd(names) {
  const emojiImg = (id, name, a) => `<img class="emoji" src="https://cdn.discordapp.com/emojis/${id}.${a ? 'gif' : 'png'}" alt=":${esc(name)}:">`;
  const inline = (s) => {
    let h = esc(s);
    const codes = [];
    const emojis = [];
    h = h.replace(/`([^`\n]+)`/g, (_, c) => (codes.push(c), `\u0000${codes.length - 1}\u0000`));
    h = h.replace(/&lt;(a?):(\w+):(\d+)&gt;/g, (_, a, n, id) => (emojis.push(emojiImg(id, n, a)), `\u0001${emojis.length - 1}\u0001`));
    h = h
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/__(.+?)__/g, '<u>$1</u>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<i>$2</i>')
      .replace(/&lt;@!?(\d+)&gt;/g, (_, id) => `<span class="mention">@${esc(names.get(id) || id)}</span>`)
      .replace(/&lt;@&amp;(\d+)&gt;/g, () => '<span class="mention">@rola</span>')
      .replace(/&lt;#(\d+)&gt;/g, () => '<span class="mention">#kanał</span>')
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
      if (it.kind === 'file') return `<span class="file">📄 ${esc((it.url || 'plik').split('/').pop().split('?')[0])}</span>`;
      if (it.kind === 'select') return `<div class="select"><span>${md(it.label)}</span><span>⌄</span></div>`;
      if (it.kind === 'button') {
        const em = it.emoji?.id ? `<img class="emoji" src="https://cdn.discordapp.com/emojis/${it.emoji.id}.${it.emoji.animated ? 'gif' : 'png'}" alt="">` : esc(it.emoji?.name || '');
        return `<span class="btn">${em}${esc(it.label)}</span>`;
      }
      if (it.kind === 'container') return `<div class="container">${renderItems(it.items, md)}</div>`;
      return '';
    })
    .join('');
}
function renderTranscript({ guild, channel, messages, t }) {
  const names = new Map([[t.ownerId, t.ownerTag]]);
  for (const m of messages) {
    names.set(m.author.id, m.author.globalName || m.author.username);
    for (const u of m.mentions?.users?.values?.() || []) names.set(u.id, u.globalName || u.username);
  }
  const md = makeMd(names);
  const cat = TK().categories[t.cat];
  let last = null;
  const rows = messages.map((m) => {
    const a = m.author;
    const grouped = last && last.author.id === a.id && m.createdTimestamp - last.createdTimestamp < 5 * 60000;
    last = m;
    let body = m.content ? `<div class="content">${md(m.content)}</div>` : '';
    body += renderItems(flattenComps((m.components || []).map((c) => (c.toJSON ? c.toJSON() : c))), md);
    for (const att of m.attachments?.values?.() || []) {
      const isImg = att.contentType?.startsWith('image/') || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(att.url);
      body += isImg ? `<a href="${esc(att.url)}"><img class="media" src="${esc(att.url)}" alt=""></a>` : `<a class="file" href="${esc(att.url)}">📄 ${esc(att.name || 'plik')}</a>`;
    }
    const name = a.globalName || a.username;
    return grouped
      ? `<div class="msg g"><span class="gt"></span><div class="body">${body}</div></div>`
      : `<div class="msg"><img class="av" src="${esc(a.displayAvatarURL({ size: 64 }))}" alt=""><div class="body"><div class="meta"><span class="name">${esc(name)}</span>${a.bot ? '<span class="tag">APL.</span>' : ''}<span class="time">${fmtDate(m.createdAt)}</span></div>${body}</div></div>`;
  });
  const stat = (k, v) => `<div class="stat"><span>${k}</span><b>${esc(v)}</b></div>`;
  const icon = guild?.iconURL({ size: 128 }) || client.user?.displayAvatarURL({ size: 128 }) || '';
  return `<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Transkrypt ${esc(t.id)} × ${esc(SHOP)}</title><style>
:root{--bg:#313338;--panel:#2b2d31;--deep:#1e1f22;--line:#3f4147;--text:#dbdee1;--dim:#949ba4}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:15px/1.4 "gg sans","Noto Sans",Helvetica,Arial,sans-serif}
a{color:#00a8fc;text-decoration:none}header{background:linear-gradient(120deg,#0f2a4a,#040b16 70%);border-bottom:3px solid #9cc8ff;padding:26px 20px}
.hw{max-width:980px;margin:0 auto;display:flex;flex-wrap:wrap;gap:20px;align-items:center;justify-content:space-between}.id{display:flex;gap:14px;align-items:center}
.logo{width:64px;height:64px;border-radius:16px;background:var(--deep)}.brand{font:800 12px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.18em;color:#9cc8ff}
h1{margin:6px 0 0;color:#fff;font-size:26px}h1 small{color:var(--dim);font-size:15px;font-weight:500}
.stats{display:flex;flex-wrap:wrap;gap:10px}.stat{background:rgba(0,0,0,.3);border:1px solid rgba(156,200,255,.35);border-radius:10px;padding:8px 12px;min-width:110px}
.stat span{display:block;font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:var(--dim)}.stat b{color:#fff;font-size:14px}
main{max-width:980px;margin:0 auto;padding:16px 20px 40px}.msg{display:flex;gap:16px;padding:6px 8px;border-radius:6px;margin-top:12px}.msg.g{margin-top:0}
.gt{width:40px;flex:none}.av{width:40px;height:40px;border-radius:50%;flex:none;background:var(--deep)}.body{min-width:0;flex:1}
.meta{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap}.name{font-weight:600;color:#f2f3f5}.time{font-size:12px;color:var(--dim)}
.tag{background:#5865f2;color:#fff;font-size:10px;font-weight:600;padding:1px 5px;border-radius:4px}.content,.td{overflow-wrap:anywhere}
.container{background:var(--panel);border:1px solid var(--line);border-left:4px solid #000;border-radius:8px;padding:12px 14px;margin-top:6px;max-width:560px}
hr{border:0;border-top:1px solid var(--line);margin:10px 0}pre{background:#1e1f22;border:1px solid #232428;border-radius:6px;padding:9px 12px;margin:4px 0;font:14px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap}
pre.hb{font-size:18px;font-weight:700;color:#fff;background:#383a40}code{background:#1e1f22;border-radius:4px;padding:0 4px;font:13px ui-monospace,Menlo,Consolas,monospace}
blockquote{margin:2px 0;border-left:4px solid #4e5058;padding-left:12px;line-height:1.6}b{color:#f2f3f5}.sub{font-size:12px;color:var(--dim)}.h{font-weight:700;color:#fff;font-size:17px;margin:2px 0}
.emoji{width:20px;height:20px;vertical-align:-4px;object-fit:contain}.mention{background:rgba(88,101,242,.3);color:#c9cdfb;border-radius:3px;padding:0 2px}.ts{background:rgba(255,255,255,.06);border-radius:3px;padding:0 3px}
.select{background:var(--deep);border:1px solid #45474e;border-radius:8px;padding:10px 12px;display:flex;justify-content:space-between;color:var(--dim)}
.btn{display:flex;width:max-content;align-items:center;gap:4px;margin:6px 0 0;padding:6px 14px;border-radius:8px;color:#fff;font-size:14px;background:#4e5058}
.media{display:block;max-width:100%;border-radius:8px;margin-top:6px;max-height:340px}.file{display:inline-flex;gap:8px;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:10px 14px;margin-top:6px}
footer{max-width:980px;margin:0 auto;padding:16px 20px 30px;color:var(--dim);font-size:12px;border-top:1px solid var(--line)}
</style></head><body><header><div class="hw"><div class="id">${icon ? `<img class="logo" src="${esc(icon)}" alt="">` : ''}<div>
<div class="brand">${esc(SHOP.toUpperCase())} × TRANSKRYPT</div><h1>Ticket ${esc(t.id)} <small>#${esc(channel.name)}</small></h1></div></div>
<div class="stats">${stat('Kategoria', ticketLabel(t))}${stat('Klient', t.ownerTag)}${stat('Przejął', t.claimedBy ? names.get(t.claimedBy) || t.claimedBy : 'Nikt')}${stat('Zrealizowane', t.completed ? `${(t.amount || 0).toFixed(2)} PLN` : 'Nie')}${stat('Wiadomości', String(messages.length))}</div></div></header>
<main>${rows.join('\n')}</main><footer>© ${new Date().getFullYear()} ${esc(SHOP)} × Otwarty ${fmtDate(new Date(t.createdAt * 1000))} × Zamknięty ${fmtDate(new Date((t.closedAt || now()) * 1000))} × Powód: ${esc(t.closeReason || 'Brak')}</footer></body></html>`;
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

function buildClosedDm(t, guild, fileName, buffer) {
  const cat = TK().categories[t.cat];
  const c = newContainer();
  const thumb = guild?.iconURL({ size: 256 }) || client.user?.displayAvatarURL({ size: 256 });
  const top = new SectionBuilder().addTextDisplayComponents(head(`☁️${S}${SHOP} × Ticket Zamknięty`));
  if (thumb) c.addSectionComponents(top.setThumbnailAccessory(new ThumbnailBuilder().setURL(thumb)));
  else c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Ticket Zamknięty`));
  c.addTextDisplayComponents(text(`${OE.serce}${S}**Hejka <@${t.ownerId}>!** Twój ticket został __**zamknięty**__. Dziękujemy za **zaufanie** i skorzystanie z usług **${SHOP}**!`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.info}${S}Informacje o Tickecie:\n` +
        `> - ${OE.arrow}${S}**ID Ticketa:** \`${t.id}\`\n` +
        `> - ${OE.arrow}${S}**Kategoria Ticketa:** \`${cat?.label || t.cat}${t.service ? ` • ${ticketLabel(t)}` : ''}\`\n` +
        `> - ${OE.arrow}${S}**Zamknięto Ticketa:** <t:${t.closedAt}:F>\n` +
        `> - ${OE.arrow}${S}**Zamknięto Przez:** <@${t.closedBy}>\n` +
        `> - ${OE.arrow}${S}**Powód:** \`${clean(t.closeReason)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addFileComponents(new FileBuilder().setURL(`attachment://${fileName}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zamknięto Twojego Ticketa'));
  return { components: [c], files: [new AttachmentBuilder(buffer, { name: fileName })], flags: V2, allowedMentions: { parse: [] } };
}

async function closeTicket(interaction, t, reason) {
  await interaction.reply(msPanel(`☁️${S}${SHOP} × Zamykanie`, [`${OE.klodka}${S}Ticket zostanie zamknięty za **5 sekund**...`], 'Ticket'));
  return finishClose(interaction.guild, interaction.channel, t, interaction.user.id, reason, 5000);
}

// transkrypt + PV + log + usunięcie kanału
async function finishClose(guild, channel, t, closedById, reason, delayMs) {
  const started = Date.now();
  Object.assign(t, { closed: true, closedAt: now(), closedBy: closedById, closeReason: reason || 'Ticket zamknięty.' });
  saveSys();
  const messages = await fetchAllMessages(channel).catch(() => []);
  const fileName = `transcript-${t.id}.html`;
  const buffer = Buffer.from(renderTranscript({ guild, channel, messages, t }), 'utf8');
  const owner = await client.users.fetch(t.ownerId).catch(() => null);
  if (owner) await owner.send(buildClosedDm(t, guild, fileName, buffer)).catch(() => {});
  const log = await privateChannel(guild, TK().logChannelId, '📁︲logi-ticketów').catch(() => null);
  if (log) await log.send(buildClosedDm(t, guild, fileName, buffer)).catch(() => {});
  await sleepMs(Math.max(0, delayMs - (Date.now() - started)));
  await channel.delete(`Ticket ${t.id} zamknięty`).catch(() => {});
}

// klient wystawił legit check → podziękowanie w tickecie i automatyczne zamknięcie
async function autoCloseAfterLegit(msg) {
  // z włączonym Message Content Intent sprawdzamy, czy to „+rep …”; bez niego liczy się każda wiadomość klienta
  if (msg.content && !/^\s*\+\s*rep\b/i.test(msg.content)) return;
  const t = Object.values(sys.tickets).find((x) => x.completed && !x.closed && x.ownerId === msg.author.id && x.guildId === msg.guildId);
  if (!t) return;
  const channel = await msg.guild.channels.fetch(t.channelId).catch(() => null);
  if (!channel) return;
  t.legitUrl = msg.url;
  await channel
    .send(
      msPanel(
        `☁️${S}${SHOP} × Legit Check Wystawiony`,
        [`> ${OE.check}${S}Dziękujemy <@${t.ownerId}> za **legit checka**! ${msg.url}`, `> ${OE.klodka}${S}Ticket zamknie się **automatycznie** za **10 sekund** – transkrypt dostaniesz na PV.`],
        'Legit Check',
      ),
    )
    .catch(() => {});
  console.log(`✅ Legit check od ${t.ownerTag} – zamykam ticket ${t.id}`);
  return finishClose(msg.guild, channel, t, client.user.id, 'Wystawiono legit check ✅', 10000);
}
const sleepMs = (ms) => new Promise((r) => setTimeout(r, ms));

// ╭──────────────────────────────────────────────╮
// │                   KONKURSY                    │
// ╰──────────────────────────────────────────────╯
function buildGiveawayModal() {
  const input = (id, label, placeholder, max = 100) =>
    new LabelBuilder().setLabel(label).setTextInputComponent(new TextInputBuilder().setCustomId(id).setStyle(TextInputStyle.Short).setPlaceholder(placeholder).setMaxLength(max));
  return new ModalBuilder()
    .setCustomId('msg_m')
    .setTitle('Nowy Konkurs')
    .addLabelComponents(
      input('nagroda', 'Nagroda', 'np. Darmowa grafika – logo'),
      input('ilosc', 'Ilu zwycięzców?', 'np. 1', 2),
      input('koniec', 'Kiedy koniec?', 'np. 1d 12h albo 30.11.2026 20:00', 30),
    );
}
const osob = (n) => (n === 1 ? 'osoba' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? 'osoby' : 'osób');
function buildGiveaway(g) {
  const c = newContainer();
  const end = Math.floor(g.endsAt / 1000);
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Konkurs`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.serce}${S}**Nagrodą** w __Konkursie__ jest: \`${clean(g.prize)}\`\n` +
        `> ${OE.osoba}${S}__**Nagrodę może**__ wygrać: \`${g.winners} ${osob(g.winners)}\`!\n` +
        `> ${OE.kalendarz}${S}**Koniec:** <t:${end}:R> (**<t:${end}:F>**)` +
        (g.ended ? `\n> ${OE.gwiazda}${S}**Wygrali:** ${g.result?.length ? g.result.map((id) => `<@${id}>`).join(', ') : 'Brak uczestników'}` : '') +
        `\n\n> ${OE.arrow}${S}${g.ended ? 'Konkurs **zakończony** – dziękujemy za udział!' : 'Kliknij przycisk poniżej, aby **wziąć udział**!'}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`msg_join:${g.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.prezent)).setLabel(`${S}Kliknij, aby dołączyć do konkursu!`).setDisabled(!!g.ended),
    ),
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(`msg_count:${g.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.osoba)).setLabel(`${S}W konkursie wzięło udział ${g.users.length} ${osob(g.users.length)}!`).setDisabled(true),
    ),
  );
  const files = addBanner(c, 'konkurs');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Konkurs'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}
async function endGiveaway(g) {
  g.ended = true;
  const pool = [...g.users];
  g.result = [];
  while (pool.length && g.result.length < g.winners) g.result.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  saveSys();
  const ch = await client.channels.fetch(g.channelId).catch(() => null);
  if (!ch) return;
  const msg = await ch.messages.fetch(g.messageId).catch(() => null);
  if (msg) await msg.edit({ ...buildGiveaway(g), attachments: [] }).catch(() => {});
  await ch
    .send({
      ...msPanel(
        `☁️${S}${SHOP} × Koniec Konkursu`,
        [
          g.result.length
            ? `> ${OE.konfetti}${S}**Koniec konkursu!** ${g.result.length > 1 ? 'Wygrali' : 'Wygrał/a'}: ${g.result.map((id) => `<@${id}>`).join(', ')} – **gratulacje**!\n> ${OE.prezent}${S}Po odbiór nagrody **stwórz ticket**${isId(config.channels.tickety) ? ` na <#${config.channels.tickety}>` : ''}.`
            : `> ${OE.konfetti}${S}**Koniec konkursu!** Niestety nikt nie wziął udziału.`,
          `-# ${OE.serce}${S}Nagroda: ${clean(g.prize)}`,
        ],
        'Koniec Konkursu',
      ),
      allowedMentions: { users: g.result },
    })
    .catch(() => {});
}

// ╭──────────────────────────────────────────────╮
// │              REGULAMIN + LEGIT CHECK          │
// ╰──────────────────────────────────────────────╯
function buildVerifyPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Weryfikacja`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.tarcza}${S}**Witaj** na __${SHOP}__! Aby uzyskać **dostęp** do całego serwera, **zweryfikuj się** przyciskiem __poniżej__.\n\n` +
        `> ${OE.arrow}${S}Weryfikacja chroni nas przed **botami** i __spamem__ – zajmie Ci sekundę!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn('msv_verify', 'Kliknij, aby się zweryfikować', OE.check));
  const files = addBanner(c, 'weryfikacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Weryfikacja'));
  return { components: [c], files, flags: V2 };
}

function buildWelcome(member) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Witamy`));
  c.addSeparatorComponents(sep());
  const info = text(
    `> ${OE.serce}${S}**Hejka** <@${member.id}>! Witamy na **${SHOP}** – miło, że jesteś! 🎉\n` +
      `> ${OE.osoba}${S}Jesteś naszym **${member.guild.memberCount}.** członkiem!\n` +
      `> ${OE.arrow}${S}${isId(config.channels.weryfikacja) ? `Zweryfikuj się na <#${config.channels.weryfikacja}>` : 'Zweryfikuj się'} i sprawdź, co dla Ciebie mamy!`,
  );
  const avatar = member.displayAvatarURL?.({ size: 256, extension: 'png' });
  if (avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)));
  else c.addTextDisplayComponents(info);
  const files = addBanner(c, 'witamy');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Witamy'));
  return { components: [c], files, flags: V2, allowedMentions: { users: [member.id] } };
}

function buildRulesPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Regulamin`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.zwoj}${S}**Bycie** na __naszym serwerze__ oznacza **automatyczną** __akceptację regulaminu__! Masz **problem** albo __pytanie__? **Zgłoś** nam to __od razu__!\n\n` +
        `> ${OE.arrow}${S}**Kliknij** przycisk __poniżej__, aby **przeczytać** regulamin!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn('msr_read', 'Kliknij, aby zapoznać się z regulaminem', OE.info), stackBtn('msr_report', 'Kliknij, aby zgłosić problem', OE.x));
  const files = addBanner(c, 'regulamin');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Regulamin'));
  return { components: [c], files, flags: V2 };
}
function buildRulesText() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Regulamin`));
  config.rules.forEach((sec, i) => {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(`### ${OE.zwoj}${S}${i + 1}. ${sec.title}\n` + sec.rules.map((r, j) => `> ${OE.arrow}${S}**${i + 1}.${j + 1}** ${r}`).join('\n')));
  });
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Regulamin'));
  return { components: [c], flags: EPH };
}
function buildLegitPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Legit Check`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.olowek}${S}**Wzór:**\n\`+rep @realizator Usługa [Kwota PLN] [Metoda Płatności]\`\n` +
        `> ${OE.info}${S}**Przykład:**\n\`+rep @mewa Montaż filmu na YT [50 PLN] [BLIK]\``,
    ),
  );
  const files = addBanner(c, 'legit');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Legit Check'));
  return { components: [c], files, flags: V2 };
}
const legitTimers = {};
function repostLegit(channel, delay = 3000) {
  clearTimeout(legitTimers[channel.id]);
  legitTimers[channel.id] = setTimeout(async () => {
    const old = sys.sticky[channel.id];
    if (old) await channel.messages.delete(old).catch(() => {});
    else {
      const recent = await channel.messages.fetch({ limit: 50 }).catch(() => null);
      for (const x of recent?.values?.() || []) {
        if (x.author.id === client.user.id && JSON.stringify(x.components?.map((c) => c.toJSON?.()) || []).includes('LƐGIT CHƐCK')) await x.delete().catch(() => {});
      }
    }
    const msg = await channel.send(buildLegitPanel()).catch((e) => console.error('Panel legit:', e.message));
    if (msg) {
      sys.sticky[channel.id] = msg.id;
      saveSys();
    }
  }, delay);
}

// przypomnienia „Zespół nie odpisuje?” w ticketach i rekrutacji
async function checkReminders() {
  const after = (TK().remindAfterMinutes || 30) * 60;
  const lists = [
    ...Object.values(sys.tickets).map((t) => ['t', t]),
    ...Object.values(rkdb.tickets).map((t) => ['rk', t]),
  ];
  for (const [kind, t] of lists) {
    if (t.closed || t.reminded || t.claimedBy || t.lastStaffReplyAt || now() - t.createdAt < after) continue;
    t.reminded = true;
    kind === 'rk' ? saveRk() : saveSys();
    const ch = await client.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    const p = buildReminder(kind);
    await ch.send(p).catch(() => {});
  }
}

// ╭──────────────────────────────────────────────╮
// │        WGRYWANIE EMOTEK Z FOLDERU (ZIP)       │
// ╰──────────────────────────────────────────────╯
// prosty czytnik ZIP (bez dodatkowych paczek) – zwraca [{ name, data }]
function readZip(buf) {
  const zlib = require('zlib');
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('To nie jest poprawny plik ZIP');
  const count = buf.readUInt16LE(eocd + 10);
  let p = buf.readUInt32LE(eocd + 16);
  const out = [];
  for (let n = 0; n < count; n++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) break;
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.slice(p + 46, p + 46 + nameLen).toString('utf8');
    p += 46 + nameLen + extraLen + commentLen;
    if (name.endsWith('/') || name.includes('__MACOSX')) continue;
    const lNameLen = buf.readUInt16LE(local + 26);
    const lExtraLen = buf.readUInt16LE(local + 28);
    const start = local + 30 + lNameLen + lExtraLen;
    const raw = buf.slice(start, start + size);
    if (method === 0) out.push({ name, data: raw });
    else if (method === 8) out.push({ name, data: zlib.inflateRawSync(raw) });
  }
  return out;
}

const EMOJI_EXT = /\.(png|gif|jpe?g|webp)$/i;
// „Strzałka Prawo.png” → „strzalka_prawo”
const emojiName = (file) => {
  const base = file.split('/').pop().replace(EMOJI_EXT, '');
  const pl = { ą: 'a', ć: 'c', ę: 'e', ł: 'l', ń: 'n', ó: 'o', ś: 's', ź: 'z', ż: 'z' };
  const n = base.toLowerCase().replace(/[ąćęłńóśźż]/g, (c) => pl[c]).replace(/[^a-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 32);
  return n.length >= 2 ? n : `emoji_${n || 'x'}`;
};
const isGif = (data) => data.slice(0, 3).toString('ascii') === 'GIF';

async function uploadEmojis(interaction) {
  const att = interaction.options.getAttachment('plik');
  const target = interaction.options.getString('gdzie') || 'serwer';
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const res = await fetch(att.url).catch(() => null);
  if (!res?.ok) return interaction.editReply(notice('Nie udało się pobrać pliku.'));
  const buf = Buffer.from(await res.arrayBuffer());
  let files;
  try {
    files = /\.zip$/i.test(att.name || '') || buf.readUInt32LE(0) === 0x04034b50 ? readZip(buf) : [{ name: att.name || 'emoji.png', data: buf }];
  } catch (e) {
    return interaction.editReply(notice(`Nie udało się otworzyć pliku: ${e.message}`));
  }
  files = files.filter((f) => EMOJI_EXT.test(f.name));
  if (!files.length) return interaction.editReply(notice('Nie znalazłem żadnych obrazków (png, gif, jpg, webp).'));

  const guild = interaction.guild;
  const existing = target === 'bot' ? await client.application.emojis.fetch() : await guild.emojis.fetch();
  const names = new Set(existing.map((e) => e.name));
  const max = [50, 100, 150, 250][guild.premiumTier] || 50;
  let freeStatic = target === 'bot' ? 2000 - existing.size : max - existing.filter((e) => !e.animated).size;
  let freeAnim = target === 'bot' ? 2000 - existing.size : max - existing.filter((e) => e.animated).size;
  const added = [];
  const skipped = { istnieje: [], zaDuze: [], brakMiejsca: [], blad: [] };
  const progress = async (force = false) => {
    if (!force && (added.length + Object.values(skipped).flat().length) % 5) return;
    await interaction
      .editReply(notice(`Wgrywam emotki ${target === 'bot' ? 'do bota' : 'na serwer'}… ${added.length + Object.values(skipped).flat().length}/${files.length}`, true))
      .catch(() => {});
  };
  for (const f of files) {
    const name = emojiName(f.name);
    const anim = isGif(f.data);
    if (names.has(name)) skipped.istnieje.push(name);
    else if (f.data.length > 256 * 1024) skipped.zaDuze.push(name);
    else if ((anim ? freeAnim : freeStatic) <= 0) skipped.brakMiejsca.push(name);
    else {
      try {
        const e = target === 'bot' ? await client.application.emojis.create({ attachment: f.data, name }) : await guild.emojis.create({ attachment: f.data, name });
        added.push(`<${e.animated ? 'a' : ''}:${e.name}:${e.id}>`);
        names.add(name);
        if (anim) freeAnim -= 1;
        else freeStatic -= 1;
      } catch (e) {
        skipped.blad.push(name);
        console.error(`Emotka ${name}:`, e.message);
      }
    }
    await progress();
  }
  const lines = [
    `### ${OE.check}${S}Wgrano ${added.length}/${files.length} emotek ${target === 'bot' ? 'do bota' : 'na serwer'}`,
    added.length ? added.slice(0, 40).join(' ') + (added.length > 40 ? ` …i ${added.length - 40} więcej` : '') : '',
    skipped.istnieje.length ? `> ${OE.arrow}${S}**Już były:** ${skipped.istnieje.length}` : '',
    skipped.brakMiejsca.length ? `> ${OE.x}${S}**Brak miejsca na serwerze:** ${skipped.brakMiejsca.length} – ${target === 'serwer' ? 'wgraj resztę do bota (`gdzie: Do bota`) albo zboostuj serwer' : ''}` : '',
    skipped.zaDuze.length ? `> ${OE.x}${S}**Za duże (>256 KB):** ${skipped.zaDuze.slice(0, 10).join(', ')}` : '',
    skipped.blad.length ? `> ${OE.x}${S}**Błąd przy:** ${skipped.blad.slice(0, 10).join(', ')}` : '',
  ].filter(Boolean);
  console.log(`😀 Emotki: wgrano ${added.length}/${files.length} (${target})`);
  return interaction.editReply({ ...msPanel(`☁️${S}${SHOP} × Emotki`, [lines.join('\n')], 'Emotki'), flags: EPH });
}

const PANELS = {
  klient: { name: 'Panel Klienta', build: () => buildPanel() },
  platnosci: { name: 'Metody Płatności', build: () => buildPayments() },
  kadra: { name: 'Nasza Kadra', build: (guildId) => buildKadra(guildId) },
  opinie: { name: 'Opinie', build: (guildId) => buildOpinionPanel(guildId) },
  rekrutacja: { name: 'Dołącz do zespołu', build: () => buildRecruitPanel() },
  tickety: { name: 'Tickety', build: () => buildTicketPanel() },
  regulamin: { name: 'Regulamin', build: () => buildRulesPanel() },
  legit: { name: 'Legit Check', build: () => buildLegitPanel() },
  weryfikacja: { name: 'Weryfikacja', build: () => buildVerifyPanel() },
};

// „Sprawdź ile wydałeś”
function buildSpent(userId, guildId) {
  const mine = purchasesOf(userId, guildId);
  const total = mine.reduce((s, p) => s + p.amount, 0);
  const c = newContainer();
  c.addTextDisplayComponents(head(`💸${S}Ile Wydałeś`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${E.e29}${S}Twoje Statystyki`));
  c.addSeparatorComponents(sep());
  if (!mine.length) {
    c.addTextDisplayComponents(text(`> ${E.e12}${S}Hejka! Jeszcze nic u nas nie kupiłeś – ale spokojnie, wszystko przed Tobą 😉`));
  } else {
    const last = mine[mine.length - 1];
    c.addTextDisplayComponents(
      text(
        `> • ${E.e12}${S}**Wydałeś łącznie:** \`${zl(total)}\`\n` +
          `> • ${E.e22}${S}**Liczba zakupów:** \`${mine.length}\`\n` +
          `> • ${E.e3}${S}**Średnio na zakup:** \`${zl(total / mine.length)}\`\n` +
          `> • ${E.e29}${S}**Ostatni zakup:** <t:${last.createdAt}:R>`,
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Ile Wydałeś'));
  return { components: [c], flags: EPH };
}

// „Historia zakupów”
const HISTORY_LIMIT = 10;
function buildHistory(userId, guildId) {
  const mine = purchasesOf(userId, guildId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`☁️${S}Twoja Historia`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${E.e3}${S}Historia`));
  c.addSeparatorComponents(sep());
  if (!mine.length) {
    c.addTextDisplayComponents(text(`> ${E.e22}${S}Pusto tu jeszcze – Twoje zakupy pojawią się właśnie tutaj!`));
  } else {
    const lines = mine
      .slice(-HISTORY_LIMIT)
      .reverse()
      .map(
        (p) =>
          `> ${E.e22}${S}Zakup za \`${zl(p.amount)}\` • <t:${p.createdAt}:f> • Sprzedał: <@${p.sellerId}>` +
          `\n> -# #${pad(p.number)}${p.note ? ` • ${clean(p.note).slice(0, 80)}` : ''}`,
      );
    if (mine.length > HISTORY_LIMIT) lines.push(`-# …i ${mine.length - HISTORY_LIMIT} starszych zakupów`);
    c.addTextDisplayComponents(text(lines.join('\n')));
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Twoja Historia'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────────────────────────────────────╮
// │                   KOMENDY                     │
// ╰──────────────────────────────────────────────╯
const commands = [
  new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Wysyła wybrany panel')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption((o) =>
      o
        .setName('typ')
        .setDescription('Który panel?')
        .setRequired(true)
        .addChoices(...Object.entries(PANELS).map(([value, p]) => ({ name: p.name, value }))),
    ),
  new SlashCommandBuilder()
    .setName('zakup')
    .setDescription('Zakupy klientów (dla sprzedawców)')
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj zakup klienta')
        .addUserOption((o) => o.setName('klient').setDescription('Kto kupił').setRequired(true))
        .addNumberOption((o) => o.setName('kwota').setDescription('Kwota w zł, np. 49.99').setRequired(true).setMinValue(0.01))
        .addStringOption((o) => o.setName('opis').setDescription('Co kupił, np. Bot Discord – tickety').setMaxLength(100)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń zakup (pomyłka)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer zakupu, np. 12').setRequired(true).setMinValue(1)),
    ),
  new SlashCommandBuilder()
    .setName('kadra')
    .setDescription('Zarządzanie kadrą (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('dodaj')
        .setDescription('Dodaj twórcę do kadry')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo dodać').setRequired(true))
        .addStringOption((o) => o.setName('stanowisko').setDescription('np. Montażysta, Grafik, Developer').setRequired(true).setMaxLength(60))
        .addStringOption((o) => o.setName('od').setDescription('W zespole od (dd.mm.rrrr) – puste = dzisiaj').setMaxLength(10)),
    )
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń twórcę z kadry')
        .addUserOption((o) => o.setName('osoba').setDescription('Kogo usunąć').setRequired(true)),
    ),
  new SlashCommandBuilder()
    .setName('emotki')
    .setDescription('Emotki (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('wgraj')
        .setDescription('Wgraj emotki z pliku ZIP (folder emotek) albo pojedynczy obrazek')
        .addAttachmentOption((o) => o.setName('plik').setDescription('ZIP z emotkami albo obrazek (png/gif/jpg/webp)').setRequired(true))
        .addStringOption((o) =>
          o
            .setName('gdzie')
            .setDescription('Na serwer (limit miejsc) czy do bota (do 2000, tylko dla bota)')
            .addChoices({ name: 'Na serwer', value: 'serwer' }, { name: 'Do bota (emotki aplikacji)', value: 'bot' }),
        ),
    ),
  new SlashCommandBuilder()
    .setName('konkurs')
    .setDescription('Utwórz konkurs (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName('wystaw_bl')
    .setDescription('Wystaw blacklistę (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder()
    .setName('sprawdz_bl')
    .setDescription('Sprawdź, czy ktoś jest na blackliście')
    .addUserOption((o) => o.setName('osoba').setDescription('Kogo sprawdzić').setRequired(true)),
  new SlashCommandBuilder()
    .setName('opinia')
    .setDescription('Opinie (administracja)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand((s) =>
      s
        .setName('usun')
        .setDescription('Usuń opinię (np. spam)')
        .addIntegerOption((o) => o.setName('numer').setDescription('Numer opinii ze stopki, np. 12').setRequired(true).setMinValue(1)),
    ),
].map((c) => c.toJSON());

async function registerCommands(guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: commands })
    .then(() => console.log(`✅ Komendy dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

async function handle(interaction) {
  if (!interaction.inGuild()) return;

  if (interaction.isChatInputCommand() && interaction.commandName === 'panel') {
    const key = interaction.options.getString('typ');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = config.channels[key];
    const ch = (isId(target) && (await interaction.guild.channels.fetch(target).catch(() => null))) || interaction.channel;
    const msg = await ch.send(PANELS[key].build(interaction.guildId));
    if (key === 'kadra') {
      kadra.panels.push({ guildId: interaction.guildId, channelId: ch.id, messageId: msg.id });
      saveKadra();
    }
    if (key === 'opinie') {
      opdb.sticky[ch.id] = msg.id;
      saveOpinie();
    }
    if (key === 'legit') {
      sys.sticky[ch.id] = msg.id;
      saveSys();
    }
    return interaction.editReply(notice(`Wysłano **${PANELS[key].name}** na <#${ch.id}>!`, true));
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'kadra') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    const user = interaction.options.getUser('osoba');
    const key = `${interaction.guildId}:${user.id}`;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (interaction.options.getSubcommand() === 'dodaj') {
      const odRaw = interaction.options.getString('od');
      const since = odRaw ? parseDate(odRaw) : now();
      if (!since) return interaction.editReply(notice('Zła data – wpisz w formacie `dd.mm.rrrr`, np. `01.11.2026`.'));
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      kadra.members[key] = {
        guildId: interaction.guildId,
        userId: user.id,
        name: member?.displayName || user.globalName || user.username,
        role: interaction.options.getString('stanowisko'),
        since,
        status: kadra.members[key]?.status || 'Aktywny',
      };
      saveKadra();
      await refreshKadraPanels(interaction.guild);
      return interaction.editReply(notice(`Dodano <@${user.id}> do kadry jako **${clean(kadra.members[key].role)}**.`, true));
    }
    if (!kadra.members[key]) return interaction.editReply(notice(`<@${user.id}> nie jest w kadrze.`));
    delete kadra.members[key];
    saveKadra();
    await refreshKadraPanels(interaction.guild);
    return interaction.editReply(notice(`Usunięto <@${user.id}> z kadry.`, true));
  }

  // ── tickety ──
  const [tKey, tArg] = (interaction.customId || '').split(':');
  if (interaction.isStringSelectMenu() && interaction.customId === 'mst_cat') {
    const catId = interaction.values[0];
    const cat = TK().categories[catId];
    if (!cat) return;
    if (blOf(interaction.guildId, interaction.user.id)) await interaction.reply(notice('Jesteś na blackliście – nie możesz otwierać ticketów.'));
    else await interaction.showModal(buildTicketModal(catId));
    return interaction.message.edit({ ...buildTicketPanel(), attachments: [] }).catch(() => {});
  }
  if (interaction.isModalSubmit() && tKey === 'mst_m' && TK().categories[tArg]) return createTicket(interaction, tArg);

  // ── weryfikacja ──
  if (interaction.isButton() && interaction.customId === 'msv_verify') {
    const r = config.roles;
    if (!isId(r.verified)) return interaction.reply(notice('Weryfikacja nie jest jeszcze ustawiona – napisz do administracji.'));
    if (interaction.member.roles.cache.has(r.verified)) return interaction.reply(notice('Jesteś już zweryfikowany! 😉', true));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await interaction.member.roles.add(r.verified);
    } catch (e) {
      console.error('❌ Weryfikacja:', e.message);
      return interaction.editReply(notice('Nie udało się nadać roli – rola bota musi być wyżej niż „Użytkownik”.'));
    }
    if (isId(r.unverified)) await interaction.member.roles.remove(r.unverified).catch(() => {});
    return interaction.editReply(notice(`Zweryfikowano! Witamy na **${SHOP}** 🎉`, true));
  }

  // ── emotki ──
  if (interaction.isChatInputCommand() && interaction.commandName === 'emotki') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    return uploadEmojis(interaction);
  }

  // ── regulamin ──
  if (interaction.isButton() && interaction.customId === 'msr_read') return interaction.reply(buildRulesText());
  if (interaction.isButton() && interaction.customId === 'msr_report') return interaction.showModal(buildTicketModal('pomoc'));

  // ── konkursy ──
  if (interaction.isChatInputCommand() && interaction.commandName === 'konkurs') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    return interaction.showModal(buildGiveawayModal());
  }
  if (interaction.isModalSubmit() && interaction.customId === 'msg_m') {
    const endsAt = parseEnd(interaction.fields.getTextInputValue('koniec'));
    const winners = parseInt(interaction.fields.getTextInputValue('ilosc'), 10);
    if (!endsAt || endsAt < Date.now() + 30000) return interaction.reply(notice('Zła data. Wpisz np. `1d 12h`, `30m` albo `30.11.2026 20:00`.'));
    if (!winners || winners < 1 || winners > 50) return interaction.reply(notice('Liczba zwycięzców: od 1 do 50.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = isId(config.channels.konkursy) && (await interaction.guild.channels.fetch(config.channels.konkursy).catch(() => null));
    const ch = target || interaction.channel;
    const g = { id: randomTicketId().slice(0, 6), prize: interaction.fields.getTextInputValue('nagroda'), winners, endsAt, users: [], channelId: ch.id, ended: false };
    const msg = await ch.send(buildGiveaway(g));
    g.messageId = msg.id;
    sys.giveaways[g.id] = g;
    saveSys();
    return interaction.editReply(notice(`Konkurs utworzony: ${msg.url}`, true));
  }
  if (interaction.isButton() && tKey === 'msg_join') {
    const g = sys.giveaways[tArg];
    if (!g || g.ended) return interaction.reply(notice('Ten konkurs już się zakończył.'));
    const i = g.users.indexOf(interaction.user.id);
    if (i === -1) g.users.push(interaction.user.id);
    else g.users.splice(i, 1);
    saveSys();
    await interaction.update({ ...buildGiveaway(g), attachments: [] });
    return interaction.followUp(notice(i === -1 ? 'Bierzesz udział w konkursie – powodzenia! 🍀' : 'Wypisano Cię z konkursu.', i === -1));
  }

  // ── „Powiadom zespół” ──
  if (interaction.isButton() && tKey === 'msn_ping') {
    const t = (tArg === 'rk' ? rkdb.tickets : sys.tickets)[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('To nie jest aktywny ticket.'));
    if (interaction.user.id !== (t.ownerId || t.userId)) return interaction.reply(notice('Ten przycisk jest dla autora ticketa.'));
    if (now() - (t.lastPingAt || 0) < 1800) return interaction.reply(notice(`Zespół został już powiadomiony – kolejne powiadomienie <t:${(t.lastPingAt || 0) + 1800}:R>.`));
    t.lastPingAt = now();
    tArg === 'rk' ? saveRk() : saveSys();
    const roles = tArg === 'rk' ? config.recruit.staffRoleIds.filter(isId) : ticketStaffRoles(t);
    await interaction.reply({
      ...msPanel(`☁️${S}${SHOP} × Powiadomienie`, [`> ${OE.dzwonek}${S}${roles.length ? roles.map((r) => `<@&${r}>`).join(' ') : '**Zespół**'} – <@${interaction.user.id}> czeka na odpowiedź w tym tickecie!`], 'Zespół nie odpisuje?'),
      allowedMentions: { roles },
    });
    return;
  }

  // ── akcje w tickecie ──
  const tIds = ['mst_close', 'mst_closem', 'mst_set', 'mst_setsel', 'mst_add', 'mst_remove', 'mst_claim', 'mst_unclaim', 'mst_pricem', 'mst_donem'];
  if (tIds.includes(interaction.customId)) {
    const t = sys.tickets[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('To nie jest aktywny ticket.'));
    if (!canHandleTicket(interaction.member, t)) return interaction.reply(notice('Tę akcję może wykonać tylko zespół.'));
    const cat = TK().categories[t.cat];

    if (interaction.customId === 'mst_close') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('mst_closem')
          .setTitle('Zamknij ticket')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Powód zamknięcia')
              .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200).setPlaceholder('np. Zlecenie zrealizowane')),
          ),
      );
    }
    if (interaction.customId === 'mst_closem') return closeTicket(interaction, t, interaction.fields.getTextInputValue('powod'));
    if (interaction.customId === 'mst_claim' || interaction.customId === 'mst_unclaim') {
      const claiming = interaction.customId === 'mst_claim';
      if (claiming && t.claimedBy) return interaction.reply(notice(`Ten ticket już przejął <@${t.claimedBy}>.`));
      if (!claiming && t.claimedBy !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply(notice('Odprzejąć ticket może tylko osoba, która go przejęła.'));
      }
      t.claimedBy = claiming ? interaction.user.id : null;
      if (claiming) t.lastStaffReplyAt = now();
      saveSys();
      await interaction.update({ ...buildTicketSummary(t), attachments: [] });
      return interaction.channel.send(
        msPanel(
          `☁️${S}${SHOP} × Powiadomienie`,
          [claiming ? `> ${OE.klodka}${S}**Ticketa przejął:** <@${interaction.user.id}> – od teraz ta osoba zajmie się Twoim zleceniem.` : `> ${OE.klodka_otwarta}${S}<@${interaction.user.id}> **odprzejął** ticket – zaraz zajmie się nim ktoś inny.`],
          claiming ? 'Przejęto Ticketa' : 'Odprzejęto Ticketa',
        ),
      );
    }
    if (interaction.customId === 'mst_set') return interaction.reply(buildTicketSettings(t));
    if (interaction.customId === 'mst_setsel') {
      const action = interaction.values[0];
      if (action === 'add' || action === 'remove') {
        const c = newContainer();
        c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Wybierz osoby, które chcesz **${action === 'add' ? 'dodać do' : 'usunąć z'}** ticketa`));
        c.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(`mst_${action}`).setMinValues(1).setMaxValues(5)));
        return interaction.update({ components: [c], flags: V2 });
      }
      if (action === 'summon') {
        const owner = await client.users.fetch(t.ownerId).catch(() => null);
        const ok = owner ? await owner.send(buildSummonDm(t, interaction.user.id)).then(() => true).catch(() => false) : false;
        await interaction.channel.send({ ...msPanel(`☁️${S}${SHOP} × Wezwanie`, [`> ${OE.dzwonek}${S}<@${t.ownerId}>, zostałeś wezwany do ticketa przez <@${interaction.user.id}>!`], 'Wezwanie'), allowedMentions: { users: [t.ownerId] } });
        return interaction.update({ components: [newContainer().addTextDisplayComponents(text(ok ? `${OE.check}${S}Wezwano klienta – dostał wiadomość na PV.` : `${OE.x}${S}Klient ma zablokowane PV – oznaczyłem go na kanale.`))], flags: V2 });
      }
      if (action === 'price' || action === 'done') {
        const priceInput = new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setPlaceholder('np. 49.99').setMaxLength(12);
        if (t.price) priceInput.setValue(String(t.price));
        const modal = new ModalBuilder()
          .setCustomId(action === 'price' ? 'mst_pricem' : 'mst_donem')
          .setTitle(action === 'price' ? 'Ustaw cenę' : 'Oznacz jako zrealizowane')
          .addLabelComponents(new LabelBuilder().setLabel(action === 'price' ? 'Do zapłaty (PLN)' : 'Kwota zlecenia (PLN)').setTextInputComponent(priceInput));
        if (action === 'done') {
          modal.addLabelComponents(
            new LabelBuilder()
              .setLabel('Opis usługi')
              .setTextInputComponent(new TextInputBuilder().setCustomId('opis').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(100).setValue(ticketLabel(t))),
          );
        }
        return interaction.showModal(modal);
      }
      return;
    }
    if (interaction.customId === 'mst_add' || interaction.customId === 'mst_remove') {
      const adding = interaction.customId === 'mst_add';
      const done = [];
      for (const u of interaction.users.values()) {
        if (u.bot || (!adding && u.id === t.ownerId)) continue;
        if (adding) await interaction.channel.permissionOverwrites.edit(u.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }, { type: OverwriteType.Member });
        else await interaction.channel.permissionOverwrites.delete(u.id).catch(() => {});
        done.push(u.id);
      }
      const list = done.map((id) => `<@${id}>`).join(', ');
      if (done.length) {
        await interaction.channel.send({
          ...msPanel(`☁️${S}${SHOP} × Ustawienia Ticketa`, [`> ${OE.ustawienia}${S}${list} ${adding ? 'dodany(a) do' : 'usunięty(a) z'} ticketa przez <@${interaction.user.id}>`], 'Ustawienia Ticketa'),
          allowedMentions: { users: adding ? done : [] },
        });
      }
      return interaction.update({ components: [newContainer().addTextDisplayComponents(text(done.length ? `${OE.check}${S}${adding ? 'Dodano' : 'Usunięto'}: ${list}` : `${OE.x}${S}Nie można usunąć autora ticketa.`))], flags: V2, allowedMentions: { parse: [] } });
    }
    if (interaction.customId === 'mst_pricem' || interaction.customId === 'mst_donem') {
      const amount = Math.round(parseFloat(interaction.fields.getTextInputValue('kwota').replace(',', '.').replace(/[^\d.]/g, '')) * 100) / 100;
      if (!amount || amount <= 0) return interaction.reply(notice('Podaj poprawną kwotę, np. `49.99`.'));
      if (interaction.customId === 'mst_pricem') {
        t.price = amount;
        saveSys();
        await refreshSummary(interaction.channel, t);
        await interaction.channel.send({
          ...msPanel(`☁️${S}${SHOP} × Wycena`, [`> ${OE.paczka}${S}<@${t.ownerId}>, wycena Twojego zlecenia: **${zl(amount)}** (${clean(t.answers.platnosc || '')}).`], 'Wycena'),
          allowedMentions: { users: [t.ownerId] },
        });
        return interaction.reply(notice(`Ustawiono cenę: \`${zl(amount)}\``, true));
      }
      if (t.completed) return interaction.reply(notice('To zlecenie jest już oznaczone jako zrealizowane.'));
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const sellerId = t.claimedBy || interaction.user.id;
      const seller = await interaction.guild.members.fetch(sellerId).catch(() => null);
      const sellerName = seller?.user?.username || interaction.user.username;
      t.completed = true;
      t.amount = amount;
      t.price = t.price || amount;
      saveSys();
      addPurchaseMs({ guildId: t.guildId, clientId: t.ownerId, sellerId, amount, note: interaction.fields.getTextInputValue('opis') || ticketLabel(t) });
      if (isId(config.roles.client)) {
        const cm = await interaction.guild.members.fetch(t.ownerId).catch(() => null);
        if (cm) await cm.roles.add(config.roles.client).catch(() => {});
      }
      await refreshSummary(interaction.channel, t);
      await interaction.channel.send({ ...buildDoneInTicket(t, sellerName, amount), allowedMentions: { users: [t.ownerId] } });
      await interaction.channel.send({ content: repTemplate(t, sellerName, amount), allowedMentions: { parse: [] } });
      const owner = await client.users.fetch(t.ownerId).catch(() => null);
      if (owner) {
        await owner.send(buildDoneDm(t, sellerName, amount)).catch(() => {});
        await owner.send({ content: repTemplate(t, sellerName, amount), allowedMentions: { parse: [] } }).catch(() => {});
      }
      return interaction.editReply(notice(`Zrealizowano! Zakup \`${zl(amount)}\` trafił do historii klienta i realizacji <@${sellerId}>.`, true));
    }
  }

  // ── rekrutacja ──
  if (interaction.isButton() && interaction.customId === 'msrk_open') {
    if (blOf(interaction.guildId, interaction.user.id)) return interaction.reply(notice('Jesteś na blackliście – nie możesz złożyć podania.'));
    return interaction.showModal(buildRecruitModal());
  }
  if (interaction.isModalSubmit() && interaction.customId === 'msrk_m') return createRecruitTicket(interaction);

  const rkIds = ['msrk_close', 'msrk_closem', 'msrk_set', 'msrk_setsel', 'msrk_add', 'msrk_remove', 'msrk_claim', 'msrk_acc', 'msrk_accsel'];
  if (rkIds.includes(interaction.customId)) {
    const t = rkdb.tickets[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('To nie jest aktywny ticket rekrutacji.'));
    if (!isRecruiter(interaction.member)) return interaction.reply(notice('Tę akcję może wykonać tylko zarząd.'));

    if (interaction.customId === 'msrk_close') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('msrk_closem')
          .setTitle('Zamknij ticket')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Powód / decyzja (dostanie ją kandydat)')
              .setTextInputComponent(
                new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(500).setPlaceholder('np. Dziękujemy, ale szukamy kogoś z większym doświadczeniem'),
              ),
          ),
      );
    }
    if (interaction.customId === 'msrk_closem') {
      const reason = interaction.fields.getTextInputValue('powod') || '';
      t.closed = true;
      t.closedBy = interaction.user.id;
      t.closedAt = now();
      saveRk();
      await interaction.reply(rkPanel(`☁️${S}${SHOP} × Zamykanie`, [`${OE.klodka}${S}Ticket zostanie zamknięty za **5 sekund**...`]));
      const user = await client.users.fetch(t.userId).catch(() => null);
      if (user) {
        await user
          .send(
            rkPanel(`☁️${S}${SHOP} × Rekrutacja`, [
              `${OE.ticket}${S}Twoje podanie do **${SHOP}** zostało zamknięte${t.accepted?.length ? ` – przyjęto Cię na: **${t.accepted.join(', ')}**` : ''}.`,
              ...(reason ? [`> ${OE.arrow}${S}**Powód:** \`${clean(reason).replace(/\n+/g, ' ')}\``] : []),
            ]),
          )
          .catch(() => {});
      }
      setTimeout(() => interaction.channel.delete(`Rekrutacja ${t.id} zamknięta`).catch(() => {}), 5000);
      return;
    }
    if (interaction.customId === 'msrk_claim') {
      if (t.claimedBy) return interaction.reply(notice(`Ten ticket już przejął <@${t.claimedBy}>.`));
      t.claimedBy = interaction.user.id;
      saveRk();
      return interaction.reply({
        ...rkPanel(`☁️${S}${SHOP} × Powiadomienie`, [
          `> ${OE.arrow}${S}**Ticketa przejął:** <@${interaction.user.id}>`,
          `${OE.klodka}${S}Od teraz ta osoba zajmie się Twoim podaniem.`,
        ]),
        allowedMentions: { parse: [] },
      });
    }
    if (interaction.customId === 'msrk_acc') {
      const left = t.answers.positions.filter((p) => !(t.accepted || []).includes(p));
      if (!left.length) return interaction.reply(notice('Ta osoba została już przyjęta na wszystkie wybrane stanowiska.'));
      const c = newContainer();
      c.addTextDisplayComponents(text(`${OE.serce}${S}Na jakie stanowisko przyjmujesz <@${t.userId}>?`));
      c.addActionRowComponents(
        new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('msrk_accsel')
            .setPlaceholder('Wybierz stanowisko')
            .addOptions(left.map((p) => ({ label: p, value: p, emoji: ce(posEmoji(p)) }))),
        ),
      );
      return interaction.reply({ components: [c], flags: EPH, allowedMentions: { parse: [] } });
    }
    if (interaction.customId === 'msrk_accsel') {
      const position = interaction.values[0];
      await interaction.update({ components: [newContainer().addTextDisplayComponents(text(`${OE.check}${S}Przyjęto <@${t.userId}> na **${position}**.`))], flags: V2, allowedMentions: { parse: [] } });
      return acceptRecruit(interaction, t, position);
    }
    if (interaction.customId === 'msrk_set') {
      const c = newContainer();
      c.addTextDisplayComponents(head(`☁️${S}${SHOP} × Ustawienia Ticketa`));
      c.addSeparatorComponents(sep());
      c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Chcesz kogoś dodać lub usunąć z ticketa? Wybierz poniżej.`));
      c.addActionRowComponents(
        new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('msrk_setsel')
            .setPlaceholder(`🔍${S}Wybierz akcję`)
            .addOptions({ label: `${S}Dodaj do ticketa`, value: 'add', emoji: ce(OE.osoba) }, { label: `${S}Usuń z ticketa`, value: 'remove', emoji: ce(OE.x) }),
        ),
      );
      return interaction.reply({ components: [c], flags: EPH });
    }
    if (interaction.customId === 'msrk_setsel') {
      const action = interaction.values[0];
      const c = newContainer();
      c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Wybierz osoby, które chcesz **${action === 'add' ? 'dodać do' : 'usunąć z'}** ticketa`));
      c.addActionRowComponents(
        new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(`msrk_${action}`).setMinValues(1).setMaxValues(5)),
      );
      return interaction.update({ components: [c], flags: V2 });
    }
    if (interaction.customId === 'msrk_add' || interaction.customId === 'msrk_remove') {
      const adding = interaction.customId === 'msrk_add';
      const done = [];
      for (const u of interaction.users.values()) {
        if (u.bot || (!adding && u.id === t.userId)) continue;
        if (adding) await interaction.channel.permissionOverwrites.edit(u.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }, { type: OverwriteType.Member });
        else await interaction.channel.permissionOverwrites.delete(u.id).catch(() => {});
        done.push(u.id);
      }
      const list = done.map((id) => `<@${id}>`).join(', ');
      if (done.length) {
        await interaction.channel.send({
          ...rkPanel(`☁️${S}${SHOP} × Ustawienia Ticketa`, [`${OE.ustawienia}${S}${list} ${adding ? 'dodany(a) do' : 'usunięty(a) z'} ticketa przez <@${interaction.user.id}>`]),
          allowedMentions: { users: adding ? done : [] },
        });
      }
      return interaction.update({
        components: [newContainer().addTextDisplayComponents(text(done.length ? `${OE.check}${S}${adding ? 'Dodano' : 'Usunięto'}: ${list}` : `${OE.x}${S}Nie można usunąć autora podania.`))],
        flags: V2,
        allowedMentions: { parse: [] },
      });
    }
  }

  // ── blacklista ──
  const admin = interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);
  const [blKey, blArg] = (interaction.customId || '').split(':');

  if (interaction.isChatInputCommand() && interaction.commandName === 'wystaw_bl') {
    if (!admin) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    return interaction.showModal(buildBlModal());
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'sprawdz_bl') {
    const u = interaction.options.getUser('osoba');
    const b = blOf(interaction.guildId, u.id);
    return interaction.reply({
      ...simpleBl(
        `🔎${S}${SHOP} × Sprawdzenie`,
        b
          ? [
              `${OE.x}${S}<@${u.id}> **jest na blackliście** (\`#${pad(b.number)}\`).`,
              `> ${OE.arrow}${S}**Powód:** \`${clean(b.reason).replace(/\n+/g, ' ')}\``,
              `> ${OE.arrow}${S}**Od:** <t:${b.createdAt}:D>`,
            ]
          : [`${OE.check}${S}<@${u.id}> **nie jest** na blackliście.`],
      ),
      flags: EPH,
    });
  }

  if (interaction.isModalSubmit() && interaction.customId === 'msbl_m') {
    if (!admin) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let userId = '';
    try {
      userId = interaction.fields.getSelectedUsers('user')?.first()?.id || '';
    } catch {
      /* brak wyboru */
    }
    if (!userId) userId = (interaction.fields.getTextInputValue('userid') || '').replace(/\D/g, '');
    if (!isId(userId)) return interaction.editReply(notice('Wybierz użytkownika albo wpisz poprawne ID.'));
    if (userId === interaction.user.id) return interaction.editReply(notice('Nie możesz wystawić blacklisty samemu sobie.'));
    if (blOf(interaction.guildId, userId)) return interaction.editReply(notice(`<@${userId}> jest już na blackliście.`));
    const user = await client.users.fetch(userId).catch(() => null);
    bldb.counter += 1;
    const b = {
      number: bldb.counter,
      guildId: interaction.guildId,
      userId,
      tag: user?.username || 'nieznany',
      avatar: user?.displayAvatarURL({ size: 256, extension: 'png' }) || '',
      reason: interaction.fields.getTextInputValue('powod'),
      proof: interaction.fields.getTextInputValue('dowody') || '',
      by: interaction.user.id,
      byName: interaction.member?.displayName || interaction.user.globalName || interaction.user.username,
      createdAt: now(),
    };
    // screeny: kopiujemy na prywatny kanał dowodów (linki z formularza po czasie wygasają)
    let uploads = null;
    try {
      uploads = interaction.fields.getUploadedFiles('screeny');
    } catch {
      /* brak plików */
    }
    if (uploads?.size) {
      const files = [];
      for (const att of uploads.values()) {
        const res = await fetch(att.url).catch(() => null);
        if (res?.ok) files.push(new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: att.name || 'dowod.png' }));
      }
      const store = files.length && (await getProofChannel(interaction.guild).catch((e) => console.error('Kanał dowodów:', e.message)));
      if (store) {
        const m2 = await store.send({ content: `Dowody do blacklisty #${pad(b.number)} – <@${userId}>`, files, allowedMentions: { parse: [] } });
        b.proofMsg = { channelId: store.id, messageId: m2.id };
      }
    }
    const target = isId(config.channels.blacklista) && (await interaction.guild.channels.fetch(config.channels.blacklista).catch(() => null));
    const ch = target || interaction.channel;
    const msg = await ch.send(buildBlEntry(b));
    b.channelId = ch.id;
    b.messageId = msg.id;
    bldb.entries[`${interaction.guildId}:${userId}`] = b;
    saveBl();
    if (isId(config.blacklist.roleId)) {
      const m = await interaction.guild.members.fetch(userId).catch(() => null);
      if (m) await m.roles.add(config.blacklist.roleId).catch((e) => console.error('Rola blacklisty:', e.message));
    }
    const dmOk = user ? await user.send(buildBlDm(b, interaction.guildId)).then(() => true).catch(() => false) : false;
    console.log(`⛔ Blacklista #${pad(b.number)}: ${b.tag} (${userId})`);
    return interaction.editReply(notice(`Wpisano <@${userId}> na blacklistę (\`#${pad(b.number)}\`): ${msg.url}${dmOk ? '' : '\n-# Nie udało się wysłać PV (zablokowane wiadomości).'}`, true));
  }

  if (interaction.isButton() && blKey === 'msbl_rm') {
    if (!admin) return interaction.reply(notice('Blacklistę może usunąć tylko administracja.'));
    const b = blOf(interaction.guildId, blArg);
    if (!b) return interaction.reply(notice('Ta blacklista została już usunięta.'));
    b.removed = { by: interaction.user.id, at: now(), note: '' };
    await interaction.update({ ...buildBlEntry(b), attachments: [] });
    return removeBlacklist(interaction.guild, b, interaction.user.id, '', true);
  }

  if (interaction.isButton() && blKey === 'msbl_pr') {
    if (!admin) return interaction.reply(notice('Dowody może przeglądać tylko administracja.'));
    const b = bldb.entries[`${interaction.guildId}:${blArg}`];
    if (!b) return interaction.reply(notice('Nie znaleziono tego wpisu.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let urls = [];
    if (b.proofMsg) {
      const ch = await interaction.guild.channels.fetch(b.proofMsg.channelId).catch(() => null);
      const msg = ch && (await ch.messages.fetch(b.proofMsg.messageId).catch(() => null));
      if (msg) urls = [...msg.attachments.values()].filter((a) => /^(image|video)\//.test(a.contentType || '') || /\.(png|jpe?g|gif|webp|mp4|mov)$/i.test(a.name || '')).map((a) => a.url);
    }
    return interaction.editReply(buildProofs(b, urls));
  }

  if (interaction.isButton() && blKey === 'msbl_ap') {
    if (interaction.user.id !== blArg) return interaction.reply(notice('Odwołanie może złożyć tylko osoba z tego wpisu.'));
    const b = blOf(interaction.guildId, blArg);
    if (!b) return interaction.reply(notice('Ta blacklista została już usunięta.'));
    if (b.appealPending) return interaction.reply(notice('Twoje odwołanie czeka już na rozpatrzenie.'));
    const next = (b.lastRejectedAt || 0) + config.blacklist.appealCooldownHours * 3600;
    if (now() < next) return interaction.reply(notice(`Kolejne odwołanie możesz złożyć <t:${next}:R>.`));
    return interaction.showModal(buildAppealModal(blArg));
  }

  if (interaction.isModalSubmit() && blKey === 'msbl_apm') {
    const b = blOf(interaction.guildId, interaction.user.id);
    if (!b || interaction.user.id !== blArg) return interaction.reply(notice('Ta blacklista została już usunięta.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const a = {
      id: shortId(),
      guildId: interaction.guildId,
      userId: interaction.user.id,
      text: interaction.fields.getTextInputValue('tresc'),
      proof: interaction.fields.getTextInputValue('dowody') || '',
      createdAt: now(),
      status: 'pending',
    };
    const ch = await getAppealChannel(interaction.guild).catch((e) => console.error('Kanał odwołań:', e.message));
    if (!ch) return interaction.editReply(notice('Nie udało się wysłać odwołania – skontaktuj się z administracją.'));
    const msg = await ch.send(buildAppeal(a, b));
    a.channelId = ch.id;
    a.messageId = msg.id;
    bldb.appeals[a.id] = a;
    b.appealPending = a.id;
    saveBl();
    return interaction.editReply(notice('Odwołanie zostało wysłane. Decyzję administracji otrzymasz w wiadomości prywatnej.', true));
  }

  if (blKey === 'msbl_acc' || blKey === 'msbl_rej' || blKey === 'msbl_rejm') {
    if (!admin) return interaction.reply(notice('Odwołania rozpatruje tylko administracja.'));
    const a = bldb.appeals[blArg];
    if (!a || a.status !== 'pending') return interaction.reply(notice('To odwołanie zostało już rozpatrzone.'));
    const b = bldb.entries[`${a.guildId}:${a.userId}`];
    if (blKey === 'msbl_rej') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId(`msbl_rejm:${a.id}`)
          .setTitle('Odrzuć odwołanie')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Uzasadnienie decyzji')
              .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setMaxLength(500)),
          ),
      );
    }
    const accepted = blKey === 'msbl_acc';
    const reason = accepted ? '' : interaction.fields.getTextInputValue('powod');
    a.status = accepted ? 'accepted' : 'rejected';
    a.decidedBy = interaction.user.id;
    a.reason = reason;
    if (b) {
      b.appealPending = null;
      if (!accepted) b.lastRejectedAt = now();
    }
    saveBl();
    const status = accepted
      ? `${OE.check}${S}**Uwzględnione** przez <@${interaction.user.id}> • <t:${now()}:f> – blacklista usunięta.`
      : `${OE.x}${S}**Odrzucone** przez <@${interaction.user.id}> • <t:${now()}:f>\n-# Uzasadnienie: ${clean(reason)}`;
    if (interaction.isButton()) await interaction.update(buildAppeal(a, b, status));
    else {
      const msg = interaction.message || (await interaction.channel.messages.fetch(a.messageId).catch(() => null));
      if (msg) await msg.edit(buildAppeal(a, b, status)).catch(() => {});
      await interaction.reply(notice('Odwołanie odrzucone – użytkownik dostał informację na PV.', true));
    }
    if (accepted && b && !b.removed) await removeBlacklist(interaction.guild, b, interaction.user.id, 'Odwołanie uwzględnione');
    if (!accepted) {
      const user = await client.users.fetch(a.userId).catch(() => null);
      if (user) {
        await user
          .send(
            simpleBl(`⚖️${S}${SHOP} × Odwołanie`, [
              `${OE.x}${S}Twoje odwołanie od blacklisty zostało **rozpatrzone negatywnie**.`,
              `> ${OE.arrow}${S}**Uzasadnienie:** \`${clean(reason).replace(/\n+/g, ' ')}\``,
              `-# ${OE.ostrzezenie}${S}Kolejne odwołanie możesz złożyć za ${config.blacklist.appealCooldownHours} h.`,
            ]),
          )
          .catch(() => {});
      }
    }
    return;
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'opinia') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    const numer = interaction.options.getInteger('numer');
    const i = opdb.opinions.findIndex((o) => o.number === numer && o.guildId === interaction.guildId);
    if (i === -1) return interaction.reply(notice(`Nie ma opinii #${pad(numer)}.`));
    const [o] = opdb.opinions.splice(i, 1);
    saveOpinie();
    const ch = await interaction.guild.channels.fetch(o.channelId).catch(() => null);
    if (ch && o.messageId) await ch.messages.delete(o.messageId).catch(() => {});
    return interaction.reply(notice(`Usunięto opinię **#${pad(o.number)}** od <@${o.authorId}>.`, true));
  }

  if (interaction.isButton() && interaction.customId === 'ms_op') {
    if (blOf(interaction.guildId, interaction.user.id)) return interaction.reply(notice('Jesteś na blackliście – nie możesz wystawiać opinii.'));
    const last = opdb.cooldowns[interaction.user.id] || 0;
    const next = last + config.opinions.cooldownMinutes * 60000;
    if (Date.now() < next) return interaction.reply(notice(`Hola, hola! Kolejną opinię wystawisz <t:${Math.floor(next / 1000)}:R> 😉`));
    return interaction.showModal(buildOpinionModal(interaction.guildId));
  }

  if (interaction.isModalSubmit() && interaction.customId === 'ms_opm') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const creatorId = interaction.fields.getStringSelectValues('tworca')[0];
    if (creatorId === interaction.user.id) return interaction.editReply(notice('Ej, samego siebie nie ocenisz 😉'));
    opdb.counter += 1;
    const o = {
      number: opdb.counter,
      guildId: interaction.guildId,
      authorId: interaction.user.id,
      creatorId,
      rating: Number(interaction.fields.getStringSelectValues('ocena')[0]),
      service: interaction.fields.getTextInputValue('usluga'),
      text: interaction.fields.getTextInputValue('tresc'),
      improve: interaction.fields.getTextInputValue('poprawic') || '',
      createdAt: now(),
    };
    const target = isId(config.channels.opinie) && (await interaction.guild.channels.fetch(config.channels.opinie).catch(() => null));
    const ch = target || interaction.channel;
    const avatar = interaction.member?.displayAvatarURL?.({ size: 256, extension: 'png' }) || interaction.user.displayAvatarURL({ size: 256, extension: 'png' });
    const msg = await ch.send(buildOpinion(o, avatar));
    o.channelId = ch.id;
    o.messageId = msg.id;
    opdb.opinions.push(o);
    opdb.cooldowns[interaction.user.id] = Date.now();
    saveOpinie();
    repostSticky(ch, 500);
    bumpCounter(ch, `opinie:${ch.id}`);
    if (config.opinions.notifyCreator && creatorId !== 'zespol') {
      const creator = await client.users.fetch(creatorId).catch(() => null);
      if (creator) await creator.send(buildCreatorNotice(o)).catch(() => {});
    }
    return interaction.editReply(notice(`Dzięki wielkie za opinię! ${OE.dziekujemy}`, true));
  }

  if (interaction.isStringSelectMenu() && interaction.customId === 'ms_kadra') {
    const m = kadra.members[`${interaction.guildId}:${interaction.values[0]}`];
    if (!m) {
      await interaction.reply(notice('Ups, tej osoby nie ma już w ekipie.'));
    } else {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const member = await interaction.guild.members.fetch(m.userId).catch(() => null);
      const user = member?.user || (await client.users.fetch(m.userId).catch(() => null));
      const avatar = (member || user)?.displayAvatarURL({ size: 256, extension: 'png' });
      await interaction.editReply(buildCreator(m, avatar));
    }
    return interaction.message.edit({ ...buildKadra(interaction.guildId), attachments: [] }).catch(() => {});
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'zakup') {
    if (!isSeller(interaction.member)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    const sub = interaction.options.getSubcommand();
    if (sub === 'dodaj') {
      const klient = interaction.options.getUser('klient');
      const kwota = Math.round(interaction.options.getNumber('kwota') * 100) / 100;
      const opis = interaction.options.getString('opis') || '';
      db.counter += 1;
      const p = { number: db.counter, guildId: interaction.guildId, clientId: klient.id, sellerId: interaction.user.id, amount: kwota, note: opis, createdAt: now() };
      db.purchases.push(p);
      saveDb();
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
      saveDb();
      return interaction.reply(notice(`Usunięto zakup **#${pad(p.number)}** (<@${p.clientId}>, \`${zl(p.amount)}\`).`, true));
    }
  }

  if (interaction.isStringSelectMenu() && interaction.customId === 'ms_panel') {
    const payload =
      interaction.values[0] === 'wydane' ? buildSpent(interaction.user.id, interaction.guildId) : buildHistory(interaction.user.id, interaction.guildId);
    await interaction.reply(payload);
    // reset wyboru w menu, żeby dało się wybrać tę samą opcję jeszcze raz
    return interaction.message.edit({ ...buildPanel(), attachments: [] }).catch(() => {});
  }
}

client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  await syncAppEmojis();
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go.');
  for (const guild of client.guilds.cache.values()) await registerCommands(guild);
  // konkursy + przypomnienia w ticketach
  setInterval(() => {
    for (const g of Object.values(sys.giveaways)) if (!g.ended && Date.now() >= g.endsAt) endGiveaway(g).catch((e) => console.error('Konkurs:', e.message));
    checkReminders().catch((e) => console.error('Przypomnienia:', e.message));
  }, 30000);
});
client.on('guildCreate', registerCommands);

client.on('guildMemberAdd', async (member) => {
  if (isId(config.roles.unverified)) await member.roles.add(config.roles.unverified).catch(() => {});
  const ch = isId(config.channels.powitania) && (await member.guild.channels.fetch(config.channels.powitania).catch(() => null));
  if (ch) await ch.send(buildWelcome(member)).catch((e) => console.error('Powitanie:', e.message));
});

client.on('channelDelete', (ch) => {
  const t = rkdb.tickets[ch.id];
  if (t && !t.closed) {
    t.closed = true;
    t.closedAt = now();
    saveRk();
  }
  const st = sys.tickets[ch.id];
  if (st && !st.closed) {
    st.closed = true;
    st.closedAt = now();
    saveSys();
  }
});

client.on('messageCreate', (msg) => {
  if (msg.author.bot) return;
  // kanał legit checków: tylko „+rep …” (inne wiadomości znikają), ✅ + licznik + auto-zamknięcie ticketu
  if (isId(config.channels.legit) && msg.channelId === config.channels.legit) {
    const staff = msg.member?.permissions?.has(PermissionFlagsBits.ManageMessages);
    if (msg.content && !/^\s*\+\s*rep\b/i.test(msg.content) && !staff) {
      msg.delete().catch(() => {});
      msg.channel
        .send({ content: `<@${msg.author.id}> na tym kanale wystawiasz tylko **legit checki** – wzór: \`+rep @realizator Usługa [Kwota PLN] [Metoda]\``, allowedMentions: { users: [msg.author.id] } })
        .then((m) => setTimeout(() => m.delete().catch(() => {}), 8000))
        .catch(() => {});
      return;
    }
    if (!staff || /^\s*\+\s*rep\b/i.test(msg.content || '')) {
      msg.react('✅').catch(() => {});
      bumpCounter(msg.channel, 'legit');
      repostLegit(msg.channel); // panel ze wzorem pod nowym legit checkiem (jak przy opiniach)
      autoCloseAfterLegit(msg).catch((e) => console.error('Auto-zamknięcie:', e.message));
    }
  }
  // odpowiedź zespołu w tickecie (wyłącza „Zespół nie odpisuje?”)
  const t = sys.tickets[msg.channelId];
  if (t && !t.closed && msg.author.id !== t.ownerId && canHandleTicket(msg.member, t)) {
    t.lastStaffReplyAt = now();
    saveSys();
  }
  const r = rkdb.tickets[msg.channelId];
  if (r && !r.closed && msg.author.id !== r.userId && isRecruiter(msg.member)) {
    r.lastStaffReplyAt = now();
    saveRk();
  }
});

client.on('interactionCreate', async (interaction) => {
  try {
    await handle(interaction);
  } catch (e) {
    console.error(e);
    if (!interaction.isRepliable()) return;
    const msg = notice('Ups, coś poszło nie tak – spróbuj jeszcze raz!');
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
  try {
    const r = await fetch('https://discord.com/api/v10/applications/@me', { headers: { Authorization: `Bot ${token}` } });
    if (r.ok) {
      const flags = (await r.json()).flags || 0;
      if (flags & ((1 << 14) | (1 << 15))) client.options.intents = client.options.intents.add(GatewayIntentBits.GuildMembers);
      else console.log('⚠️ Server Members Intent wyłączony – powitania i rola „Niezweryfikowany” nie zadziałają.');
      if (!(flags & ((1 << 18) | (1 << 19)))) console.log('⚠️ Message Content Intent wyłączony – transkrypty będą bez treści, a legit check zamknie ticket po każdej wiadomości.');
    }
  } catch {
    /* brak połączenia z API – logujemy się bez dodatkowych intentów */
  }
  return client.login(token).catch((e) => {
    console.error('❌ Nie udało się zalogować:', e.message);
    if (/token/i.test(e.message)) console.error('   → Token jest zły. Zresetuj go na discord.com/developers → Bot → Reset Token.');
    process.exit(1);
  });
}

module.exports = {
  buildPanel,
  buildPayments,
  buildKadra,
  buildCreator,
  buildSpent,
  buildHistory,
  buildOpinionPanel,
  buildOpinionModal,
  buildOpinion,
  buildCreatorNotice,
  buildBlModal,
  buildBlEntry,
  buildBlDm,
  buildAppeal,
  buildProofs,
  buildRecruitPanel,
  buildRecruitModal,
  buildRecruitSummary,
  buildNewPosition,
  buildTicketPanel,
  buildTicketModal,
  buildTicketSummary,
  buildTicketSettings,
  buildDoneDm,
  buildDoneInTicket,
  buildSummonDm,
  buildReminder,
  buildClosedDm,
  buildGiveaway,
  buildRulesPanel,
  buildRulesText,
  buildLegitPanel,
  buildVerifyPanel,
  buildWelcome,
  renderTranscript,
  parseEnd,
  OE,
  _cfgChannel: (k) => config.channels[k],
  _sys: { client, readZip, emojiName, autoCloseAfterLegit, checkReminders, endGiveaway, bumpCounter, repostLegit, get data() { return sys; } },
  _handle: handle,
  start,
};
if (require.main === module) start();
