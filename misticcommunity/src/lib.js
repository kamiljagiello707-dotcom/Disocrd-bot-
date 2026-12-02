// 🔮 MisticCommunity ˈ discord.js – z node_modules (npm install), a jak go brak, to wbudowany plik vendor/discordjs.js
let discord;
try {
  discord = require('discord.js');
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
  try {
    discord = require('../vendor/discordjs.js');
  } catch {
    console.error('❌ Brak discord.js – wpisz „npm install” w folderze bota (albo wgraj folder vendor/ z paczki).');
    process.exit(1);
  }
}
module.exports = discord;
