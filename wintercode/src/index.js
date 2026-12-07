// ❄️ WinterCode︲start bota: .env, klient, komendy (rejestrowane na serwer), interakcje, zdarzenia, automaty, status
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
const registry = require('./panels/registry.js');
const { syncAppEmojis } = require('./emojis.js');
const tickets = require('./panels/tickets.js');
const pricing = require('./panels/pricing.js');
const legit = require('./panels/legit.js');
const reviews = require('./panels/reviews.js');
const verify = require('./panels/verify.js');
const welcome = require('./panels/welcome.js');
const shipping = require('./panels/shipping.js');
const paydata = require('./panels/paydata.js');
const portfolio = require('./panels/portfolio.js');
const team = require('./panels/team.js');
const clients = require('./panels/client.js');
const giveaways = require('./panels/giveaway.js');
const promos = require('./panels/promo.js');
const ideas = require('./panels/ideas.js');
const invites = require('./panels/invites.js');
const codes = require('./panels/codes.js');
const boosts = require('./panels/boosts.js');
const botsettings = require('./panels/botsettings.js');
const earn = require('./panels/earn.js');
const devpay = require('./panels/devpay.js');
const recruitment = require('./panels/recruitment.js');
require('./panels/rules.js');
const ids = require('./ids.js');
const { log } = require('./logs.js');

// ───────────── komendy z folderu commands/ ─────────────
const komendy = new Map();
for (const plik of fs.readdirSync(path.join(__dirname, 'commands')).filter((f) => f.endsWith('.js'))) {
  const k = require(path.join(__dirname, 'commands', plik));
  komendy.set(k.data.name, k);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // powitalnia (uprzywilejowany – włącz Server Members Intent w Developer Portal)
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildInvites, // zaproszenia: kto kogo zaprosił
    GatewayIntentBits.MessageContent, // legit check, transkrypty, wezwania (uprzywilejowany – włącz w Developer Portal)
  ],
  partials: [Partials.Channel],
});

// ───────────── blokada: bot działa tylko na Twoim serwerze ─────────────
const dozwolony = (id) => !id || !(config.allowedGuilds || []).length || config.allowedGuilds.includes(String(id));
async function pilnujSerwera(guild) {
  if (!guild || dozwolony(guild.id)) return false;
  console.warn(`🔒 Bota dodano na obcy serwer „${guild.name}” (${guild.id}) – wychodzę.`);
  await guild.leave().catch((e) => console.error('⚠️ Wyjście z obcego serwera:', e.message));
  const moj = (config.allowedGuilds || []).map((id) => client.guilds.cache.get(id)).find(Boolean);
  await log(moj, 'Obcy Serwer', [
    ui.listRow('Serwer', ui.code(guild.name)),
    ui.listRow('ID Serwera', ui.code(guild.id)),
    ui.listRow('Właściciel', guild.ownerId ? `<@${guild.ownerId}>` : ui.code('—')),
    ui.listRow('Członkowie', ui.code(guild.memberCount ?? 0)),
    ui.listRow('Status', ui.code('Bot wyszedł sam')),
  ]).catch(() => {});
  return true;
}

// ───────────── rozdział interakcji: prefiks customId → moduł ─────────────
const MODULY = {
  tk: (i) => tickets.handle(i),
  pr: (i) => pricing.handle(i),
  wr: (i) => verify.handle(i),
  op: (i) => reviews.handle(i),
  wy: (i) => shipping.handle(i),
  pd: (i) => paydata.handle(i),
  pf: (i) => portfolio.handle(i),
  kd: (i) => team.handle(i),
  kl: (i) => clients.handle(i),
  ko: (i) => giveaways.handle(i),
  pm: (i) => promos.handle(i),
  pp: (i) => ideas.handle(i),
  zp: (i) => invites.handle(i),
  kr: (i) => codes.handle(i),
  us: (i) => botsettings.handle(i),
  zs: (i) => earn.handle(i),
  rz: (i) => devpay.handle(i),
  rk: (i) => recruitment.handle(i),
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
  if (!dozwolony(interaction.guildId)) return null; // obcy serwer – zero reakcji
  return bezpiecznie(interaction, async () => {
    if (interaction.isChatInputCommand()) {
      const k = komendy.get(interaction.commandName);
      if (k) return k.execute(interaction);
      return null;
    }
    if (interaction.isAutocomplete?.()) return null;
    if (!interaction.customId) return null;
    const modul = MODULY[interaction.customId.split(':')[0]];
    return modul ? modul(interaction) : null;
  });
}

