// 🌙 Notharis Studio ︲ Tickety (Zakup / Reklamacja / Pomoc)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ╭──────────────────────────────────────────────╮
// │                   TICKETY                     │
// ╰──────────────────────────────────────────────╯
const serviceOf = (t) => TK().services.find((x) => x.id === t.service);
const ticketLabel = (t) => serviceOf(t)?.label || TK().categories[t.cat]?.label || t.cat;
const deptRoleOf = (t) => config.recruit.positions.find((p) => p.name === (serviceOf(t)?.dept ?? TK().categories[t.cat]?.dept))?.roleId;
const ticketStaffRoles = (t) => [...new Set([...TK().staffRoleIds, deptRoleOf(t)].filter(isId))];
const canHandleTicket = (member, t) =>
  member?.permissions?.has(PermissionFlagsBits.Administrator) || ticketStaffRoles(t).some((r) => member?.roles?.cache?.has(r));

function buildTicketPanel() {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Tickety`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.koszyk}${S}**Chcesz zamówić usługę** – __montaż__, __grafikę__, __bota__ czy __stronę__? Masz **problem** z zamówieniem albo potrzebujesz **pomocy** od __administracji__?\n\n` +
        `> ${OE.arrow}${S}**Skorzystaj** z menu __poniżej__ i wybierz odpowiednią kategorię, a my **zajmiemy się** resztą!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('mst_cat')
        .setPlaceholder(`🔍${S}Kliknij, aby wybrać, w czym możemy pomóc`)
        .addOptions(
          Object.entries(TK().categories).map(([id, cat]) => ({
            label: `${S}${cat.label}`,
            value: id,
            description: cat.description?.slice(0, 100),
            emoji: ce(OE[cat.emoji] || OE.ticket),
          })),
        ),
    ),
  );
  const files = addBanner(c, 'tickety');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Panel Ticketów'));
  return { components: [c], files, flags: V2 };
}

function buildTicketModal(catId, wybranaUsluga, extra) {
  const cat = TK().categories[catId];
  const modal = new ModalBuilder().setCustomId(`mst_m:${catId}${extra?.id ? `:${extra.id}` : ''}`).setTitle(cat.label.slice(0, 45));
  const input = (id, style, placeholder, required = true, max = 1000) =>
    new TextInputBuilder().setCustomId(id).setStyle(style).setPlaceholder(placeholder).setRequired(required).setMaxLength(max);
  if (catId === 'zakup') {
    modal.addLabelComponents(
      new LabelBuilder()
        .setLabel('Co chcesz kupić?')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('usluga')
            .setPlaceholder('Wybierz usługę')
            .addOptions(TK().services.map((x) => ({ label: `${S}${x.label}`, value: x.id, description: x.description?.slice(0, 100), emoji: ce(OE[x.emoji] || OE.koszyk), default: x.id === wybranaUsluga }))),
        ),
      new LabelBuilder().setLabel('Opisz, czego potrzebujesz').setTextInputComponent(extra?.opis ? input('opis', TextInputStyle.Paragraph, 'Im dokładniej, tym szybciej wycenimy').setValue(extra.opis.slice(0, 1000)) : input('opis', TextInputStyle.Paragraph, 'Im dokładniej, tym szybciej wycenimy')),
      new LabelBuilder()
        .setLabel('Jakiej metody płatności użyjesz?')
        .setStringSelectMenuComponent(
          new StringSelectMenuBuilder()
            .setCustomId('platnosc')
            .setPlaceholder('Wybierz metodę płatności')
            .addOptions(config.payments.map((p) => ({ label: `${S}${p.name}`, value: p.name, description: `${p.fee} prowizji`, emoji: ce(p.emoji) }))),
        ),
      new LabelBuilder().setLabel('Budżet (PLN)').setTextInputComponent(extra?.budzet ? input('budzet', TextInputStyle.Short, 'Opcjonalnie, np. 50', false, 20).setValue(String(extra.budzet)) : input('budzet', TextInputStyle.Short, 'Opcjonalnie, np. 50', false, 20)),
      new LabelBuilder().setLabel('Kod rabatowy (opcjonalnie)').setTextInputComponent(input('kod', TextInputStyle.Short, 'np. ZIMA10', false, 30)),
    );
  } else if (catId === 'reklamacja') {
    modal.addLabelComponents(
      new LabelBuilder().setLabel('Czego dotyczy reklamacja?').setTextInputComponent(input('dotyczy', TextInputStyle.Short, 'ID zlecenia albo co zamawiałeś, np. #I6MZPT0B', true, 100)),
      new LabelBuilder().setLabel('Opisz problem').setTextInputComponent(input('opis', TextInputStyle.Paragraph, 'Co jest nie tak?')),
    );
  } else {
    modal.addLabelComponents(new LabelBuilder().setLabel('Opisz swój problem').setTextInputComponent(input('opis', TextInputStyle.Paragraph, 'W czym możemy pomóc?')));
  }
  return modal;
}

function buildTicketSummary(t) {
  const cat = TK().categories[t.cat];
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Podsumowanie Ticketa`));
  c.addSeparatorComponents(sep());
  const userInfo = text(
    `### ${OE.osoba}${S}Informacje o Użytkowniku:\n` +
      `> - ${OE.arrow}${S}**Ping:** <@${t.ownerId}>\n` +
      `> - ${OE.arrow}${S}**TAG:** \`${clean(t.ownerTag)}\`\n` +
      `> - ${OE.arrow}${S}**ID Użytkownika:** \`${t.ownerId}\``,
  );
  if (t.avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(userInfo).setThumbnailAccessory(new ThumbnailBuilder().setURL(t.avatar)));
  else c.addTextDisplayComponents(userInfo);
  c.addSeparatorComponents(sep());
  const a = t.answers;
  const lines = [
    `### ${OE.info}${S}Informacje o ${cat.service ? 'Zleceniu' : 'Zgłoszeniu'}:`,
    `> - ${OE.arrow}${S}**ID ${cat.service ? 'Zlecenia' : 'Ticketa'}:** \`${t.id}\``,
    `> - ${OE.arrow}${S}**Kategoria Ticketa:** \`${cat.label}\``,
  ];
  if (cat.service) lines.push(`> - ${OE.arrow}${S}**Usługa:** \`${ticketLabel(t)}\``);
  if (a.dotyczy) lines.push(`> - ${OE.arrow}${S}**Czego dotyczy:** \`${clean(a.dotyczy)}\``);
  lines.push(`> - ${OE.arrow}${S}**${cat.service ? 'Opisz, czego potrzebujesz' : t.cat === 'reklamacja' ? 'Opis problemu' : 'Problem'}:** \`${clean(a.opis).replace(/\n+/g, ' ').slice(0, 900)}\``);
  if (cat.service) {
    lines.push(`> - ${OE.arrow}${S}**Jakiej metody płatności użyjesz?** \`${clean(a.platnosc)}\``);
    lines.push(...liniePodsumowania(t)); // paczka bota / wycena z kalkulatora
    const sz = liniaSzczegolow(t); // „Wypisz funkcje” z panelu w tickecie
    if (sz) lines.push(sz);
    if (a.budzet) lines.push(`> - ${OE.arrow}${S}**Budżet:** \`${clean(a.budzet)} PLN\``);
    if (a.kod) lines.push(`> - ${OE.prezent}${S}**Kod rabatowy:** \`${a.kod.kod}\` ${a.kod.ok ? `**−${a.kod.procent}%**` : `– ${a.kod.powod}`}`);
    if (t.rabatOpis && !/^kod /.test(t.rabatOpis)) lines.push(`> - ${OE.prezent}${S}**Rabat:** **−${t.rabatProcent}%** – ${t.rabatOpis}`);
    lines.push(
      `> - ${OE.arrow}${S}**Do zapłaty:** \`${t.price ? `${t.price.toFixed(2)} PLN` : 'Do ustalenia'}\`${t.price && t.cenaPrzed ? ` ~~${t.cenaPrzed.toFixed(2)} PLN~~` : ''}`,
    );
    lines.push(`> - ${OE.statystyki}${S}**Etap:** ${t.completed ? `\`Zrealizowane\` \`${pasekEtapu(ETAPY().length - 1)}\`` : etapTekst(t)}`);
  }
  c.addTextDisplayComponents(text(lines.join('\n')));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    stackBtn('mst_close', 'Zamknij Ticketa', OE.x),
    stackBtn('mst_set', 'Ustawienia Ticketa', OE.ustawienia),
    t.claimedBy ? stackBtn('mst_unclaim', 'Odprzejmij Ticketa', OE.klodka_otwarta) : stackBtn('mst_claim', 'Przejmij Ticketa', OE.klodka),
  );
  const files = addBanner(c, serviceOf(t)?.banner || cat.banner || 'tickety');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Podsumowanie Ticketa'));
  return { components: [c], files, flags: V2 };
}

async function refreshSummary(channel, t) {
  const msg = t.summaryId && (await channel.messages.fetch(t.summaryId).catch(() => null));
  if (msg) await msg.edit(forEdit(buildTicketSummary(t))).catch((e) => console.error('Podsumowanie:', e.message));
}

async function createTicket(interaction, catId) {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });
  const guild = interaction.guild;
  const cat = TK().categories[catId];
  if (catId === 'zakup' && !sys.studio.open) return interaction.editReply(notice(`Studio ma teraz **przerwę**${sys.studio.note ? ` – ${clean(sys.studio.note)}` : ''}. Wpadnij niedługo!`));
  const open = Object.values(sys.tickets).find((x) => !x.closed && x.ownerId === interaction.user.id && x.guildId === guild.id);
  if (open && (await guild.channels.fetch(open.channelId).catch(() => null))) return interaction.editReply(notice(`Masz już otwarty ticket: <#${open.channelId}>`));
  const answers = { opis: interaction.fields.getTextInputValue('opis') };
  let service = null;
  if (cat.service) {
    service = interaction.fields.getStringSelectValues('usluga')[0];
    answers.platnosc = interaction.fields.getStringSelectValues('platnosc')[0];
    answers.budzet = (interaction.fields.getTextInputValue('budzet') || '').replace(/[^\d.,]/g, '');
    let kodRaw = '';
    try {
      kodRaw = interaction.fields.getTextInputValue('kod');
    } catch {
      /* stary formularz bez pola kodu */
    }
    const kod = sprawdzKod(kodRaw);
    if (kod) answers.kod = kod;
  }
  if (catId === 'reklamacja') answers.dotyczy = interaction.fields.getTextInputValue('dotyczy');
  const t = {
    id: randomTicketId(),
    cat: catId,
    service,
    guildId: guild.id,
    ownerId: interaction.user.id,
    ownerTag: interaction.user.username,
    ownerName: interaction.member?.displayName || interaction.user.globalName || interaction.user.username,
    avatar: interaction.member?.displayAvatarURL?.({ size: 256, extension: 'png' }) || interaction.user.displayAvatarURL({ size: 256, extension: 'png' }),
    answers,
    price: null,
    createdAt: now(),
    claimedBy: null,
    ...(cat.service ? { etap: 0 } : {}),
    ...(answers.kod?.ok ? { rabat: answers.kod.procent } : {}),
  };
  if (answers.kod?.ok) uzyjKod(answers.kod.kod);
  // zamówienie z karty paczki bota („mst_m:zakup:pk-shop-h”) albo z „Wyceń swojego bota” („…:wy”)
  if (cat.service) {
    Object.assign(t, zamowienieZFormularza(interaction.customId.split(':')[2], guild.id, interaction.user.id));
    if (t.paczka) {
      // paczka ma stałą cenę → „Do zapłaty” od razu (z rabatem z kodu albo poziomu lojalności)
      const r = najlepszyRabat(t);
      t.cenaPrzed = r.procent ? t.paczka.cena : null;
      t.price = r.procent ? poRabacie(t.paczka.cena, r.procent) : t.paczka.cena;
      t.rabatProcent = r.procent || 0;
      t.rabatOpis = r.procent ? r.opis : null;
    }
  }
  const parent = await privateChannel(guild, TK().parentId, nazwaKategorii('Tickety'), ChannelType.GuildCategory).catch((e) => console.error('Kategoria ticketów:', e.message));
  const slug = interaction.user.username.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || interaction.user.id;
  const staff = ticketStaffRoles(t);
  const channel = await guild.channels.create({
    name: `${nazwaKanalu(cat.prefix, service || cat.slug || catId)}${NK().laczenie}${slug}`,
    type: ChannelType.GuildText,
    ...(parent ? { parent: parent.id } : {}),
    topic: `${ticketLabel(t)} • ${interaction.user.username} (${interaction.user.id}) • #${t.id}`,
    permissionOverwrites: [
      { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
      { id: guild.members.me.id, type: OverwriteType.Member, allow: [...RK_VIEW, PermissionFlagsBits.ManageChannels] },
      { id: interaction.user.id, type: OverwriteType.Member, allow: RK_VIEW },
      ...staff.map((r) => ({ id: r, type: OverwriteType.Role, allow: RK_VIEW })),
    ],
  });
  t.channelId = channel.id;
  const msg = await channel.send({ ...buildTicketSummary(t), allowedMentions: { users: [t.ownerId] } });
  t.summaryId = msg.id;
  msg.pin().catch(() => {});
  sys.tickets[channel.id] = t;
  saveSys();
  const dzial = TK().pingDzialu !== false ? deptRoleOf(t) : null;
  const cichy = staff.filter((r) => r !== dzial); // rola działu dostaje widoczny ping w poOtwarciuTicketa
  if (cichy.length) {
    channel
      .send({ content: cichy.map((r) => `<@&${r}>`).join(' '), allowedMentions: { roles: cichy } })
      .then((m) => setTimeout(() => m.delete().catch(() => {}), 1500))
      .catch(() => {});
  }
  await poOtwarciuTicketa(channel, t).catch((e) => console.error('Po otwarciu ticketa:', e.message)); // ping działu + „Wypisz funkcje”
  if (cat.service) ogloszZlecenie(guild, t).catch((e) => console.error('Giełda zleceń:', e.message)); // kanał zleceń + PV do twórców
  console.log(`🎫 Ticket ${t.id} (${ticketLabel(t)}) od ${t.ownerTag}`);
  return interaction.editReply({
    components: [newContainer().addTextDisplayComponents(text(`${OE.check}${S}Ticket został utworzony: <#${channel.id}>`))],
    flags: EPH,
  });
}

function buildTicketSettings(t) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Ustawienia Ticketa`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Co chcesz zrobić z ticketem? Wybierz akcję poniżej.`));
  const opts = [
    { label: `${S}Dodaj do ticketa`, value: 'add', emoji: ce(OE.osoba) },
    { label: `${S}Usuń z ticketa`, value: 'remove', emoji: ce(OE.x) },
    { label: `${S}Wezwij klienta`, value: 'summon', emoji: ce(OE.dzwonek) },
  ];
  if (TK().categories[t.cat].service) {
    opts.push(
      { label: `${S}Ustaw cenę`, value: 'price', emoji: ce(OE.paczka) },
      { label: `${S}Zmień etap zlecenia`, value: 'etap', description: ETAPY().join(' → ').slice(0, 100), emoji: ce(OE.statystyki) },
      { label: `${S}Oznacz jako zrealizowane`, value: 'done', emoji: ce(OE.check) },
    );
  }
  opts.push(
    { label: `${S}Wyślij szablon odpowiedzi`, value: 'szablon', description: SZABLONY().map((s) => s.nazwa).join(', ').slice(0, 100), emoji: ce(OE.olowek) },
    { label: `${S}Notatki o kliencie (${notatkiOf(t.guildId, t.ownerId).length})`, value: 'notatki', description: 'Widzi tylko zespół', emoji: ce(OE.klodka) },
  );
  c.addActionRowComponents(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId('mst_setsel').setPlaceholder(`🔍${S}Wybierz akcję`).addOptions(opts)));
  return { components: [c], flags: EPH };
}

