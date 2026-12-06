// ❄️ WinterCode︲discord.js – z node_modules (npm install), a jak go brak, to wbudowany plik vendor/discordjs.js
let discord;
try {
  discord = require('discord.js');
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') throw e;
  try {
    discord = require('../vendor/discordjs.js');
  } catch {
    console.error('❌ Brak discord.js – wpisz „npm install” w folderze bota (albo wgraj folder vendor/ z paczki).');
    process.exit(3); // 3 = restart nic nie da (nadzorca nie próbuje w kółko)
  }
}
module.exports = discord;
