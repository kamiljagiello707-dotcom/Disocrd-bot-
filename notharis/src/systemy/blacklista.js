// 🌙 Notharis Studio ︲ Blacklista
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                  BLACKLISTA                   │
// ╰──────────────────────────────────────────────╯
const BLC = () => config.blacklist.color;
const shortId = () => Math.random().toString(36).slice(2, 8).toUpperCase();

function buildBlModal() {
  return new ModalBuilder()
    .setCustomId('msbl_m')
    .setTitle('Wystaw Blacklistę')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Użytkownik')
        .setDescription('Wybierz osobę z serwera albo wpisz jej ID poniżej')
        .setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('user').setRequired(false).setMaxValues(1)),
      new LabelBuilder()
        .setLabel('ID użytkownika')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('userid').setStyle(TextInputStyle.Short).setPlaceholder('np. 123456789012345678').setRequired(false).setMaxLength(20),
        ),
      new LabelBuilder()
        .setLabel('Powód')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setPlaceholder('np. Brak płatności za zrealizowane zlecenie').setMaxLength(500),
        ),
      new LabelBuilder()
        .setLabel('Dowody – screeny')
        .setDescription('Wgraj zdjęcia z dowodami (do 10)')
        .setFileUploadComponent(new FileUploadBuilder().setCustomId('screeny').setRequired(false).setMaxValues(10)),
      new LabelBuilder()
        .setLabel('Dowody – linki / opis')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('dowody').setStyle(TextInputStyle.Paragraph).setPlaceholder('Opcjonalnie – linki do nagrań, opis').setRequired(false).setMaxLength(500),
        ),
    );
}

const blButton = (id, label, emoji, style = ButtonStyle.Secondary) =>
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(id).setStyle(style).setEmoji(ce(emoji)).setLabel(`${S}${label}`));

// wpis na blackliście – układ jak na wzorze: dane z avatarem obok, 3 przyciski pod sobą, baner, stopka
function buildBlEntry(b) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Blacklista`));
  c.addSeparatorComponents(sep());
  const info = text(
    `> ${OE.arrow}${S}**Ping:** <@${b.userId}>\n` +
      `> ${OE.arrow}${S}**ID:** \`${b.userId}\`\n` +
      `> ${OE.arrow}${S}**Data:** <t:${b.createdAt}:F>\n` +
      `> ${OE.arrow}${S}**Powód:** \`${clean(b.reason).replace(/\n+/g, ' ')}\``,
  );
  if (b.avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(b.avatar)));
  else c.addTextDisplayComponents(info);
  c.addSeparatorComponents(sep());
  if (b.removed) {
    c.addTextDisplayComponents(
      text(`${OE.check}${S}**Blacklista usunięta** przez <@${b.removed.by}> • <t:${b.removed.at}:f>` + (b.removed.note ? `\n-# ${OE.tarcza}${S}${clean(b.removed.note)}` : '')),
    );
    c.addActionRowComponents(blButton(`msbl_pr:${b.userId}`, 'Sprawdź Dodane Dowody', OE.info));
  } else {
    c.addActionRowComponents(
      blButton(`msbl_rm:${b.userId}`, 'Usuń z Blacklisty', OE.x),
      blButton(`msbl_pr:${b.userId}`, 'Sprawdź Dodane Dowody', OE.info),
      blButton(`msbl_ap:${b.userId}`, 'Odwołaj Się', OE.pytajnik),
    );
  }
  const files = addBanner(c, 'blacklista');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Blacklista #${pad(b.number)} | Wystawione przez: ${clean(b.byName || 'administracja')}`));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

