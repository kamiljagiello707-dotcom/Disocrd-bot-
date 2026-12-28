// 🔮 Aurabot︲start: .env → MongoDB → Discord. Jeden bot obsługuje wiele serwerów, a każdy ma swoje ustawienia, wygląd i dane.
//   customId „p:…” = Panel Bota, „d:…” = projektant, „s:…” = setup, „m:<funkcja>:<akcja>:…” = funkcje z modules/
//   zdarzenia i automaty (co minutę) trafiają tylko do funkcji włączonych na danym serwerze, a liczą się od dat w bazie – restart niczego nie gubi
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env'), quiet: true });
const config = require('./config.js');
const { Client, GatewayIntentBits: I, Partials, ActivityType, Events, Options, PermissionFlagsBits: P } = require('./lib.js');
const db = require('./db/connect.js');
const { Serwer, usunDane } = require('./db/modele.js');
const serwery = require('./serwery.js');
const silnik = require('./moduly.js');
const emotki = require('./style/emotki.js');
const grafika = require('./grafika');
const dostep = require('./dostep.js');
const { rownolegle } = require('./kolejka.js');

silnik.wczytaj();
const panel = require('./panel.js');
const ekrany = require('./design/ekrany.js');
const komendy = require('./komendy.js');

// ───────────── interakcje ─────────────
const TYLKO_ZARZAD = { p: panel.handle, d: ekrany.handle, s: komendy.setup };
async function obsluz(i, c) {
  const { ui, g } = c;
  if (g.blokada) return i.reply(ui.notice('Bot jest na tym serwerze **__wyłączony__**.', 'err'));
  if (i.isChatInputCommand()) {
    const k = komendy.wg.get(i.commandName);
    if (!k) return null;
    return komendy.wolno(k, i.member) ? k.wykonaj(i, c) : i.reply(ui.notice('To jest **tylko dla __zarządu serwera__**.', 'err'));
  }
  const [prefiks, ...reszta] = String(i.customId || '').split(':');
  if (TYLKO_ZARZAD[prefiks]) return dostep.zarzadza(i.member) ? TYLKO_ZARZAD[prefiks](i, c, reszta) : i.reply(ui.notice('To jest **tylko dla __zarządu serwera__**.', 'err'));
  if (prefiks !== 'm') return null;
  const [key, akcja, ...args] = reszta;
  const m = silnik.wg[key];
  if (!m?.handle) return null;
  const x = g.moduly?.[key];
  if (!x?.wl && (m.wymaga ? m.wymaga.includes(akcja) : true)) return i.reply(ui.notice('Ta funkcja jest teraz **__wyłączona__**.', 'info'));
  return m.handle(i, c, { akcja, args, dane: x?.dane || silnik.wzor(c, m) });
}
async function naInterakcje(i) {
  if (!i.inGuild() || !i.guild) return i.isRepliable() ? i.reply({ content: 'Aurabot działa tylko na serwerach.', flags: 64 }).catch(() => {}) : null;
  let c;
  try {
    if (!db.gotowa()) return await i.reply(require('./style/ui.js').styl().notice('**Baza** ma teraz __przerwę__. Spróbuj **za chwilę**!', 'err'));
    c = await serwery.ctx(i.guild);
    await obsluz(i, c);
    // przycisk ze starej wersji bota – odpowiedź zamiast „Interakcja się nie powiodła”
    return i.replied || i.deferred ? null : await i.reply(c.ui.notice('To jest już **nieaktualne**. Zajrzyj na __nowy panel__!', 'info'));
  } catch (err) {
    if (err.code === 10062) return console.error('⚠️ Interakcja wygasła (bot odpowiedział za późno).');
    const brakPraw = err.code === 50013 || err.code === 50001;
    if (!err.dlaOsoby && !brakPraw) console.error(`⚠️ Błąd (${i.guildId}, ${i.customId || i.commandName}):`, err);
    const { styl } = require('./style/ui.js');
    const ui = c?.ui || styl();
    const odp = ui.notice(err.dlaOsoby || (brakPraw ? '**Brakuje mi** __uprawnień__. Przeciągnij rolę Aurabota **wyżej** i włącz jej __Zarządzanie kanałami__ i __rolami__.' : '**Coś** się __wysypało__. Spróbuj **za chwilę**!'), 'err');
    if (i.deferred || i.replied) return i.editReply(ui.forReply(odp)).catch(() => {});
    return i.isRepliable() ? i.reply(odp).catch(() => {}) : null;
  }
}

