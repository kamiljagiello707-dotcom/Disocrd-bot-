// 🌙 Notharis Studio ︲ interakcje: regulamin
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iRegulamin(interaction) {
  // ── regulamin ──
  if (interaction.isButton() && interaction.customId === 'msr_read') return interaction.reply(buildRulesText());
  if (interaction.isButton() && interaction.customId === 'msr_report') return interaction.showModal(buildTicketModal('pomoc'));

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iRegulamin });
