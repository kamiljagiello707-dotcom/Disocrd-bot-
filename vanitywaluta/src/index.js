// 💎 VanityWaluta ˈ start bota: .env, klient, komendy (rejestrowane na serwer), interakcje, zdarzenia, automaty, status
const fs = require('fs');
const path = require('path');

// .env – przez dotenv, a jak go brak, to prosty odczyt pliku (żeby hosting bez npm też działał)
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
const S = require('./settings.js');
const registry = require('./panels/registry.js');
const tickets = require('./panels/tickets.js');
const cennik = require('./panels/cennik.js');
const legit = require('./panels/legit.js');
const invites = require('./panels/invites.js');
const verify = require('./panels/verify.js');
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
    GatewayIntentBits.GuildMembers, // weryfikacja, zaproszenia, PV do sprzedawców (uprzywilejowany – włącz w Developer Portal)
    GatewayIntentBits.GuildInvites, // kto kogo zaprosił
    GatewayIntentBits.MessageContent, // legit check, transkrypty i „Nikt nie odpisał?” (uprzywilejowany – włącz w Developer Portal)
  ],
  partials: [Partials.Channel],
});

// ───────────── rozdział interakcji: prefiks customId → moduł ─────────────
const MODULY = {
  tk: (i) => tickets.handle(i),
  cn: (i) => cennik.handle(i),
  lc: (i) => legit.handle(i),
  iv: (i) => invites.handle(i),
  vf: (i) => verify.handle(i),
  ad: (i) => admin.handle(i),
  em: (i) => komendy.get('embed').handle(i),
};

async function bezpiecznie(interaction, fn) {
  try {
    await fn();
  } catch (e) {
    console.error(`⚠️ Błąd (${interaction.customId || interaction.commandName}):`, e);
    const odp = ui.notice(config.texts.errors.generic, 'err');
    if (interaction.deferred) await interaction.editReply(ui.forEdit(odp)).catch(() => {});
    else if (interaction.replied) await interaction.followUp(odp).catch(() => {});
    else await interaction.reply(odp).catch(() => {});
  }
}

async function onInteraction(interaction) {
  return bezpiecznie(interaction, async () => {
    if (interaction.isChatInputCommand()) {
      const k = komendy.get(interaction.commandName);
      if (k) return k.execute(interaction);
      return null;
    }
    if (!interaction.customId) return null;
    const modul = MODULY[interaction.customId.split(':')[0]];
    return modul ? modul(interaction) : null;
  });
}

// ───────────── zdarzenia ─────────────
async function onMemberAdd(member) {
  try {
    const znalezione = await invites.znajdzZaproszenie(member); // zawsze – żeby licznik zaproszeń się nie rozjechał
    await verify.onJoin(member); // weryfikacja wyłączona = rola od razu • licznik graczy na panelu
    await invites.onJoin(member, znalezione);
  } catch (e) {
    console.error('⚠️ Wejście:', e);
  }
}
async function onMemberRemove(member) {
  try {
    verify.onLeave(member);
    await invites.onLeave(member);
  } catch (e) {
    console.error('⚠️ Wyjście:', e);
  }
}
const onMessage = async (msg) => {
  try {
    tickets.onMessage(msg); // aktywność w ticketach („Nikt nie odpisał?”, martwe tickety)
    await legit.onMessage(msg, { onLegit: tickets.onLegit }); // LC → ticket zakupu zamyka się sam
  } catch (e) {
    console.error('⚠️ Wiadomość:', e);
  }
};
client.on(Events.InteractionCreate, onInteraction);
client.on(Events.MessageCreate, onMessage);
client.on(Events.GuildMemberAdd, onMemberAdd);
client.on(Events.GuildMemberRemove, onMemberRemove);
client.on(Events.InviteCreate, (inv) => invites.onInviteCreate(inv));
client.on(Events.InviteDelete, (inv) => invites.onInviteDelete(inv));

// automaty co minutę: przypomnienia i auto-zamykanie ticketów, zamknięcie po LC, zaległe nazwy kanałów,
// a co 15 min odświeżenie panelu admina („Dzisiaj” po północy liczy się od nowa)
let minuty = 0;
async function automaty() {
  await tickets.tick(client).catch((e) => console.error('⚠️ Tickety (automaty):', e.message));
  if (minuty++ % 15 === 0) await registry.refresh(client, 'admin').catch(() => {});
}

// ───────────── start ─────────────
function rotacjaStatusu() {
  let i = 0;
  const ustaw = () => {
    const lista = config.status || [];
    if (!lista.length) return;
    const g = client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
    const tekst = ui.fill(lista[i++ % lista.length], { nazwa: config.name, lc: db.load('legit').count, osoby: g?.memberCount || 0, zamowienia: (db.load('orders').done || []).length, kurs: S.kursTxt(S.serwery()[0]) });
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
  await syncAppEmojis(client);
  await rejestrujKomendy();
  await invites.init(client);
  await tickets.cleanup(client);
  // panele przemalowują się same po restarcie (nowy wygląd, aktualny kurs, liczniki)
  for (const k of Object.keys(db.load('panels'))) if (registry.builders[k]) await registry.refresh(client, k).catch(() => {});
  await automaty(); // po restarcie od razu nadrabia zaległe przypomnienia, zamknięcia i nazwy kanałów
  setInterval(automaty, 60 * 1000).unref?.();
  counters.wszystkie(client); // liczniki w nazwach kanałów na swoje miejsce
  rotacjaStatusu();
  console.log(`💎 ${config.name}™ gotowy! Na nowym serwerze wpisz /setup.`);
}
client.once(Events.ClientReady, onReady);

process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e));

client.login(config.token).catch((e) => {
  console.error(`❌ Nie udało się zalogować: ${e.message}`);
  console.error('   Sprawdź TOKEN w .env i czy w Developer Portal są włączone intenty: Server Members i Message Content.');
  process.exit(1);
});

module.exports = { client, komendy, MODULY, onInteraction, onMessage, onMemberAdd, onMemberRemove, onReady, automaty };