// ───────────── zdarzenia → funkcje włączone na danym serwerze ─────────────
const ZDARZENIA = ['messageCreate', 'messageUpdate', 'messageDelete', 'guildMemberAdd', 'guildMemberRemove', 'guildMemberUpdate', 'inviteCreate', 'channelDelete', 'roleDelete', 'guildBanAdd', 'guildBanRemove', 'voiceStateUpdate'];
async function zdarzenie(nazwa, args) {
  const guild = args[0]?.guild || args[1]?.guild;
  if (!guild || !db.gotowa()) return;
  const g = await serwery.daj(guild);
  if (g.blokada) return;
  const chetne = silnik.lista.filter((m) => m.events?.[nazwa] && (m.stale || serwery.dziala(g, m.key)));
  if (!chetne.length) return;
  const c = await serwery.ctx(guild);
  for (const m of chetne) await Promise.resolve(m.events[nazwa](c, ...args)).catch((err) => err.code !== 50013 && err.code !== 50001 && console.error(`⚠️ ${nazwa} (${m.key}, ${guild.id}):`, err.message));
}

// ───────────── automaty co minutę ─────────────
let tickTrwa = false;
let sprzatane = 0;
async function tick(client = klient) {
  if (tickTrwa || !db.gotowa()) return;
  tickTrwa = true;
  try {
    await rownolegle([...client.guilds.cache.values()], 8, async (guild) => {
      if (!guild.available) return;
      const g = await serwery.daj(guild);
      if (g.blokada) return;
      const c = await serwery.ctx(guild);
      for (const m of silnik.lista) if (m.tick && (m.stale || serwery.dziala(c.g, m.key))) await m.tick(c).catch((err) => console.error(`⚠️ Automat (${m.key}, ${guild.id}):`, err.message));
    });
    if (Date.now() - sprzatane > 3600e3) {
      sprzatane = Date.now();
      // bot wyrzucony z serwera ponad 30 dni temu → jego dane znikają
      for (const s of await Serwer.find({ wyszedl: { $lte: new Date(Date.now() - config.usunPoDniach * 864e5) } }).select('_id').lean()) if (!client.guilds.cache.has(s._id)) await usunDane(s._id);
    }
  } catch (err) {
    console.error('⚠️ Automaty:', err.message);
  } finally {
    tickTrwa = false;
  }
}

// ───────────── serwery: wejście i wyjście ─────────────
async function nowySerwer(guild) {
  await serwery.ustaw(guild, { nazwa: guild.name, wyszedl: undefined });
  console.log(`➕ Nowy serwer: ${guild.name} (${guild.memberCount} osób)`);
  const { ui } = await serwery.ctx(guild);
  const moge = (k) => k?.isTextBased?.() && k.permissionsFor(guild.members.me)?.has([P.ViewChannel, P.SendMessages]);
  const k = moge(guild.systemChannel) ? guild.systemChannel : guild.channels.cache.filter((x) => x.type === 0 && moge(x)).first();
  await k?.send(ui.panel({ title: 'Cześć', blocks: [ui.quote('**Masz pomysł** na __swój serwer__? **Opisz** go w kilku słowach, a **__reszta__** zrobi się sama!', ui.e('magia')), ui.cta('**Wpisz** __/caly_design__, żeby od razu **zacząć**!')], banner: await ui.baner('Aurabot', 'magia') })).catch(() => {});
}
async function koniecSerwera(guild) {
  if (!guild.available && guild.unavailable) return; // awaria Discorda, a nie wyjście
  if (db.gotowa()) await Serwer.updateOne({ _id: guild.id }, { wyszedl: new Date() });
  serwery.zapomnij(guild.id);
}

// ───────────── start ─────────────
let zegary = [];
async function gotowy(client) {
  console.log(`✅ Zalogowano jako ${client.user.tag} (${client.guilds.cache.size} serwerów)`);
  const n = await emotki.start(client);
  console.log(`✅ Ikonki: ${n}`);
  for (const guild of client.guilds.cache.values()) {
    const g = await serwery.daj(guild);
    if (g.wyszedl) await serwery.ustaw(guild, { wyszedl: undefined });
  }
  await Serwer.updateMany({ _id: { $nin: [...client.guilds.cache.keys()] }, wyszedl: null }, { wyszedl: new Date() }); // serwery, z których bot wyszedł, gdy był wyłączony
  await komendy.zarejestruj(client).then((ile) => console.log(`✅ Komendy: ${ile}`)).catch((err) => console.error('⚠️ Komendy:', err.message));
  for (const m of silnik.lista) await m.onStart?.(client).catch((err) => console.error(`⚠️ Start (${m.key}):`, err.message));
  zegary.forEach(clearInterval);
  zegary = [setInterval(() => tick(client), 60e3), setInterval(() => status(client), 60e3)];
  zegary.forEach((z) => z.unref?.());
  status(client);
  setTimeout(() => tick(client), 5000).unref?.();
  console.log(`🔗 Dodaj bota na serwer: ${dostep.zaproszenie(client.application.id)}`);
  console.log(`🔮 ${config.name} gotowy!`);
  // w tle: ikonki w kolorach serwerów, potem panele ze starym wyglądem
  const { paleta } = require('./grafika/kolory.js');
  for (const pal of new Set([paleta(config.color), ...[...serwery.pamiec.values()].filter((g) => g.marka?.kolor).map((g) => paleta(g.marka.kolor))])) await emotki.zapewnij(pal);
  for (const guild of client.guilds.cache.values()) {
    await silnik.odswiezWszystkie(guild, true).catch(() => {});
    if (serwery.zPamieci(guild.id)?.moduly?.panelbota && serwery.zPamieci(guild.id).moduly.panelbota.wyglad !== silnik.WYGLAD) await panel.odswiezPanel(guild).then(() => serwery.ustaw(guild, { 'moduly.panelbota.wyglad': silnik.WYGLAD })).catch(() => {});
  }
}
let ktory = 0;
function status(client) {
  const tekst = config.status[(ktory += 1) % config.status.length].replace('{serwery}', client.guilds.cache.size);
  client.user?.setPresence({ activities: [{ name: tekst, type: ActivityType.Custom, state: tekst }], status: 'online' });
}