// ───────────── zdarzenia ─────────────
const onMessage = async (msg) => {
  try {
    await tickets.onMessage(msg); // aktywność w ticketach (wezwania, martwe tickety)
    await legit.onMessage(msg, { onLegit: tickets.onLegit }); // LC → zrealizowany ticket zamyka się sam
    ideas.onMessage(msg); // propozycje: panel wraca na dół kanału
  } catch (e) {
    console.error('⚠️ Wiadomość:', e);
  }
};
const onJoin = async (member) => {
  // bot → ranga „Boty” • stały klient wraca → rangi z powrotem • reszta → powitanie
  const boty = ids.roleId('bots');
  if (member.user?.bot && boty && config.setup.botsRole !== false) await member.roles?.add(boty).catch(() => {});
  await clients.onJoin(member).catch((e) => console.error('⚠️ Rangi klienta:', e.message));
  const zaproszenie = invites.onJoin(member); // kto zaprosił (w kolejce, nie blokuje powitania)
  await welcome.onJoin(member).catch((e) => console.error('⚠️ Powitanie:', e.message));
  if (!config.verify?.enabled && !member.user?.bot) await codes.powitalny(member).catch((e) => console.error('⚠️ Kod powitalny:', e.message)); // bez weryfikacji kod leci od razu
  return zaproszenie;
};
client.on(Events.InteractionCreate, onInteraction);
client.on(Events.GuildCreate, (g) => pilnujSerwera(g).catch((e) => console.error('⚠️ Blokada serwera:', e.message)));
client.on(Events.MessageCreate, onMessage);
client.on(Events.GuildMemberAdd, onJoin);
client.on(Events.GuildMemberUpdate, (a, b) => {
  team.onMemberUpdate(a, b); // Nasza Kadra odświeża się sama po zmianie rang
  boosts.onMemberUpdate(a, b).catch((e) => console.error('⚠️ Boosty:', e.message)); // nowy boost → podziękowanie + nagroda
});
client.on(Events.GuildMemberRemove, (m) => {
  team.onMemberUpdate(m, null);
  invites.onLeave(m).catch((e) => console.error('⚠️ Zaproszenia (wyjście):', e.message));
});
client.on(Events.InviteCreate, (inv) => invites.onInviteCreate(inv));
client.on(Events.InviteDelete, (inv) => {
  invites.onInviteDelete(inv);
  earn.onInviteDelete(inv);
});
client.on(Events.PresenceUpdate, (a, b) => earn.onPresence(a, b)); // link w statusie → ranga Promotor od razu

// automaty co minutę: wezwania, przypomnienia, auto-zamykanie, zamknięcie po LC, koniec konkursów, start/koniec promocji
// (konkursy i promki mają też dokładne timery – minuta to tylko zapas)
async function automaty() {
  await tickets.tick(client).catch((e) => console.error('⚠️ Tickety (automaty):', e.message));
  await promos.tick(client).catch((e) => console.error('⚠️ Promocje (automaty):', e.message));
  await giveaways.tick(client).catch((e) => console.error('⚠️ Konkursy (automaty):', e.message));
  await earn.tick(client).catch((e) => console.error('⚠️ Zarabiaj na statusie (automaty):', e.message)); // punkty za link w statusie
  try {
    codes.sprzatnij(); // stare kody powitalne i za boosty znikają same
  } catch (e) {
    console.error('⚠️ Kody (automaty):', e.message);
  }
}

// ───────────── start ─────────────
function rotacjaStatusu() {
  let i = 0;
  const ustaw = () => {
    const lista = config.status || [];
    if (!lista.length) return;
    const tekst = ui.fill(lista[i++ % lista.length], {
      nazwa: config.name,
      lc: db.load('legit').count,
      opinie: db.load('reviews').count,
      zamowienia: (db.load('orders').list || []).length,
      tickety: Object.keys(db.load('tickets').open).length,
    });
    client.user.setPresence({ activities: [{ name: tekst, type: ActivityType.Custom, state: tekst }], status: 'online' });
  };
  ustaw();
  setInterval(ustaw, (config.statusEvery || 30) * 1000).unref?.();
}

