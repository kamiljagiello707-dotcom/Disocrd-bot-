require('dotenv').config();
const fs = require('fs');
const path = require('path');
const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionFlagsBits,
  SlashCommandBuilder,
  REST,
  Routes,
  AttachmentBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  SectionBuilder,
  ThumbnailBuilder,
  MessageFlags,
} = require('discord.js');
const config = require('./config');

const client = new Client({ intents: [GatewayIntentBits.Guilds] });

const E = config.emojis;
const V2 = MessageFlags.IsComponentsV2;
const EPH = MessageFlags.Ephemeral | MessageFlags.IsComponentsV2;
const ID = { verify: 'cs_verify', why: 'cs_why', pick: 'cs_pick_' };
const CHALLENGE_MS = 2 * 60 * 1000;
const MAX_FAILS = 3;
const LOCK_MS = 60 * 1000;

// ───────────── licznik zweryfikowanych ─────────────
const DATA_DIR = path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'verified.json');
let db;
try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch { db = { count: 0 }; }
function saveDb() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// ───────────── pomocnicze ─────────────
const now = () => Math.floor(Date.now() / 1000);
const isId = (id) => /^\d{17,20}$/.test(String(id || ''));
const text = (c) => new TextDisplayBuilder().setContent(c);
const line = (divider = true) => new SeparatorBuilder().setDivider(divider).setSpacing(SeparatorSpacingSize.Small);

// grafika z linku albo z pliku w assets/
function asset(url, file, name) {
  const p = path.join(__dirname, '..', file || '');
  const local = !url && file && fs.existsSync(p);
  return { src: url || (local ? `attachment://${name}` : null), files: local ? [new AttachmentBuilder(p, { name })] : [] };
}
const banner = () => asset(config.bannerUrl, config.bannerFile, 'banner.png');
const logo = () => asset(config.logoUrl, config.logoFile, 'logo.png');

// mała karta z tekstem (i opcjonalnie przyciskami)
function card(color, content, rows = []) {
  const c = new ContainerBuilder().setAccentColor(color).addTextDisplayComponents(text(content));
  if (rows.length) c.addSeparatorComponents(line()).addActionRowComponents(...rows);
  return c;
}
// odpowiedź tylko dla klikającego; update = podmiana wiadomości z zadaniem
function respond(interaction, color, content, { rows = [], update = false } = {}) {
  const components = [card(color, content, rows)];
  return update ? interaction.update({ components, flags: V2 }) : interaction.reply({ components, flags: EPH });
}

async function sendLog(guild, color, content) {
  if (!isId(config.logChannelId)) return;
  const ch = guild.channels.cache.get(config.logChannelId);
  if (ch) await ch.send({ components: [card(color, content)], flags: V2 }).catch((e) => console.error('Log:', e.message));
}

// ───────────── panel ─────────────
function buildPanel() {
  const b = banner();
  const l = logo();
  const c = new ContainerBuilder().setAccentColor(config.color);

  if (b.src) {
    c.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(new MediaGalleryItemBuilder().setURL(b.src).setDescription(`${config.shopName} – weryfikacja`)),
    );
  }

  const intro = [
    text(`## ${E.brand} Witaj w ${config.shopName}!`),
    text(`Zanim wejdziesz do sklepu, pokaż nam, że jesteś **człowiekiem**, a nie botem. Zajmie Ci to dosłownie **5 sekund**.`),
  ];
  if (l.src) {
    c.addSectionComponents(
      new SectionBuilder().addTextDisplayComponents(...intro).setThumbnailAccessory(new ThumbnailBuilder().setURL(l.src).setDescription(config.shopName)),
    );
  } else {
    c.addTextDisplayComponents(...intro);
  }

  const steps = config.captcha
    ? ['Kliknij **Zweryfikuj się** poniżej', 'Znajdź przedmiot, o który poprosi bot', 'Gotowe! Cały serwer stoi otworem']
    : ['Kliknij **Zweryfikuj się** poniżej', 'Gotowe! Cały serwer stoi otworem'];

  c.addSeparatorComponents(line())
    .addTextDisplayComponents(text(`### ${E.steps} Jak to działa?\n` + steps.map((s, i) => `${i + 1}. ${s}`).join('\n')))
    .addSeparatorComponents(line(false))
    .addTextDisplayComponents(text(`### ${E.perks} Co odblokujesz?\n` + config.perks.join('  ·  ')))
    .addSeparatorComponents(line())
    .addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(ID.verify).setLabel('Zweryfikuj się').setEmoji(E.verify).setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(ID.why).setLabel('Po co to?').setEmoji(E.why).setStyle(ButtonStyle.Secondary),
      ),
    )
    .addTextDisplayComponents(text(`-# 🔒 Nie widzimy Twoich danych i nigdzie Cię nie dodajemy  ·  ${config.shopName}™ ${new Date().getFullYear()}`));

  return { components: [c], files: [...b.files, ...l.files], flags: V2 };
}

