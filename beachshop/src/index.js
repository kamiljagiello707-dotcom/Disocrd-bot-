// 🌴 BeachShop︲start bota: .env → MongoDB → Discord. Moduły z folderu modules/ same się podpinają:
//   prefix + handle(i)  → przyciski, menu i okienka (customId „prefix:akcja:…”)
//   events { messageCreate, guildMemberAdd, … } → zdarzenia Discorda
//   tick(guild) → co minutę (powiadomienia, przypomnienia, zamykanie, statystyki, rozliczenia, konkursy, promocje) – liczone od dat w bazie,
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
const dostep = require('./services/dostep.js');
const logo = require('./services/logo.js');
const { aktualizuj } = require('./setup.js');
const { log } = require('./logs.js');

// ───────────── moduły i komendy ─────────────
// moduły z wersji 2.0, których już nie ma – po rozpakowaniu paczki na wierzch ich pliki zostają na hostingu, więc bot je pomija
const WYCOFANE = ['kalkulator.js', 'powiadom.js', 'promocje.js', 'raport.js'];
const wczytaj = (dir) =>
  fs
    .readdirSync(path.join(__dirname, dir))
    .filter((f) => f.endsWith('.js') && !(dir === 'modules' && WYCOFANE.includes(f)))
    .sort()
    .map((f) => require(path.join(__dirname, dir, f)));
const moduly = wczytaj('modules');
const komendy = new Map(wczytaj('commands').map((k) => [k.data.name, k]));
const MODULY = Object.fromEntries(moduly.filter((m) => m.prefix && m.handle).map((m) => [m.prefix, m]));

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers, // powitalnia, weryfikacja, zaproszenia (uprzywilejowany – „Server Members Intent”)
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions, // #zaznacz·reakcje (✔ / ✖ pod panelem)
    GatewayIntentBits.MessageContent, // cisza w ticketach, transkrypty i logi wiadomości (uprzywilejowany – „Message Content Intent”)
    GatewayIntentBits.GuildInvites, // kto kogo zaprosił
    GatewayIntentBits.GuildModeration, // logi: bany i dziennik zdarzeń (Anty Nuke)
    GatewayIntentBits.GuildVoiceStates, // logi: kanały głosowe
  ],
  partials: [Partials.Message, Partials.Reaction, Partials.User, Partials.GuildMember], // zdarzenia także dla starszych wiadomości i osób spoza pamięci
});

// ───────────── 🔒 jeden serwer ─────────────
// bot działa tylko na serwerze z GUILD_ID (.env); z każdego innego od razu wychodzi i nic tam nie robi
const obcy = (guildId) => Boolean(config.guildId && guildId && guildId !== config.guildId);
async function opuscObcy(guild) {
  console.log(`🔒 Obcy serwer „${guild.name}” (${guild.id}) – bot stamtąd wychodzi.`);
  await guild.leave().catch((e) => console.error('⚠️ Wyjście z serwera:', e.message));
  const moj = client.guilds.cache.get(config.guildId);
  if (!moj || !db.gotowa()) return;
  await log(moj, 'serwer', 'Obcy Serwer', [ui.row('Serwer', ui.code(guild.name), ui.e('info')), ui.row('ID', ui.code(guild.id), ui.e('hashtag')), guild.ownerId ? ui.row('Właściciel', `<@${guild.ownerId}>`, ui.e('osoba')) : null, ui.row('Bot', ui.code('Wyszedł stamtąd'), ui.e('tak'))]);
}
async function pilnujSerwera() {
  if (!config.guildId) return console.log('ℹ️ Bez GUILD_ID w .env bot działa na każdym serwerze – wpisz ID swojego, a z innych sam wyjdzie.');
  for (const g of [...client.guilds.cache.values()]) if (obcy(g.id)) await opuscObcy(g);
  const app = await client.application?.fetch?.().catch(() => null);
  if (app?.botPublic) console.log('ℹ️ Bot jest „publiczny”. Żeby nikt nie mógł go nawet zaprosić: Developer Portal → Installation → Install Link: None, potem Bot → Public Bot: wyłącz.');
  return null;
}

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
    if (interaction.deferred) await interaction.editReply(ui.forReply(odp)).catch(() => {});
    else if (interaction.replied) await interaction.followUp(odp).catch(() => {});
    else await interaction.reply(odp).catch(() => {});
  }
}

async function onInteraction(interaction) {
  if (!interaction.inGuild() || obcy(interaction.guildId)) return null; // na PV bot tylko pisze – przyciski i komendy działają na serwerze
  if (interaction.isAutocomplete()) {
    const k = komendy.get(interaction.commandName);
    const wolno = k?.autocomplete && db.gotowa() && !dostep.odmowa(k, interaction.member);
    return (wolno ? k.autocomplete(interaction) : interaction.respond([])).catch(() => interaction.respond([]).catch(() => {}));
  }
  return bezpiecznie(interaction, async () => {
    if (interaction.isChatInputCommand()) {
      const k = komendy.get(interaction.commandName);
      if (!k) return null;
      const odmowa = dostep.odmowa(k, interaction.member);
      return odmowa ? interaction.reply(ui.notice(config.texts.errors[odmowa], 'err')) : k.execute(interaction);
    }
    if (!interaction.customId) return null;
    await MODULY[interaction.customId.split(':')[0]]?.handle(interaction);
    // przycisk albo opcja z poprzedniej wersji bota – zamiast „Interakcja się nie powiodła”
    return interaction.replied || interaction.deferred ? null : interaction.reply(ui.notice(config.texts.errors.old, 'info'));
  });
}
client.on(Events.InteractionCreate, (i) => onInteraction(i).catch(() => {}));