// opis bota („O mnie”) z własnymi emotkami – zmienia się tylko, jak tekst w configu jest inny niż na profilu
function opisBota() {
  return (config.about || [])
    .map(([k, t]) => {
      const em = ui.e(k);
      return `${/^<a?:\w+:\d+>$/.test(em) ? `${em}${ui.sep()}` : ''}${ui.fill(t, { nazwa: config.name, rok: new Date().getFullYear() })}`;
    })
    .join('\n')
    .slice(0, 400);
}
async function ustawOpis() {
  const opis = opisBota();
  if (!opis || !client.application) return;
  const app = await client.application.fetch().catch(() => null);
  if (!app || app.description === opis) return;
  await client.application
    .edit({ description: opis })
    .then(() => console.log('✅ Opis bota ustawiony'))
    .catch((e) => console.error('⚠️ Opis bota:', e.message));
}

async function rejestrujKomendy() {
  const dane = [...komendy.values()].map((k) => k.data.toJSON());
  const serwery = config.guildId ? [config.guildId] : [...client.guilds.cache.keys()].filter(dozwolony);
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
  for (const g of [...client.guilds.cache.values()]) await pilnujSerwera(g); // obce serwery – wyjście jeszcze przed resztą
  await syncAppEmojis(client);
  await ustawOpis(); // po emotkach – opis bierze już Twoje wc_
  await rejestrujKomendy();
  await tickets.cleanup(client); // tickety bez kanałów znikają, podsumowania dostają aktualny wygląd
  await recruitment.cleanup(client).catch((e) => console.error('⚠️ Rekrutacja (start):', e.message)); // karty podań bez ticketu → „zamknięty”
  await registry.refreshAll(client); // panele przemalowują się same (nowe ceny, nowy wygląd, Twoje emotki)
  await giveaways.odswiezKarty(client); // aktywne konkursy i promki też dostają aktualny wygląd
  await promos.odswiezKarty(client);
  await invites.przygotuj(client); // stan zaproszeń – od teraz bot wie, kto kogo zaprosił
  await boosts.przygotuj(client).catch((e) => console.error('⚠️ Boosty (start):', e.message)); // obecni boosterzy bez ponownych nagród
  await automaty(); // po restarcie od razu nadrabia zaległe przypomnienia i zamknięcia
  setInterval(automaty, 60 * 1000).unref?.();
  counters.wszystkie(client); // liczniki w nazwach kanałów na swoje miejsce
  rotacjaStatusu();
  console.log(`💠 ${config.name}™ gotowy! Na nowym serwerze wpisz /setup.`);
}
client.once(Events.ClientReady, onReady);

process.on('unhandledRejection', (e) => console.error('⚠️ Nieobsłużony błąd:', e));

// Zarabiaj Na Statusie: statusy widać tylko z Presence Intent – bot sprawdza, czy jest włączony w Developer Portal,
// i dopiero wtedy go prosi (bez niego logowanie by padło, a tak reszta bota działa normalnie)
async function intencjaStatusow() {
  if (config.earn?.enabled === false) return;
  try {
    const { REST, Routes, IntentsBitField } = require('./lib.js');
    const app = await new REST({ version: '10' }).setToken(config.token).get(Routes.currentApplication());
    if (Number(app.flags) & ((1 << 12) | (1 << 13))) client.options.intents = new IntentsBitField(client.options.intents.bitfield | GatewayIntentBits.GuildPresences).freeze();
    else console.warn('⚠️ Zarabiaj na statusie: włącz Presence Intent (Developer Portal → Bot → Privileged Gateway Intents) – bez tego bot nie widzi statusów.');
  } catch (e) {
    console.warn(`⚠️ Zarabiaj na statusie: nie sprawdzę Presence Intent (${e.message}) – startuję bez statusów.`);
  }
}

// po aktualizacji z GitHuba (stara wersja) zostały pliki aktualizatora – sprzątamy, żeby nic już nie cofało plików
for (const stary of ['update.json', 'kopie-aktualizacji']) fs.rmSync(path.join(db.DIR, stary), { recursive: true, force: true });

intencjaStatusow().then(() => client.login(config.token)).catch((e) => {
  console.error(`❌ Nie udało się zalogować: ${e.message}`);
  console.error('   Sprawdź TOKEN w .env i czy w Developer Portal są włączone intenty Message Content i Server Members.');
  process.exit(1);
});

module.exports = { client, komendy, MODULY, onInteraction, onMessage, onJoin, onReady, automaty, pilnujSerwera, opisBota };
