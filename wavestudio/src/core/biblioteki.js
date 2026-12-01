// 🌊 WaveStudio ︲ biblioteki (discord.js, fs, path) – wspólne dla wszystkich plików
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const fs = require('fs');
const path = require('path');
// discord.js 14.28.1 jest wbudowany w src/core/discordjs.js (jeden plik) – hosting nie musi nic instalować.
// Gdyby tego pliku zabrakło, bot użyje paczki z node_modules.
let discord;
try {
  discord = require('./discordjs.js');
} catch (e) {
  if (e.code !== 'MODULE_NOT_FOUND') console.error('⚠️ Wbudowany discord.js nie działa – próbuję node_modules:', e.message);
  discord = require('discord.js');
}

const NAZWY = [
  'Client',
  'GatewayIntentBits',
  'ActionRowBuilder',
  'ButtonBuilder',
  'ButtonStyle',
  'StringSelectMenuBuilder',
  'StringSelectMenuOptionBuilder',
  'ModalBuilder',
  'LabelBuilder',
  'TextInputBuilder',
  'TextInputStyle',
  'SlashCommandBuilder',
  'PermissionFlagsBits',
  'REST',
  'Routes',
  'AttachmentBuilder',
  'FileBuilder',
  'ContainerBuilder',
  'TextDisplayBuilder',
  'SeparatorBuilder',
  'SeparatorSpacingSize',
  'SectionBuilder',
  'UserSelectMenuBuilder',
  'FileUploadBuilder',
  'ChannelType',
  'OverwriteType',
  'ThumbnailBuilder',
  'MediaGalleryBuilder',
  'MediaGalleryItemBuilder',
  'MessageFlags',
  'Options',
  'Partials',
];
const brak = NAZWY.filter((n) => discord[n] === undefined);
if (brak.length) {
  throw new Error(
    `Za stara paczka discord.js (${discord.version}) – brakuje: ${brak.join(', ')}. ` +
      'Wgraj na hosting plik src/core/discordjs.js z paczki bota i zrestartuj.',
  );
}

const lib = { fs, path };
for (const n of NAZWY) lib[n] = discord[n];
Object.assign(global, lib);
