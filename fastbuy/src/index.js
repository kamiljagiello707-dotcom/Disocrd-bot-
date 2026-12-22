// 💧 FastBuy™︲start bota: .env → MongoDB → Discord. Moduły z folderu modules/ same się podpinają:
//   prefix + handle(i)  → przyciski, menu i okienka (customId „prefix:akcja:…”)
//   events { messageCreate, guildMemberAdd, … } → zdarzenia Discorda
//   tick(guild) → co minutę (przypomnienia, wezwania, auto-zamykanie, auto LC, raport dzienny, urlopy, konkursy…) – liczone od dat w bazie,
//   więc po restarcie wszystko wraca na swoje miejsce.
const fs = require('fs');
const path = require('path');

// .env – przez dotenv, a jak go brak, to prosty odczyt pliku
const ENV = path.join(__dirname, '..', '.env');
try {
  require('dotenv').config({ path: ENV, quiet: true });
} catch {
  if (fs.existsSync(ENV))
    for (const l of fs.readFileSync(ENV, 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
}

const config = require('./config.js');
const { Client, GatewayIntentBits, Partials, ActivityType, Events } = require('./lib.js');
const ui = require('./style/ui.js');
const db = require('./db/connect.js');
const state = require('./state.js');
const { syncAppEmojis } = require('./emojis.js');
const registry = require('./panels/registry.js');
const liczniki = require('./services/liczniki.js');

// ───────────── moduły i komendy ─────────────
const wczytaj = (dir) =>
  fs
    .readdirSync(path.join(__dirname, dir))
    .filter((f) => f.endsWith('.js'))
    .sort()
    .map((f) => require(path.join(__dirname, dir, f)));
const moduly = wczytaj('modules');
const komendy = new Map(wczytaj('commands').map((k) => [k.data.name, k]));
const MODULY = Object.fromEntries(moduly.filter((m) => m.prefix && m.handle).map((m) => [m.prefix, m]));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // powitalnia, zaproszenia, nicki sprzedawców (uprzywilejowany – „Server Members Intent”)
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent, // legit checki i cisza w ticketach (uprzywilejowany – „Message Content Intent”)
    GatewayIntentBits.GuildInvites, // kto kogo zaprosił
    GatewayIntentBits.GuildModeration, // logi banów
    GatewayIntentBits.GuildVoiceStates, // logi kanałów głosowych
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Message, Partials.User, Partials.Channel, Partials.GuildMember],
});

// ───────────── interakcje ─────────────
async function bezpiecznie(interaction, fn) {
  try {
    if (!db.gotowa()) {
      if (interaction.isRepliable()) await interaction.reply(ui.notice(config.texts.errors.noDb, 'err')).catch(() => {});
      return;
    }
    await fn();
  } catch (e) {
    console.error(`⚠️ Błąd (${interaction.customId || interaction.commandName}):`, e);
    if (!interaction.isRepliable()) return;
    const odp = ui.notice(db.gotowa() ? config.texts.errors.generic : config.texts.errors.noDb, 'err');
    if (interaction.deferred) await interaction.editReply(ui.forEdit(odp)).catch(() => {});
    else if (interaction.replied) await interaction.followUp(odp).catch(() => {});
    else await interaction.reply(odp).catch(() => {});
  }
}

async function onInteraction(interaction) {
  if (!interaction.inGuild()) {
    // PV: tylko przyciski z wiadomości bota (np. „Pay Now” z przypomnienia o rozliczeniu) – reszta działa na serwerze
    if (interaction.customId && MODULY[interaction.customId.split(':')[0]]?.dm) return bezpiecznie(interaction, () => MODULY[interaction.customId.split(':')[0]].handle(interaction));
    return null;
  }
  return bezpiecznie(interaction, async () => {
    // komendy „/” i „prawy klik na osobę → Apps → Check Seller”
    if (interaction.isChatInputCommand() || interaction.isUserContextMenuCommand?.()) {
      const k = komendy.get(interaction.commandName);
      return k ? k.execute(interaction) : null;
    }
    if (interaction.isAutocomplete()) {
      const k = komendy.get(interaction.commandName);
      return k?.autocomplete ? k.autocomplete(interaction) : interaction.respond([]);
    }
    if (!interaction.customId) return null;
    const modul = MODULY[interaction.customId.split(':')[0]];
    return modul ? modul.handle(interaction) : null;
  });
}
client.on(Events.InteractionCreate, (i) => onInteraction(i).catch(() => {}));

