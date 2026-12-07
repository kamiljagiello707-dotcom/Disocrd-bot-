// ⚡ VoltCode ▸ start bota: .env, klient, komendy (rejestrowane na serwer), interakcje, zdarzenia, automaty, status
const fs = require('fs');
const path = require('path');

// .env – przez dotenv, a jak go brak, to prosty odczyt pliku (hosting bez npm też działa)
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
console.log(`▶ Start bota ${config.name}™...`);
if (!config.token) {
  console.error('❌ Brak tokena! Skopiuj .env.example jako .env i wpisz TOKEN=… (token bota z Developer Portal).');
  process.exit(1);
}

const { Client, GatewayIntentBits, Partials, ActivityType, Events } = require('./lib.js');
const ui = require('./style/ui.js');
const db = require('./db.js');
const counters = require('./counters.js');
const { syncAppEmojis } = require('./emojis.js');
const registry = require('./panels/registry.js');
const tickets = require('./panels/tickets.js');
const products = require('./panels/products.js');
const legit = require('./panels/legit.js');
const verify = require('./panels/verify.js');
const community = require('./panels/community.js');
const drop = require('./panels/drop.js');
const reviews = require('./panels/reviews.js');
const recruitment = require('./panels/recruitment.js');
const klient = require('./panels/client.js');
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
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMembers, // weryfikacja, powitalnia, boosty, PV do sprzedawców (uprzywilejowany – włącz w Developer Portal)
    GatewayIntentBits.MessageContent, // legit check i transkrypty (uprzywilejowany – włącz w Developer Portal)
  ],
  partials: [Partials.Channel, Partials.GuildMember],
});

// ───────────── rozdział interakcji: prefiks customId → moduł ─────────────
const MODULY = {
  tk: (i) => tickets.handle(i),
  pr: (i) => products.handle(i),
  lc: (i) => legit.handle(i),
  vf: (i) => verify.handle(i),
  dr: (i) => drop.handle(i),
  rv: (i) => reviews.handle(i),
  rc: (i) => recruitment.handle(i),
  kl: (i) => klient.handle(i),
  ad: (i) => admin.handle(i),
};

async function bezpiecznie(interaction, fn) {
  try {
    await fn();
  } catch (e) {
    console.error(`⚠️ Błąd (${interaction.customId || interaction.commandName}):`, e);
    if (interaction.isAutocomplete?.()) return;
    const odp = ui.notice(config.texts.errors.generic, 'err');
    if (interaction.deferred) await interaction.editReply(ui.forEdit(odp)).catch(() => {});
    else if (interaction.replied) await interaction.followUp(odp).catch(() => {});
    else await interaction.reply(odp).catch(() => {});
  }
}

async function onInteraction(interaction) {
  return bezpiecznie(interaction, async () => {
    if (interaction.isAutocomplete()) return komendy.get(interaction.commandName)?.autocomplete?.(interaction);
    if (interaction.isChatInputCommand()) return komendy.get(interaction.commandName)?.execute(interaction);
    if (!interaction.customId) return null;
    const modul = MODULY[interaction.customId.split(':')[0]];
    return modul ? modul(interaction) : null;
  });
}

// ───────────── zdarzenia ─────────────
async function onMemberAdd(member) {
  try {
    await verify.onJoin(member);
    await community.onJoin(member);
  } catch (e) {
    console.error('⚠️ Wejście:', e);
  }
}
const onMemberRemove = (member) => verify.onLeave(member);
const onMemberUpdate = (stary, nowy) => community.onMemberUpdate(stary, nowy).catch((e) => console.error('⚠️ Boost:', e.message));
const onMessage = async (msg) => {
  try {
    tickets.onMessage(msg);
    await legit.onMessage(msg, { onLegit: tickets.onLegit });
  } catch (e) {
    console.error('⚠️ Wiadomość:', e);
  }
};
client.on(Events.InteractionCreate, onInteraction);
client.on(Events.MessageCreate, onMessage);
client.on(Events.GuildMemberAdd, onMemberAdd);
client.on(Events.GuildMemberRemove, onMemberRemove);
client.on(Events.GuildMemberUpdate, onMemberUpdate);

// automaty co minutę: tickety (przypomnienia, zamknięcia, nazwy), dropy; co 15 min panel admina
let minuty = 0;
async function automaty() {
  await tickets.tick(client).catch((e) => console.error('⚠️ Tickety (automaty):', e.message));
  await drop.tick(client).catch((e) => console.error('⚠️ Dropy (automaty):', e.message));
  if (minuty++ % 15 === 0) await registry.refresh(client, 'admin').catch(() => {});
}

function rotacjaStatusu() {
  let i = 0;
  const ustaw = () => {
    const lista = config.status || [];
    if (!lista.length) return;
    const g = client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
    const tekst = ui.fill(lista[i++ % lista.length], { produkty: products.wszystkie().length, zamowienia: (db.load('orders').done || []).length, opinie: db.load('reviews').count, lc: db.load('legit').count, osoby: g?.memberCount || 0 });
    client.user.setPresence({ activities: [{ name: tekst, type: ActivityType.Custom, state: tekst }], status: 'online' });
  };
  ustaw();
  setInterval(ustaw, (config.statusEvery || 30) * 1000).unref?.();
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
    await g.commands.set(dane).then(() => console.log(`✅ Komendy (${dane.length}) zarejestrowane na: ${g.name}`)).catch((e) => console.error('⚠️ Komendy:', e.message));
  }
}

async function onReady() {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  ui.setAvatar(client.user.displayAvatarURL({ extension: 'png', size: 256 }));
  await syncAppEmojis(client);
  await rejestrujKomendy();
  await tickets.cleanup(client);
  await community.przygotuj(client).catch(() => {});
  // panele przemalowują się same po restarcie (nowy wygląd, liczby, emotki)
  for (const k of Object.keys(db.load('panels'))) if (registry.builders[k]) await registry.refresh(client, k).catch(() => {});
  await automaty();
  setInterval(automaty, 60 * 1000).unref?.();
  counters.wszystkie(client);
  rotacjaStatusu();
  console.log(`⚡ ${config.name}™ gotowy! Na nowym serwerze wpisz /setup.`);
}
client.once(Events.ClientReady, onReady);

process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e));

if (require.main === module)
  client.login(config.token).catch((e) => {
    console.error(`❌ Nie udało się zalogować: ${e.message}`);
    console.error('   Sprawdź TOKEN w .env i czy w Developer Portal są włączone intenty: Server Members i Message Content.');
    process.exit(1);
  });

module.exports = { client, komendy, MODULY, onInteraction, onMessage, onMemberAdd, onMemberRemove, onMemberUpdate, onReady, automaty };