// podgląd dowodów (dla administracji) – screeny w galerii na dole
function buildProofs(b, urls) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Dowody`));
  c.addSeparatorComponents(sep());
  const lines = [`> ${OE.arrow}${S}Dowody dodane do wpisu o <@${b.userId}>.`];
  if (b.proof) lines.push(`> ${OE.lupa}${S}${clean(b.proof).replace(/\n+/g, ' ')}`);
  if (!urls.length && !b.proof) lines[0] = `> ${OE.arrow}${S}Do wpisu o <@${b.userId}> nie dodano żadnych dowodów.`;
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Dowody'));
  if (urls.length) c.addMediaGalleryComponents(new MediaGalleryBuilder().addItems(...urls.slice(0, 10).map((u) => new MediaGalleryItemBuilder().setURL(u))));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

async function getProofChannel(guild) {
  if (isId(config.channels.dowody)) {
    const ch = await guild.channels.fetch(config.channels.dowody).catch(() => null);
    if (ch) return ch;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === ChannelType.GuildText && c.name === nazwaKanalu('📁', 'dowody-bl'));
  if (found) return found;
  return guild.channels.create({
    name: nazwaKanalu('📁', 'dowody-bl'),
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] },
    ],
  });
}

// PV dla osoby z blacklisty
function buildBlDm(b, guildId) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Blacklista`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.x}${S}Zostałeś wpisany na **blacklistę ${SHOP}**. Do odwołania współpraca z Tobą jest zablokowana.\n` +
        `> ${OE.arrow}${S}**Powód:** \`${clean(b.reason).replace(/\n+/g, ' ')}\`\n` +
        `> ${OE.arrow}${S}**Data:** <t:${b.createdAt}:F>\n` +
        `-# ${OE.ostrzezenie}${S}Jeśli uważasz, że to pomyłka, możesz złożyć odwołanie pod wpisem na blackliście.`,
    ),
  );
  if (b.channelId && b.messageId) {
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setStyle(ButtonStyle.Link)
          .setURL(`https://discord.com/channels/${guildId}/${b.channelId}/${b.messageId}`)
          .setEmoji(ce(OE.tarcza))
          .setLabel(`${S}Przejdź do wpisu`),
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Blacklista'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function simpleBl(title, lines, footer = 'Blacklista') {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(title));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(footer));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildAppealModal(userId) {
  return new ModalBuilder()
    .setCustomId(`msbl_apm:${userId}`)
    .setTitle('Odwołanie od Blacklisty')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Dlaczego mamy usunąć Twoją blacklistę?')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('tresc').setStyle(TextInputStyle.Paragraph).setPlaceholder('Opisz rzeczowo swoją sytuację').setMinLength(20).setMaxLength(1000),
        ),
      new LabelBuilder()
        .setLabel('Dowody / dodatkowe informacje')
        .setTextInputComponent(
          new TextInputBuilder().setCustomId('dowody').setStyle(TextInputStyle.Paragraph).setPlaceholder('Opcjonalnie – linki do screenów').setRequired(false).setMaxLength(500),
        ),
    );
}

function buildAppeal(a, b, status) {
  const c = newContainer(BLC());
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Odwołanie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.arrow}${S}**Użytkownik:** <@${a.userId}> \`${clean(b?.tag || '')}\`\n` +
        `> ${OE.arrow}${S}**Blacklista:** \`#${pad(b?.number || 0)}\` • <t:${b?.createdAt || now()}:D>\n` +
        `> ${OE.arrow}${S}**Powód blacklisty:** \`${clean(b?.reason || '?').replace(/\n+/g, ' ')}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.lupa}${S}**__Treść odwołania__**\n> ${clean(a.text).replace(/\n+/g, ' ')}` +
        (a.proof ? `\n${OE.lupa}${S}**__Dowody__**\n> ${clean(a.proof).replace(/\n+/g, ' ')}` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  if (status) c.addTextDisplayComponents(text(status));
  else {
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`msbl_acc:${a.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`${S}Uwzględnij i usuń BL`),
        new ButtonBuilder().setCustomId(`msbl_rej:${a.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`${S}Odrzuć`),
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Odwołanie ${a.id}`));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

async function getAppealChannel(guild) {
  if (isId(config.channels.odwolania)) {
    const ch = await guild.channels.fetch(config.channels.odwolania).catch(() => null);
    if (ch) return ch;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === ChannelType.GuildText && c.name === nazwaKanalu('⚖️', 'odwołania-bl'));
  if (found) return found;
  return guild.channels.create({
    name: nazwaKanalu('⚖️', 'odwołania-bl'),
    type: ChannelType.GuildText,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles] },
    ],
  });
}

// zdejmuje blacklistę: edytuje wpis, zdejmuje rolę, wysyła PV
async function removeBlacklist(guild, b, byId, note, skipEdit = false) {
  b.removed = { by: byId, at: now(), note: note || '' };
  saveBl();
  if (!skipEdit) {
    const ch = b.channelId && (await guild.channels.fetch(b.channelId).catch(() => null));
    const msg = ch && (await ch.messages.fetch(b.messageId).catch(() => null));
    if (msg) await msg.edit(forEdit(buildBlEntry(b))).catch(() => {});
  }
  if (isId(config.blacklist.roleId)) {
    const m = await guild.members.fetch(b.userId).catch(() => null);
    if (m) await m.roles.remove(config.blacklist.roleId).catch(() => {});
  }
  const user = await client.users.fetch(b.userId).catch(() => null);
  if (user) {
    await user
      .send(simpleBl(`${LOGO}${S}${SHOP}™ × Blacklista`, [`${OE.check}${S}Twoja blacklista w **${SHOP}** została **usunięta**. Współpraca z Tobą jest ponownie możliwa.`]))
      .catch(() => {});
  }
}

Object.assign(global, { BLC, shortId, buildBlModal, blButton, buildBlEntry, buildProofs, getProofChannel, buildBlDm, simpleBl, buildAppealModal, buildAppeal, getAppealChannel, removeBlacklist });
