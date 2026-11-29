// Zdarzenia Discorda: start, interakcje, błędy
const client = require('./core/client');
const router = require('./core/router');
const { err } = require('./core/ui');
const { zarejestruj } = require('./komendy');

client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go (link w README).');
  for (const guild of client.guilds.cache.values()) await zarejestruj(guild);
  require('./systemy/sprawdz').odswiezPanel();
  console.log('💡 Panel wyślesz komendą /panel typ: Sprawdź osobę');
});
client.on('guildCreate', zarejestruj);

client.on('interactionCreate', async (i) => {
  try {
    await router.handle(i);
  } catch (e) {
    console.error(`❌ Interakcja ${i.customId || i.commandName}:`, e);
    if (!i.isRepliable?.()) return;
    const msg = err('Coś poszło nie tak – spróbuj jeszcze raz!');
    if (i.deferred || i.replied) i.followUp(msg).catch(() => {});
    else i.reply(msg).catch(() => {});
  }
});

client.on('error', (e) => console.error('⚠️ Błąd klienta Discord:', e.message));
client.on('shardError', (e) => console.error('⚠️ Błąd połączenia z Discordem:', e.message));
client.on('shardDisconnect', () => console.log('🔌 Rozłączono z Discordem – łączę ponownie...'));
client.on('shardResume', () => console.log('🔌 Połączenie wznowione'));