const repTemplate = (t, sellerName, amount) =>
  `+rep @${sellerName} ${ticketLabel(t)} [${(amount || t.price || 0).toFixed(2).replace(/\.00$/, '')} PLN] [${t.answers.platnosc || 'BLIK'}]`;

function buildDoneDm(t, sellerName, amount) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Zlecenie Zrealizowane`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.check}${S}Twoje zlecenie \`#${t.id}\` (**${ticketLabel(t)}**) zostało **zrealizowane**!\n` +
        `> ${OE.arrow}${S}Wystaw **Legit Checka**${isId(config.channels.legit) ? ` na <#${config.channels.legit}>` : ''} – wzór poniżej, wystarczy skopiować.\n` +
          `> ${OE.zegar}${S}Po wystawieniu legit checka ticket **zamknie się sam**.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`### ${OE.olowek}${S}Wzór:\n\`\`\`\n${repTemplate(t, sellerName, amount)}\n\`\`\``));
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(`https://discord.com/channels/${t.guildId}/${t.channelId}`).setEmoji(ce(OE.klodka)).setLabel(`${S}Przejdź do ticketa`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Wystaw Legit Checka'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildDoneInTicket(t, sellerName, amount) {
  return msPanel(
    `${LOGO}${S}${SHOP}™ × Legit Check`,
    [
      [`> ${OE.serce}${S}**Dziękujemy** <@${t.ownerId}> za korzystanie **z naszych usług**.`, `> ${OE.serce}${S}Prosimy o **wystawienie legit checka**.`],
      [`${OE.olowek}${S}**Wzór:**`, '```', repTemplate(t, sellerName, amount), '```', `> ${OE.zegar}${S}Ticket **zamknie się automatycznie** po wystawieniu legit checka${isId(config.channels.legit) ? ` na <#${config.channels.legit}>` : ''}.`],
    ],
    'Wystaw Legit Checka',
  );
}

function buildSummonDm(t, staffId) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Wezwanie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> ${OE.dzwonek}${S}**Zostałeś wezwany** do swojego __ticketa__!\n\n` +
        `> - ${OE.arrow}${S}**Wezwał Cię:** <@${staffId}> \`${ticketLabel(t)}\`\n` +
        `> - ${OE.arrow}${S}**Kliknij** przycisk poniżej, aby __przejść__ do ticketa.`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setStyle(ButtonStyle.Link).setURL(`https://discord.com/channels/${t.guildId}/${t.channelId}`).setEmoji(ce(OE.klodka)).setLabel(`${S}Przejdź do ticketa`),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Wezwanie'));
  return { components: [c], flags: V2, allowedMentions: { parse: [] } };
}

