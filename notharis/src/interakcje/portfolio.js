// 🌙 Notharis Studio ︲ interakcje: portfolio, cennik, /studio
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iPortfolio(interaction) {
  const [klucz, a1, a2] = (interaction.customId || '').split(':');

  // ── /portfolio dodaj | usun ──
  if (interaction.isChatInputCommand() && interaction.commandName === 'portfolio') {
    const sub = interaction.options.getSubcommand();
    if (sub === 'dodaj') {
      if (!mozeDodacPf(interaction.member)) return interaction.reply(notice('Prace do portfolio dodaje **kadra** i administracja.'));
      const tworca = interaction.options.getUser('tworca');
      if (tworca && tworca.id !== interaction.user.id && !isSeller(interaction.member)) return interaction.reply(notice('Pracę innej osoby może dodać tylko administracja.'));
      return interaction.showModal(buildPortfolioModal((tworca || interaction.user).id));
    }
    const p = pfdb.items[interaction.options.getInteger('numer')];
    if (!p || p.removed || p.guildId !== interaction.guildId) return interaction.reply(notice('Nie ma pracy o takim numerze (numer jest w stopce posta).'));
    if (p.creatorId !== interaction.user.id && !isSeller(interaction.member)) return interaction.reply(notice('Usunąć pracę może jej twórca albo administracja.'));
    p.removed = true;
    savePf();
    const ch = await interaction.guild.channels.fetch(p.channelId).catch(() => null);
    if (ch) {
      await ch.messages.delete(p.messageId).catch(() => {});
      portfolioNaDole(ch, 500);
    }
    return interaction.reply(notice(`Usunięto **${clean(p.title)}** z portfolio (\`#${pad(p.number)}\`).`, true));
  }

  // ── formularz nowej pracy ──
  if (interaction.isModalSubmit() && klucz === 'mspf_m') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const ch = await interaction.guild.channels.fetch(kanalId('portfolio') || '0').catch(() => null);
    if (!ch) return interaction.editReply(notice('Brak kanału portfolio – zrestartuj bota (sam go założy) albo wpisz ID w `config.js`.'));
    let uploads = null;
    try {
      uploads = interaction.fields.getUploadedFiles('zdjecia');
    } catch {
      /* brak plików */
    }
    const number = pfdb.counter + 1;
    const files = [];
    for (const att of uploads?.values() || []) {
      if (att.size > 9.5 * 1024 * 1024 || !/^image\//.test(att.contentType || 'image/')) continue;
      const res = await fetch(att.url).catch(() => null);
      const ext = (/\.(png|jpe?g|gif|webp)(\?|$)/i.exec(att.name || att.url)?.[1] || 'png').toLowerCase();
      if (res?.ok) files.push(new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: `praca-${number}-${files.length + 1}.${ext}` }));
    }
    if (!files.length) return interaction.editReply(notice('Nie udało się wczytać zdjęć – wgraj **PNG / JPG / GIF / WEBP** do 10 MB.'));
    const link = (interaction.fields.getTextInputValue('link') || '').trim();
    if (link && !/^https?:\/\/\S+$/.test(link)) return interaction.editReply(notice('Link musi zaczynać się od `https://`.'));
    const p = {
      number,
      guildId: interaction.guildId,
      title: interaction.fields.getTextInputValue('tytul').trim(),
      service: interaction.fields.getStringSelectValues('usluga')[0],
      creatorId: a1,
      desc: (interaction.fields.getTextInputValue('opis') || '').trim(),
      link,
      images: files.map((f) => f.name),
      createdAt: now(),
      by: interaction.user.id,
    };
    const msg = await ch.send({ ...buildPortfolioPost(p), files }).catch((e) => e);
    if (msg instanceof Error) return interaction.editReply(notice(`Discord nie przyjął posta – spróbuj z mniejszą liczbą zdjęć. (${clean(msg.message)})`));
    pfdb.counter = number;
    Object.assign(p, { channelId: ch.id, messageId: msg.id });
    pfdb.items[number] = p;
    savePf();
    portfolioNaDole(ch);
    console.log(`🖼️ Portfolio #${pad(number)}: ${p.title}`);
    return interaction.editReply(notice(`Dodano **${clean(p.title)}** do portfolio (\`#${pad(number)}\`): ${msg.url}`, true));
  }

  // ── przeglądanie ──
  if (interaction.isStringSelectMenu() && interaction.customId === 'mspf_cat') {
    const v = interaction.values[0];
    if (v === 'brak') return interaction.deferUpdate();
    await interaction.reply(await buildPortfolioView(interaction.guild, v === 'all' ? 'all' : `s-${v}`, 0));
    return interaction.message.edit(forEdit(buildPortfolioPanel(interaction.guildId))).catch(() => {});
  }
  if (interaction.isButton() && klucz === 'mspf_v') return interaction.update(await buildPortfolioView(interaction.guild, a1, Number(a2) || 0));
  if (interaction.isButton() && klucz === 'mspf_u') return interaction.reply(await buildPortfolioView(interaction.guild, `u-${a1}`, 0));

  // ── „Zamów podobne” / cennik ──
  if (interaction.isButton() && klucz === 'msp_order') return otworzZamowienie(interaction, a1);
  if (interaction.isStringSelectMenu() && interaction.customId === 'msc_order') {
    const r = await otworzZamowienie(interaction, interaction.values[0]);
    interaction.message.edit(forEdit(buildCennik(interaction.guildId))).catch(() => {});
    return r;
  }

  // ── /studio status ──
  if (interaction.isChatInputCommand() && interaction.commandName === 'studio') {
    if (!interaction.member?.permissions?.has(PermissionFlagsBits.Administrator)) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    sys.studio = { open: interaction.options.getString('status') === 'otwarte', note: interaction.options.getString('info') || '' };
    saveSys();
    await odswiezCennik(true);
    return interaction.reply(notice(sys.studio.open ? 'Studio **otwarte** – przyjmujemy zamówienia!' : `Studio na **przerwie**${sys.studio.note ? ` (${clean(sys.studio.note)})` : ''} – zakupy w ticketach zablokowane.`, true));
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iPortfolio });
