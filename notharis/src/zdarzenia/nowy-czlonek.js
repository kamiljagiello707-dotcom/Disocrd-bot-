// 🌙 Notharis Studio ︲ nowa osoba na serwerze (rola + powitanie)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

client.on('guildMemberAdd', async (member) => {
  if (isId(config.roles.unverified)) await member.roles.add(config.roles.unverified).catch(() => {});
  const ch = isId(config.channels.powitania) && (await member.guild.channels.fetch(config.channels.powitania).catch(() => null));
  if (ch) await ch.send(buildWelcome(member)).catch((e) => console.error('Powitanie:', e.message));
});
