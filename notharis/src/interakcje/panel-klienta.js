// 🌙 Notharis Studio ︲ interakcje: Panel Klienta
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iPanelKlienta(interaction) {
  if (interaction.isStringSelectMenu() && interaction.customId === 'ms_panel') {
    const v = interaction.values[0];
    const payload =
      v === 'wydane' ? buildSpent(interaction.user.id, interaction.guildId) : v === 'zlecenia' ? buildMojeZlecenia(interaction.user.id, interaction.guildId) : v === 'poziom' ? buildPoziom(interaction.user.id, interaction.guildId) : buildHistory(interaction.user.id, interaction.guildId);
    await interaction.reply(payload);
    // reset wyboru w menu, żeby dało się wybrać tę samą opcję jeszcze raz
    return interaction.message.edit(forEdit(buildPanel())).catch(() => {});
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iPanelKlienta });
