// 🌙 Notharis Studio ︲ interakcje: blacklista
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iBlacklista(interaction) {
  const [blKey, blArg] = (interaction.customId || '').split(':');
  const admin = interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);

  // ── blacklista ──

  if (interaction.isChatInputCommand() && interaction.commandName === 'wystaw_bl') {
    if (!admin) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    return interaction.showModal(buildBlModal());
  }

  if (interaction.isChatInputCommand() && interaction.commandName === 'sprawdz_bl') {
    const u = interaction.options.getUser('osoba');
    const b = blOf(interaction.guildId, u.id);
    return interaction.reply({
      ...simpleBl(
        `${LOGO}${S}${SHOP}™ × Sprawdzenie`,
        b
          ? [
              `${OE.x}${S}<@${u.id}> **jest na blackliście** (\`#${pad(b.number)}\`).`,
              `> ${OE.arrow}${S}**Powód:** \`${clean(b.reason).replace(/\n+/g, ' ')}\``,
              `> ${OE.arrow}${S}**Od:** <t:${b.createdAt}:D>`,
            ]
          : [`${OE.check}${S}<@${u.id}> **nie jest** na blackliście.`],
      ),
      flags: EPH,
    });
  }

  if (interaction.isModalSubmit() && interaction.customId === 'msbl_m') {
    if (!admin) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let userId = '';
    try {
      userId = interaction.fields.getSelectedUsers('user')?.first()?.id || '';
    } catch {
      /* brak wyboru */
    }
    if (!userId) userId = (interaction.fields.getTextInputValue('userid') || '').replace(/\D/g, '');
    if (!isId(userId)) return interaction.editReply(notice('Wybierz użytkownika albo wpisz poprawne ID.'));
    if (userId === interaction.user.id) return interaction.editReply(notice('Nie możesz wystawić blacklisty samemu sobie.'));
    if (blOf(interaction.guildId, userId)) return interaction.editReply(notice(`<@${userId}> jest już na blackliście.`));
    const user = await client.users.fetch(userId).catch(() => null);
    bldb.counter += 1;
    const b = {
      number: bldb.counter,
      guildId: interaction.guildId,
      userId,
      tag: user?.username || 'nieznany',
      avatar: user?.displayAvatarURL({ size: 256, extension: 'png' }) || '',
      reason: interaction.fields.getTextInputValue('powod'),
      proof: interaction.fields.getTextInputValue('dowody') || '',
      by: interaction.user.id,
      byName: interaction.member?.displayName || interaction.user.globalName || interaction.user.username,
      createdAt: now(),
    };
    // screeny: kopiujemy na prywatny kanał dowodów (linki z formularza po czasie wygasają)
    let uploads = null;
    try {
      uploads = interaction.fields.getUploadedFiles('screeny');
    } catch {
      /* brak plików */
    }
    if (uploads?.size) {
      const files = [];
      for (const att of uploads.values()) {
        const res = await fetch(att.url).catch(() => null);
        if (res?.ok) files.push(new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: att.name || 'dowod.png' }));
      }
      const store = files.length && (await getProofChannel(interaction.guild).catch((e) => console.error('Kanał dowodów:', e.message)));
      if (store) {
        const m2 = await store.send({ content: `Dowody do blacklisty #${pad(b.number)} – <@${userId}>`, files, allowedMentions: { parse: [] } });
        b.proofMsg = { channelId: store.id, messageId: m2.id };
      }
    }
    const target = isId(config.channels.blacklista) && (await interaction.guild.channels.fetch(config.channels.blacklista).catch(() => null));
    const ch = target || interaction.channel;
    const msg = await ch.send(buildBlEntry(b));
    b.channelId = ch.id;
    b.messageId = msg.id;
    bldb.entries[`${interaction.guildId}:${userId}`] = b;
    saveBl();
    if (isId(config.blacklist.roleId)) {
      const m = await interaction.guild.members.fetch(userId).catch(() => null);
      if (m) await m.roles.add(config.blacklist.roleId).catch((e) => console.error('Rola blacklisty:', e.message));
    }
    const dmOk = user ? await user.send(buildBlDm(b, interaction.guildId)).then(() => true).catch(() => false) : false;
    console.log(`⛔ Blacklista #${pad(b.number)}: ${b.tag} (${userId})`);
    return interaction.editReply(notice(`Wpisano <@${userId}> na blacklistę (\`#${pad(b.number)}\`): ${msg.url}${dmOk ? '' : '\n-# Nie udało się wysłać PV (zablokowane wiadomości).'}`, true));
  }

  if (interaction.isButton() && blKey === 'msbl_rm') {
    if (!admin) return interaction.reply(notice('Blacklistę może usunąć tylko administracja.'));
    const b = blOf(interaction.guildId, blArg);
    if (!b) return interaction.reply(notice('Ta blacklista została już usunięta.'));
    b.removed = { by: interaction.user.id, at: now(), note: '' };
    await interaction.update(forEdit(buildBlEntry(b)));
    return removeBlacklist(interaction.guild, b, interaction.user.id, '', true);
  }

  if (interaction.isButton() && blKey === 'msbl_pr') {
    if (!admin) return interaction.reply(notice('Dowody może przeglądać tylko administracja.'));
    const b = bldb.entries[`${interaction.guildId}:${blArg}`];
    if (!b) return interaction.reply(notice('Nie znaleziono tego wpisu.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    let urls = [];
    if (b.proofMsg) {
      const ch = await interaction.guild.channels.fetch(b.proofMsg.channelId).catch(() => null);
      const msg = ch && (await ch.messages.fetch(b.proofMsg.messageId).catch(() => null));
      if (msg) urls = [...msg.attachments.values()].filter((a) => /^(image|video)\//.test(a.contentType || '') || /\.(png|jpe?g|gif|webp|mp4|mov)$/i.test(a.name || '')).map((a) => a.url);
    }
    return interaction.editReply(buildProofs(b, urls));
  }

  if (interaction.isButton() && blKey === 'msbl_ap') {
    if (interaction.user.id !== blArg) return interaction.reply(notice('Odwołanie może złożyć tylko osoba z tego wpisu.'));
    const b = blOf(interaction.guildId, blArg);
    if (!b) return interaction.reply(notice('Ta blacklista została już usunięta.'));
    if (b.appealPending) return interaction.reply(notice('Twoje odwołanie czeka już na rozpatrzenie.'));
    const next = (b.lastRejectedAt || 0) + config.blacklist.appealCooldownHours * 3600;
    if (now() < next) return interaction.reply(notice(`Kolejne odwołanie możesz złożyć <t:${next}:R>.`));
    return interaction.showModal(buildAppealModal(blArg));
  }

  if (interaction.isModalSubmit() && blKey === 'msbl_apm') {
    const b = blOf(interaction.guildId, interaction.user.id);
    if (!b || interaction.user.id !== blArg) return interaction.reply(notice('Ta blacklista została już usunięta.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const a = {
      id: shortId(),
      guildId: interaction.guildId,
      userId: interaction.user.id,
      text: interaction.fields.getTextInputValue('tresc'),
      proof: interaction.fields.getTextInputValue('dowody') || '',
      createdAt: now(),
      status: 'pending',
    };
    const ch = await getAppealChannel(interaction.guild).catch((e) => console.error('Kanał odwołań:', e.message));
    if (!ch) return interaction.editReply(notice('Nie udało się wysłać odwołania – skontaktuj się z administracją.'));
    const msg = await ch.send(buildAppeal(a, b));
    a.channelId = ch.id;
    a.messageId = msg.id;
    bldb.appeals[a.id] = a;
    b.appealPending = a.id;
    saveBl();
    return interaction.editReply(notice('Odwołanie zostało wysłane. Decyzję administracji otrzymasz w wiadomości prywatnej.', true));
  }

  if (blKey === 'msbl_acc' || blKey === 'msbl_rej' || blKey === 'msbl_rejm') {
    if (!admin) return interaction.reply(notice('Odwołania rozpatruje tylko administracja.'));
    const a = bldb.appeals[blArg];
    if (!a || a.status !== 'pending') return interaction.reply(notice('To odwołanie zostało już rozpatrzone.'));
    const b = bldb.entries[`${a.guildId}:${a.userId}`];
    if (blKey === 'msbl_rej') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId(`msbl_rejm:${a.id}`)
          .setTitle('Odrzuć odwołanie')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Uzasadnienie decyzji')
              .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setMaxLength(500)),
          ),
      );
    }
    const accepted = blKey === 'msbl_acc';
    const reason = accepted ? '' : interaction.fields.getTextInputValue('powod');
    a.status = accepted ? 'accepted' : 'rejected';
    a.decidedBy = interaction.user.id;
    a.reason = reason;
    if (b) {
      b.appealPending = null;
      if (!accepted) b.lastRejectedAt = now();
    }
    saveBl();
    const status = accepted
      ? `${OE.check}${S}**Uwzględnione** przez <@${interaction.user.id}> • <t:${now()}:f> – blacklista usunięta.`
      : `${OE.x}${S}**Odrzucone** przez <@${interaction.user.id}> • <t:${now()}:f>\n-# Uzasadnienie: ${clean(reason)}`;
    if (interaction.isButton()) await interaction.update(buildAppeal(a, b, status));
    else {
      const msg = interaction.message || (await interaction.channel.messages.fetch(a.messageId).catch(() => null));
      if (msg) await msg.edit(buildAppeal(a, b, status)).catch(() => {});
      await interaction.reply(notice('Odwołanie odrzucone – użytkownik dostał informację na PV.', true));
    }
    if (accepted && b && !b.removed) await removeBlacklist(interaction.guild, b, interaction.user.id, 'Odwołanie uwzględnione');
    if (!accepted) {
      const user = await client.users.fetch(a.userId).catch(() => null);
      if (user) {
        await user
          .send(
            simpleBl(`${LOGO}${S}${SHOP}™ × Odwołanie`, [
              `${OE.x}${S}Twoje odwołanie od blacklisty zostało **rozpatrzone negatywnie**.`,
              `> ${OE.arrow}${S}**Uzasadnienie:** \`${clean(reason).replace(/\n+/g, ' ')}\``,
              `-# ${OE.ostrzezenie}${S}Kolejne odwołanie możesz złożyć za ${config.blacklist.appealCooldownHours} h.`,
            ]),
          )
          .catch(() => {});
      }
    }
    return;
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iBlacklista });
