// 🌙 Notharis Studio ︲ interakcje: ocena obsługi (PV), propozycje, FAQ, /poziom
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// ⭐ ocena obsługi – przyciski w wiadomości prywatnej (poza serwerem)
async function iOcena(interaction) {
  const [klucz, tid, n] = (interaction.customId || '').split(':');
  if (!interaction.isButton() || klucz !== 'msoc_r') return DALEJ;
  const t = Object.values(sys.tickets).find((x) => x.id === tid);
  if (!t) return interaction.reply({ ...notice('Ten ticket już nie istnieje – ale dzięki!'), flags: MessageFlags.IsComponentsV2 });
  const ocena = Math.max(1, Math.min(5, Number(n) || 5));
  if (!t.oceniony) {
    t.oceniony = ocena;
    sys.oceny.push({ ticketId: t.id, guildId: t.guildId, sellerId: t.claimedBy || null, userId: interaction.user.id, n: ocena, at: now() });
    saveSys();
    const guild = client.guilds.cache.get(t.guildId);
    const log = guild && (await privateChannel(guild, TK().logChannelId, nazwaKanalu('📁', 'logi-ticketów')).catch(() => null));
    log
      ?.send(
        msPanel(
          `${LOGO}${S}${SHOP}™ × Ocena Obsługi`,
          [`> ${OE.gwiazda}${S}<@${t.ownerId}> ocenił obsługę na \`${gwiazdki(ocena)}\`${t.claimedBy ? ` • obsługiwał(a) <@${t.claimedBy}>` : ''} • ticket \`#${t.id}\``],
          'Logi',
        ),
      )
      .catch(() => {});
  }
  return interaction.update(buildPoOcenie(t, t.oceniony));
}

async function iKlienci(interaction) {
  const [klucz, a1, a2] = (interaction.customId || '').split(':');
  const zespol = jestZespol(interaction.member);

  // ── /poziom ──
  if (interaction.isChatInputCommand() && interaction.commandName === 'poziom') {
    const osoba = interaction.options.getUser('osoba') || interaction.user;
    return interaction.reply(buildPoziom(osoba.id, interaction.guildId));
  }

  // ── propozycje ──
  if (interaction.isButton() && klucz === 'mspr_new') {
    if (blOf(interaction.guildId, interaction.user.id)) return interaction.reply(notice('Jesteś na blackliście – nie możesz zgłaszać propozycji.'));
    return interaction.showModal(buildPropozycjaModal());
  }
  if (interaction.isModalSubmit() && klucz === 'mspr_m') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const ch = await interaction.guild.channels.fetch(kanalId('propozycje') || '0').catch(() => null);
    if (!ch) return interaction.editReply(notice('Brak kanału propozycji – zrestartuj bota (sam go założy).'));
    const n = sys.propozycje.counter + 1;
    const p = { n, guildId: interaction.guildId, userId: interaction.user.id, tytul: interaction.fields.getTextInputValue('tytul'), opis: interaction.fields.getTextInputValue('opis'), glosy: {}, status: 'oczekuje', at: now() };
    p.avatar = interaction.user.displayAvatarURL({ size: 256, extension: 'png' });
    const msg = await ch.send(buildPropozycja(p, p.avatar)).catch((e) => e);
    if (msg instanceof Error) return interaction.editReply(notice(`Discord nie przyjął propozycji (${clean(msg.message)}).`));
    Object.assign(p, { channelId: ch.id, messageId: msg.id });
    sys.propozycje.counter = n;
    sys.propozycje.items[n] = p;
    saveSys();
    propozycjeNaDole(ch);
    return interaction.editReply(notice(`Propozycja \`#${pad(n)}\` **poszła** – teraz społeczność głosuje! ${msg.url}`, true));
  }
  if (interaction.isButton() && ['mspr_v', 'mspr_ok', 'mspr_no'].includes(klucz)) {
    const p = sys.propozycje.items[a1];
    if (!p) return interaction.reply(notice('Tej propozycji już nie ma.'));
    if (p.status !== 'oczekuje') return interaction.reply(notice('O tej propozycji **już zdecydowano**.'));
    if (klucz === 'mspr_v') {
      const g = Number(a2);
      if (p.glosy[interaction.user.id] === g) delete p.glosy[interaction.user.id];
      else p.glosy[interaction.user.id] = g;
      saveSys();
      return interaction.update(buildPropozycja(p, p.avatar));
    }
    if (!zespol) return interaction.reply(notice('Decyzję o propozycji podejmuje **zespół** – Ty możesz zagłosować 👍 / 👎.'));
    p.status = klucz === 'mspr_ok' ? 'przyjeta' : 'odrzucona';
    p.decyzjaBy = interaction.user.id;
    saveSys();
    await interaction.update(buildPropozycja(p, p.avatar));
    const autor = await client.users.fetch(p.userId).catch(() => null);
    autor
      ?.send(
        msPanel(
          `${LOGO}${S}${SHOP}™ × Propozycja #${pad(p.n)}`,
          [`> ${p.status === 'przyjeta' ? OE.check : OE.x}${S}Twoja propozycja **${clean(p.tytul)}** została **${p.status === 'przyjeta' ? 'przyjęta' : 'odrzucona'}**${p.status === 'przyjeta' ? ' – dzięki za pomysł!' : '.'}`],
          'Propozycje',
        ),
      )
      .catch(() => {});
    return;
  }

  // ── FAQ ──
  if (interaction.isStringSelectMenu() && interaction.customId === 'msfaq') {
    await interaction.reply(buildFaqOdpowiedz(Number(interaction.values[0]) || 0, interaction.guildId));
    return interaction.message.edit(forEdit(buildFaqPanel())).catch(() => {});
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iOcena, iKlienci });