function buildReminder(kind) {
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × ${kind === 'rk' ? 'Zespół nie odpisuje?' : 'Sprzedawca nie odpisuje?'}`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      kind === 'rk'
        ? `> ${OE.info}${S}**Nikt z zespołu** jeszcze Ci nie odpisał? Nadal **czekasz** na odpowiedź?\n> Kliknij przycisk **poniżej**, aby **powiadomić** __Zarząd__.`
        : `> ${OE.zegar}${S}**Sprzedawca** jeszcze nie odpisał? Pewnie właśnie __kończy__ inne zlecenie.\n> ${OE.dzwonek}${S}Kliknij **poniżej** – bot wyśle sprzedawcom **PV** i oznaczy ich __tutaj__!`,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(stackBtn(`msn_ping:${kind}`, kind === 'rk' ? 'Powiadom zespół' : 'Powiadom sprzedawców', OE.dzwonek));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Zespół nie odpisuje?'));
  return { components: [c], flags: V2 };
}

Object.assign(global, { serviceOf, ticketLabel, deptRoleOf, ticketStaffRoles, canHandleTicket, buildTicketPanel, buildTicketModal, buildTicketSummary, refreshSummary, createTicket, buildTicketSettings, repTemplate, buildDoneDm, buildDoneInTicket, buildSummonDm, buildReminder });
