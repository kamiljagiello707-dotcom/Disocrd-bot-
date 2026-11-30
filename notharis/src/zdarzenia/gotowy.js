// 🌙 Notharis Studio ︲ start bota: emotki, komendy, nowe kanały i panele, konkursy, przypomnienia, cennik
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  await syncAppEmojis();
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go.');
  for (const guild of client.guilds.cache.values()) await registerCommands(guild);
  // update Notharis: nowe kanały i panele, przemalowanie starych paneli, nazwa i avatar bota
  await profilBota().catch((e) => console.error('⚠️ Profil bota:', e.message));
  for (const guild of client.guilds.cache.values()) await rebrand(guild);
  // konkursy + przypomnienia w ticketach
  setInterval(() => {
    for (const g of Object.values(sys.giveaways)) if (!g.ended && Date.now() >= g.endsAt) endGiveaway(g).catch((e) => console.error('Konkurs:', e.message));
    checkReminders().catch((e) => console.error('Przypomnienia:', e.message));
    odswiezCennik().catch((e) => console.error('Cennik:', e.message));
    odswiezStatystyki().catch((e) => console.error('Statystyki:', e.message));
    sprawdzDzienne().catch((e) => console.error('Dzienne LC:', e.message));
    sprawdzAnkiety().catch((e) => console.error('Ankiety:', e.message));
    sprawdzMartwe().catch((e) => console.error('Martwe tickety:', e.message));
  }, 30000);
});
client.on('guildCreate', registerCommands);
