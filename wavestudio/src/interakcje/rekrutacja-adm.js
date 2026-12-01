// 🌊 WaveStudio ︲ interakcje: rekrutacja do administracji + /adm (powołaj, awans, degradacja, zdejmij, skład)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const tylkoRekruter = () => notice('Hola hola 😅 – to **tylko dla __zarządu__**.');
const naUpdateRa = (p) => ({ ...p, flags: V2 });
const nowyIdPodania = () => (RAD.licznik += 1);

// wspólne akcje (panel, karta, /adm)
async function powolaj(interaction, { kto, stId, powod, tryb, probny }) {
  const guild = interaction.guild;
  const st = stAdm(stId);
  if (!st) return interaction.reply(notice('Nie ma takiego stanowiska.'));
  if (st.id === 'zarzad' && !ownerInt(interaction)) return interaction.reply(notice('Do **Zarządu** powołuje tylko __owner__.'));
  if (kto.bot) return interaction.reply(notice('Bota nie powołasz 😄'));
  if (tryb === 'wpis') {
    await nadajStanowisko(guild, kto.id, st.id, { probny, by: interaction.user.id, typ: 'wpis', powod });
    odswiezPaneleZarzadu().catch(() => {});
    return interaction.reply(notice(`Wpisano <@${kto.id}> do składu jako **${st.nazwa}**${probny ? ' (okres próbny)' : ''}.`, true));
  }
  if (Object.values(RAD.powolania).some((x) => x.guildId === guild.id && x.userId === kto.id && x.status === 'czeka')) return interaction.reply(notice(`<@${kto.id}> ma już **oczekujące powołanie**.`));
  RAD.licznik += 1;
  const pw = { id: RAD.licznik, guildId: guild.id, userId: kto.id, stanowisko: st.id, powod, probny, by: interaction.user.id, at: now(), wygasa: now() + RA().waznoscPowolaniaGodzin * 3600, status: 'czeka' };
  const u = await client.users.fetch(kto.id).catch(() => null);
  const msg = u && (await u.send(kartaPowolania(pw)).catch(() => null));
  if (!msg) return interaction.reply(notice(`<@${kto.id}> ma zablokowane PV – napisz do niego, a potem użyj trybu **Wpis do składu**.`));
  pw.dm = { channelId: msg.channelId, messageId: msg.id };
  RAD.powolania[pw.id] = pw;
  saveSys();
  return interaction.reply(notice(`Powołanie na **${st.nazwa}** poszło do <@${kto.id}> na **PV** – ma <t:${pw.wygasa}:R> na odpowiedź.`, true));
}

async function zmienSzczebel(interaction, kto, kierunek, powod) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(kto.id).catch(() => null);
  const teraz = aktualneStanowisko(guild.id, kto.id, member);
  if (!teraz) return interaction.reply(notice(`<@${kto.id}> nie jest w administracji – użyj **Powołaj**.`));
  const nowy = RA().stanowiska[idxAdm(teraz) + kierunek];
  if (!nowy) return interaction.reply(notice(kierunek > 0 ? `<@${kto.id}> jest już na **najwyższym** szczeblu.` : `<@${kto.id}> jest na **najniższym** szczeblu – użyj **Zdejmij z ADM**.`));
  if ((teraz === 'zarzad' || nowy.id === 'zarzad') && !ownerInt(interaction)) return interaction.reply(notice('Zmiany w **Zarządzie** robi tylko __owner__.'));
  await nadajStanowisko(guild, kto.id, nowy.id, { by: interaction.user.id, typ: kierunek > 0 ? 'awans' : 'degradacja', powod });
  if (kierunek > 0) await ogloszZmianeAdm(guild, 'awans', kto.id, nowy.id, teraz);
  await pvAdm(
    kto.id,
    kierunek > 0 ? 'Awans' : 'Zmiana Stanowiska',
    kierunek > 0
      ? [`> ${OE.rakieta}${S}**Awans!** 🚀 Od teraz jesteś **${nowy.nazwa}** (było: \`${stAdm(teraz)?.nazwa}\`). Dzięki za robotę!`, ...(powod ? [`> ${OE.czat}${S}${clean(powod)}`] : [])]
      : [`> ${OE.ostrzezenie}${S}Twoje stanowisko zmienia się na **${nowy.nazwa}** (było: \`${stAdm(teraz)?.nazwa}\`).`, `> **Powód**${S}${clean(powod || 'brak')}`],
  );
  odswiezPaneleZarzadu().catch(() => {});
  return interaction.reply(notice(`${kierunek > 0 ? 'Awans' : 'Degradacja'}: <@${kto.id}> \`${stAdm(teraz)?.nazwa} → ${nowy.nazwa}\`.`, true));
}

