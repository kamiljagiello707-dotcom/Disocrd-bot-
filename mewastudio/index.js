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
  // Kolor paska kontenera (null = brak paska)
  color: 0x2b2d31,
  // Ile spacji przed tekstem w dużych nagłówkach
  headerPad: 10,

  // Banery: nazwa pliku obok index.js albo link https://...
  banners: {
    klient: 'banner-klient.jpg',
    platnosci: 'banner-platnosci.jpg',
    kadra: 'banner-kadra.jpg',
    opinie: 'banner-opinie.jpg',
  },

  // Kanały paneli – puste '' = panel wyśle się na kanale, na którym wpiszesz /panel
  channels: {
    klient: '',
    platnosci: '',
    kadra: '',
    opinie: '', // kanał opinii – tu trafiają opinie, a panel z przyciskiem zawsze wraca na dół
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
};
async function syncAppEmojis() {
  const dir = path.join(__dirname, 'emotki');
  if (!fs.existsSync(dir)) return;
  try {
    const existing = await client.application.emojis.fetch();
    let added = 0;
    for (const key of Object.keys(OE)) {
      const file = path.join(dir, `${key}.png`);
      if (!fs.existsSync(file)) continue;
      const name = `ms_${key}`;
      let emoji = existing.find((e) => e.name === name);
      if (!emoji) {
        emoji = await client.application.emojis.create({ attachment: file, name });
        added += 1;
      }
      OE[key] = `<:${emoji.name}:${emoji.id}>`;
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

const PANELS = {
  klient: { name: 'Panel Klienta', build: () => buildPanel() },
  platnosci: { name: 'Metody Płatności', build: () => buildPayments() },
  kadra: { name: 'Nasza Kadra', build: (guildId) => buildKadra(guildId) },
  opinie: { name: 'Opinie', build: (guildId) => buildOpinionPanel(guildId) },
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
    .then(() => console.log(`✅ Komendy /panel, /zakup, /kadra i /opinia dodane na serwerze: ${guild.name}`))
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
  OE,
  _handle: handle,
  start,
};
if (require.main === module) start();
