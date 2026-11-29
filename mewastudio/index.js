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
  },

  // Kanały paneli – puste '' = panel wyśle się na kanale, na którym wpiszesz /panel
  channels: {
    klient: '',
    platnosci: '',
    kadra: '',
    opinie: '', // kanał opinii – tu trafiają opinie, a panel z przyciskiem zawsze wraca na dół
    blacklista: '', // kanał blacklisty – puste = wpis trafi na kanał, na którym wpiszesz /wystaw_bl
    odwolania: '', // kanał dla administracji z odwołaniami – puste = bot sam utworzy prywatny „⚖️︲odwołania-bl”
    rekrutacja: '', // kanał z panelem „Dołącz do zespołu”
    dowody: '', // prywatny kanał, gdzie bot przechowuje screeny z dowodami – puste = bot sam utworzy „📁︲dowody-bl”
  },

  // Rekrutacja
  recruit: {
    categoryId: '', // kategoria na tickety rekrutacji – puste = bot sam utworzy „💼︲Rekrutacja”
    staffRoleIds: [], // role zarządu, które widzą tickety rekrutacji (administratorzy zawsze)
    // stanowiska: emotka z OE (klucz), opcjonalnie rola nadawana po przyjęciu
    positions: [
      { name: 'Montażysta', emoji: 'pos_capcut', roleId: '' },
      { name: 'Grafik', emoji: 'pos_adobe', roleId: '' },
      { name: 'Bot Developer', emoji: 'pos_bot', roleId: '' },
      { name: 'Web Developer', emoji: 'pos_komputer', roleId: '' },
      { name: 'Server Design', emoji: 'pos_discord', roleId: '' },
      { name: 'Profil Design', emoji: 'osoba', roleId: '' },
      { name: 'Support', emoji: 'pos_support', roleId: '' },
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
  sellerRoleIds: [],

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
  mlotek: '🔨',
  lupa: '🔎',
  tarcza: '🛡️',
  ostrzezenie: '⚠️',
};
async function syncAppEmojis() {
  const dir = path.join(__dirname, 'emotki');
  if (!fs.existsSync(dir)) return;
  try {
    const existing = await client.application.emojis.fetch();
    let added = 0;
    for (const key of Object.keys(OE)) {
      const file = [`${key}.gif`, `${key}.png`].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
      if (!file) continue;
      const name = `ms_${key}`;
      let emoji = existing.find((e) => e.name === name);
      if (!emoji) {
        emoji = await client.application.emojis.create({ attachment: file, name });
        added += 1;
      }
      OE[key] = `<${emoji.animated ? 'a' : ''}:${emoji.name}:${emoji.id}>`;
    }
    console.log(`✅ Emotki opinii gotowe${added ? ` (wgrano ${added} nowych)` : ''}`);
  } catch (e) {
    console.error('⚠️ Nie udało się wgrać emotek – używam zwykłych emoji:', e.message);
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
      `> ${OE.opinie}${S}Hejka! Robiłeś coś u nas? Daj znać, jak było i **oceń twórcę**!\n` +
        `> ${OE.serce}${S}Każda opinia baaardzo nam pomaga – dzięki! 🤍` +
        (all.length ? `\n> ${OE.statystyki}${S}Średnia ocena studia: ${'⭐'.repeat(Math.round(avg))} \`${avg.toFixed(1)}/5\` • opinii: \`${all.length}\`` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('ms_op').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.olowek)).setLabel(`${S}Wystaw opinię`),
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

const PANELS = {
  klient: { name: 'Panel Klienta', build: () => buildPanel() },
  platnosci: { name: 'Metody Płatności', build: () => buildPayments() },
  kadra: { name: 'Nasza Kadra', build: (guildId) => buildKadra(guildId) },
  opinie: { name: 'Opinie', build: (guildId) => buildOpinionPanel(guildId) },
  rekrutacja: { name: 'Dołącz do zespołu', build: () => buildRecruitPanel() },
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
});
client.on('guildCreate', registerCommands);

client.on('channelDelete', (ch) => {
  const t = rkdb.tickets[ch.id];
  if (t && !t.closed) {
    t.closed = true;
    t.closedAt = now();
    saveRk();
  }
});

client.on('messageCreate', (msg) => {
  // panel opinii zawsze na dole kanału opinii
  if (!msg.author.bot && opdb.sticky[msg.channelId]) repostSticky(msg.channel);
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

function start() {
  const token = (process.env.TOKEN || config.token || '').trim();
  if (!token) {
    console.error("❌ Brak tokena! Wpisz TOKEN=... w pliku .env albo token: '...' na górze index.js");
    process.exit(1);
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
  OE,
  _handle: handle,
  start,
};
if (require.main === module) start();