async function zdejmij(interaction, kto, powod) {
  const guild = interaction.guild;
  const teraz = aktualneStanowisko(guild.id, kto.id, await guild.members.fetch(kto.id).catch(() => null));
  if (teraz === 'zarzad' && !ownerInt(interaction)) return interaction.reply(notice('Z **Zarządu** zdejmuje tylko __owner__.'));
  const z = await zdejmijZAdm(guild, kto.id, { by: interaction.user.id, powod });
  await pvAdm(kto.id, 'Administracja', [`> ${OE.zakaz}${S}Nie jesteś już w administracji${z ? ` (\`${stAdm(z)?.nazwa}\`)` : ''}.`, `> **Powód**${S}${clean(powod || 'brak')}`, `> ${OE.serce}${S}Dzięki za czas, który nam dałeś.`]);
  odswiezPaneleZarzadu().catch(() => {});
  return interaction.reply(notice(`Zdjęto <@${kto.id}> z administracji${z ? ` (\`${stAdm(z)?.nazwa}\`)` : ''}.`, true));
}

async function przyjmijPodanie(interaction, p) {
  const guild = interaction.guild;
  Object.assign(p, { status: 'przyjete', decyzja: { by: interaction.user.id, at: now() } });
  await nadajStanowisko(guild, p.userId, p.stanowisko, { probny: true, by: interaction.user.id, typ: 'przyjecie', powod: `podanie #${p.id}` });
  await ogloszZmianeAdm(guild, 'przyjecie', p.userId, p.stanowisko);
  await pvAdm(p.userId, 'Witamy w Administracji', [
    `> ${OE.konfetti}${S}**Gratulacje!** 🎉 Twoje podanie \`#${p.id}\` zostało **przyjęte** – jesteś **${stAdm(p.stanowisko)?.nazwa}**!`,
    `> ${OE.zegar}${S}Teraz **okres próbny** \`${odmDniAdm(RA().okresProbnyDni)}\` – pokaż, na co Cię stać.`,
    `> ${OE.arrow}${S}Zajrzyj na **panel twórców** i ustaw swoją dostępność. Powodzenia!`,
  ]);
  if (p.kanalRozmowy) {
    const ch = await guild.channels.fetch(p.kanalRozmowy).catch(() => null);
    await ch?.send(msPanel(`${LOGO}${S}${SHOP}™ × Decyzja`, [`> ${OE.check}${S}<@${p.userId}> **przyjęty!** 🎉 Kanał rozmowy możecie już zamknąć.`], 'Rozmowa Rekrutacyjna')).catch(() => {});
  }
  saveSys();
  odswiezPaneleZarzadu().catch(() => {});
}

async function iRekrutacjaAdm(interaction) {
  const id = interaction.customId || '';
  const cmd = interaction.isChatInputCommand() && interaction.commandName === 'adm' ? interaction.options.getSubcommand() : null;
  if (!cmd && !id.startsWith('nra_')) return DALEJ; // nie moja interakcja
  let [klucz, a1, a2] = id.split(':');
  // karta podania: menu „Decyzja” (rozmowa / przyjmij / odrzuć / notatka / pełne odpowiedzi) działa jak dawne przyciski
  const zMenu = interaction.isStringSelectMenu?.() && klucz === 'nra_decyzja';
  if (zMenu) {
    klucz = `nra_${interaction.values[0]}`;
    if (klucz === 'nra_pelne') a2 = '1';
    // przy oknach i podglądzie menu od razu wraca do pustego (decyzje i tak odświeżają kartę)
    if (['nra_pelne', 'nra_notatka', 'nra_odrzuc'].includes(klucz) && RAD.podania[a1]) interaction.message?.edit(forEdit(buildKartaPodania(RAD.podania[a1]))).catch(() => {});
  }
  const klik = interaction.isButton() || zMenu;

  // ── powołanie na PV: „Przyjmuję / Odmawiam” ──
  if (klucz === 'nra_pok' || klucz === 'nra_pnie') {
    const pw = RAD.powolania[a1];
    if (!pw || pw.userId !== interaction.user.id) return interaction.reply(notice('To powołanie nie jest dla Ciebie.'));
    if (pw.status !== 'czeka') return interaction.reply(notice('To powołanie jest już **nieaktualne**.'));
    const guild = client.guilds.cache.get(pw.guildId);
    if (!guild) return interaction.reply(notice('Nie widzę serwera – spróbuj za chwilę.'));
    pw.status = klucz === 'nra_pok' ? 'przyjete' : 'odmowa';
    pw.odpowiedz = now();
    saveSys();
    await interaction.update(forEdit(kartaPowolania(pw)));
    if (pw.status === 'przyjete') {
      await nadajStanowisko(guild, pw.userId, pw.stanowisko, { probny: pw.probny, by: pw.by, typ: 'powolanie', powod: pw.powod });
      await ogloszZmianeAdm(guild, 'powolanie', pw.userId, pw.stanowisko);
    }
    await infoDlaZarzadu(guild, 'Powołanie', [
      `> ${pw.status === 'przyjete' ? OE.check : OE.x}${S}<@${pw.userId}> **${pw.status === 'przyjete' ? 'przyjął' : 'odrzucił'}** powołanie na **${stAdm(pw.stanowisko)?.nazwa}** (od <@${pw.by}>).`,
    ]);
    odswiezPaneleZarzadu().catch(() => {});
    return;
  }
  if (!interaction.inGuild()) return interaction.reply(notice('Ta opcja działa tylko na serwerze.'));
  const guild = interaction.guild;
  const uid = interaction.user.id;
  const k = kluczGU(guild.id, uid);

  // ── kandydat: stanowisko → wymagania → 3 kroki ──
  if (interaction.isStringSelectMenu() && id === 'nra_wybierz') {
    const st = stAdm(interaction.values[0]);
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const w = await sprawdzWymagania(guild, uid, st);
    await interaction.editReply(buildKartaStanowiska(st, w));
    return interaction.message.edit(forEdit(buildPanelRekrutacjiAdm(guild.id))).catch(() => {}); // menu wraca do „Wybierz…”
  }
  if (interaction.isButton() && klucz === 'nra_start') {
    const st = stAdm(a1);
    const w = await sprawdzWymagania(guild, uid, st);
    if (!w.ok) return interaction.reply(notice('Coś się zmieniło i **nie spełniasz** już wymagań – wybierz stanowisko jeszcze raz.'));
    const szkic = RAD.szkice[k]?.stanowisko === st.id ? RAD.szkice[k] : (RAD.szkice[k] = { stanowisko: st.id, odpowiedzi: {}, metryki: w.metryki, at: now() });
    szkic.metryki = w.metryki;
    saveSys();
    return interaction.showModal(modalKroku(st, 1, szkic));
  }
  if (interaction.isButton() && klucz === 'nra_dalej') {
    const st = stAdm(a1);
    if (RAD.szkice[k]?.stanowisko !== st?.id) return interaction.reply(notice('Twoje podanie **wygasło** – zacznij od nowa z panelu.'));
    return interaction.showModal(modalKroku(st, Number(a2), RAD.szkice[k]));
  }
  if (interaction.isButton() && id === 'nra_anuluj') {
    delete RAD.szkice[k];
    saveSys();
    return interaction.update(naUpdateRa(notice('Podanie **anulowane** – możesz wrócić, kiedy chcesz.')));
  }
  if (interaction.isModalSubmit() && /^nra_m[123]$/.test(klucz)) {
    const st = stAdm(a1);
    const szkic = RAD.szkice[k];
    if (!st || szkic?.stanowisko !== st.id) return interaction.reply(notice('Twoje podanie **wygasło** – zacznij od nowa z panelu.'));
    const krok = Number(klucz.slice(-1));
    const pole = (n) => {
      try {
        return interaction.fields.getTextInputValue(n) || '';
      } catch {
        return '';
      }
    };
    if (krok === 1) {
      const wiek = Number.parseInt(pole('wiek'), 10);
      if (!Number.isFinite(wiek) || wiek < 10 || wiek > 99) return interaction.reply(notice('Ups, coś tu nie gra 😅 – wiek wpisz jako __liczbę__, np. `16`.'));
      if (wiek < (st.wymagania?.wiek || 13)) return interaction.reply(notice(`Sorki, na **${st.nazwa}** trzeba mieć min. \`${st.wymagania.wiek}\` lat 😕 Wróć za jakiś czas!`));
      Object.assign(szkic.odpowiedzi, { imie: pole('imie'), wiek: String(wiek), godziny: pole('godziny'), kiedy: pole('kiedy'), doswiadczenie: pole('doswiadczenie') });
    } else if (krok === 2) {
      (st.pytania || []).slice(0, 5).forEach((_, i) => (szkic.odpowiedzi[`q${i}`] = pole(`q${i}`)));
    } else {
      Object.assign(szkic.odpowiedzi, { skad: pole('skad'), dodatkowe: pole('dodatkowe') });
    }
    saveSys();
    const odpowiedz = (p) => (interaction.isFromMessage?.() ? interaction.update(naUpdateRa(p)) : interaction.reply(p));
    if (krok < 3) return odpowiedz(buildPostep(st, krok + 1));
    // krok 3 → podanie trafia do zarządu
    const w = await sprawdzWymagania(guild, uid, st);
    if (!w.ok) return odpowiedz(notice('Coś się zmieniło i **nie spełniasz** już wymagań – podanie nie zostało wysłane.'));
    const p = {
      id: nowyIdPodania(),
      guildId: guild.id,
      userId: uid,
      nazwa: interaction.member?.displayName || interaction.user.username,
      avatar: interaction.member?.displayAvatarURL?.({ size: 256, extension: 'png' }) || interaction.user.displayAvatarURL?.({ size: 256, extension: 'png' }) || null,
      stanowisko: st.id,
      odpowiedzi: { ...szkic.odpowiedzi },
      metryki: w.metryki,
      glosy: {},
      notatki: [],
      status: 'nowe',
      at: now(),
    };
    const ch = await guild.channels.fetch(kanalId('podaniaadm') || '0').catch(() => null);
    const msg = ch && (await ch.send(buildKartaPodania(p)).catch((e) => console.error('Podanie ADM:', e.message)));
    if (!msg) return odpowiedz(notice('Ups, **coś się wysypało** 😬 – podanie nie dotarło do zarządu. Spróbuj za chwilę.'));
    p.msg = { channelId: ch.id, messageId: msg.id };
    RAD.podania[p.id] = p;
    delete RAD.szkice[k];
    saveSys();
    await pvAdm(uid, 'Podanie Złożone', [`> ${OE.check}${S}**Podanie \`#${p.id}\` na ${st.nazwa} dotarło do zarządu!** Dzięki 🙌`, `> ${OE.zegar}${S}Zarząd zagłosuje i odezwie się na **PV** – zwykle w ciągu kilku dni.`]);
    odswiezPaneleZarzadu().catch(() => {});
    return odpowiedz(notice(`**Gotowe!** Podanie \`#${p.id}\` na **${st.nazwa}** jest u zarządu – o decyzji dowiesz się na **PV** 📩`, true));
  }
  if (interaction.isButton() && id === 'nra_moje') {
    const moje = Object.values(RAD.podania)
      .filter((p) => p.guildId === guild.id && p.userId === uid)
      .sort((a, b) => b.at - a.at);
    if (!moje.length) return interaction.reply(notice('Nie masz jeszcze **żadnego podania** – wybierz stanowisko z menu!'));
    const p = moje[0];
    const c = newContainer();
    c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Moje Podanie`));
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(
      text(
        `> **Podanie**${S}\`#${p.id}\` na **${stAdm(p.stanowisko)?.nazwa}** • złożone <t:${p.at}:R>\n` +
          `> **Status**${S}\`${STATUSY[p.status]?.[0] || p.status}\`${p.kanalRozmowy ? ` – rozmowa: <#${p.kanalRozmowy}>` : ''}` +
          (p.status === 'odrzucone' && p.powod ? `\n> **Powód**${S}${clean(p.powod)}` : '') +
          (moje.length > 1 ? `\n> **Wcześniej**${S}${moje.slice(1, 4).map((x) => `\`#${x.id} ${STATUSY[x.status]?.[0] || x.status}\``).join(', ')}` : ''),
      ),
    );
    if (AKTYWNE.includes(p.status)) {
      c.addSeparatorComponents(sep());
      c.addActionRowComponents(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`nra_wycofaj:${p.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.x)).setLabel(`Wycofaj podanie`)));
    }
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(foot('Moje Podanie'));
    return interaction.reply({ components: [c], flags: EPH, allowedMentions: { parse: [] } });
  }
  if (interaction.isButton() && klucz === 'nra_wycofaj') {
    const p = RAD.podania[a1];
    if (!p || p.userId !== uid || !AKTYWNE.includes(p.status)) return interaction.reply(notice('Tego podania nie da się już **wycofać**.'));
    Object.assign(p, { status: 'wycofane', decyzja: { by: uid, at: now() } });
    saveSys();
    await odswiezPodanie(p);
    odswiezPaneleZarzadu().catch(() => {});
    return interaction.update(naUpdateRa(notice(`Podanie \`#${p.id}\` **wycofane**. Możesz złożyć nowe, kiedy chcesz.`, true)));
  }

  // ── od tego miejsca: tylko zarząd ──
  if (!jestRekruterem(interaction.member)) return interaction.reply(tylkoRekruter());

  // ── /adm ──
  if (cmd) {
    const kto = interaction.options.getUser('osoba');
    const powod = interaction.options.getString('powod') || '';
    if (cmd === 'sklad') return interaction.reply(buildSkladAdm(guild.id));
    if (cmd === 'powolaj') return powolaj(interaction, { kto, stId: interaction.options.getString('stanowisko'), powod, tryb: interaction.options.getString('tryb') || 'powolanie', probny: interaction.options.getBoolean('probny') ?? false });
    if (cmd === 'awans') return zmienSzczebel(interaction, kto, 1, powod);
    if (cmd === 'degradacja') return zmienSzczebel(interaction, kto, -1, powod);
    if (cmd === 'zdejmij') return zdejmij(interaction, kto, powod);
  }

  // ── panel zarządu ──
  if (interaction.isStringSelectMenu() && id === 'nra_przelacz') {
    const st = stAdm(interaction.values[0]);
    RAD.otwarte[st.id] = !otwarteAdm(st);
    saveSys();
    await interaction.update(forEdit(buildPanelPodanAdm(guild.id)));
    odswiezPaneleZarzadu(true).catch(() => {});
    return interaction.followUp(notice(`Rekrutacja na **${st.nazwa}** jest teraz **${otwarteAdm(st) ? 'otwarta' : 'zamknięta'}**.`, true));
  }
  // menu „Co chcesz zrobić?” w panelu zarządu (dawne przyciski) – po wyborze menu wraca do pustego
  let akcja = interaction.isButton() ? id : null;
  if (interaction.isStringSelectMenu() && id === 'nra_akcja') {
    akcja = `nra_${interaction.values[0]}`;
    interaction.message?.edit(forEdit(buildPanelPodanAdm(guild.id))).catch(() => {});
  }
  if (akcja === 'nra_sklad') return interaction.reply(buildSkladAdm(guild.id));
  if (akcja === 'nra_historia') return interaction.reply(buildHistoriaAdm(guild.id));
  const kto = () => new LabelBuilder().setLabel('Kto?').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('kto').setMaxValues(1));
  const powodPole = (wymagany) =>
    new LabelBuilder().setLabel(wymagany ? 'Powód' : 'Powód (opcjonalnie)').setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setRequired(wymagany).setMaxLength(300).setPlaceholder('Krótko i konkretnie'));
  const wybor = (cid, label, opcje) => new LabelBuilder().setLabel(label).setStringSelectMenuComponent(new StringSelectMenuBuilder().setCustomId(cid).setMinValues(1).setMaxValues(1).addOptions(opcje));
  if (akcja === 'nra_powolaj') {
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId('nra_powolajm')
        .setTitle('Powołaj do administracji')
        .addLabelComponents(
          kto(),
          wybor('stanowisko', 'Stanowisko', RA().stanowiska.map((s) => ({ label: s.nazwa, value: s.id }))),
          wybor('tryb', 'Tryb', [
            { label: 'Powołanie – osoba przyjmuje na PV', value: 'powolanie', default: true },
            { label: 'Wpis do składu – od razu (obecna ADM)', value: 'wpis' },
          ]),
          wybor('probny', 'Okres próbny?', [
            { label: 'Bez okresu próbnego', value: 'nie', default: true },
            { label: `Tak – ${odmDniAdm(RA().okresProbnyDni)}`, value: 'tak' },
          ]),
          powodPole(false),
        ),
    );
  }
  if (['nra_awans', 'nra_degradacja', 'nra_zdejmij'].includes(akcja)) {
    const tytul = { nra_awans: 'Awans', nra_degradacja: 'Degradacja', nra_zdejmij: 'Zdejmij z administracji' }[akcja];
    return interaction.showModal(new ModalBuilder().setCustomId(`${akcja}m`).setTitle(tytul).addLabelComponents(kto(), powodPole(akcja !== 'nra_awans')));
  }
  if (interaction.isModalSubmit() && ['nra_powolajm', 'nra_awansm', 'nra_degradacjam', 'nra_zdejmijm'].includes(id)) {
    const osoba = interaction.fields.getSelectedUsers('kto')?.first();
    if (!osoba) return interaction.reply(notice('Wybierz **osobę**.'));
    const powod = interaction.fields.getTextInputValue('powod') || '';
    if (id === 'nra_powolajm') {
      const v = (n) => interaction.fields.getStringSelectValues(n)?.[0];
      return powolaj(interaction, { kto: osoba, stId: v('stanowisko'), powod, tryb: v('tryb') || 'powolanie', probny: v('probny') === 'tak' });
    }
    if (id === 'nra_zdejmijm') return zdejmij(interaction, osoba, powod);
    return zmienSzczebel(interaction, osoba, id === 'nra_awansm' ? 1 : -1, powod);
  }

  // ── koniec okresu próbnego ──
  if (interaction.isButton() && ['nra_zatw', 'nra_przedl', 'nra_zdejmijp'].includes(klucz)) {
    const kk = kluczGU(guild.id, a1);
    const v = RAD.sklad[kk];
    if (!v) return interaction.reply(notice('Tej osoby nie ma już w składzie.'));
    const st = stAdm(v.stanowisko);
    let info = '';
    if (klucz === 'nra_zatw') {
      Object.assign(v, { probnyDo: null, przypomniano: null });
      wpiszHistorie(guild.id, a1, 'zatwierdzenie', { na: v.stanowisko, by: uid });
      await ogloszZmianeAdm(guild, 'zatwierdzenie', a1, v.stanowisko);
      await pvAdm(a1, 'Okres Próbny', [`> ${OE.check}${S}**Okres próbny zaliczony!** 🎉 Zostajesz z nami na stałe jako **${st.nazwa}**.`]);
      info = `> ${OE.check}${S}<@${a1}> **zatwierdzony** jako **${st.nazwa}** przez <@${uid}>.`;
    } else if (klucz === 'nra_przedl') {
      Object.assign(v, { probnyDo: now() + RA().okresProbnyDni * 86400, przypomniano: null });
      wpiszHistorie(guild.id, a1, 'przedluzenie', { na: v.stanowisko, by: uid });
      await pvAdm(a1, 'Okres Próbny', [`> ${OE.zegar}${S}Twój okres próbny został **przedłużony** do <t:${v.probnyDo}:D> – dawaj z siebie wszystko!`]);
      info = `> ${OE.zegar}${S}Okres próbny <@${a1}> **przedłużony** do <t:${v.probnyDo}:D> przez <@${uid}>.`;
    } else {
      await zdejmijZAdm(guild, a1, { by: uid, powod: 'nie zaliczył okresu próbnego' });
      await pvAdm(a1, 'Okres Próbny', [`> ${OE.zakaz}${S}Tym razem **nie zaliczyłeś** okresu próbnego na **${st.nazwa}**. Dzięki za próbę – możesz spróbować znowu za jakiś czas.`]);
      info = `> ${OE.zakaz}${S}<@${a1}> **zdjęty** po okresie próbnym przez <@${uid}>.`;
    }
    saveSys();
    odswiezPaneleZarzadu().catch(() => {});
    return interaction.update(forEdit(msPanel(`${LOGO}${S}${SHOP}™ × Koniec Okresu Próbnego`, [info], 'Okres Próbny')));
  }

  // ── karta podania ──
  const p = RAD.podania[a1];
  if (!p && klucz.startsWith('nra_')) return interaction.reply(notice('Nie ma takiego podania.'));
  if (interaction.isButton() && ['nra_za', 'nra_przeciw', 'nra_wstrz'].includes(klucz)) {
    if (!AKTYWNE.includes(p.status)) return interaction.reply(notice('Głosowanie przy tym podaniu jest **zamknięte**.'));
    if (p.userId === uid) return interaction.reply(notice('Na swoje podanie nie głosujesz 😄'));
    const glos = { nra_za: 'za', nra_przeciw: 'przeciw', nra_wstrz: 'wstrz' }[klucz];
    if (p.glosy[uid] === glos) delete p.glosy[uid];
    else p.glosy[uid] = glos;
    saveSys();
    return interaction.update(forEdit(buildKartaPodania(p)));
  }
  if (klik && klucz === 'nra_pelne') {
    const widok = buildPelnePodanie(p, Number(a2) || 1);
    return interaction.message?.flags?.has?.(MessageFlags.Ephemeral) ? interaction.update(naUpdateRa(widok)) : interaction.reply(widok);
  }
  if (klik && klucz === 'nra_notatka') {
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId(`nra_notatkam:${p.id}`)
        .setTitle(`Notatka do podania #${p.id}`)
        .addLabelComponents(new LabelBuilder().setLabel('Notatka (widzi tylko zarząd)').setTextInputComponent(new TextInputBuilder().setCustomId('tekst').setStyle(TextInputStyle.Paragraph).setMaxLength(300))),
    );
  }
  if (interaction.isModalSubmit() && klucz === 'nra_notatkam') {
    p.notatki.push({ by: uid, tekst: interaction.fields.getTextInputValue('tekst'), at: now() });
    saveSys();
    await odswiezPodanie(p);
    return interaction.reply(notice(`Notatka dodana do podania \`#${p.id}\`.`, true));
  }
  if (klik && klucz === 'nra_odrzuc') {
    if (!AKTYWNE.includes(p.status)) return interaction.reply(notice('To podanie jest już **rozpatrzone**.'));
    return interaction.showModal(
      new ModalBuilder()
        .setCustomId(`nra_odrzucm:${p.id}`)
        .setTitle(`Odrzuć podanie #${p.id}`)
        .addLabelComponents(new LabelBuilder().setLabel('Powód (dostanie go kandydat)').setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Paragraph).setMaxLength(300).setPlaceholder('np. Za mało doświadczenia – spróbuj za miesiąc!'))),
    );
  }
  if (interaction.isModalSubmit() && klucz === 'nra_odrzucm') {
    if (!AKTYWNE.includes(p.status)) return interaction.reply(notice('To podanie jest już **rozpatrzone**.'));
    Object.assign(p, { status: 'odrzucone', powod: interaction.fields.getTextInputValue('powod'), decyzja: { by: uid, at: now() } });
    RAD.odrzucenia[kluczGU(guild.id, p.userId)] = now();
    saveSys();
    await odswiezPodanie(p);
    await pvAdm(p.userId, 'Decyzja Rekrutacji', [
      `> ${OE.x}${S}Tym razem **nie udało się** – podanie \`#${p.id}\` na **${stAdm(p.stanowisko)?.nazwa}** zostało odrzucone.`,
      `> **Powód**${S}${clean(p.powod)}`,
      `> ${OE.zegar}${S}Kolejne podanie złożysz <t:${now() + RA().odstepPoOdrzuceniuDni * 86400}:R> – nie poddawaj się!`,
    ]);
    if (p.kanalRozmowy) {
      const ch = await guild.channels.fetch(p.kanalRozmowy).catch(() => null);
      await ch?.send(msPanel(`${LOGO}${S}${SHOP}™ × Decyzja`, [`> ${OE.x}${S}Podanie odrzucone – kanał rozmowy możecie już zamknąć.`], 'Rozmowa Rekrutacyjna')).catch(() => {});
    }
    odswiezPaneleZarzadu().catch(() => {});
    return interaction.reply(notice(`Podanie \`#${p.id}\` odrzucone – kandydat dostał PV z powodem.`, true));
  }
  if (klik && klucz === 'nra_przyjmij') {
    if (!AKTYWNE.includes(p.status)) return interaction.reply(notice('To podanie jest już **rozpatrzone**.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    await przyjmijPodanie(interaction, p);
    await odswiezPodanie(p);
    return interaction.editReply(notice(`Przyjęto <@${p.userId}> na **${stAdm(p.stanowisko)?.nazwa}** (okres próbny \`${odmDniAdm(RA().okresProbnyDni)}\`).`, true));
  }
  if (klik && klucz === 'nra_rozmowa') {
    if (p.status !== 'nowe') return interaction.reply(notice('Rozmowa już trwa albo podanie jest rozpatrzone.'));
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    const parent = await getRecruitCategory(guild).catch(() => null);
    const slug = (await client.users.fetch(p.userId).catch(() => null))?.username?.toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30) || p.userId;
    const widok = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles];
    const ch = await guild.channels
      .create({
        name: `${nazwaKanalu('🎙️', 'rozmowa')}${NK().laczenie}${slug}`,
        type: ChannelType.GuildText,
        ...(parent ? { parent: parent.id } : {}),
        topic: `Rozmowa rekrutacyjna • podanie #${p.id} • ${stAdm(p.stanowisko)?.nazwa}`,
        permissionOverwrites: [
          { id: guild.roles.everyone.id, type: OverwriteType.Role, deny: [PermissionFlagsBits.ViewChannel] },
          { id: guild.members.me.id, type: OverwriteType.Member, allow: [...widok, PermissionFlagsBits.ManageChannels] },
          { id: p.userId, type: OverwriteType.Member, allow: widok },
          ...RA().rekruterzy.filter(isId).map((r) => ({ id: r, type: OverwriteType.Role, allow: widok })),
        ],
      })
      .catch((e) => e);
    if (ch instanceof Error) return interaction.editReply(notice(`Nie udało się założyć kanału rozmowy (${clean(ch.message)}).`));
    Object.assign(p, { status: 'rozmowa', kanalRozmowy: ch.id });
    saveSys();
    const c = newContainer();
    c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Rozmowa Rekrutacyjna`));
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(
      text(
        `> ${OE.czat}${S}**Siema** <@${p.userId}>! 👋 Zapraszamy na **rozmowę** w sprawie stanowiska **${stAdm(p.stanowisko)?.nazwa}**.\n` +
          `> ${OE.zegar}${S}Zaraz odezwie się ktoś z zarządu – na spokojnie, to luźna gadka 😉`,
      ),
    );
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(`### ${OE.lista}${S}Pytania pomocnicze (dla zarządu)\n${(RA().pytaniaRozmowa || []).map((q, i) => `> \`${i + 1}.\` ${q}`).join('\n')}`));
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`nra_przyjmij:${p.id}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.check)).setLabel(`Przyjmij`),
        new ButtonBuilder().setCustomId(`nra_odrzuc:${p.id}`).setStyle(ButtonStyle.Danger).setEmoji(ce(OE.zakaz)).setLabel(`Odrzuć`),
        new ButtonBuilder().setCustomId(`nra_zamknij:${p.id}`).setStyle(ButtonStyle.Secondary).setEmoji(ce(OE.klodka)).setLabel(`Zamknij rozmowę`),
      ),
    );
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(foot('Rozmowa Rekrutacyjna'));
    await ch.send({ components: [c], flags: V2, allowedMentions: { users: [p.userId] } }).catch(() => {});
    await pvAdm(p.userId, 'Zaproszenie na Rozmowę', [`> ${OE.czat}${S}**Dobra wiadomość!** Zarząd zaprasza Cię na **rozmowę** w sprawie podania \`#${p.id}\` 👉 <#${ch.id}>`]);
    await odswiezPodanie(p);
    odswiezPaneleZarzadu().catch(() => {});
    return interaction.editReply(notice(`Kanał rozmowy gotowy 👉 <#${ch.id}>`, true));
  }
  if (interaction.isButton() && klucz === 'nra_zamknij') {
    const ch = p.kanalRozmowy && (await guild.channels.fetch(p.kanalRozmowy).catch(() => null));
    p.kanalRozmowy = null;
    saveSys();
    await odswiezPodanie(p);
    await interaction.reply(notice('Zamykam kanał rozmowy za `5 s`.', true));
    if (ch) setTimeout(() => ch.delete(`Rozmowa – podanie #${p.id}`).catch(() => {}), 5000);
    return;
  }

  return DALEJ;
}

Object.assign(global, { iRekrutacjaAdm });
