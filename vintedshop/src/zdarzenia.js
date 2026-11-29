// Zdarzenia Discorda: start, interakcje, wiadomości, nowe osoby, usunięte kanały, błędy
const client = require('./core/client');
const router = require('./core/router');
const m = require('./core/miejsca');
const { err } = require('./core/ui');
const { zarejestruj } = require('./komendy');

client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go (link w README).');
  for (const guild of client.guilds.cache.values()) await zarejestruj(guild);
  if (!m.setup.data.guildId && client.guilds.cache.size === 1) {
    m.setup.data.guildId = client.guilds.cache.first().id;
    m.setup.save();
  }
  if (!m.kanalId('tickety')) console.log('💡 Serwer nie jest jeszcze ustawiony – wpisz /setup na swoim serwerze.');
  require('./harmonogram').start();
  // panele mogły się zmienić, gdy bot był wyłączony
  require('./systemy/katalog')
    .odswiez()
    .catch(() => {});
});
client.on('guildCreate', zarejestruj);

client.on('interactionCreate', async (i) => {
  try {
    await router.handle(i);
  } catch (e) {
    console.error(`❌ Interakcja ${i.customId || i.commandName}:`, e);
    if (!i.isRepliable?.()) return;
    const msg = err('Ups, coś poszło nie tak – spróbuj jeszcze raz!');
    if (i.deferred || i.replied) i.followUp(msg).catch(() => {});
    else i.reply(msg).catch(() => {});
  }
});

client.on('messageCreate', (msg) => {
  if (msg.author.bot || !msg.guild) return;
  require('./systemy/tickety').aktywnosc(msg);
});

client.on('guildMemberAdd', async (member) => {
  const ch = await m.kanal(member.guild, 'powitania');
  if (ch) ch.send(require('./systemy/regulamin').powitanie(member).msg()).catch((e) => console.error('Powitanie:', e.message));
});

client.on('channelDelete', (ch) => {
  const tk = require('./systemy/tickety');
  const t = tk.db.data.tickets[ch.id];
  if (t && !t.closed) {
    t.closed = true;
    t.closedAt = Math.floor(Date.now() / 1000);
    t.reason = t.reason || 'Kanał usunięty ręcznie';
    tk.db.save();
  }
});

client.on('error', (e) => console.error('⚠️ Błąd klienta Discord:', e.message));
client.on('shardError', (e) => console.error('⚠️ Błąd połączenia z Discordem:', e.message));
client.on('shardDisconnect', () => console.log('🔌 Rozłączono z Discordem – łączę ponownie...'));
client.on('shardResume', () => console.log('🔌 Połączenie wznowione'));
