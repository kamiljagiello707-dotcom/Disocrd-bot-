// 🌊 WaveStudio ︲ Rekrutacja
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                  REKRUTACJA                   │
// ╰──────────────────────────────────────────────╯
const posEmoji = (name) => OE[config.recruit.positions.find((p) => p.name === name)?.emoji] || OE.arrow;
const isRecruiter = (member) =>
  member?.permissions?.has(PermissionFlagsBits.Administrator) || config.recruit.staffRoleIds.some((r) => member?.roles?.cache?.has(r));
// smooth (panele poza ticketami): szare przyciski bez „︲” w jednym rzędzie: [[id, etykieta, emotka], …]
const wierszBtn = (lista) =>
  new ActionRowBuilder().addComponents(lista.map(([id, label, emoji]) => new ButtonBuilder().setCustomId(id).setStyle(ButtonStyle.Secondary).setEmoji(ce(emoji)).setLabel(label)));
const stackBtn = (id, label, emoji) =>
  new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(id).setStyle(ButtonStyle.Secondary).setEmoji(ce(emoji)).setLabel(`${S}${label}`));

function buildRecruitPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Dołącz do zespołu`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.osoba}${S}**Chcesz tworzyć** z nami **montaże**, **grafiki** i **projekty**? Dołącz do zespołu **${SHOP}**!\n` +
        `> **Szukamy**${S}${config.recruit.positions.filter((p) => p.name !== 'Inne').map((p) => `\`${p.name}\``).join(' . ')}\n\n` +
        `> ${OE.olowek}${S}**Kliknij** przycisk __poniżej__ – wybierzesz stanowiska (możesz kilka) i podasz portfolio. **Zarząd** odpisze na tickecie.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(wierszBtn([['msrk_open', 'Złóż podanie', OE.olowek]]));
  const files = addBanner(c, 'rekrutacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Dołącz do zespołu'));
  return { components: [c], files, flags: V2 };
}

function buildRecruitModal() {
  const input = (id, style, placeholder, max = 300) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setMaxLength(max);
  return new ModalBuilder()
    .setCustomId('msrk_m')
    .setTitle('Rekrutacja')
    .addLabelComponents(
      new LabelBuilder()
        .setLabel('Na jakie stanowisko aplikujesz?')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('stanowiska')
            .setPlaceholder('Wybierz stanowiska')
            .setMinValues(1)
            .setMaxValues(config.recruit.positions.length)
            .addOptions(config.recruit.positions.map((p) => ({ label: `${S}${p.name}`, value: p.name, emoji: ce(OE[p.emoji] || OE.arrow) }))),
        ),
      new LabelBuilder().setLabel('Czy masz portfolio? Jeśli tak – jakie?').setTextInputComponent(input('portfolio', TextInputStyle.Paragraph, 'Link do portfolio / prac')),
      new LabelBuilder().setLabel('Doświadczenie / o sobie').setTextInputComponent(input('omnie', TextInputStyle.Paragraph, 'Napisz coś o sobie i swoim doświadczeniu', 800)),
      new LabelBuilder().setLabel('Ile czasu tygodniowo możesz poświęcić?').setTextInputComponent(input('czas', TextInputStyle.Short, 'np. 15 godzin', 60)),
    );
}

function buildRecruitSummary(t) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Podsumowanie Ticketa`));
  c.addSeparatorComponents(sep());
  const userInfo = text(
    `### ${OE.osoba}${S}Informacje o Użytkowniku:\n` +
      `> - ${OE.arrow}${S}**Ping:** <@${t.userId}>\n` +
      `> - ${OE.arrow}${S}**TAG:** \`${clean(t.tag)}\`\n` +
      `> - ${OE.arrow}${S}**ID Użytkownika:** \`${t.userId}\``,
  );
  if (t.avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(userInfo).setThumbnailAccessory(new ThumbnailBuilder().setURL(t.avatar)));
  else c.addTextDisplayComponents(userInfo);
  c.addSeparatorComponents(sep());
  const a = t.answers;
  c.addTextDisplayComponents(
    text(
      `### ${OE.info}${S}Podanie do Zespołu:\n` +
        `> - ${OE.arrow}${S}**ID Ticketa:** \`${t.id}\`\n` +
        `> - ${OE.arrow}${S}**Kategoria Ticketa:** \`Rekrutacja\`\n` +
        `> - ${OE.arrow}${S}**Na jakie stanowisko aplikujesz?** ${a.positions.map((p) => `\`${p}\``).join(' ')}\n` +
        `> - ${OE.arrow}${S}**Czy masz portfolio? Jeśli tak – jakie?** \`${clean(a.portfolio).replace(/\n+/g, ' ')}\`\n` +
        `> - ${OE.arrow}${S}**Doświadczenie / o sobie:** \`${clean(a.about).replace(/\n+/g, ' ')}\`\n` +
        `> - ${OE.arrow}${S}**Ile czasu tygodniowo możesz poświęcić?** \`${clean(a.time)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    stackBtn('msrk_close', 'Zamknij Ticketa', OE.x),
    stackBtn('msrk_set', 'Ustawienia Ticketa', OE.ustawienia),
    stackBtn('msrk_claim', 'Przejmij Ticketa', OE.klodka),
    stackBtn('msrk_acc', 'Przyjmij do zespołu', OE.serce),
  );
  const files = addBanner(c, 'rekrutacja');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Podsumowanie Ticketa'));
  return { components: [c], files, flags: V2 };
}

function rkPanel(title, lines, footer = 'Rekrutacja') {
  const c = newContainer();
  c.addTextDisplayComponents(head(title));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(footer));
  return { components: [c], flags: V2 };
}

function buildNewPosition(t, position) {
  return rkPanel(
    `${LOGO}${S}${SHOP}™ × Nowe Stanowisko`,
    [
      `### ${OE.gwiazda}${S}Gratulacje, ${clean(t.name)}!`,
      `> ${posEmoji(position)}${S}Masz nowe stanowisko w **${SHOP}**: **${position}**. Powodzenia w nowej roli!`,
      `> ${OE.arrow}${S}Od teraz jesteś widoczny w panelu **Nasza Kadra** – klienci zobaczą Twoje realizacje i opinie.`,
    ],
    'Zespół',
  );
}

