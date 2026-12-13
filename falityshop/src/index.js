// 💎 FalityShop︲start bota: .env, klient, komendy (rejestrowane na serwer), interakcje, zdarzenia, automaty, status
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
console.log(`▶ Start bota ${config.name}...`);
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
const legit = require('./panels/legit.js');
const verify = require('./panels/verify.js');
const admin = require('./panels/admin.js');
const kursy = require('./panels/kursy.js');
const opinie = require('./panels/opinie.js');
const czylegit = require('./panels/czylegit.js');
const daily = require('./panels/daily.js');
const team = require('./panels/team.js');
const stats = require('./panels/stats.js');
const clientPanel = require('./panels/client.js');
const blacklist = require('./panels/blacklist.js');
const welcome = require('./panels/welcome.js');
const rules = require('./panels/rules.js');
const reactions = require('./panels/reactions.js');
const invites = require('./panels/invites.js');
const partners = require('./panels/partners.js');
const settle = require('./panels/settle.js');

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
    GatewayIntentBits.GuildMembers, // weryfikacja, powitalnia, kadra, rangi (uprzywilejowany – włącz w Developer Portal)
    GatewayIntentBits.MessageContent, // legit check, partnerstwa, transkrypty i „Nikt nie odpisał?” (uprzywilejowany – włącz w Developer Portal)
    GatewayIntentBits.GuildMessageReactions, // „Zaznacz role”
    GatewayIntentBits.GuildInvites, // licznik zaproszeń
  ],
  partials: [Partials.Channel, Partials.Message, Partials.Reaction, Partials.User], // reakcje pod starymi wiadomościami (po restarcie)
});

