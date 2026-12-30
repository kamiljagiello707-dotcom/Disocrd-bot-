// 🐒 JungleExchange︲discord.js (z czytelnym komunikatem, gdy paczki nie są jeszcze zainstalowane)
let discord;
try {
  discord = require('discord.js');
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
  console.error('❌ Brak paczek – wpisz „npm install” w folderze bota i odpal go jeszcze raz.');
  process.exit(1);
}
module.exports = discord;
