// 🌙 Notharis Studio ︲ start bota: emotki, komendy, nowe kanały i panele, konkursy, przypomnienia, cennik
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// tylko nasze serwery – jak ktoś doda bota gdzie indziej, bot od razu wychodzi
const dozwolonySerwer = (guild) => {
  const lista = (config.dozwoloneSerwery || []).filter(isId);
  return !lista.length || lista.includes(guild.id);
};
async function pilnujSerwera(guild) {
  if (dozwolonySerwer(guild)) return true;
  console.log(`⛔ Obcy serwer „${guild.name}” (${guild.id}) – bot wychodzi (dozwoloneSerwery w config.js)`);
  await guild.leave().catch((e) => console.error('⚠️ Wyjście z serwera:', e.message));
  return false;
}

client.once('clientReady', async () => {
  console.log(`✅ Zalogowano jako ${client.user.tag}`);
  for (const guild of [...client.guilds.cache.values()]) await pilnujSerwera(guild);
  await syncAppEmojis();
  if (!client.guilds.cache.size) console.log('⚠️ Bot nie jest na żadnym serwerze – zaproś go.');
  for (const guild of client.guilds.cache.values()) if (dozwolonySerwer(guild)) await registerCommands(guild);
  // update Notharis: nowe kanały i panele, przemalowanie starych paneli, nazwa i avatar bota
  await profilBota().catch((e) => console.error('⚠️ Profil bota:', e.message));
  for (const guild of client.guilds.cache.values()) if (dozwolonySerwer(guild)) await rebrand(guild);
  // konkursy + przypomnienia w ticketach
  setInterval(() => {
    for (const g of Object.values(sys.giveaways)) if (!g.ended && Date.now() >= g.endsAt) endGiveaway(g).catch((e) => console.error('Konkurs:', e.message));
    checkReminders().catch((e) => console.error('Przypomnienia:', e.message));
    odswiezCennik().catch((e) => console.error('Cennik:', e.message));
    odswiezStatystyki().catch((e) => console.error('Statystyki:', e.message));
    sprawdzDzienne().catch((e) => console.error('Dzienne LC:', e.message));
    sprawdzAnkiety().catch((e) => console.error('Ankiety:', e.message));
    sprawdzMartwe().catch((e) => console.error('Martwe tickety:', e.message));
    odswiezPaneleZarzadu().catch((e) => console.error('Panele zarządu:', e.message));
    sprawdzDropy().catch((e) => console.error('Dropy:', e.message));
    sprawdzRekrutacjeAdm().catch((e) => console.error('Rekrutacja ADM:', e.message));
  }, 30000);
});
client.on('guildCreate', async (guild) => {
  if (await pilnujSerwera(guild)) await registerCommands(guild);
});

Object.assign(global, { dozwolonySerwer, pilnujSerwera });
