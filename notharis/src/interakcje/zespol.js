// 🌙 Notharis Studio ︲ interakcje: /dostepnosc, /notatka, /szablon, /raport, „Zostaw ticket otwarty”
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function iZespol(interaction) {
  const cmd = interaction.isChatInputCommand() ? interaction.commandName : null;
  const zespol = jestZespol(interaction.member);

  // ── /dostepnosc ──
  if (cmd === 'dostepnosc') {
    const m = kadra.members[`${interaction.guildId}:${interaction.user.id}`];
    if (!m) return interaction.reply(notice('Dostępność ustawia **kadra** – poproś administrację o `/kadra dodaj`.'));
    const status = interaction.options.getString('status');
    m.dostepnosc = { status, info: interaction.options.getString('info') || '', at: now() };
    saveKadra();
    await refreshKadraPanels(interaction.guild);
    return interaction.reply(notice(`Twoja dostępność: \`${dostepnoscTekst(m)}\`${status === 'offline' ? ' – nie dostaniesz PV z „Powiadom sprzedawców”.' : ''}`, true));
  }

  // ── /notatka dodaj | lista | usun ──
  if (cmd === 'notatka') {
    if (!zespol) return interaction.reply(notice('Notatki o klientach są tylko dla **zespołu**.'));
    const osoba = interaction.options.getUser('osoba');
    const klucz = `${interaction.guildId}:${osoba.id}`;
    const sub = interaction.options.getSubcommand();
    if (sub === 'dodaj') {
      const lista = (sys.notatki[klucz] ||= []);
      lista.push({ n: (lista.at(-1)?.n || 0) + 1, tekst: interaction.options.getString('tekst'), by: interaction.user.id, at: now() });
      saveSys();
      return interaction.reply(notice(`Dodano notatkę o <@${osoba.id}> (\`${lista.length}\` łącznie).`, true));
    }
    if (sub === 'usun') {
      const nr = interaction.options.getInteger('numer');
      const przed = notatkiOf(interaction.guildId, osoba.id).length;
      sys.notatki[klucz] = notatkiOf(interaction.guildId, osoba.id).filter((x) => x.n !== nr);
      saveSys();
      return interaction.reply(notice(przed !== sys.notatki[klucz].length ? `Usunięto notatkę \`${nr}\`.` : `Nie ma notatki \`${nr}\`.`, przed !== sys.notatki[klucz].length));
    }
    return interaction.reply(buildNotatki(interaction.guildId, osoba.id));
  }

  // ── /szablon – szybka odpowiedź w tickecie ──
  if (cmd === 'szablon') {
    if (!zespol) return interaction.reply(notice('Szablony są tylko dla **zespołu**.'));
    const t = sys.tickets[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('Szablon wyślesz **w tickecie**.'));
    const s = SZABLONY().find((x) => x.id === interaction.options.getString('nazwa'));
    if (!s) return interaction.reply(notice('Nie ma takiego szablonu.'));
    t.lastStaffReplyAt = now();
    saveSys();
    return interaction.reply(buildSzablon(s, t, interaction.user.id));
  }

  // ── /raport ──
  if (cmd === 'raport') {
    if (!isSeller(interaction.member)) return interaction.reply(notice('Raport jest tylko dla **administracji**.'));
    return interaction.reply(buildRaport(interaction.guildId, interaction.options.getString('okres') || 'tydzien'));
  }

  // ── martwy ticket: „Zostaw ticket otwarty” ──
  if (interaction.isButton() && interaction.customId === 'msid_keep') {
    const t = sys.tickets[interaction.channelId];
    if (!t || t.closed) return interaction.reply(notice('To nie jest aktywny ticket.'));
    if (interaction.user.id !== t.ownerId && !canHandleTicket(interaction.member, t)) return interaction.reply(notice('Ten przycisk jest dla klienta i zespołu.'));
    t.keepAt = now();
    t.martwyWarnAt = null;
    saveSys();
    return interaction.update(msPanel(`${LOGO}${S}${SHOP}™ × Cisza w Tickecie`, [`> ${OE.klodka_otwarta}${S}<@${interaction.user.id}> zostawił ticket **otwarty** – licznik ciszy zaczyna się od nowa.`], 'Cisza w Tickecie'));
  }

  return DALEJ; // nie moja interakcja – sprawdza następny plik
}

Object.assign(global, { iZespol });
