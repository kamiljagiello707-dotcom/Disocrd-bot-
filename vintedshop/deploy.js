// npm run deploy – ręczna rejestracja komend na wszystkich serwerach bota (normalnie robi to sam przy starcie)
const client = require('./src/core/client');
const { zarejestruj } = require('./src/komendy');
const bot = require('./index.js');

client.once('clientReady', async () => {
  for (const guild of client.guilds.cache.values()) await zarejestruj(client, guild);
  console.log('✅ Gotowe – komendy zarejestrowane.');
  process.exit(0);
});
bot.start();
