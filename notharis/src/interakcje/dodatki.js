// 🌙 Notharis Studio ︲ interakcje: /dzienne, /kod, /ogloszenie, /ankieta + głosowanie
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iDodatki(interaction) {
  const [klucz, a1, a2] = (interaction.customId || '').split(':');
  const admin = interaction.member?.permissions?.has(PermissionFlagsBits.Administrator);
  const cmd = interaction.isChatInputCommand() ? interaction.commandName : null;

  // ── /dzienne – raport Dzienne LC teraz (dzisiejszy, do tej chwili) ──
  if (cmd === 'dzienne') {
    if (!admin) return interaction.reply(notice('Sorki, ta komenda jest tylko dla administracji.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const msg = await wyslijDzienne(interaction.guild, dzienWarszawa());
    return interaction.editReply(msg ? notice(`Wysłano **Dzienne LC**: ${msg.url}`, true) : notice('Brak kanału Dzienne LC – zrestartuj bota (sam go założy) albo wpisz ID w `config.js`.'));
  }

  // ── /kod dodaj | usun | lista ──
  if (cmd === 'kod') {
    if (!isSeller(interaction.member)) return interaction.reply(notice('Sorki, kody rabatowe ustawia administracja.'));
    const sub = interaction.options.getSubcommand();
    if (sub === 'lista') return interaction.reply(buildKodyLista());
    const kod = (interaction.options.getString('kod') || '').trim().toUpperCase().replace(/\s+/g, '');
    if (sub === 'usun') {
      if (!sys.kody[kod]) return interaction.reply(notice(`Nie ma kodu \`${clean(kod)}\`.`));
      delete sys.kody[kod];
      saveSys();
      return interaction.reply(notice(`Usunięto kod \`${kod}\`.`, true));
    }
    if (!/^[A-Z0-9_-]{3,20}$/.test(kod)) return interaction.reply(notice('Kod: **3–20 znaków**, tylko litery, cyfry, `-` i `_` (np. `ZIMA10`).'));
    const dni = interaction.options.getInteger('dni');
    sys.kody[kod] = { procent: interaction.options.getInteger('procent'), limit: interaction.options.getInteger('limit') || 0, uzyte: 0, wazneDo: dni ? Date.now() + dni * 86400000 : 0, by: interaction.user.id };
    saveSys();
    const k = sys.kody[kod];
    return interaction.reply(notice(`Dodano kod \`${kod}\` – **−${k.procent}%**${k.limit ? ` • limit \`${k.limit}\` użyć` : ''}${k.wazneDo ? ` • ważny do <t:${Math.floor(k.wazneDo / 1000)}:f>` : ''}. Klient wpisuje go w formularzu zakupu.`, true));
  }

  // ── /ogloszenie → formularz ──
  if (cmd === 'ogloszenie') {
    if (!admin) return interaction.reply(notice('Sorki, ogłoszenia wrzuca administracja.'));
    const kanal = interaction.options.getChannel('kanal')?.id || kanalId('ogloszenia') || interaction.channelId;
    const ping = interaction.options.getString('ping') === 'rola' ? interaction.options.getRole('rola')?.id || 'brak' : interaction.options.getString('ping') || 'brak';
    return interaction.showModal(buildOgloszenieModal(kanal, ping));
  }
  if (interaction.isModalSubmit() && klucz === 'msog_m') {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const ch = await interaction.guild.channels.fetch(a1).catch(() => null);
    if (!ch) return interaction.editReply(notice('Nie znalazłem kanału ogłoszeń.'));
    let plik = null;
    try {
      const att = interaction.fields.getUploadedFiles('obraz')?.first();
      const res = att && (await fetch(att.url).catch(() => null));
      if (res?.ok) {
        const ext = (/\.(png|jpe?g|gif|webp)(\?|$)/i.exec(att.name || att.url)?.[1] || 'png').toLowerCase();
        plik = new AttachmentBuilder(Buffer.from(await res.arrayBuffer()), { name: `ogloszenie.${ext}` });
      }
    } catch {
      /* bez obrazka */
    }
    const link = (interaction.fields.getTextInputValue('link') || '').trim();
    const p = buildOgloszenie({
      tytul: interaction.fields.getTextInputValue('tytul'),
      tresc: interaction.fields.getTextInputValue('tresc'),
      link,
      obraz: plik?.name,
      ping: a2 === 'brak' ? null : a2,
      autor: interaction.user.id,
    });
    const msg = await ch.send({ ...p, files: [...(p.files || []), ...(plik ? [plik] : [])] }).catch((e) => e);
    if (msg instanceof Error) return interaction.editReply(notice(`Discord nie przyjął ogłoszenia (${clean(msg.message)}).`));
    return interaction.editReply(notice(`Ogłoszenie poszło: ${msg.url}`, true));
  }

  // ── /ankieta ──
  if (cmd === 'ankieta') {
    if (!admin && !isSeller(interaction.member)) return interaction.reply(notice('Sorki, ankiety robi administracja.'));
    const opcje = interaction.options
      .getString('opcje')
      .split(/[;|\n]/)
      .map((x) => x.trim())
      .filter(Boolean);
    if (opcje.length < 2 || opcje.length > 5) return interaction.reply(notice('Podaj **od 2 do 5** odpowiedzi oddzielonych średnikiem, np. `Tak; Nie; Nie wiem`.'));
    const koniec = parseEnd(interaction.options.getString('czas') || '1d');
    if (!koniec || koniec <= Date.now()) return interaction.reply(notice('Zły czas – wpisz np. `1d`, `12h`, `30m` albo `30.11.2026 20:00`.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const ch = interaction.options.getChannel('kanal') || interaction.channel;
    const a = { id: randomTicketId(), guildId: interaction.guildId, channelId: ch.id, pytanie: interaction.options.getString('pytanie'), opcje, glosy: {}, koniec, ended: false, by: interaction.user.id };
    const msg = await ch.send(buildAnkieta(a)).catch((e) => e);
    if (msg instanceof Error) return interaction.editReply(notice(`Discord nie przyjął ankiety (${clean(msg.message)}).`));
    a.messageId = msg.id;
    sys.ankiety[a.id] = a;
    saveSys();
    return interaction.editReply(notice(`Ankieta wystartowała: ${msg.url}`, true));
  }
  if (interaction.isButton() && klucz === 'msan_v') {
    const a = sys.ankiety[a1];
    if (!a || a.ended) return interaction.reply(notice('Ta ankieta jest już **zakończona**.'));
    const i = Number(a2);
    if (a.glosy[interaction.user.id] === i) return interaction.reply(notice(`Już głosujesz na **${clean(a.opcje[i])}** 😉`));
    const zmiana = a.glosy[interaction.user.id] !== undefined;
    a.glosy[interaction.user.id] = i;
    saveSys();
    odswiezAnkiete(a);
    return interaction.reply(notice(`${zmiana ? 'Zmieniono głos' : 'Zagłosowano'} na **${clean(a.opcje[i])}**!`, true));
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iDodatki });
