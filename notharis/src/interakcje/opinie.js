// 🌙 Notharis Studio ︲ interakcje: opinie
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iOpinie(interaction) {
  if (interaction.isChatInputCommand() && interaction.commandName === 'opinia') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    const numer = interaction.options.getInteger('numer');
    const i = opdb.opinions.findIndex((o) => o.number === numer && o.guildId === interaction.guildId);
    if (i === -1) return interaction.reply(notice(`Nie ma opinii #${pad(numer)}.`));
    const [o] = opdb.opinions.splice(i, 1);
    saveOpinie();
    const ch = await interaction.guild.channels.fetch(o.channelId).catch(() => null);
    if (ch && o.messageId) await ch.messages.delete(o.messageId).catch(() => {});
    return interaction.reply(notice(`Usunięto opinię **#${pad(o.number)}** od <@${o.authorId}>.`, true));
  }

  if (interaction.isButton() && interaction.customId === 'ms_op') {
    if (blOf(interaction.guildId, interaction.user.id)) return interaction.reply(notice('Jesteś na blackliście – nie możesz wystawiać opinii.'));
    const last = opdb.cooldowns[interaction.user.id] || 0;
    const next = last + config.opinions.cooldownMinutes * 60000;
    if (Date.now() < next) return interaction.reply(notice(`Hola, hola! Kolejną opinię wystawisz <t:${Math.floor(next / 1000)}:R> 😉`));
    return interaction.showModal(buildOpinionModal(interaction.guildId));
  }

  if (interaction.isModalSubmit() && interaction.customId === 'ms_opm') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const creatorId = interaction.fields.getStringSelectValues('tworca')[0];
    if (creatorId === interaction.user.id) return interaction.editReply(notice('Ej, samego siebie nie ocenisz 😉'));
    opdb.counter += 1;
    const o = {
      number: opdb.counter,
      guildId: interaction.guildId,
      authorId: interaction.user.id,
      creatorId,
      rating: Number(interaction.fields.getStringSelectValues('ocena')[0]),
      service: interaction.fields.getTextInputValue('usluga'),
      text: interaction.fields.getTextInputValue('tresc'),
      improve: interaction.fields.getTextInputValue('poprawic') || '',
      createdAt: now(),
    };
    const target = isId(config.channels.opinie) && (await interaction.guild.channels.fetch(config.channels.opinie).catch(() => null));
    const ch = target || interaction.channel;
    const avatar = interaction.member?.displayAvatarURL?.({ size: 256, extension: 'png' }) || interaction.user.displayAvatarURL({ size: 256, extension: 'png' });
    const msg = await ch.send(buildOpinion(o, avatar));
    o.channelId = ch.id;
    o.messageId = msg.id;
    opdb.opinions.push(o);
    opdb.cooldowns[interaction.user.id] = Date.now();
    saveOpinie();
    repostSticky(ch, 500);
    bumpCounter(ch, `opinie:${ch.id}`);
    if (config.opinions.notifyCreator && creatorId !== 'zespol') {
      const creator = await client.users.fetch(creatorId).catch(() => null);
      if (creator) await creator.send(buildCreatorNotice(o)).catch(() => {});
    }
    return interaction.editReply(notice(`Dzięki wielkie za opinię! ${OE.dziekujemy}`, true));
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iOpinie });