function whyInfo() {
  return (
    `### 🔒 Po co ta weryfikacja?\n` +
    `- Chroni serwer przed botami, spamem i oszustami\n` +
    `- Nie prosimy o hasło, e-mail ani żadne inne dane\n` +
    `- Nie dodajemy Cię na żadne inne serwery\n` +
    `- Robisz to raz, rola zostaje na stałe\n` +
    `-# Masz pytania? Napisz do administracji ${config.shopName}.`
  );
}

// ───────────── zadanie „znajdź przedmiot” ─────────────
const ITEMS = [
  { e: '🫧', n: 'bańki' },
  { e: '🧼', n: 'mydło' },
  { e: '🧽', n: 'gąbka' },
  { e: '🧹', n: 'miotła' },
  { e: '🪣', n: 'wiadro' },
  { e: '🧴', n: 'butelka' },
  { e: '🧺', n: 'kosz' },
  { e: '🧤', n: 'rękawice' },
];
const challenges = new Map(); // userId → { answer, fails, exp }
const locks = new Map(); // userId → do kiedy zablokowany (ms)

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// nowe zadanie; zwraca treść i przyciski
function newChallenge(userId, note = '') {
  const fails = challenges.get(userId)?.fails || 0;
  const opts = shuffle([...ITEMS]).slice(0, 5);
  const answer = Math.floor(Math.random() * opts.length);
  challenges.set(userId, { answer, fails, exp: Date.now() + CHALLENGE_MS });

  const row = new ActionRowBuilder().addComponents(
    opts.map((o, i) => new ButtonBuilder().setCustomId(`${ID.pick}${i}`).setEmoji(o.e).setStyle(ButtonStyle.Secondary)),
  );
  const content =
    (note ? `${note}\n\n` : '') +
    `### ${E.brand} Ostatni krok\n` +
    `Znajdź i kliknij: **${opts[answer].n}**\n` +
    `-# Masz 2 minuty  ·  próba ${fails + 1}/${MAX_FAILS}`;
  return { content, rows: [row] };
}

// ───────────── weryfikacja ─────────────
function verifiedRole(guild) {
  return isId(config.verifiedRoleId) ? guild.roles.cache.get(config.verifiedRoleId) : null;
}

async function startVerify(interaction) {
  const { guild, member, user } = interaction;
  const role = verifiedRole(guild);

  if (!role) {
    console.error('Brak roli weryfikacji – ustaw verifiedRoleId w src/config.js');
    return respond(interaction, config.colorError, `### ${E.no} Weryfikacja jeszcze nie działa\nAdministracja musi ją najpierw skonfigurować. Daj im znać!`);
  }
  if (member.roles.cache.has(role.id)) {
    return respond(interaction, config.color, `### ${E.ok} Już jesteś z nami!\nTwoje konto jest **zweryfikowane**, nic więcej nie musisz robić.`);
  }

  const lockedUntil = locks.get(user.id) || 0;
  if (lockedUntil > Date.now()) {
    return respond(interaction, config.colorError, `### ⏳ Chwila przerwy\nZa dużo błędnych prób. Spróbuj ponownie <t:${Math.ceil(lockedUntil / 1000)}:R>.`);
  }

  const minAge = Number(config.minAccountAgeDays) || 0;
  const created = Math.floor(user.createdTimestamp / 1000);
  const readyAt = created + minAge * 86400;
  if (minAge > 0 && readyAt > now()) {
    await respond(
      interaction,
      config.colorError,
      `### ⏳ Twoje konto jest za młode\nNa ${config.shopName} wpuszczamy konta starsze niż **${minAge} dni**.\nWróć <t:${readyAt}:R> i kliknij jeszcze raz.`,
    );
    return sendLog(
      guild,
      config.colorError,
      `### ⛔ Odrzucona weryfikacja\n> 👤 ${user}  \`${user.id}\`\n> 📅 Konto założone <t:${created}:R>\n> 📝 Młodsze niż \`${minAge} dni\``,
    );
  }

  if (!config.captcha) return grant(interaction, false);

  challenges.delete(user.id);
  const { content, rows } = newChallenge(user.id);
  return respond(interaction, config.color, content, { rows });
}

async function onPick(interaction, index) {
  const { user } = interaction;
  const state = challenges.get(user.id);

  if (!state || state.exp < Date.now()) {
    challenges.delete(user.id);
    return respond(interaction, config.colorError, `### ⌛ Czas minął\nKliknij **Zweryfikuj się** w panelu jeszcze raz.`, { update: true });
  }

  if (index !== state.answer) {
    state.fails += 1;
    if (state.fails >= MAX_FAILS) {
      challenges.delete(user.id);
      locks.set(user.id, Date.now() + LOCK_MS);
      return respond(
        interaction,
        config.colorError,
        `### ${E.no} Za dużo błędnych prób\nOdpocznij chwilę i spróbuj ponownie <t:${Math.ceil((Date.now() + LOCK_MS) / 1000)}:R>.`,
        { update: true },
      );
    }
    const { content, rows } = newChallenge(user.id, `${E.no} Pudło! To nie ten przedmiot.`);
    return respond(interaction, config.colorError, content, { rows, update: true });
  }

  challenges.delete(user.id);
  return grant(interaction, true, state.fails);
}

