// 🌙 Notharis Studio ︲ przyciski, menu, formularze, komendy
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

client.on('interactionCreate', async (interaction) => {
  try {
    await handle(interaction);
  } catch (e) {
    console.error(e);
    if (!interaction.isRepliable()) return;
    const msg = notice('Ups, coś poszło nie tak – spróbuj jeszcze raz!');
    if (interaction.deferred || interaction.replied) interaction.followUp(msg).catch(() => {});
    else interaction.reply(msg).catch(() => {});
  }
});
