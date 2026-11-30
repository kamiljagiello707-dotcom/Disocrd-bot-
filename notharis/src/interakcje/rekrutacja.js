// 🌙 Notharis Studio ︲ interakcje: rekrutacja
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iRekrutacja(interaction) {
  // ── rekrutacja ──
  if (interaction.isButton() && interaction.customId === 'msrk_open') {
    if (blOf(interaction.guildId, interaction.user.id)) return interaction.reply(notice('Jesteś na blackliście – nie możesz złożyć podania.'));
    return interaction.showModal(buildRecruitModal());
  }
  if (interaction.isModalSubmit() && interaction.customId === 'msrk_m') return createRecruitTicket(interaction);

  const rkIds = ['msrk_close', 'msrk_closem', 'msrk_set', 'msrk_setsel', 'msrk_add', 'msrk_remove', 'msrk_claim', 'msrk_acc', 'msrk_accsel'];
  if (rkIds.includes(interaction.customId)) {
    const t = rkdb.tickets[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('To nie jest aktywny ticket rekrutacji.'));
    if (!isRecruiter(interaction.member)) return interaction.reply(notice('Tę akcję może wykonać tylko zarząd.'));

    if (interaction.customId === 'msrk_close') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('msrk_closem')
          .setTitle('Zamknij ticket')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Powód / decyzja (dostanie ją kandydat)')
              .setTextInputComponent(
                new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setRequired(false).setMaxLength(500).setPlaceholder('np. Dziękujemy, ale szukamy kogoś z większym doświadczeniem'),
              ),
          ),
      );
    }
    if (interaction.customId === 'msrk_closem') {
      const reason = interaction.fields.getTextInputValue('powod') || '';
      t.closed = true;
      t.closedBy = interaction.user.id;
      t.closedAt = now();
      saveRk();
      await interaction.reply(rkPanel(`${LOGO}${S}${SHOP}™ × Zamykanie`, [`${OE.klodka}${S}Ticket zostanie zamknięty za **5 sekund**...`]));
      const user = await client.users.fetch(t.userId).catch(() => null);
      if (user) {
        await user
          .send(
            rkPanel(`${LOGO}${S}${SHOP}™ × Rekrutacja`, [
              `${OE.ticket}${S}Twoje podanie do **${SHOP}** zostało zamknięte${t.accepted?.length ? ` – przyjęto Cię na: **${t.accepted.join(', ')}**` : ''}.`,
              ...(reason ? [`> ${OE.arrow}${S}**Powód:** \`${clean(reason).replace(/\n+/g, ' ')}\``] : []),
            ]),
          )
          .catch(() => {});
      }
      setTimeout(() => interaction.channel.delete(`Rekrutacja ${t.id} zamknięta`).catch(() => {}), 5000);
      return;
    }
    if (interaction.customId === 'msrk_claim') {
      if (t.claimedBy) return interaction.reply(notice(`Ten ticket już przejął <@${t.claimedBy}>.`));
      t.claimedBy = interaction.user.id;
      saveRk();
      return interaction.reply({
        ...rkPanel(`${LOGO}${S}${SHOP}™ × Powiadomienie`, [
          `> ${OE.arrow}${S}**Ticketa przejął:** <@${interaction.user.id}>`,
          `${OE.klodka}${S}Od teraz ta osoba zajmie się Twoim podaniem.`,
        ]),
        allowedMentions: { parse: [] },
      });
    }
    if (interaction.customId === 'msrk_acc') {
      const left = t.answers.positions.filter((p) => !(t.accepted || []).includes(p));
      if (!left.length) return interaction.reply(notice('Ta osoba została już przyjęta na wszystkie wybrane stanowiska.'));
      const c = newContainer();
      c.addTextDisplayComponents(text(`${OE.serce}${S}Na jakie stanowisko przyjmujesz <@${t.userId}>?`));
      c.addActionRowComponents(
        new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('msrk_accsel')
            .setPlaceholder('Wybierz stanowisko')
            .addOptions(left.map((p) => ({ label: p, value: p, emoji: ce(posEmoji(p)) }))),
        ),
      );
      return interaction.reply({ components: [c], flags: EPH, allowedMentions: { parse: [] } });
    }
    if (interaction.customId === 'msrk_accsel') {
      const position = interaction.values[0];
      await interaction.update({ components: [newContainer().addTextDisplayComponents(text(`${OE.check}${S}Przyjęto <@${t.userId}> na **${position}**.`))], flags: V2, allowedMentions: { parse: [] } });
      return acceptRecruit(interaction, t, position);
    }
    if (interaction.customId === 'msrk_set') {
      const c = newContainer();
      c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Ustawienia Ticketa`));
      c.addSeparatorComponents(sep());
      c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Chcesz kogoś dodać lub usunąć z ticketa? Wybierz poniżej.`));
      c.addActionRowComponents(
        new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId('msrk_setsel')
            .setPlaceholder(`🔍${S}Wybierz akcję`)
            .addOptions({ label: `${S}Dodaj do ticketa`, value: 'add', emoji: ce(OE.osoba) }, { label: `${S}Usuń z ticketa`, value: 'remove', emoji: ce(OE.x) }),
        ),
      );
      return interaction.reply({ components: [c], flags: EPH });
    }
    if (interaction.customId === 'msrk_setsel') {
      const action = interaction.values[0];
      const c = newContainer();
      c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Wybierz osoby, które chcesz **${action === 'add' ? 'dodać do' : 'usunąć z'}** ticketa`));
      c.addActionRowComponents(
        new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(`msrk_${action}`).setMinValues(1).setMaxValues(5)),
      );
      return interaction.update({ components: [c], flags: V2 });
    }
    if (interaction.customId === 'msrk_add' || interaction.customId === 'msrk_remove') {
      const adding = interaction.customId === 'msrk_add';
      const done = [];
      for (const u of interaction.users.values()) {
        if (u.bot || (!adding && u.id === t.userId)) continue;
        if (adding) await interaction.channel.permissionOverwrites.edit(u.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }, { type: OverwriteType.Member });
        else await interaction.channel.permissionOverwrites.delete(u.id).catch(() => {});
        done.push(u.id);
      }
      const list = done.map((id) => `<@${id}>`).join(', ');
      if (done.length) {
        await interaction.channel.send({
          ...rkPanel(`${LOGO}${S}${SHOP}™ × Ustawienia Ticketa`, [`${OE.ustawienia}${S}${list} ${adding ? 'dodany(a) do' : 'usunięty(a) z'} ticketa przez <@${interaction.user.id}>`]),
          allowedMentions: { users: adding ? done : [] },
        });
      }
      return interaction.update({
        components: [newContainer().addTextDisplayComponents(text(done.length ? `${OE.check}${S}${adding ? 'Dodano' : 'Usunięto'}: ${list}` : `${OE.x}${S}Nie można usunąć autora podania.`))],
        flags: V2,
        allowedMentions: { parse: [] },
      });
    }
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iRekrutacja });
