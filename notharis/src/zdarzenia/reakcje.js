// 🌙 Notharis Studio ︲ reakcje (panel „Czy jesteśmy legit?”)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

client.on('messageReactionAdd', (reaction, user) => reakcjaCzyLegit(reaction, user, true).catch((e) => console.error('Reakcja:', e.message)));
client.on('messageReactionRemove', (reaction, user) => reakcjaCzyLegit(reaction, user, false).catch((e) => console.error('Reakcja:', e.message)));
