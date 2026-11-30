// 🌙 Notharis Studio ︲ interakcje: weryfikacja
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iWeryfikacja(interaction) {
  // ── weryfikacja ──
  if (interaction.isButton() && interaction.customId === 'msv_verify') {
    const r = config.roles;
    if (!isId(r.verified)) return interaction.reply(notice('Weryfikacja nie jest jeszcze ustawiona – napisz do administracji.'));
    if (interaction.member.roles.cache.has(r.verified)) return interaction.reply(notice('Jesteś już zweryfikowany! 😉', true));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      await interaction.member.roles.add(r.verified);
    } catch (e) {
      console.error('❌ Weryfikacja:', e.message);
      return interaction.editReply(notice('Nie udało się nadać roli – rola bota musi być wyżej niż „Użytkownik”.'));
    }
    if (isId(r.unverified)) await interaction.member.roles.remove(r.unverified).catch(() => {});
    return interaction.editReply(notice(`Zweryfikowano! Witamy na **${SHOP}** 🎉`, true));
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iWeryfikacja });
