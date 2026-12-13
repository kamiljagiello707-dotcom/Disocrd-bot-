// Ręczna rejestracja komend: npm run deploy
// (bot robi to też sam przy starcie, chyba że w .env ustawisz AUTO_DEPLOY_COMMANDS=false)
require('dotenv').config();
const { loadCommands } = require('./src/handlers/commandHandler');
const { deployCommands } = require('./src/handlers/deploy');

const { TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!TOKEN || !CLIENT_ID) {
  console.error('❌ Uzupełnij TOKEN i CLIENT_ID w pliku .env');
  process.exit(1);
}

deployCommands(loadCommands(), { token: TOKEN, clientId: CLIENT_ID, guildId: GUILD_ID }).catch((e) => {
  console.error('❌ Rejestracja komend nieudana:', e.message);
  process.exit(1);
});