// ───────────── zdarzenia → moduły ─────────────
const ZDARZENIA = [
  'messageCreate', 'messageUpdate', 'messageDelete', 'messageReactionAdd', 'messageReactionRemove', 'guildMemberAdd', 'guildMemberRemove', 'guildMemberUpdate', 'inviteCreate', 'inviteDelete',
  'channelCreate', 'channelUpdate', 'channelDelete', 'roleCreate', 'roleDelete', 'guildBanAdd', 'guildBanRemove', 'voiceStateUpdate', 'userUpdate',
  'guildAuditLogEntryCreate', // dziennik zdarzeń: kto usuwa, banuje, zmienia uprawnienia (ochrona serwera)
];
async function zdarzenie(nazwa, ...args) {
  if (!db.gotowa() || obcy(args[0]?.guild?.id || args[0]?.guildId || args[0]?.message?.guildId || (nazwa === 'guildAuditLogEntryCreate' && args[1].id))) return;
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
      if (!guild || obcy(gid)) continue;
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
    const dane = { name: config.name, slogan: config.slogan, members: g?.memberCount };
    // status bez liczby (np. „Legit checki: 0” na nowym serwerze) pomijamy – bot bierze następny z listy
    let tekst = '';
    for (let n = 0; n < lista.length && !tekst; n += 1) {
      const wzor = lista[i++ % lista.length];
      for (const k of ['lc', 'reviews', 'sold']) if (wzor.includes(`{${k}}`)) dane[k] = g && db.gotowa() ? await liczniki.wartosc(g, k).catch(() => 0) : 0;
      if ([...wzor.matchAll(/\{(\w+)\}/g)].every(([, k]) => dane[k])) tekst = ui.fill(wzor, dane);
    }
    if (!tekst) return;
    client.user.setPresence({ activities: [{ name: tekst, type: ActivityType.Custom, state: tekst }], status: 'online' });
  };
  ustaw().catch(() => {});
  clearInterval(statusTimer);
  statusTimer = setInterval(() => ustaw().catch(() => {}), (config.statusEvery || 60) * 1000);
  statusTimer.unref?.();
}

// cała lista osób w pamięci: skład ekipy, sprzedawcy i role na panelach są znane od razu po starcie
const poznajOsoby = (guild) => guild.members.fetch().catch((e) => console.error('⚠️ Lista osób:', e.message));

// tylko = jeden serwer (bot właśnie na niego wszedł); bez tego – wszystkie
async function rejestrujKomendy(tylko) {
  const dane = [...komendy.values()].map(dostep.dane);
  const serwery = (config.guildId ? [config.guildId] : [...client.guilds.cache.keys()]).filter((id) => !tylko || id === tylko);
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
  await pilnujSerwera(); // po wczytaniu ustawień – wtedy bot wie, na który kanał idzie log
  for (const g of client.guilds.cache.values()) await poznajOsoby(g);
  await rejestrujKomendy();
  for (const m of moduly) if (m.onReady) await m.onReady(client).catch((e) => console.error(`⚠️ Start (${m.name || m.prefix}):`, e.message));
  // nowa wersja bota → serwer aktualizuje się sam (kanały, role, banery); tak samo panele po każdym restarcie, a usunięte kanały znikają z bazy
  for (const gid of state.guildIds()) {
    const g = !obcy(gid) && client.guilds.cache.get(gid);
    if (!g) continue;
    if (await aktualizuj(g).catch((e) => console.error('⚠️ Aktualizacja serwera:', e.message))) continue;
    if (Object.keys(state.get(gid).channels).length) await logo.ustaw(g).catch(() => {});
  }
  const n = await registry.refreshAll(client);
  if (n) console.log(`✅ Odświeżono panele: ${n}`);
  for (const gid of state.guildIds()) if (!obcy(gid)) await liczniki.odswiez(client.guilds.cache.get(gid)).catch(() => {});
  clearInterval(timer);
  timer = setInterval(() => tick().catch(() => {}), 60 * 1000);
  timer.unref?.();
  clearTimeout(startTimer);
  startTimer = setTimeout(() => tick().catch(() => {}), 5000);
  startTimer.unref?.();
  rotacjaStatusu();
  console.log(`🌴 ${config.name} gotowy! Na nowym serwerze wpisz /setup.`);
}
client.once(Events.ClientReady, () => onReady().catch((e) => console.error('⚠️ Start:', e)));
// bot dodany już po starcie: swój serwer → /setup działa bez restartu, obcy → bot od razu wychodzi
const onGuildCreate = async (g) => {
  if (obcy(g.id)) return opuscObcy(g);
  await rejestrujKomendy(g.id);
  return poznajOsoby(g);
};
client.on(Events.GuildCreate, (g) => onGuildCreate(g).catch((e) => console.error('⚠️ Nowy serwer:', e.message)));

// ───────────── start i zamykanie ─────────────
async function start() {
  console.log(`▶ Start bota ${config.name}...`);
  if (!config.token) {
    console.error('❌ Brak tokena! Skopiuj .env.example jako .env i wpisz TOKEN=… (token bota z Developer Portal).');
    process.exit(1);
  }
  if (!config.mongoUri) {
    console.error('❌ Brak bazy! Wpisz w .env MONGODB_URI=… (lokalnie: mongodb://127.0.0.1:27017/beachshop albo link z MongoDB Atlas).');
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

module.exports = { uruchom, client, komendy, onInteraction, onGuildCreate, zdarzenie, tick, onReady, start, zatrzymajAutomaty };