// ───────────── zdarzenia → moduły ─────────────
const ZDARZENIA = [
  'messageCreate', 'messageDelete', 'messageUpdate', 'guildMemberAdd', 'guildMemberRemove', 'guildMemberUpdate',
  'inviteCreate', 'inviteDelete', 'channelCreate', 'channelDelete', 'channelUpdate', 'roleCreate', 'roleDelete', 'guildBanAdd', 'guildBanRemove', 'voiceStateUpdate',
];
async function zdarzenie(nazwa, ...args) {
  if (!db.gotowa()) return;
  for (const m of moduly) {
    const fn = m.events?.[nazwa];
    if (!fn) continue;
    try {
      await fn(...args);
    } catch (e) {
      console.error(`⚠️ ${nazwa} (${m.name || m.prefix}):`, e.message);
    }
  }
}
for (const n of ZDARZENIA) client.on(n, (...a) => zdarzenie(n, ...a));

// ───────────── automaty co minutę ─────────────
let tickTrwa = false;
async function tick() {
  if (tickTrwa || !db.gotowa()) return;
  tickTrwa = true;
  try {
    for (const gid of state.guildIds()) {
      const guild = client.guilds.cache.get(gid);
      if (!guild) continue;
      for (const m of moduly)
        if (m.tick)
          await m.tick(guild).catch((e) => console.error(`⚠️ Automat (${m.name || m.prefix}):`, e.message));
    }
  } finally {
    tickTrwa = false;
  }
}

let statusTimer = null;
function rotacjaStatusu() {
  let i = 0;
  const ustaw = async () => {
    const lista = config.status || [];
    if (!lista.length || !client.user) return;
    const g = client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
    const wzor = lista[i++ % lista.length];
    const dane = { name: `${config.brandText || config.name}™`, members: g?.memberCount ?? '—' };
    // liczymy tylko to, co jest w tym statusie, np. {checks}
    for (const k of ['checks', 'scammers', 'lc', 'reviews']) if (wzor.includes(`{${k}}`)) dane[k] = g && db.gotowa() ? await liczniki.wartosc(g.id, k).catch(() => '—') : '—';
    const tekst = ui.fill(wzor, dane);
    client.user.setPresence({ activities: [{ name: tekst, type: ActivityType.Custom, state: tekst }], status: 'online' });
  };
  ustaw().catch(() => {});
  clearInterval(statusTimer);
  statusTimer = setInterval(() => ustaw().catch(() => {}), (config.statusEvery || 60) * 1000);
  statusTimer.unref?.();
}

async function rejestrujKomendy() {
  const dane = [...komendy.values()].map((k) => k.data.toJSON());
  const serwery = config.guildId ? [config.guildId] : [...client.guilds.cache.keys()];
  for (const id of serwery) {
    const g = await client.guilds.fetch(id).catch(() => null);
    if (!g) {
      console.error(`⚠️ Bot nie jest na serwerze ${id} (GUILD_ID w .env) – zaproś go linkiem z README.`);
      continue;
    }
    await g.commands
      .set(dane)
      .then(() => console.log(`✅ Komendy (${dane.length}) zarejestrowane na: ${g.name}`))
      .catch((e) => console.error('⚠️ Komendy:', e.message));
  }
}

