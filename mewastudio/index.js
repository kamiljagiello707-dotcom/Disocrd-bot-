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
  StringSelectMenuBuilder,
  SlashCommandBuilder,
  PermissionFlagsBits,
  REST,
  Routes,
  AttachmentBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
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
  // Kolor paska kontenera (null = brak paska)
  color: 0x2b2d31,
  // Ile spacji przed tekstem w dużych nagłówkach
  headerPad: 10,

  // Banery: nazwa pliku obok index.js albo link https://...
  banners: {
    klient: 'banner-klient.jpg',
    platnosci: 'banner-platnosci.jpg',
  },

  // Kanały paneli – puste '' = panel wyśle się na kanale, na którym wpiszesz /panel
  channels: {
    klient: '',
    platnosci: '',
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

const S = config.sep;
const SHOP = config.shopName;
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.Ephemeral | MessageFlags.IsComponentsV2;

const client = new Client({
  intents: [GatewayIntentBits.Guilds],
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

function newContainer() {
  const c = new ContainerBuilder();
  if (config.color != null) c.setAccentColor(config.color);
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
const purchasesOf = (userId, guildId) => db.purchases.filter((p) => p.clientId === userId && p.guildId === guildId);

// ╭──────────────────────────────────────────────╮
// │                PANEL KLIENTA                  │
// ╰──────────────────────────────────────────────╯
function buildPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`🔗${S}${SHOP} × Panel Klienta`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${E.e12}${S}Chciałbyś zobaczyć, ile wydałeś w naszym studio? Zrób to poniżej!`));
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

const PANELS = {
  klient: { name: 'Panel Klienta', build: () => buildPanel() },
  platnosci: { name: 'Metody Płatności', build: () => buildPayments() },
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
    c.addTextDisplayComponents(text(`> ${E.e12}${S}Nie masz jeszcze żadnych zakupów w naszym studio.`));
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
    c.addTextDisplayComponents(text(`> ${E.e22}${S}Brak zakupów.`));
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
].map((c) => c.toJSON());

async function registerCommands(guild) {
  const rest = new REST({ version: '10' }).setToken(client.token);
  await rest
    .put(Routes.applicationGuildCommands(client.user.id, guild.id), { body: commands })
    .then(() => console.log(`✅ Komendy /panel i /zakup dodane na serwerze: ${guild.name}`))
    .catch((e) => console.error(`❌ Komendy (${guild.name}):`, e.message));
}

async function handle(interaction) {
  if (!interaction.inGuild()) return;

  if (interaction.isChatInputCommand() && interaction.commandName === 'panel') {
    const key = interaction.options.getString('typ');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = config.channels[key];
    const ch = (isId(target) && (await interaction.guild.channels.fetch(target).catch(() => null))) || interaction.channel;
    await ch.send(PANELS[key].build());
    return interaction.editReply(notice(`Wysłano **${PANELS[key].name}** na <#${ch.id}>!`, true));
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'zakup') {
    if (!isSeller(interaction.member)) return interaction.reply(notice('Nie masz uprawnień do tej komendy.'));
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
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go.');
  for (const guild of client.guilds.cache.values()) await registerCommands(guild);
});
client.on('guildCreate', registerCommands);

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

module.exports = { buildPanel, buildPayments, buildSpent, buildHistory, _handle: handle, start };
if (require.main === module) start();
