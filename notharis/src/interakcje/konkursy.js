// 🌙 Notharis Studio ︲ interakcje: konkursy
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iKonkursy(interaction) {
  const [tKey, tArg] = (interaction.customId || '').split(':');

  // ── konkursy ──
  if (interaction.isChatInputCommand() && interaction.commandName === 'konkurs') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    return interaction.showModal(buildGiveawayModal());
  }
  if (interaction.isModalSubmit() && interaction.customId === 'msg_m') {
    const endsAt = parseEnd(interaction.fields.getTextInputValue('koniec'));
    const winners = parseInt(interaction.fields.getTextInputValue('ilosc'), 10);
    if (!endsAt || endsAt < Date.now() + 30000) return interaction.reply(notice('Zła data. Wpisz np. `1d 12h`, `30m` albo `30.11.2026 20:00`.'));
    if (!winners || winners < 1 || winners > 50) return interaction.reply(notice('Liczba zwycięzców: od 1 do 50.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = isId(config.channels.konkursy) && (await interaction.guild.channels.fetch(config.channels.konkursy).catch(() => null));
    const ch = target || interaction.channel;
    const g = { id: randomTicketId().slice(0, 6), prize: interaction.fields.getTextInputValue('nagroda'), winners, endsAt, users: [], channelId: ch.id, ended: false };
    const msg = await ch.send(buildGiveaway(g));
    g.messageId = msg.id;
    sys.giveaways[g.id] = g;
    saveSys();
    return interaction.editReply(notice(`Konkurs utworzony: ${msg.url}`, true));
  }
  if (interaction.isButton() && tKey === 'msg_join') {
    const g = sys.giveaways[tArg];
    if (!g || g.ended) return interaction.reply(notice('Ten konkurs już się zakończył.'));
    const i = g.users.indexOf(interaction.user.id);
    if (i === -1) g.users.push(interaction.user.id);
    else g.users.splice(i, 1);
    saveSys();
    await interaction.update(forEdit(buildGiveaway(g)));
    return interaction.followUp(notice(i === -1 ? 'Bierzesz udział w konkursie – powodzenia! 🍀' : 'Wypisano Cię z konkursu.', i === -1));
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iKonkursy });
