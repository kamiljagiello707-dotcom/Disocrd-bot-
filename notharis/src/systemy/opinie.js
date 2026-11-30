// 🌙 Notharis Studio ︲ Opinie
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                    OPINIE                     │
// ╰──────────────────────────────────────────────╯
const stars = (n) => '⭐'.repeat(Number(n) || 0) + ` \`${n}/5\``;

function buildOpinionPanel(guildId) {
  const all = opdb.opinions.filter((o) => o.guildId === guildId);
  const avg = all.length ? all.reduce((s, o) => s + o.rating, 0) / all.length : 0;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Opinie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.serce}${S}**Wystawiając** nam __opinię__ dajesz **innym** znać, co Cię u nas __**zadowoliło**__! Będziemy **super** __wdzięczni__ za każdą __**wystawioną**__ opinię – to buduje __zaufanie__ do **${SHOP}**!\n\n` +
        `> ${OE.arrow}${S}**Kliknij** przycisk __poniżej__, aby **wystawić** opinię!` +
        (all.length ? `\n> ${OE.statystyki}${S}Średnia ocena studia: ${'⭐'.repeat(Math.round(avg))} \`${avg.toFixed(1)}/5\` • opinii: \`${all.length}\`` : ''),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('ms_op').setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.olowek)).setLabel(`${S}Kliknij, aby wystawić opinię!`),
    ),
  );
  const files = addBanner(c, 'opinie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Opinie'));
  return { components: [c], files, flags: V2 };
}

function buildOpinionModal(guildId) {
  const team = staffList(guildId).slice(0, 24);
  const creator = new StringSelectMenuBuilder()
    .setCustomId('tworca')
    .setPlaceholder('Wybierz twórcę')
    .addOptions(
      ...team.map((m) => ({ label: m.name.slice(0, 100), value: m.userId, description: m.role.slice(0, 100), emoji: ce(OE.osoba) })),
      { label: `Cały zespół ${SHOP}`, value: 'zespol', emoji: ce(OE.members) },
    );
  const rating = new StringSelectMenuBuilder()
    .setCustomId('ocena')
    .setPlaceholder('Wybierz ocenę')
    .addOptions([5, 4, 3, 2, 1].map((n) => ({ label: `${'⭐'.repeat(n)} (${n}/5)`, value: String(n) })));
  const input = (id, style, placeholder, required = true, max = 100) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setRequired(required).setMaxLength(max);
  return new ModalBuilder()
    .setCustomId('ms_opm')
    .setTitle('Wystaw opinię')
    .addLabelComponents(
      new LabelBuilder().setLabel('Którego twórcę oceniasz?').setStringSelectMenuComponent(creator),
      new LabelBuilder().setLabel('Ocena').setStringSelectMenuComponent(rating),
      new LabelBuilder().setLabel('Co zamawiałeś?').setTextInputComponent(input('usluga', TextInputStyle.Short, 'np. Montaż filmu, Logo, Bot Discord')),
      new LabelBuilder().setLabel('Twoja opinia').setTextInputComponent(input('tresc', TextInputStyle.Paragraph, 'Jak oceniasz współpracę?', true, 600)),
      new LabelBuilder()
        .setLabel('Co możemy poprawić?')
        .setTextInputComponent(input('poprawic', TextInputStyle.Paragraph, 'Opcjonalnie', false, 300)),
    );
}

function buildOpinion(o, avatarUrl) {
  const team = o.creatorId !== 'zespol' && kadra.members[`${o.guildId}:${o.creatorId}`];
  const c = newContainer();
  const top = new SectionBuilder().addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Nowa Opinia`));
  if (avatarUrl) {
    top.setThumbnailAccessory(new ThumbnailBuilder().setURL(avatarUrl));
    c.addSectionComponents(top);
  } else c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Nowa Opinia`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> • ${OE.osoba}${S}**Autor:** <@${o.authorId}>\n` +
        `> • ${OE.members}${S}**Twórca:** ${o.creatorId === 'zespol' ? `Cały zespół **${SHOP}**` : `<@${o.creatorId}>${team ? ` • \`${clean(team.role)}\`` : ''}`}\n` +
        `> • ${OE.paczka}${S}**Zamówienie:** \`${clean(o.service)}\`\n` +
        `> • ${OE.gwiazda}${S}**Ocena:** ${stars(o.rating)}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.czat}${S}**__Opinia__**\n> ${clean(o.text).replace(/\n+/g, ' ')}` +
        (o.improve ? `\n${OE.pomysl}${S}**__Co możemy poprawić__**\n> ${clean(o.improve).replace(/\n+/g, ' ')}` : ''),
    ),
  );
  const files = addBanner(c, 'opinie');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot(`Opinia #${pad(o.number)}`));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

function buildCreatorNotice(o) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}Nowa Opinia o Tobie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `${OE.dziekujemy}${S}Hejka! Ktoś Cię właśnie ocenił – <@${o.authorId}> wystawił Ci opinię!\n` +
        `> • ${OE.gwiazda}${S}**Ocena:** ${stars(o.rating)}\n` +
        `> • ${OE.paczka}${S}**Zamówienie:** \`${clean(o.service)}\`\n` +
        `> • ${OE.czat}${S}**Opinia:** ${clean(o.text).replace(/\n+/g, ' ').slice(0, 300)}`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Opinie'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

// panel z przyciskiem zawsze na dole kanału opinii
// panel opinii zawsze pod najnowszą opinią (stary panel znika)
function repostSticky(channel, delay = 2500) {
  panelNaDole(channel, { store: opdb.sticky, save: saveOpinie, build: () => buildOpinionPanel(channel.guildId), marker: '"custom_id":"ms_op"', delay });
}

Object.assign(global, { stars, buildOpinionPanel, buildOpinionModal, buildOpinion, buildCreatorNotice, repostSticky });