const PODSTAWOWE = [I.Guilds, I.GuildMessages, I.GuildInvites, I.GuildModeration, I.GuildVoiceStates];
function nowyKlient(intents) {
  const client = new Client({ intents, partials: [Partials.Message, Partials.GuildMember], makeCache: Options.cacheWithLimits({ ...Options.DefaultMakeCacheSettings, MessageManager: 100, ReactionManager: 0, PresenceManager: 0 }) });
  client.on(Events.InteractionCreate, (i) => naInterakcje(i).catch((err) => console.error('⚠️ Interakcja:', err.message)));
  for (const n of ZDARZENIA) client.on(n, (...a) => zdarzenie(n, a).catch((err) => console.error(`⚠️ ${n}:`, err.message)));
  client.on(Events.GuildCreate, (g) => nowySerwer(g).catch((err) => console.error('⚠️ Nowy serwer:', err.message)));
  client.on(Events.GuildDelete, (g) => koniecSerwera(g).catch(() => {}));
  client.on(Events.Error, (err) => console.error('⚠️ Discord:', err.message));
  client.once(Events.ClientReady, () => gotowy(client).catch((err) => console.error('⚠️ Start:', err)));
  return client;
}
let klient = null;
async function zaloguj() {
  klient = nowyKlient([...PODSTAWOWE, I.GuildMembers, I.MessageContent]);
  try {
    await klient.login(process.env.TOKEN);
  } catch (err) {
    if (!/disallowed intents/i.test(err.message)) throw err;
    // bez tych dwóch przełączników projektowanie i panele działają, ale powitania, poziomy i automaty ticketów już nie
    console.error('⚠️ Włącz w Developer Portal → Bot: „Server Members Intent” i „Message Content Intent”, a potem zrestartuj bota. Na razie startuję bez powitań, zaproszeń i poziomów.');
    await klient.destroy().catch(() => {});
    klient = nowyKlient(PODSTAWOWE);
    await klient.login(process.env.TOKEN);
  }
}
const stop = (t) => { console.error(t); process.exit(1); };
async function start() {
  console.log(`▶ Start bota ${config.name}...`);
  const { TOKEN, MONGODB_URI } = process.env;
  if (!TOKEN) stop('❌ Brak tokena! Skopiuj .env.example jako .env i wpisz TOKEN=… (Developer Portal → Bot → Reset Token).');
  if (!MONGODB_URI) stop('❌ Brak bazy! Wpisz w .env MONGODB_URI=… (link z MongoDB Atlas).');
  if (/:(TU_HASLO|TWOJE_?HASLO|<[^>]*>)@/i.test(MONGODB_URI)) stop('❌ Brak hasła do bazy! W .env, w linijce MONGODB_URI, wpisz hasło z MongoDB Atlas.');
  try {
    await db.polacz(MONGODB_URI);
  } catch (err) {
    stop(db.zleHaslo(err) ? '❌ Złe hasło do bazy. Atlas → Database Access → Edit → Edit Password, a potem popraw MONGODB_URI w .env.' : '❌ Baza nie odpowiada. Atlas → Network Access → Add IP Address → Allow Access From Anywhere, a potem zrestartuj bota.');
  }
  console.log(config.ai.klucz ? `✅ AI: ${config.ai.model}` : 'ℹ️ Bez ANTHROPIC_API_KEY bot projektuje z wbudowanych wzorów. Klucz dodasz w .env.');
  try {
    await zaloguj();
  } catch (err) {
    stop(/token/i.test(err.message) ? '❌ Zły token! Developer Portal → Bot → Reset Token, a potem wklej nowy do .env.' : `❌ Discord: ${err.message}`);
  }
}
let koniec = false;
async function zamknij() {
  if (koniec) return;
  koniec = true;
  zegary.forEach(clearInterval);
  grafika.zamknij();
  await klient?.destroy().catch(() => {});
  await db.rozlacz().catch(() => {});
  process.exit(0);
}
process.on('SIGINT', zamknij);
process.on('SIGTERM', zamknij);
process.on('unhandledRejection', (err) => console.error('⚠️ Nieobsłużony błąd:', err));

if (process.env.AURA_TEST) module.exports = { start, zaloguj, tick, nowyKlient, gotowy, naInterakcje, nowySerwer, koniecSerwera, zamknij };
else start();
