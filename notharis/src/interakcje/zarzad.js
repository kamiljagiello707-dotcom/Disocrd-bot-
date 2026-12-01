// 🌙 Notharis Studio ︲ interakcje: panel ownera, rozliczenia, panel twórców, giełda zleceń (też na PV), dropy, /drop
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const PREFIKSY_ZARZADU = ['nown_', 'nfin_', 'ntw_', 'nzl_', 'ndr_'];
const tylkoOwner = () => notice('Hola hola 😅 – to **tylko dla ownera**.');
const tylkoZarzad = () => notice('Hola hola 😅 – to **tylko dla zarządu**.');
const tylkoTworcy = () => notice('Ten panel jest dla **twórców** i zespołu.');
const avatarOf = async (guild, userId) => (await guild.members.fetch(userId).catch(() => null))?.displayAvatarURL?.({ size: 256, extension: 'png' }) || null;

// panele zarządu odświeżają się same (co 30 s, tylko gdy coś się zmieniło)
const ostatniWyglad = {};
async function odswiezPaneleZarzadu(force = false) {
  for (const key of ['owner', 'rozliczenia', 'tworcy', 'zlecenia', 'boosterzy', 'emotki', 'rekrutacjaadm', 'podaniaadm']) {
    const p = sys.panels[key];
    if (!p || !PANELS[key]) continue;
    const ch = await client.channels.fetch(p.channelId).catch(() => null);
    if (!ch) continue;
    const panel = PANELS[key].build(ch.guild.id);
    const wyglad = JSON.stringify(panel.components.map((c) => c.toJSON()));
    if (!force && ostatniWyglad[key] === wyglad) continue;
    ostatniWyglad[key] = wyglad;
    await ch.messages.edit(p.messageId, forEdit(panel)).catch((e) => console.error(`Panel ${key}:`, e.message));
  }
}

