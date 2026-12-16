// Start bota: .env → baza → moduły → logowanie. Ctrl+C zamyka wszystko porządnie.
require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Events } = require('discord.js');
const db = require('./db');
const bot = require('./bot');

if (!process.env.TOKEN) {
  console.error('[bot] Brak TOKEN w .env – skopiuj .env.example do .env i uzupełnij.');
  process.exit(1);
}

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.Channel],
});

bot.zaladujModuly();
bot.podlaczZdarzenia(client);
client.once(Events.ClientReady, () => bot.poStarcie(client).catch((err) => console.error('[bot] start:', err)));

process.on('unhandledRejection', (err) => console.error('[bot] unhandledRejection:', err));

let zamykanie = false;
async function zamknij(sygnal) {
  if (zamykanie) return;
  zamykanie = true;
  console.log(`[bot] ${sygnal} – zamykam...`);
  bot.stop();
  await client.destroy().catch(() => {});
  await db.rozlacz();
  process.exit(0);
}
process.on('SIGINT', () => zamknij('SIGINT'));
process.on('SIGTERM', () => zamknij('SIGTERM'));

(async () => {
  try {
    await db.polacz(process.env.MONGODB_URI);
    await client.login(process.env.TOKEN);
  } catch (err) {
    console.error(`[bot] nie wystartowałem: ${err.message.replace(/\/\/[^@/]*@/g, '//***@')}`);
    process.exit(1);
  }
})();
