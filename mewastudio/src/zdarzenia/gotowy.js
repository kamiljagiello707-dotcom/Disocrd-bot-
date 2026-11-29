// ☁️ MewaStudio ︲ start bota: emotki, komendy, konkursy, przypomnienia
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  await syncAppEmojis();
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go.');
  for (const guild of client.guilds.cache.values()) await registerCommands(guild);
  // konkursy + przypomnienia w ticketach
  setInterval(() => {
    for (const g of Object.values(sys.giveaways)) if (!g.ended && Date.now() >= g.endsAt) endGiveaway(g).catch((e) => console.error('Konkurs:', e.message));
    checkReminders().catch((e) => console.error('Przypomnienia:', e.message));
  }, 30000);
});
client.on('guildCreate', registerCommands);