async function getRecruitCategory(guild) {
  if (isId(config.recruit.categoryId)) {
    const c = await guild.channels.fetch(config.recruit.categoryId).catch(() => null);
    if (c) return c;
  }
  const all = await guild.channels.fetch();
  const found = all.find((c) => c && c.type === ChannelType.GuildCategory && c.name === nazwaKategorii('Rekrutacja'));
  if (found) return found;
  return guild.channels.create({
    name: nazwaKategorii('Rekrutacja'),
    type: ChannelType.GuildCategory,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ManageChannels] },
      ...config.recruit.staffRoleIds.filter(isId).map((id) => ({ id, type: OverwriteType.Role, allow: [PermissionFlagsBits.ViewChannel] })),
    ],
  });
}

const RK_VIEW = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.EmbedLinks,
];

async function createRecruitTicket(interaction) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const guild = interaction.guild;
  const open = Object.values(rkdb.tickets).find((t) => !t.closed && t.userId === interaction.user.id && t.guildId === guild.id);
  if (open && (await guild.channels.fetch(open.channelId).catch(() => null))) {
    return interaction.editReply(notice(`Masz już otwarte podanie: <#${open.channelId}>`));
  }
  const positions = interaction.fields.getStringSelectValues('stanowiska');
  const parent = await getRecruitCategory(guild).catch((e) => console.error('Kategoria rekrutacji:', e.message));
  const slug = interaction.user.username.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || interaction.user.id;
  const channel = await guild.channels.create({
    name: `${nazwaKanalu('💼', 'rekrutacja')}${NK().laczenie}${slug}`,
    type: ChannelType.GuildText,
    ...(parent ? { parent: parent.id } : {}),
    topic: `Rekrutacja • ${interaction.user.username} (${interaction.user.id}) • ${positions.join(', ')}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [...RK_VIEW, PermissionFlagsBits.ManageChannels] },
      { id: interaction.user.id, type: OverwriteType.Member, allow: RK_VIEW },
      ...config.recruit.staffRoleIds.filter(isId).map((id) => ({ id, type: OverwriteType.Role, allow: RK_VIEW })),
    ],
  });
  const t = {
    id: Array.from({ length: 8 }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random() * 32)]).join(''),
    guildId: guild.id,
    channelId: channel.id,
    userId: interaction.user.id,
    tag: interaction.user.username,
    name: interaction.member?.displayName || interaction.user.globalName || interaction.user.username,
    avatar: interaction.member?.displayAvatarURL?.({ size: 256, extension: 'png' }) || interaction.user.displayAvatarURL({ size: 256, extension: 'png' }),
    answers: {
      positions,
      portfolio: interaction.fields.getTextInputValue('portfolio'),
      about: interaction.fields.getTextInputValue('omnie'),
      time: interaction.fields.getTextInputValue('czas'),
    },
    createdAt: now(),
  };
  rkdb.tickets[channel.id] = t;
  saveRk();
  await channel.send({ ...buildRecruitSummary(t), allowedMentions: { users: [t.userId] } });
  if (config.recruit.staffRoleIds.length) {
    channel
      .send({ content: config.recruit.staffRoleIds.map((r) => `<@&${r}>`).join(' '), allowedMentions: { roles: config.recruit.staffRoleIds } })
      .then((m) => setTimeout(() => m.delete().catch(() => {}), 1500))
      .catch(() => {});
  }
  console.log(`💼 Nowe podanie ${t.id}: ${t.tag} (${positions.join(', ')})`);
  return interaction.editReply(notice(`Ticket został utworzony: <#${channel.id}>`, true));
}

async function acceptRecruit(interaction, t, position) {
  const key = `${t.guildId}:${t.userId}`;
  const prev = kadra.members[key];
  const roles = prev ? [...new Set([...prev.role.split(', '), position])].join(', ') : position;
  kadra.members[key] = { guildId: t.guildId, userId: t.userId, name: t.name, role: roles, since: prev?.since || now(), status: 'Aktywny' };
  saveKadra();
  (t.accepted ||= []).push(position);
  saveRk();
  const roleId = config.recruit.positions.find((p) => p.name === position)?.roleId;
  if (isId(roleId)) {
    const m = await interaction.guild.members.fetch(t.userId).catch(() => null);
    if (m) await m.roles.add(roleId).catch((e) => console.error('Rola stanowiska:', e.message));
  }
  await refreshKadraPanels(interaction.guild).catch(() => {});
  const ch = await interaction.guild.channels.fetch(t.channelId).catch(() => null);
  if (ch) await ch.send({ ...buildNewPosition(t, position), allowedMentions: { users: [t.userId] } }).catch(() => {});
  const user = await client.users.fetch(t.userId).catch(() => null);
  if (user) await user.send(buildNewPosition(t, position)).catch(() => {});
}

Object.assign(global, { posEmoji, isRecruiter, wierszBtn, stackBtn, buildRecruitPanel, buildRecruitModal, buildRecruitSummary, rkPanel, buildNewPosition, getRecruitCategory, RK_VIEW, createRecruitTicket, acceptRecruit });
