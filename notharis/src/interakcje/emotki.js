// 🌙 Notharis Studio ︲ interakcje: /emotki
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iEmotki(interaction) {
  // ── emotki ──
  if (interaction.isChatInputCommand() && interaction.commandName === 'emotki') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    return uploadEmojis(interaction);
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iEmotki });