async function grant(interaction, update, fails = 0) {
  const { guild, member, user } = interaction;
  const role = verifiedRole(guild);
  if (!role) return respond(interaction, config.colorError, `### ${E.no} Weryfikacja jeszcze nie działa\nDaj znać administracji!`, { update });

  try {
    await member.roles.add(role, `Weryfikacja ${config.shopName}`);
    if (isId(config.unverifiedRoleId) && member.roles.cache.has(config.unverifiedRoleId)) {
      await member.roles.remove(config.unverifiedRoleId, `Weryfikacja ${config.shopName}`).catch(() => {});
    }
  } catch (e) {
    console.error('Nie udało się nadać roli:', e.message);
    return respond(
      interaction,
      config.colorError,
      `### ${E.no} Nie mogę nadać roli\nRola bota musi być **wyżej** niż ${role}. Daj znać administracji!`,
      { update },
    );
  }

  db.count += 1;
  saveDb();

  const rows = isId(config.startChannelId)
    ? [
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setLabel('Zaczynamy!')
            .setEmoji('🛒')
            .setURL(`https://discord.com/channels/${guild.id}/${config.startChannelId}`),
        ),
      ]
    : [];
  await respond(
    interaction,
    config.colorSuccess,
    `## ${E.ok} Zweryfikowano!\n` +
      `Witaj na pokładzie, ${user}! Jesteś **#${db.count}** osobą zweryfikowaną w **${config.shopName}**.\n` +
      `-# Otrzymujesz rolę ${role}`,
    { rows, update },
  );

  await sendLog(
    guild,
    config.colorSuccess,
    `### ${E.brand} Nowa weryfikacja  ·  #${db.count}\n` +
      `> 👤 ${user}  \`${user.id}\`\n` +
      `> 📅 Konto założone <t:${Math.floor(user.createdTimestamp / 1000)}:R>\n` +
      `> 🎯 Błędne próby: **${fails}**`,
  );
}

// sprzątanie wygasłych zadań
setInterval(() => {
  const t = Date.now();
  for (const [id, s] of challenges) if (s.exp < t) challenges.delete(id);
  for (const [id, until] of locks) if (until < t) locks.delete(id);
}, 10 * 60 * 1000).unref();

// ───────────── komendy ─────────────
const commands = [
  new SlashCommandBuilder()
    .setName('weryfikacja')
    .setDescription('🫧 Wysyła panel weryfikacji CleanShop')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addChannelOption((o) =>
      o.setName('kanal').setDescription('Gdzie wysłać panel (domyślnie ten kanał)').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
    ),
].map((c) => c.toJSON());

client.once('ready', async () => {
  console.log(`${E.brand} ${config.shopName} · Zalogowano jako ${client.user.tag}`);
  client.user.setActivity(`${E.brand} ${config.shopName} · weryfikacja`);
  if (!isId(config.verifiedRoleId)) console.warn('⚠️  Ustaw verifiedRoleId w src/config.js, inaczej weryfikacja nie zadziała!');
  try {
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);
    const appId = process.env.CLIENT_ID || client.user.id;
    const route = process.env.GUILD_ID ? Routes.applicationGuildCommands(appId, process.env.GUILD_ID) : Routes.applicationCommands(appId);
    await rest.put(route, { body: commands });
    console.log('Komendy zarejestrowane');
  } catch (e) {
    console.error('Błąd rejestracji komend:', e);
  }
});

client.on('interactionCreate', async (interaction) => {
  try {
    if (!interaction.inGuild()) return;

    if (interaction.isChatInputCommand() && interaction.commandName === 'weryfikacja') {
      const channel = interaction.options.getChannel('kanal') || interaction.channel;
      await channel.send(buildPanel());
      return respond(interaction, config.colorSuccess, `${E.ok} Panel weryfikacji wysłany na ${channel}!`);
    }

    if (!interaction.isButton()) return;
    const id = interaction.customId;
    if (id === ID.verify) return startVerify(interaction);
    if (id === ID.why) return respond(interaction, config.color, whyInfo());
    if (id.startsWith(ID.pick)) return onPick(interaction, Number(id.slice(ID.pick.length)));
  } catch (err) {
    console.error(err);
    const payload = { components: [card(config.colorError, `${E.no} Coś poszło nie tak. Spróbuj ponownie.`)], flags: EPH };
    if (interaction.deferred || interaction.replied) interaction.followUp(payload).catch(() => {});
    else interaction.reply?.(payload).catch(() => {});
  }
});

client.login(process.env.TOKEN);

module.exports = { buildPanel, startVerify, onPick, whyInfo, challenges, db };
