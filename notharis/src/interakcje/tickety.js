// 🌙 Notharis Studio ︲ interakcje: tickety
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iTickety(interaction) {
  const [tKey, tArg] = (interaction.customId || '').split(':');

  // ── tickety ──

  if (interaction.isStringSelectMenu() && interaction.customId === 'mst_cat') {
    const catId = interaction.values[0];
    const cat = TK().categories[catId];
    if (!cat) return;
    if (blOf(interaction.guildId, interaction.user.id)) await interaction.reply(notice('Jesteś na blackliście – nie możesz otwierać ticketów.'));
    else if (catId === 'zakup' && !sys.studio.open) await interaction.reply(notice(`Studio ma teraz **przerwę**${sys.studio.note ? ` – ${clean(sys.studio.note)}` : ''}. Wpadnij niedługo!`));
    else await interaction.showModal(buildTicketModal(catId));
    return interaction.message.edit(forEdit(buildTicketPanel())).catch(() => {});
  }
  if (interaction.isModalSubmit() && tKey === 'mst_m' && TK().categories[tArg]) return createTicket(interaction, tArg);

  // ── „Powiadom zespół” ──
  if (interaction.isButton() && tKey === 'msn_ping') {
    const t = (tArg === 'rk' ? rkdb.tickets : sys.tickets)[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('To nie jest aktywny ticket.'));
    if (interaction.user.id !== (t.ownerId || t.userId)) return interaction.reply(notice('Ten przycisk jest dla autora ticketa.'));
    if (now() - (t.lastPingAt || 0) < 1800) return interaction.reply(notice(`Zespół został już powiadomiony – kolejne powiadomienie <t:${(t.lastPingAt || 0) + 1800}:R>.`));
    t.lastPingAt = now();
    tArg === 'rk' ? saveRk() : saveSys();
    if (tArg === 'rk') {
      const roles = config.recruit.staffRoleIds.filter(isId);
      await interaction.reply({
        ...msPanel(`${LOGO}${S}${SHOP}™ × Powiadomienie`, [`> ${OE.dzwonek}${S}${roles.length ? roles.map((r) => `<@&${r}>`).join(' ') : '**Zespół**'} – <@${interaction.user.id}> czeka na odpowiedź w tym tickecie!`], 'Zespół nie odpisuje?'),
        allowedMentions: { roles },
      });
      return;
    }
    // sprzedawcy: PV do każdego + ping na tickecie
    await interaction.deferReply();
    const sprzedawcy = await sprzedawcyTicketa(interaction.guild, t);
    const dm = buildPowiadomDm(t, interaction.guild);
    const ok = [];
    for (const id of sprzedawcy) {
      const u = await client.users.fetch(id).catch(() => null);
      if (u && (await u.send(dm).then(() => true).catch(() => false))) ok.push(id);
    }
    const roles = sprzedawcy.length ? [] : ticketStaffRoles(t);
    await interaction.editReply({
      ...msPanel(
        `${LOGO}${S}${SHOP}™ × Powiadomiono Sprzedawców`,
        [
          [
            `> ${OE.dzwonek}${S}${sprzedawcy.length ? sprzedawcy.map((id) => `<@${id}>`).join(' ') : roles.length ? roles.map((r) => `<@&${r}>` ).join(' ') : '**Zespół**'} – **klient czeka** na odpowiedź od <t:${t.createdAt}:R>!`,
            `> ${OE.check}${S}**PV** dostało: \`${ok.length}/${sprzedawcy.length}\` ${sprzedawcy.length === 1 ? 'sprzedawca' : 'sprzedawców'} • kolejne powiadomienie <t:${now() + 1800}:R>`,
          ],
        ],
        'Sprzedawca nie odpisuje?',
      ),
      allowedMentions: { users: sprzedawcy, roles },
    });
    return;
  }

  // ── akcje w tickecie ──
  const tIds = ['mst_close', 'mst_closem', 'mst_set', 'mst_setsel', 'mst_add', 'mst_remove', 'mst_claim', 'mst_unclaim', 'mst_pricem', 'mst_donem', 'mst_etap', 'mst_szablon'];
  if (tIds.includes(interaction.customId)) {
    const t = sys.tickets[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('To nie jest aktywny ticket.'));
    if (!canHandleTicket(interaction.member, t)) return interaction.reply(notice('Tę akcję może wykonać tylko zespół.'));
    const cat = TK().categories[t.cat];

    if (interaction.customId === 'mst_close') {
      return interaction.showModal(
        new ModalBuilder()
          .setCustomId('mst_closem')
          .setTitle('Zamknij ticket')
          .addLabelComponents(
            new LabelBuilder()
              .setLabel('Powód zamknięcia')
              .setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200).setPlaceholder('np. Zlecenie zrealizowane')),
          ),
      );
    }
    if (interaction.customId === 'mst_closem') return closeTicket(interaction, t, interaction.fields.getTextInputValue('powod'));
    if (interaction.customId === 'mst_claim' || interaction.customId === 'mst_unclaim') {
      const claiming = interaction.customId === 'mst_claim';
      if (claiming && t.claimedBy) return interaction.reply(notice(`Ten ticket już przejął <@${t.claimedBy}>.`));
      if (!claiming && t.claimedBy !== interaction.user.id && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
        return interaction.reply(notice('Odprzejąć ticket może tylko osoba, która go przejęła.'));
      }
      t.claimedBy = claiming ? interaction.user.id : null;
      t.claimedAt = claiming ? now() : null;
      saveSys();
      aktualizujGielde(t).catch(() => {});
      await interaction.update(forEdit(buildTicketSummary(t)));
      return interaction.channel.send(
        msPanel(
          `${LOGO}${S}${SHOP}™ × Powiadomienie`,
          [claiming ? `> ${OE.klodka}${S}**Ticketa przejął:** <@${interaction.user.id}> – od teraz ta osoba zajmie się Twoim zleceniem.` : `> ${OE.klodka_otwarta}${S}<@${interaction.user.id}> **odprzejął** ticket – zaraz zajmie się nim ktoś inny.`],
          claiming ? 'Przejęto Ticketa' : 'Odprzejęto Ticketa',
        ),
      );
    }
    if (interaction.customId === 'mst_set') return interaction.reply(buildTicketSettings(t));
    if (interaction.customId === 'mst_setsel') {
      const action = interaction.values[0];
      if (action === 'add' || action === 'remove') {
        const c = newContainer();
        c.addTextDisplayComponents(text(`${OE.ustawienia}${S}Wybierz osoby, które chcesz **${action === 'add' ? 'dodać do' : 'usunąć z'}** ticketa`));
        c.addActionRowComponents(new ActionRowBuilder().addComponents(new UserSelectMenuBuilder().setCustomId(`mst_${action}`).setMinValues(1).setMaxValues(5)));
        return interaction.update({ components: [c], flags: V2 });
      }
      if (action === 'summon') {
        const owner = await client.users.fetch(t.ownerId).catch(() => null);
        const ok = owner ? await owner.send(buildSummonDm(t, interaction.user.id)).then(() => true).catch(() => false) : false;
        await interaction.channel.send({ ...msPanel(`${LOGO}${S}${SHOP}™ × Wezwanie`, [`> ${OE.dzwonek}${S}<@${t.ownerId}>, zostałeś wezwany do ticketa przez <@${interaction.user.id}>!`], 'Wezwanie'), allowedMentions: { users: [t.ownerId] } });
        return interaction.update({ components: [newContainer().addTextDisplayComponents(text(ok ? `${OE.check}${S}Wezwano klienta – dostał wiadomość na PV.` : `${OE.x}${S}Klient ma zablokowane PV – oznaczyłem go na kanale.`))], flags: V2 });
      }
      if (action === 'etap') return interaction.update(buildEtapy(t));
      if (action === 'szablon') return interaction.update(buildSzablonyWybor());
      if (action === 'notatki') return interaction.update({ ...buildNotatki(t.guildId, t.ownerId), flags: V2 });
      if (action === 'price' || action === 'done') {
        const priceInput = new TextInputBuilder().setCustomId('kwota').setStyle(TextInputStyle.Short).setPlaceholder('np. 49.99').setMaxLength(12);
        if (t.price) priceInput.setValue(String(t.price));
        const modal = new ModalBuilder()
          .setCustomId(action === 'price' ? 'mst_pricem' : 'mst_donem')
          .setTitle(action === 'price' ? 'Ustaw cenę' : 'Oznacz jako zrealizowane')
          .addLabelComponents(new LabelBuilder().setLabel(action === 'price' ? 'Do zapłaty (PLN)' : 'Kwota zlecenia (PLN)').setTextInputComponent(priceInput));
        if (action === 'done') {
          modal.addLabelComponents(
            new LabelBuilder()
              .setLabel('Opis usługi')
              .setTextInputComponent(new TextInputBuilder().setCustomId('opis').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(100).setValue(ticketLabel(t))),
          );
        }
        return interaction.showModal(modal);
      }
      return;
    }
    if (interaction.customId === 'mst_szablon') {
      const s = SZABLONY().find((x) => x.id === interaction.values[0]);
      if (!s) return interaction.update({ components: [newContainer().addTextDisplayComponents(text(`${OE.x}${S}Nie ma takiego szablonu.`))], flags: V2 });
      await interaction.channel.send(buildSzablon(s, t, interaction.user.id));
      t.lastStaffReplyAt = now();
      saveSys();
      return interaction.update({ components: [newContainer().addTextDisplayComponents(text(`${OE.check}${S}Wysłano szablon **${s.nazwa}**.`))], flags: V2 });
    }
    if (interaction.customId === 'mst_etap') {
      t.etap = Number(interaction.values[0]) || 0;
      saveSys();
      await refreshSummary(interaction.channel, t);
      await interaction.channel.send({ ...buildEtapZmiana(t, interaction.user.id), allowedMentions: { users: [t.ownerId] } });
      const owner = await client.users.fetch(t.ownerId).catch(() => null);
      owner?.send(buildEtapZmiana(t, interaction.user.id)).catch(() => {});
      return interaction.update({ components: [newContainer().addTextDisplayComponents(text(`${OE.check}${S}Etap zmieniony na ${etapTekst(t)} – klient dostał PV.`))], flags: V2 });
    }
    if (interaction.customId === 'mst_add' || interaction.customId === 'mst_remove') {
      const adding = interaction.customId === 'mst_add';
      const done = [];
      for (const u of interaction.users.values()) {
        if (u.bot || (!adding && u.id === t.ownerId)) continue;
        if (adding) await interaction.channel.permissionOverwrites.edit(u.id, { ViewChannel: true, SendMessages: true, ReadMessageHistory: true, AttachFiles: true }, { type: OverwriteType.Member });
        else await interaction.channel.permissionOverwrites.delete(u.id).catch(() => {});
        done.push(u.id);
      }
      const list = done.map((id) => `<@${id}>`).join(', ');
      if (done.length) {
        await interaction.channel.send({
          ...msPanel(`${LOGO}${S}${SHOP}™ × Ustawienia Ticketa`, [`> ${OE.ustawienia}${S}${list} ${adding ? 'dodany(a) do' : 'usunięty(a) z'} ticketa przez <@${interaction.user.id}>`], 'Ustawienia Ticketa'),
          allowedMentions: { users: adding ? done : [] },
        });
      }
      return interaction.update({ components: [newContainer().addTextDisplayComponents(text(done.length ? `${OE.check}${S}${adding ? 'Dodano' : 'Usunięto'}: ${list}` : `${OE.x}${S}Nie można usunąć autora ticketa.`))], flags: V2, allowedMentions: { parse: [] } });
    }
    if (interaction.customId === 'mst_pricem' || interaction.customId === 'mst_donem') {
      const amount = Math.round(parseFloat(interaction.fields.getTextInputValue('kwota').replace(',', '.').replace(/[^\d.]/g, '')) * 100) / 100;
      if (!amount || amount <= 0) return interaction.reply(notice('Podaj poprawną kwotę, np. `49.99`.'));
      if (interaction.customId === 'mst_pricem') {
        // rabat: lepszy z kodu rabatowego i stałego rabatu z poziomu lojalności – bot odejmuje go sam
        const r = najlepszyRabat(t);
        t.cenaPrzed = r.procent ? amount : null;
        t.price = r.procent ? poRabacie(amount, r.procent) : amount;
        t.rabatProcent = r.procent || 0;
        t.rabatOpis = r.procent ? r.opis : null;
        saveSys();
        await refreshSummary(interaction.channel, t);
        const rabatTxt = r.procent ? ` – po rabacie **−${r.procent}%** (${r.opis}), było ~~${zl(amount)}~~` : '';
        await interaction.channel.send({
          ...msPanel(`${LOGO}${S}${SHOP}™ × Wycena`, [`> ${OE.paczka}${S}<@${t.ownerId}>, wycena Twojego zlecenia: **${zl(t.price)}**${rabatTxt} (${clean(t.answers.platnosc || '')}).`], 'Wycena'),
          allowedMentions: { users: [t.ownerId] },
        });
        return interaction.reply(notice(`Ustawiono cenę: \`${zl(t.price)}\`${r.procent ? ` (po rabacie −${r.procent}%, ${r.opis})` : ''}`, true));
      }
      if (t.completed) return interaction.reply(notice('To zlecenie jest już oznaczone jako zrealizowane.'));
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const sellerId = t.claimedBy || interaction.user.id;
      const seller = await interaction.guild.members.fetch(sellerId).catch(() => null);
      const sellerName = seller?.user?.username || interaction.user.username;
      t.completed = true;
      t.etap = ETAPY().length - 1;
      t.amount = amount;
      t.price = t.price || amount;
      saveSys();
      addPurchaseMs({ guildId: t.guildId, clientId: t.ownerId, sellerId, amount, note: interaction.fields.getTextInputValue('opis') || ticketLabel(t) });
      aktualizujGielde(t).catch(() => {});
      zablokujPanelSzczegolow(interaction.channel, t).catch(() => {});
      podziekujZaZakup(interaction.guild, t, sellerId, amount).catch((e) => console.error('Podziękowanie:', e.message)); // PV: klient (kod na następne) + twórca
      if (isId(config.roles.client)) {
        const cm = await interaction.guild.members.fetch(t.ownerId).catch(() => null);
        if (cm) await cm.roles.add(config.roles.client).catch(() => {});
      }
      await refreshSummary(interaction.channel, t);
      await interaction.channel.send({ ...buildDoneInTicket(t, sellerName, amount), allowedMentions: { users: [t.ownerId] } });
      await interaction.channel.send({ content: repTemplate(t, sellerName, amount), allowedMentions: { parse: [] } });
      const owner = await client.users.fetch(t.ownerId).catch(() => null);
      if (owner) {
        await owner.send(buildDoneDm(t, sellerName, amount)).catch(() => {});
        await owner.send({ content: repTemplate(t, sellerName, amount), allowedMentions: { parse: [] } }).catch(() => {});
      }
      return interaction.editReply(notice(`Zrealizowano! Zakup \`${zl(amount)}\` trafił do historii klienta i realizacji <@${sellerId}>.`, true));
    }
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iTickety });