async function iZarzad(interaction) {
  const id = interaction.customId || '';
  const cmd = interaction.isChatInputCommand() ? interaction.commandName : null;
  if (cmd !== 'drop' && !PREFIKSY_ZARZADU.some((p) => id.startsWith(p))) return DALEJ; // nie moja interakcja
  const [klucz, a1] = id.split(':');
  const guild = interaction.guild;

  // ── giełda zleceń (działa też na PV) ──
  if (interaction.isButton() && (klucz === 'nzl_biore' || klucz === 'nzl_przyjmij')) return wezZlecenie(interaction, a1);
  if (interaction.isButton() && klucz === 'nzl_odrzuc') {
    const t = sys.tickets[a1];
    if (!t) return interaction.reply(notice('To zlecenie jest już **nieaktualne**.'));
    t.gieldaPv = (t.gieldaPv || []).filter((w) => !(w.userId === interaction.user.id && w.odOwnera));
    saveSys();
    await interaction.update(forEdit(kartaZlecenia(t, { odOwnera: true, odrzucone: true })));
    const g = client.guilds.cache.get(t.guildId);
    const ch = g && (await g.channels.fetch(kanalId('owner') || '0').catch(() => null));
    await ch?.send(msPanel(`${LOGO}${S}${SHOP}™ × Zlecenie Odrzucone`, [`> ${OE.x}${S}<@${interaction.user.id}> **odrzucił** zlecenie \`#${t.id}\` (<#${t.channelId}>) – wyślij je komuś innemu.`], 'Zlecenia')).catch(() => {});
    return;
  }
  if (!interaction.inGuild()) return interaction.reply(notice('Ta opcja działa tylko na serwerze.'));

  // ── /drop + odbiór dropa ──
  if (cmd === 'drop') {
    if (!isSeller(interaction.member) && !ownerInt(interaction)) return interaction.reply(tylkoZarzad());
    const d = await startDrop(guild, {
      procent: interaction.options.getInteger('procent') ?? DR().auto.procent,
      ilosc: interaction.options.getInteger('ilosc') ?? 1,
      minut: interaction.options.getInteger('minuty') ?? 30,
      nagroda: interaction.options.getString('nagroda') || '',
      by: interaction.user.id,
    });
    return interaction.reply(d ? notice(`Drop \`#${d.id}\` wystartował na <#${d.channelId}> – kto pierwszy, ten lepszy!`, true) : notice('Nie znalazłem kanału dropów – sprawdź `channels.dropy` w config.js.'));
  }
  if (interaction.isButton() && klucz === 'ndr_odbierz') return odbierzDrop(interaction, a1);

  // ── rozliczenia (owner + zarząd) ──
  if (klucz.startsWith('nfin_')) {
    if (klucz === 'nfin_zglm' && interaction.isModalSubmit()) {
      if (!jestTworca(interaction.member)) return interaction.reply(tylkoTworcy());
      const kwota = kwotaZ(interaction.fields.getTextInputValue('kwota'));
      if (!kwota) return interaction.reply(notice('Ups, coś tu nie gra 😅 – kwotę wpisz jako __liczbę__, np. `40`.'));
      const ch = await guild.channels.fetch(kanalId('rozliczenia') || '0').catch(() => null);
      if (!ch) return interaction.reply(notice('Brak kanału rozliczeń – daj znać ownerowi.'));
      sys.finanse.licznik += 1;
      const z = { id: sys.finanse.licznik, guildId: guild.id, userId: interaction.user.id, kwota, notatka: interaction.fields.getTextInputValue('notatka') || '', at: now() };
      const msg = await ch.send(buildZgloszenie(z)).catch(() => null);
      if (!msg) return interaction.reply(notice('Nie udało się wysłać zgłoszenia – spróbuj za chwilę.'));
      Object.assign(z, { channelId: ch.id, messageId: msg.id });
      sys.finanse.zgloszenia[z.id] = z;
      saveSys();
      return interaction.reply(notice(`Zgłoszono wpłatę \`${pln(kwota)}\` – owner potwierdzi ją __na spokojnie__.`, true));
    }
    if (!zarzadInt(interaction)) return interaction.reply(tylkoZarzad());
    if (klucz === 'nfin_wplata') return interaction.showModal(modalWplaty('wplata'));
    if (klucz === 'nfin_hist') return interaction.reply(buildHistoriaWplat(guild.id));
    if (klucz === 'nfin_przyp') {
      if (now() - (sys.finanse.przypomniano || 0) < 6 * 3600) return interaction.reply(notice(`Przypomnienie poszło niedawno – kolejne <t:${sys.finanse.przypomniano + 6 * 3600}:R>.`));
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      return interaction.editReply(notice(`Wysłano przypomnienie do \`${await przypomnijOWplatach(guild)}\` os.`, true));
    }
    if (klucz === 'nfin_m' && interaction.isModalSubmit()) {
      const [, typ, uid] = id.split(':');
      const kto = uid || interaction.fields.getSelectedUsers('kto')?.first()?.id;
      const kwota = kwotaZ(interaction.fields.getTextInputValue('kwota'));
      if (!kto || !kwota) return interaction.reply(notice('Ups, coś tu nie gra 😅 – wybierz osobę i wpisz kwotę jako __liczbę__.'));
      if (typ === 'premia' && !ownerInt(interaction)) return interaction.reply(tylkoOwner());
      const notatka = interaction.fields.getTextInputValue('notatka') || '';
      dodajWplate(guild.id, kto, kwota, interaction.user.id, notatka, typ === 'premia' ? 'premia' : 'wplata');
      const u = await client.users.fetch(kto).catch(() => null);
      await u
        ?.send(
          msPanel(
            `${LOGO}${S}${SHOP}™ × ${typ === 'premia' ? 'Premia' : 'Wpłata Zaksięgowana'}`,
            [
              typ === 'premia'
                ? `> ${OE.prezent}${S}**Dostałeś premię!** 🎉 \`${pln(kwota)}\`${notatka ? ` – ${clean(notatka)}` : ''}. Odliczyliśmy ją od Twojego salda.`
                : `> ${OE.check}${S}**Wpłata zaksięgowana:** \`${pln(kwota)}\`. Do zapłaty zostało \`${pln(bilans(guild.id, kto).doZaplaty)}\`.`,
            ],
            typ === 'premia' ? 'Premia' : 'Rozliczenie',
          ),
        )
        .catch(() => {});
      odswiezPaneleZarzadu().catch(() => {});
      return interaction.reply(notice(`${typ === 'premia' ? 'Premia' : 'Wpłata'} \`${pln(kwota)}\` dla <@${kto}> zapisana. Saldo: \`${pln(bilans(guild.id, kto).doZaplaty)}\` do zapłaty.`, true));
    }
    if ((klucz === 'nfin_zok' || klucz === 'nfin_zno') && interaction.isButton()) {
      const z = sys.finanse.zgloszenia[a1];
      if (!z || z.status) return interaction.reply(notice('To zgłoszenie jest już **rozpatrzone**.'));
      Object.assign(z, { status: klucz === 'nfin_zok' ? 'ok' : 'nie', by: interaction.user.id, kiedy: now() });
      if (z.status === 'ok') dodajWplate(z.guildId, z.userId, z.kwota, interaction.user.id, z.notatka || 'zgłoszenie twórcy');
      saveSys();
      await interaction.update(forEdit(buildZgloszenie(z)));
      const u = await client.users.fetch(z.userId).catch(() => null);
      await u
        ?.send(
          msPanel(
            `${LOGO}${S}${SHOP}™ × Rozliczenie`,
            [
              z.status === 'ok'
                ? `> ${OE.check}${S}**Wpłata potwierdzona!** \`${pln(z.kwota)}\` – do zapłaty zostało \`${pln(bilans(z.guildId, z.userId).doZaplaty)}\`. Dzięki!`
                : `> ${OE.x}${S}Wpłata \`${pln(z.kwota)}\` **nie została potwierdzona** – pogadaj z ownerem, co się nie zgadza.`,
            ],
            'Rozliczenie',
          ),
        )
        .catch(() => {});
      odswiezPaneleZarzadu().catch(() => {});
      return;
    }
  }

  // ── panel twórców ──
  if (klucz.startsWith('ntw_')) {
    if (!jestTworca(interaction.member)) return interaction.reply(tylkoTworcy());
    const uid = interaction.user.id;
    if (klucz === 'ntw_menu' && interaction.isStringSelectMenu()) {
      const v = interaction.values[0];
      if (v === 'urlop') await interaction.showModal(modalUrlopu());
      else
        await interaction.reply(
          { staty: buildMojeStaty, moje: buildMojeZlecenia, wolne: (g) => buildWolneZlecenia(g), ranking: (g) => buildRankingZespolu(g), rozliczenie: buildMojeRozliczenie }[v](guild.id, uid),
        );
      return interaction.message.edit(forEdit(buildPanelTworcow(guild.id))).catch(() => {}); // menu wraca do „Wybierz…”
    }
    if (klucz === 'ntw_dost' && interaction.isStringSelectMenu()) {
      const m = kadra.members[kluczGU(guild.id, uid)];
      if (!m) {
        await interaction.reply(notice('Dostępność ustawia **kadra** – poproś ownera o dodanie do zespołu.'));
      } else {
        m.dostepnosc = { status: interaction.values[0], info: '', at: now() };
        saveKadra();
        await refreshKadraPanels(guild);
        await interaction.reply(notice(`Twoja dostępność: \`${dostepnoscTekst(m)}\`${m.dostepnosc.status === 'offline' ? ' – nie dostaniesz zleceń na PV.' : ''}`, true));
      }
      return interaction.message.edit(forEdit(buildPanelTworcow(guild.id))).catch(() => {});
    }
    if (klucz === 'ntw_zglos') return interaction.showModal(modalZgloszenia());
    if (klucz === 'ntw_urlopm' && interaction.isModalSubmit()) {
      const m = kadra.members[kluczGU(guild.id, uid)];
      if (!m) return interaction.reply(notice('Urlop zgłasza **kadra** – poproś ownera o dodanie do zespołu.'));
      const doKiedy = clean(interaction.fields.getTextInputValue('do'));
      const powod = clean(interaction.fields.getTextInputValue('powod') || '');
      m.dostepnosc = { status: 'offline', info: `Urlop do ${doKiedy}${powod ? ` – ${powod}` : ''}`.slice(0, 80), at: now() };
      saveKadra();
      await refreshKadraPanels(guild);
      const ch = await guild.channels.fetch(kanalId('owner') || '0').catch(() => null);
      await ch?.send(msPanel(`${LOGO}${S}${SHOP}™ × Urlop`, [`> ${OE.kalendarz}${S}<@${uid}> bierze **urlop do ${doKiedy}**${powod ? ` – ${powod}` : ''}. Nie dostanie zleceń na PV.`], 'Urlop')).catch(() => {});
      return interaction.reply(notice(`Urlop do \`${doKiedy}\` zapisany – odpocznij! Wrócisz, ustawiając dostępność na **Dostępny**.`, true));
    }
  }

  // ── panel ownera ──
  if (klucz.startsWith('nown_')) {
    if (!ownerInt(interaction)) return interaction.reply(tylkoOwner());
    const odswiez = () => odswiezPaneleZarzadu().catch(() => {});
    if (klucz === 'nown_prac' && interaction.isStringSelectMenu()) {
      const uid = interaction.values[0];
      await interaction.reply(buildKartaPracownika(guild.id, uid, await avatarOf(guild, uid)));
      return interaction.message.edit(forEdit(buildOwnerPanel(guild.id))).catch(() => {});
    }
    if (klucz === 'nown_fin') return interaction.reply(buildFinanseOwnera(guild.id));
    if (klucz === 'nown_zl') return interaction.reply(buildZleceniaOwnera(guild.id));
    if (klucz === 'nown_studio') {
      sys.studio = { open: !sys.studio.open, note: sys.studio.open ? 'Przerwa' : '' };
      saveSys();
      await odswiezCennik(true);
      await interaction.update(forEdit(buildOwnerPanel(guild.id)));
      return interaction.followUp(notice(sys.studio.open ? 'Studio **otwarte** – przyjmujemy zamówienia!' : 'Studio na **przerwie** – zakupy zablokowane.', true));
    }
    if (klucz === 'nown_przyp') {
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      return interaction.editReply(notice(`Wysłano przypomnienie do \`${await przypomnijOWplatach(guild)}\` os.`, true));
    }
    if (klucz === 'nown_drop') return interaction.showModal(modalDropu());
    if (klucz === 'nown_ogl') return interaction.showModal(modalOgloszeniaZespolu());
    if (klucz === 'nown_dodaj') return interaction.showModal(modalNowegoPracownika());
    if (klucz === 'nown_zlsel' && interaction.isStringSelectMenu()) {
      const t = sys.tickets[interaction.values[0]];
      if (!t || t.closed) return interaction.update(forEdit(notice('To zlecenie jest już **nieaktualne**.')));
      const ok = await wyslijZlecenieDo(t, a1);
      return interaction.update(forEdit(notice(ok ? `Wysłano zlecenie \`#${t.id}\` do <@${a1}> na **PV** – dam znać, jak odpowie.` : `<@${a1}> ma zablokowane PV – napisz do niego sam.`, ok)));
    }
    // przyciski z karty pracownika
    const uid = a1;
    if (klucz === 'nown_p_prow') return interaction.showModal(modalProwizji(uid, prowizjaOf(guild.id, uid)));
    if (klucz === 'nown_p_wpl') return interaction.showModal(modalWplaty('wplata', uid));
    if (klucz === 'nown_p_prem') return interaction.showModal(modalWplaty('premia', uid));
    if (klucz === 'nown_p_ostr') return interaction.showModal(modalOstrzezenia(uid));
    if (klucz === 'nown_p_zl') return interaction.reply(buildWyborZlecenia(guild.id, uid));
    if (klucz === 'nown_p_zaw') {
      const k = kluczGU(guild.id, uid);
      const teraz = !zawieszony(guild.id, uid);
      if (teraz) sys.zespolAdm.zawieszeni[k] = { at: now(), by: interaction.user.id };
      else delete sys.zespolAdm.zawieszeni[k];
      saveSys();
      if (kadra.members[k]) {
        kadra.members[k].status = teraz ? 'Zawieszony' : 'Aktywny';
        saveKadra();
        await refreshKadraPanels(guild);
      }
      const u = await client.users.fetch(uid).catch(() => null);
      await u
        ?.send(msPanel(`${LOGO}${S}${SHOP}™ × Status w Zespole`, [teraz ? `> ${OE.klodka}${S}Zostałeś **zawieszony** – na razie nie bierzesz zleceń. Pogadaj z ownerem.` : `> ${OE.klodka_otwarta}${S}**Wracasz do gry!** Zawieszenie zdjęte – możesz brać zlecenia.`], 'Status w Zespole'))
        .catch(() => {});
      odswiez();
      return interaction.update(forEdit(buildKartaPracownika(guild.id, uid, await avatarOf(guild, uid))));
    }
    if (klucz === 'nown_p_usun') {
      const c = newContainer();
      c.addTextDisplayComponents(text(`${OE.ostrzezenie}${S}Na pewno **usunąć** <@${uid}> z kadry? Historia zleceń i rozliczeń zostaje.`));
      c.addActionRowComponents(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`nown_p_usunok:${uid}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`${S}Tak, usuń`)));
      return interaction.reply({ components: [c], flags: EPH, allowedMentions: { parse: [] } });
    }
    if (klucz === 'nown_p_usunok') {
      delete kadra.members[kluczGU(guild.id, uid)];
      saveKadra();
      await refreshKadraPanels(guild);
      odswiez();
      return interaction.update(forEdit(notice(`Usunięto <@${uid}> z kadry.`, true)));
    }
    // formularze
    if (!interaction.isModalSubmit()) return;
    if (klucz === 'nown_m_prow') {
      const n = Number(String(interaction.fields.getTextInputValue('proc')).replace(',', '.').replace('%', ''));
      if (!Number.isFinite(n) || n < 0 || n > 100) return interaction.reply(notice('Ups 😅 – prowizję wpisz jako __liczbę od 0 do 100__.'));
      sys.finanse.prowizje[kluczGU(guild.id, uid)] = Math.round(n * 10) / 10;
      saveSys();
      odswiez();
      return interaction.reply(notice(`Prowizja <@${uid}>: \`${Math.round(n * 10) / 10}%\` od nowych zleceń (stare liczą się po starej stawce).`, true));
    }
    if (klucz === 'nown_m_ostr') {
      const powod = interaction.fields.getTextInputValue('powod');
      const lista = (sys.zespolAdm.ostrzezenia[kluczGU(guild.id, uid)] ||= []);
      lista.push({ powod, by: interaction.user.id, at: now() });
      saveSys();
      const max = config.zespol?.maxOstrzezen || 3;
      const u = await client.users.fetch(uid).catch(() => null);
      await u?.send(msPanel(`${LOGO}${S}${SHOP}™ × Ostrzeżenie`, [`> ${OE.ostrzezenie}${S}Dostałeś **ostrzeżenie** (\`${lista.length}/${max}\`): ${clean(powod)}`, `> ${OE.arrow}${S}Coś niejasne? Pogadaj z ownerem – ogarniemy to __na spokojnie__.`], 'Ostrzeżenie')).catch(() => {});
      return interaction.reply(notice(`Ostrzeżenie dla <@${uid}> zapisane (\`${lista.length}/${max}\`)${lista.length >= max ? ' – limit osiągnięty, rozważ zawieszenie.' : '.'}`, true));
    }
    if (klucz === 'nown_m_drop') {
      const procent = Math.round(Number(interaction.fields.getTextInputValue('procent')) || 0);
      const ilosc = Math.round(Number(interaction.fields.getTextInputValue('ilosc')) || 1);
      const minut = Math.round(Number(interaction.fields.getTextInputValue('minut')) || 30);
      const nagroda = interaction.fields.getTextInputValue('nagroda') || '';
      if (!nagroda && (procent < 1 || procent > 90)) return interaction.reply(notice('Ups 😅 – rabat wpisz jako __liczbę od 1 do 90__ (albo podaj inną nagrodę).'));
      const d = await startDrop(guild, { procent, ilosc, minut, nagroda, by: interaction.user.id });
      return interaction.reply(d ? notice(`Drop \`#${d.id}\` wystartował na <#${d.channelId}>!`, true) : notice('Nie znalazłem kanału dropów – sprawdź `channels.dropy` w config.js.'));
    }
    if (klucz === 'nown_m_ogl') {
      const tytul = interaction.fields.getTextInputValue('tytul');
      const tresc = interaction.fields.getTextInputValue('tresc');
      await interaction.deferReply({ flags: MessageFlags.Ephemeral });
      const panel = buildOgloszenieZespolu(tytul, tresc, interaction.user.id);
      let ile = 0;
      for (const m of kadraSerwera(guild.id)) {
        const u = await client.users.fetch(m.userId).catch(() => null);
        if (u && (await u.send(panel).then(() => true).catch(() => false))) ile += 1;
      }
      const ch = await guild.channels.fetch(kanalId('tworcy') || '0').catch(() => null);
      await ch?.send(panel).catch(() => {});
      sys.panels.tworcy && ch && (await przeniesPanelTworcow(ch));
      return interaction.editReply(notice(`Ogłoszenie poszło na PV do \`${ile}\` os.${ch ? ` i na <#${ch.id}>` : ''}.`, true));
    }
    if (klucz === 'nown_m_dodaj') {
      const kto = interaction.fields.getSelectedUsers('kto')?.first();
      const stanowisko = interaction.fields.getTextInputValue('stanowisko');
      if (!kto) return interaction.reply(notice('Wybierz osobę.'));
      const k = kluczGU(guild.id, kto.id);
      const member = await guild.members.fetch(kto.id).catch(() => null);
      kadra.members[k] = { ...(kadra.members[k] || {}), guildId: guild.id, userId: kto.id, name: member?.displayName || kto.globalName || kto.username, role: stanowisko, since: kadra.members[k]?.since || now(), status: 'Aktywny' };
      saveKadra();
      const proc = interaction.fields.getTextInputValue('prowizja');
      if (proc && Number.isFinite(Number(proc.replace(',', '.').replace('%', '')))) sys.finanse.prowizje[k] = Math.max(0, Math.min(100, Number(proc.replace(',', '.').replace('%', ''))));
      saveSys();
      await refreshKadraPanels(guild);
      odswiez();
      return interaction.reply(notice(`Dodano <@${kto.id}> do kadry jako **${clean(stanowisko)}** (prowizja \`${prowizjaOf(guild.id, kto.id)}%\`).`, true));
    }
  }

  return DALEJ;
}

// panel twórców pod ogłoszeniem (żeby był zawsze na dole kanału)
async function przeniesPanelTworcow(ch) {
  const p = sys.panels.tworcy;
  if (p?.channelId !== ch.id) return;
  await ch.messages.delete(p.messageId).catch(() => {});
  const msg = await ch.send(buildPanelTworcow(ch.guild.id)).catch(() => null);
  if (msg) {
    sys.panels.tworcy = { channelId: ch.id, messageId: msg.id };
    saveSys();
  }
}

Object.assign(global, { iZarzad, odswiezPaneleZarzadu, przeniesPanelTworcow });
