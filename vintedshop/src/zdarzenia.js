// Zdarzenia Discorda + harmonogram (co 30 s: przypomnienia w ticketach, własne przypomnienia,
// wygasłe blacklisty, koniec konkursów)
const client = require('./core/client');
const router = require('./core/router');
const m = require('./core/miejsca');
const { err } = require('./ui/panel');
const { zarejestruj } = require('./komendy');

const ZADANIA = [
  ['Tickety', () => require('./moduly/tickety').sprawdzTickety()],
  ['Przypomnienia', () => require('./moduly/przypomnienia').sprawdz()],
  ['Blacklista', () => require('./moduly/blacklista').sprawdzWygasle()],
  ['Konkursy', () => require('./moduly/konkursy').sprawdz()],
];
let trwa = false;
async function tick() {
  if (trwa) return;
  trwa = true;
  for (const [nazwa, fn] of ZADANIA) {
    try {
      await fn();
    } catch (e) {
      console.error(`⚠️ Harmonogram (${nazwa}):`, e.message);
    }
  }
  trwa = false;
}

client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go (link w README).');
  for (const guild of client.guilds.cache.values()) await zarejestruj(client, guild);
  if (!m.setup.data.guildId && client.guilds.cache.size === 1) {
    m.setup.data.guildId = client.guilds.cache.first().id;
    m.setup.save();
  }
  if (!m.kanalId('tickety')) console.log('💡 Serwer nie jest jeszcze ustawiony – wpisz /setup na swoim serwerze.');
  setInterval(tick, 30000);
  setTimeout(tick, 5000);
  require('./moduly/katalog')
    .odswiez()
    .catch(() => {});
});
client.on('guildCreate', (g) => zarejestruj(client, g));

client.on('interactionCreate', async (i) => {
  try {
    await router.handle(i);
  } catch (e) {
    console.error(`❌ Interakcja ${i.customId || i.commandName}:`, e);
    if (!i.isRepliable?.()) return;
    const msg = err('Ups, **coś się wysypało** 😬 Spróbuj __za chwilę__, a jak dalej nie działa – pisz na ticket.');
    if (i.deferred || i.replied) i.followUp(msg).catch(() => {});
    else i.reply(msg).catch(() => {});
  }
});

client.on('messageCreate', (msg) => {
  if (msg.author.bot || !msg.guild) return;
  require('./moduly/tickety').aktywnosc(msg);
  require('./moduly/legit')
    .wiadomosc(msg)
    .catch((e) => console.error('Legit:', e.message));
});

client.on('guildMemberAdd', async (member) => {
  const ch = await m.kanal(member.guild, 'powitania');
  if (ch) ch.send(require('./moduly/witaj').powitanie(member).msg()).catch((e) => console.error('Powitanie:', e.message));
});

client.on('channelDelete', (ch) => {
  const tk = require('./moduly/tickety');
  const t = tk.db.data.tickets[ch.id];
  if (t && !t.closed) {
    t.closed = true;
    t.reason = t.reason || 'Kanał usunięty ręcznie';
    tk.db.save();
  }
});

client.on('error', (e) => console.error('⚠️ Błąd klienta Discord:', e.message));
client.on('shardError', (e) => console.error('⚠️ Błąd połączenia z Discordem:', e.message));
client.on('shardDisconnect', () => console.log('🔌 Rozłączono z Discordem – łączę ponownie...'));
client.on('shardResume', () => console.log('🔌 Połączenie wznowione'));

module.exports = { tick };
