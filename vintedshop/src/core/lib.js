// discord.js 14.28.1 jest wbudowany w discordjs.js (jeden plik) – hosting nic nie instaluje.
// Gdyby tego pliku zabrakło, bot użyje paczki z node_modules.
let discord;
try {
  discord = require('./discordjs.js');
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') console.error('⚠️ Wbudowany discord.js nie działa – próbuję node_modules:', e.message);
  discord = require('discord.js');
}

const potrzebne = ['ContainerBuilder', 'LabelBuilder', 'FileUploadBuilder', 'SectionBuilder', 'MediaGalleryBuilder'];
const brak = potrzebne.filter((n) => !discord[n]);
if (brak.length) throw new Error(`Za stary discord.js (${discord.version}) – brakuje: ${brak.join(', ')}. Wgraj plik src/core/discordjs.js z paczki bota.`);

module.exports = discord;