// ───────────── rozdział interakcji: prefiks customId → moduł ─────────────
const MODULY = {
  tk: (i) => tickets.handle(i),
  kc: (i) => kursy.handle(i),
  op: (i) => opinie.handle(i),
  cl: (i) => czylegit.handle(i),
  lc: (i) => legit.handle(i),
  vf: (i) => verify.handle(i),
  ad: (i) => admin.handle(i),
  tm: (i) => team.handle(i),
  kl: (i) => clientPanel.handle(i),
  bl: (i) => blacklist.handle(i),
  rg: (i) => rules.handle(i),
  iv: (i) => invites.handle(i),
  pa: (i) => partners.handle(i),
  st: (i) => settle.handle(i),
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
const sprobuj = async (nazwa, fn) => {
  try {
    await fn();
  } catch (e) {
    console.error(`⚠️ ${nazwa}:`, e);
  }
};
async function onMemberAdd(member) {
  const znalezione = await invites.znajdzZaproszenie(member).catch(() => null); // od razu – zanim ktoś inny wejdzie
  await sprobuj('Wejście (weryfikacja)', () => verify.onJoin(member)); // weryfikacja wyłączona = rola od razu
  await sprobuj('Wejście (blacklista)', () => blacklist.onJoin(member)); // blacklista wraca po ponownym wejściu
  await sprobuj('Wejście (rangi)', () => require('./sales.js').syncRanks(member.guild, member.id)); // rangi za zakupy wracają same
  await sprobuj('Wejście (zaproszenia)', () => invites.onJoin(member, znalezione));
  await sprobuj('Wejście (powitalnia)', () => welcome.onJoin(member));
  registry.refreshSoon(member.client, 'stats', 30000);
}
async function onMemberRemove(member) {
  await sprobuj('Wyjście', () => invites.onLeave(member));
}
const onMessage = async (msg) => {
  try {
    tickets.onMessage(msg); // aktywność w ticketach („Nikt nie odpisał?”, martwe tickety)
    await legit.onMessage(msg, { onLegit: tickets.onLegit }); // LC → ticket zakupu zamyka się sam
    await partners.onMessage(msg); // reklama z linkiem od realizatora = partnerstwo
  } catch (e) {
    console.error('⚠️ Wiadomość:', e);
  }
};
const onMessageDelete = (msg) =>
  sprobuj('Usunięta wiadomość', async () => {
    await legit.onDelete(msg); // usunięty LC schodzi z licznika
    await opinie.onDelete(msg); // usunięta opinia też
    partners.onDelete(msg);
  });
client.on(Events.InteractionCreate, onInteraction);
client.on(Events.MessageCreate, onMessage);
client.on(Events.MessageDelete, onMessageDelete);
client.on(Events.GuildMemberAdd, onMemberAdd);
client.on(Events.GuildMemberRemove, onMemberRemove);
client.on(Events.InviteCreate, (i) => invites.onInviteCreate(i));
client.on(Events.InviteDelete, (i) => invites.onInviteDelete(i));
client.on(Events.MessageReactionAdd, (r, u) =>
  sprobuj('Reakcja', async () => {
    await reactions.onReaction(r, u, true);
    await czylegit.onReaction(r, u, true); // „czy legit?” – reakcja nie = ticket z dowodami
  }),
);
client.on(Events.MessageReactionRemove, (r, u) =>
  sprobuj('Reakcja', async () => {
    await reactions.onReaction(r, u, false);
    await czylegit.onReaction(r, u, false);
  }),
);

// automaty co minutę: przypomnienia i auto-zamykanie ticketów, zamknięcie po LC, raport dziennych LC po północy,
// co X min statystyki (config.stats.every), a co 15 min panel zarządzania i dzienne LC („Dzisiaj” po północy od nowa)
let minuty = 0;
async function automaty() {
  await tickets.tick(client).catch((e) => console.error('⚠️ Tickety (automaty):', e.message));
  await daily.tick(client).catch((e) => console.error('⚠️ Dzienne LC (automaty):', e.message));
  await czylegit.tick(client).catch((e) => console.error('⚠️ Czy legit (automaty):', e.message));
  if (minuty % (config.stats?.every || 5) === 0) await stats.odswiez(client).catch(() => {});
  if (minuty % 15 === 0) for (const k of ['admin', 'daily', 'settle']) await registry.refresh(client, k).catch(() => {});
  minuty += 1;
}

// ───────────── start ─────────────
function rotacjaStatusu() {
  let i = 0;
  const ustaw = () => {
    const lista = config.status || [];
    if (!lista.length) return;
    const g = client.guilds.cache.get(config.guildId) || client.guilds.cache.first();
    const tekst = ui.fill(lista[i++ % lista.length], { nazwa: `${config.brandText || config.name}™`, lc: db.load('legit').count, osoby: g?.memberCount || 0, zamowienia: (db.load('orders').done || []).length });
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
  await tickets.cleanup(client);
  await invites.init(client); // stan zaproszeń – żeby wiedzieć, kto kogo zaprosił
  // panele przemalowują się same po restarcie (nowy wygląd, liczniki, statystyki)
  for (const k of Object.keys(db.load('panels'))) if (registry.builders[k]) await registry.refresh(client, k).catch(() => {});
  await reactions.napraw(client).catch(() => {}); // brakujące reakcje pod „Zaznacz role”
  await czylegit.napraw(client).catch(() => {}); // i pod „Czy legit?”
  for (const g of client.guilds.cache.values()) await blacklist.napraw(g).catch(() => {}); // zgubione karty blacklisty
  await automaty(); // po restarcie od razu nadrabia zaległe przypomnienia, zamknięcia i nazwy kanałów
  setInterval(automaty, 60 * 1000).unref?.();
  counters.wszystkie(client); // liczniki w nazwach kanałów na swoje miejsce
  rotacjaStatusu();
  console.log(`💎 ${config.name} gotowy! Na nowym serwerze wpisz /setup.`);
}
client.once(Events.ClientReady, onReady);

process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e));

client.login(config.token).catch((e) => {
  console.error(`❌ Nie udało się zalogować: ${e.message}`);
  console.error('   Sprawdź TOKEN w .env i czy w Developer Portal są włączone intenty: Server Members i Message Content.');
  process.exit(1);
});

module.exports = { client, komendy, MODULY, onInteraction, onMessage, onMessageDelete, onMemberAdd, onMemberRemove, onReady, automaty };
