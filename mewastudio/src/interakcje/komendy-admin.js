// ☁️ MewaStudio ︲ interakcje: /panel i /kadra
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iKomendyAdmin(interaction) {
  if (interaction.isChatInputCommand() && interaction.commandName === 'panel') {
    const key = interaction.options.getString('typ');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const target = config.channels[key];
    const ch = (isId(target) && (await interaction.guild.channels.fetch(target).catch(() => null))) || interaction.channel;
    const msg = await ch.send(PANELS[key].build(interaction.guildId));
    if (key === 'kadra') {
      kadra.panels.push({ guildId: interaction.guildId, channelId: ch.id, messageId: msg.id });
      saveKadra();
    }
    if (key === 'opinie') {
      opdb.sticky[ch.id] = msg.id;
      saveOpinie();
    }
    if (key === 'legit') {
      sys.sticky[ch.id] = msg.id;
      saveSys();
    }
    return interaction.editReply(notice(`Wysłano **${PANELS[key].name}** na <#${ch.id}>!`, true));
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'kadra') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    const user = interaction.options.getUser('osoba');
    const key = `${interaction.guildId}:${user.id}`;
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    if (interaction.options.getSubcommand() === 'dodaj') {
      const odRaw = interaction.options.getString('od');
      const since = odRaw ? parseDate(odRaw) : now();
      if (!since) return interaction.editReply(notice('Zła data – wpisz w formacie `dd.mm.rrrr`, np. `01.11.2026`.'));
      const member = await interaction.guild.members.fetch(user.id).catch(() => null);
      kadra.members[key] = {
        guildId: interaction.guildId,
        userId: user.id,
        name: member?.displayName || user.globalName || user.username,
        role: interaction.options.getString('stanowisko'),
        since,
        status: kadra.members[key]?.status || 'Aktywny',
      };
      saveKadra();
      await refreshKadraPanels(interaction.guild);
      return interaction.editReply(notice(`Dodano <@${user.id}> do kadry jako **${clean(kadra.members[key].role)}**.`, true));
    }
    if (!kadra.members[key]) return interaction.editReply(notice(`<@${user.id}> nie jest w kadrze.`));
    delete kadra.members[key];
    saveKadra();
    await refreshKadraPanels(interaction.guild);
    return interaction.editReply(notice(`Usunięto <@${user.id}> z kadry.`, true));
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iKomendyAdmin });
