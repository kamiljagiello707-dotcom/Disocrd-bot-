// ☁️ MewaStudio ︲ biblioteki (discord.js, fs, path) – wspólne dla wszystkich plików
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const fs = require('fs');
const path = require('path');
const discord = require('discord.js');

const NAZWY = [
  'Client',
  'GatewayIntentBits',
  'ActionRowBuilder',
  'ButtonBuilder',
  'ButtonStyle',
  'StringSelectMenuBuilder',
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
];
const brak = NAZWY.filter((n) => discord[n] === undefined);
if (brak.length) {
  throw new Error(
    `Za stara paczka discord.js (${discord.version}) – brakuje: ${brak.join(', ')}. ` +
      'Usuń folder node_modules oraz package-lock.json na hostingu i zrestartuj (zainstaluje się discord.js 14.28+).',
  );
}

const lib = { fs, path };
for (const n of NAZWY) lib[n] = discord[n];
Object.assign(global, lib);
