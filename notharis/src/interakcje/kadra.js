// 🌙 Notharis Studio ︲ interakcje: kadra (menu twórców)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iKadra(interaction) {
  if (interaction.isStringSelectMenu() && interaction.customId === 'ms_kadra') {
    const m = kadra.members[`${interaction.guildId}:${interaction.values[0]}`];
    if (!m) {
      await interaction.reply(notice('Ups, tej osoby nie ma już w ekipie.'));
    } else {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const member = await interaction.guild.members.fetch(m.userId).catch(() => null);
      const user = member?.user || (await client.users.fetch(m.userId).catch(() => null));
      const avatar = (member || user)?.displayAvatarURL({ size: 256, extension: 'png' });
      await interaction.editReply(buildCreator(m, avatar));
    }
    return interaction.message.edit(forEdit(buildKadra(interaction.guildId))).catch(() => {});
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iKadra });