let timer = null;
let startTimer = null;
const zatrzymajAutomaty = () => {
  clearInterval(timer);
  clearInterval(statusTimer);
  clearTimeout(startTimer);
};
async function onReady() {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  await syncAppEmojis(client);
  const serwery = await state.wczytajWszystkie();
  console.log(`✅ Ustawienia z bazy: ${serwery} ${serwery === 1 ? 'serwer' : 'serwerów'}`);
  await rejestrujKomendy();
  for (const m of moduly) if (m.onReady) await m.onReady(client).catch((e) => console.error(`⚠️ Start (${m.name || m.prefix}):`, e.message));
  // panele przemalowują się same po restarcie; usunięte kanały znikają z bazy
  const n = await registry.refreshAll(client);
  if (n) console.log(`✅ Odświeżono panele: ${n}`);
  for (const gid of state.guildIds()) await liczniki.odswiez(client.guilds.cache.get(gid)).catch(() => {});
  clearInterval(timer);
  timer = setInterval(() => tick().catch(() => {}), 60 * 1000);
  timer.unref?.();
  clearTimeout(startTimer);
  startTimer = setTimeout(() => tick().catch(() => {}), 5000);
  startTimer.unref?.();
  rotacjaStatusu();
  console.log(`💧 ${config.name} gotowy! Na nowym serwerze wpisz /setup.`);
}
client.once(Events.ClientReady, () => onReady().catch((e) => console.error('⚠️ Start:', e)));

// ───────────── start i zamykanie ─────────────
async function start() {
  console.log(`▶ Start bota ${config.name}...`);
  if (!config.token) {
    console.error('❌ Brak tokena! Skopiuj .env.example jako .env i wpisz TOKEN=… (token bota z Developer Portal).');
    process.exit(1);
  }
  if (!config.mongoUri) {
    console.error('❌ Brak bazy! Wpisz w .env MONGODB_URI=… (lokalnie: mongodb://127.0.0.1:27017/fastbuy albo link z MongoDB Atlas).');
    process.exit(1);
  }
  if (/:(TU_HASLO|TWOJE_?HASLO|<[^>]*>)@/i.test(config.mongoUri)) {
    console.error('❌ Brak hasła do bazy! W .env, w linijce MONGODB_URI, zamień TU_HASLO na hasło z MongoDB Atlas (Database Access → Edit → Edit Password).');
    process.exit(1);
  }
  try {
    await db.polacz(config.mongoUri);
  } catch (e) {
    console.error(`❌ Nie udało się połączyć z MongoDB (${db.bezHasla(config.mongoUri)}): ${e.message}`);
    console.error(
      db.zleHaslo(e)
        ? '   Zły login albo hasło – wpisz w MONGODB_URI aktualne hasło (Atlas: Database Access → Edit → Edit Password).'
        : '   Sprawdź MONGODB_URI w .env, czy baza działa, a przy Atlasie – czy IP serwera jest na liście „Network Access”.',
    );
    process.exit(1);
  }
  try {
    await client.login(config.token);
  } catch (e) {
    console.error(`❌ Nie udało się zalogować: ${e.message}`);
    console.error('   Sprawdź TOKEN w .env i czy w Developer Portal są włączone intenty „Server Members” i „Message Content”.');
    await db.rozlacz().catch(() => {});
    process.exit(1);
  }
}

let zamykanie = false;
async function zamknij(sygnal) {
  if (zamykanie) return;
  zamykanie = true;
  console.log(`⏹ ${sygnal} – zamykam bota...`);
  zatrzymajAutomaty();
  await client.destroy().catch(() => {});
  await db.rozlacz().catch(() => {});
  process.exit(0);
}

function uruchom() {
  process.on('SIGINT', () => zamknij('SIGINT'));
  process.on('SIGTERM', () => zamknij('SIGTERM'));
  process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e));
  return start();
}
if (require.main === module) uruchom(); // „node src/index.js”; hostingi z panelem startują przez index.js w głównym folderze

module.exports = { uruchom, client, komendy, moduly, MODULY, onInteraction, zdarzenie, tick, onReady, start, zatrzymajAutomaty };
