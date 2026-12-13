// 🏴‍☠️ PiratShop︲start bota: .env → MongoDB → Discord. Komendy na serwer, interakcje, rangi po wejściu, status z bazy.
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
const { Client, GatewayIntentBits, ActivityType, Events } = require('./lib.js');
const ui = require('./style/ui.js');
const db = require('./db/connect.js');
const state = require('./state.js');
const klienci = require('./services/klienci.js');
const rangi = require('./services/rangi.js');
const { syncAppEmojis } = require('./emojis.js');
const registry = require('./panels/registry.js');
const clientPanel = require('./panels/client.js');
const admin = require('./panels/admin.js');

// ───────────── komendy z folderu commands/ ─────────────
const komendy = new Map();
for (const plik of fs.readdirSync(path.join(__dirname, 'commands')).filter((f) => f.endsWith('.js'))) {
  const k = require(path.join(__dirname, 'commands', plik));
  komendy.set(k.data.name, k);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // rangi wracają same po ponownym wejściu (uprzywilejowany – włącz „Server Members Intent” w Developer Portal)
  ],
});

// ───────────── rozdział interakcji: prefiks customId → moduł ─────────────
const MODULY = {
  kl: (i) => clientPanel.handle(i),
  ad: (i) => admin.handle(i),
};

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
  if (!interaction.inGuild()) return null; // wszystko działa tylko na serwerze
  return bezpiecznie(interaction, async () => {
    if (interaction.isChatInputCommand()) {
      const k = komendy.get(interaction.commandName);
      return k ? k.execute(interaction) : null;
    }
    if (!interaction.customId) return null;
    const modul = MODULY[interaction.customId.split(':')[0]];
    return modul ? modul(interaction) : null;
  });
}

// ponowne wejście na serwer = rangi za zakupy wracają same (bez drugiego „Level up!”)
async function onMemberAdd(member) {
  if (member.user.bot || !db.gotowa()) return;
  try {
    await rangi.sync(member.guild, member.id, { powiadom: false });
  } catch (e) {
    console.error('⚠️ Wejście (rangi):', e.message);
  }
}

client.on(Events.InteractionCreate, onInteraction);
client.on(Events.GuildMemberAdd, onMemberAdd);

// ───────────── automaty ─────────────
// co 15 min panel zarządzania ma świeże liczby („Dzisiaj” po północy od nowa)
async function automaty() {
  if (!db.gotowa()) return;
  await registry.refreshAll(client, 'admin').catch((e) => console.error('⚠️ Panel zarządzania (automaty):', e.message));
}

function rotacjaStatusu() {
  let i = 0;
  const ustaw = async () => {
    const lista = config.status || [];
    if (!lista.length || !client.user) return;
    const l = db.gotowa() ? await klienci.liczniki().catch(() => null) : null;
    const tekst = ui.fill(lista[i++ % lista.length], { nazwa: `${config.brandText || config.name}™`, klienci: l?.klienci ?? '—', zamowienia: l?.zamowienia ?? '—' });
    client.user.setPresence({ activities: [{ name: tekst, type: ActivityType.Custom, state: tekst }], status: 'online' });
  };
  ustaw().catch(() => {});
  setInterval(() => ustaw().catch(() => {}), (config.statusEvery || 60) * 1000).unref?.();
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
async function onReady() {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  await syncAppEmojis(client);
  const serwery = await state.wczytajWszystkie();
  console.log(`✅ Ustawienia z bazy: ${serwery} ${serwery === 1 ? 'serwer' : 'serwerów'}`);
  const poprawieni = await klienci.uzgodnij().catch((e) => (console.error('⚠️ Uzgadnianie klientów:', e.message), 0));
  if (poprawieni) console.log(`🧹 Poprawiono liczniki ${poprawieni} klientów (z zamówień w bazie).`);
  await rejestrujKomendy();
  // panele przemalowują się same po restarcie (nowy wygląd, świeże liczby); usunięte kanały znikają z bazy
  const n = await registry.refreshAll(client);
  if (n) console.log(`✅ Odświeżono panele: ${n}`);
  clearInterval(timer);
  timer = setInterval(() => automaty().catch(() => {}), 15 * 60 * 1000);
  timer.unref?.();
  rotacjaStatusu();
  console.log(`🏴‍☠️ ${config.name} gotowy! Na nowym serwerze wpisz /setup.`);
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
    console.error('❌ Brak bazy! Wpisz w .env MONGODB_URI=… (lokalnie: mongodb://127.0.0.1:27017/piratshop albo link z MongoDB Atlas).');
    process.exit(1);
  }
  try {
    await db.polacz(config.mongoUri);
  } catch (e) {
    console.error(`❌ Nie udało się połączyć z MongoDB (${db.bezHasla(config.mongoUri)}): ${e.message}`);
    console.error('   Sprawdź MONGODB_URI w .env, czy baza działa, a przy Atlasie – czy IP serwera jest na liście „Network Access”.');
    process.exit(1);
  }
  try {
    await client.login(config.token);
  } catch (e) {
    console.error(`❌ Nie udało się zalogować: ${e.message}`);
    console.error('   Sprawdź TOKEN w .env i czy w Developer Portal jest włączony intent „Server Members”.');
    await db.rozlacz().catch(() => {});
    process.exit(1);
  }
}

let zamykanie = false;
async function zamknij(sygnal) {
  if (zamykanie) return;
  zamykanie = true;
  console.log(`⏹ ${sygnal} – zamykam bota...`);
  clearInterval(timer);
  await client.destroy().catch(() => {});
  await db.rozlacz().catch(() => {});
  process.exit(0);
}

if (require.main === module) {
  process.on('SIGINT', () => zamknij('SIGINT'));
  process.on('SIGTERM', () => zamknij('SIGTERM'));
  process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e));
  start();
}

module.exports = { client, komendy, MODULY, onInteraction, onMemberAdd, onReady, automaty, start };
