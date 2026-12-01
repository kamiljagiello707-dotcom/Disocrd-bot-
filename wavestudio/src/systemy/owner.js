// 🌊 WaveStudio ︲ Panel Ownera: zespół, kasa, zlecenia, studio, dropy, ogłoszenia dla zespołu
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

const kadraSerwera = (guildId) => Object.values(kadra.members).filter((m) => m.guildId === guildId);
const otwarteZlecenia = (guildId) => Object.values(sys.tickets).filter((t) => t.guildId === guildId && !t.closed && !t.completed && t.cat === 'zakup');
const btn = (id, label, emoji, style = ButtonStyle.Secondary, disabled = false) =>
  new ButtonBuilder().setCustomId(id).setStyle(style).setEmoji(ce(emoji)).setLabel(`${label}`).setDisabled(disabled);
const wiersz = (...b) => new ActionRowBuilder().addComponents(...b);

function liczDostepnosc(guildId) {
  const k = kadraSerwera(guildId);
  const ile = (st) => k.filter((m) => (m.dostepnosc?.status || 'dostepny') === st && !zawieszony(guildId, m.userId)).length;
  return { razem: k.length, dostepni: ile('dostepny'), zajeci: ile('zajety'), offline: ile('offline'), zawieszeni: k.filter((m) => zawieszony(guildId, m.userId)).length };
}

function buildOwnerPanel(guildId) {
  const s = podsumowanieStudia(guildId);
  const d = liczDostepnosc(guildId);
  const zl = otwarteZlecenia(guildId);
  const cel = FIN().celMiesieczny;
  const proc = cel ? Math.min(100, Math.round((s.obrotMies / cel) * 100)) : 0;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Panel Ownera`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(text(`> ${OE.ustawienia}${S}**Twoje centrum dowodzenia** – zespół, kasa i zlecenia w jednym miejscu.`));
  c.addSeparatorComponents(sep());
  const wolne = zl.filter((t) => !t.claimedBy).length;
  c.addTextDisplayComponents(
    text(
      `> **Ten miesiąc**${S}\`${pln(s.obrotMies)}\` • \`${odmianaZlecen(s.zleceniaMies)}\`\n` +
        `> **Do odebrania**${S}\`${pln(s.doOdebrania)}\` • prowizja \`${pln(s.prowizjaMies)}\`\n` +
        (cel ? `> **Cel**${S}\`${pasekProc(proc)} ${proc}%\` z \`${pln(cel)}\`\n` : '') +
        `> **Zespół**${S}\`${d.dostepni}/${d.razem}\` dostępnych${d.zawieszeni ? ` • zawieszeni \`${d.zawieszeni}\`` : ''}\n` +
        `> **Zlecenia**${S}wolne \`${wolne}\` • w realizacji \`${zl.length - wolne}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  const k = kadraSerwera(guildId).slice(0, 25);
  const menu = new StringSelectMenuBuilder().setCustomId('nown_prac').setPlaceholder(`👤${S}Wybierz pracownika, żeby nim zarządzać`);
  if (k.length) {
    menu.addOptions(
      k.map((m) => ({
        label: `${String(m.name || m.userId).slice(0, 90)}`,
        value: m.userId,
        description: `${m.role || 'Twórca'} • do zapłaty ${pln(bilans(guildId, m.userId).doZaplaty)}${zawieszony(guildId, m.userId) ? ' • zawieszony' : ''}`.slice(0, 100),
      })),
    );
  } else menu.addOptions({ label: 'Brak kadry – dodaj pracownika', value: 'brak' }).setDisabled(true);
  c.addActionRowComponents(wiersz(menu));
  c.addActionRowComponents(
    wiersz(
      btn('nown_fin', 'Finanse', OE.kasa),
      btn('nown_zl', 'Zlecenia', OE.ticket),
      btn('nown_studio', sys.studio.open ? 'Zamknij studio' : 'Otwórz studio', sys.studio.open ? OE.klodka : OE.klodka_otwarta),
    ),
  );
  c.addActionRowComponents(wiersz(btn('nown_dodaj', 'Dodaj osobę', OE.pos_plus), btn('nown_ogl', 'Ogłoszenie', OE.dzwonek), btn('nown_drop', 'Drop', OE.prezent), btn('nown_przyp', 'Przypomnij', OE.zegar)));
  const files = addBanner(c, 'owner');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Panel Ownera'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

// ╭──────────────── KARTA PRACOWNIKA ────────────────╮
function ocenaObslugi(guildId, userId) {
  const o = (sys.oceny || []).filter((x) => x.guildId === guildId && x.sellerId === userId);
  return o.length ? `\`${(o.reduce((s, x) => s + x.n, 0) / o.length).toFixed(2)}/5\` z \`${o.length} ${o.length === 1 ? 'oceny' : 'ocen'}\`` : '`brak ocen`';
}

function buildKartaPracownika(guildId, userId, avatar) {
  const m = kadra.members[kluczGU(guildId, userId)];
  const mies = bilans(guildId, userId, poczatekMiesiaca());
  const all = bilans(guildId, userId);
  const ostr = ostrzezeniaOf(guildId, userId);
  const max = config.zespol?.maxOstrzezen || 3;
  const zaw = zawieszony(guildId, userId);
  const prace = Object.values(pfdb.items).filter((p) => p.guildId === guildId && !p.removed && p.creatorId === userId).length;
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Pracownik`));
  c.addSeparatorComponents(sep());
  const info = text(
    `### ${OE.osoba}${S}${clean(m?.name || 'Pracownik')}\n` +
      `> **Osoba**${S}<@${userId}>\n` +
      `> **Stanowisko**${S}\`${clean(m?.role || 'spoza kadry')}\`${m?.since ? ` • od <t:${m.since}:D>` : ''}\n` +
      (m ? `> **Dostępność**${S}\`${dostepnoscTekst(m)}\`\n` : '') +
      `> **Status**${S}\`${zaw ? 'Zawieszony' : 'Aktywny'}\` • **Ostrzeżenia**${S}\`${ostr.length}/${max}\``,
  );
  if (avatar) c.addSectionComponents(new SectionBuilder().addTextDisplayComponents(info).setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)));
  else c.addTextDisplayComponents(info);
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.kasa}${S}Finanse\n` +
        `> **Ten miesiąc**${S}\`${odmianaZlecen(mies.zlecenia)}\` • obrót \`${pln(mies.obrot)}\`\n` +
        `> **Łącznie**${S}\`${odmianaZlecen(all.zlecenia)}\` • obrót \`${pln(all.obrot)}\`\n` +
        `> **Prowizja studia**${S}\`${all.prowizja}%\` → należne \`${pln(all.naleznosc)}\`\n` +
        `> **Wpłacone**${S}\`${pln(all.wplaty)}\` • **Premie**${S}\`${pln(all.premie)}\`\n` +
        `> **Do zapłaty**${S}\`${pln(all.doZaplaty)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `### ${OE.gwiazda}${S}Jakość\n` +
        `> **Ocena obsługi**${S}${ocenaObslugi(guildId, userId)}\n` +
        `> **Opinie**${S}\`${opinionsOf(userId).count}\` • **Prace w portfolio**${S}\`${prace}\`` +
        (ostr.length ? `\n> **Ostatnie ostrzeżenie**${S}${clean(ostr.at(-1).powod)} <t:${ostr.at(-1).at}:R>` : ''),
    ),
  );
  if (ostr.length >= max && !zaw) {
    c.addSeparatorComponents(sep());
    c.addTextDisplayComponents(text(`> ${OE.ostrzezenie}${S}**Limit ostrzeżeń** osiągnięty – może czas na __zawieszenie__?`));
  }
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(wiersz(btn(`nown_p_prow:${userId}`, 'Ustaw prowizję', OE.ustawienia), btn(`nown_p_wpl:${userId}`, 'Dodaj wpłatę', OE.kasa), btn(`nown_p_prem:${userId}`, 'Premia', OE.prezent)));
  c.addActionRowComponents(
    wiersz(
      btn(`nown_p_ostr:${userId}`, 'Ostrzeżenie', OE.ostrzezenie),
      btn(`nown_p_zl:${userId}`, 'Wyślij zlecenie', OE.ticket, ButtonStyle.Secondary, zaw),
      btn(`nown_p_zaw:${userId}`, zaw ? 'Odwieś' : 'Zawieś', zaw ? OE.klodka_otwarta : OE.klodka),
      btn(`nown_p_usun:${userId}`, 'Usuń z kadry', OE.x, ButtonStyle.Danger, !m),
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Pracownik'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────── RAPORTY ────────────────╮
function buildFinanseOwnera(guildId) {
  const s = podsumowanieStudia(guildId);
  const top = s.ludzie.filter((x) => x.m.obrot || x.all.doZaplaty).sort((a, b) => b.m.obrot - a.m.obrot).slice(0, 10);
  const MED = ['🥇', '🥈', '🥉'];
  return {
    ...msPanel(
      `${LOGO}${S}${SHOP}™ × Finanse`,
      [
        `### ${OE.kalendarz}${S}Ten miesiąc\n> **Obrót**${S}\`${pln(s.obrotMies)}\` • **Zlecenia**${S}\`${s.zleceniaMies}\`\n> **Prowizja studia**${S}\`${pln(s.prowizjaMies)}\``,
        `### ${OE.statystyki}${S}Od początku\n> **Obrót**${S}\`${pln(s.obrotAll)}\`\n> **Prowizja studia**${S}\`${pln(s.prowizjaAll)}\` • **Wpłacone**${S}\`${pln(s.wplatyAll)}\`\n> **Do odebrania**${S}\`${pln(s.doOdebrania)}\``,
        `### ${OE.medal}${S}Zespół w tym miesiącu\n` +
          (top.length
            ? top.map((x, i) => `> ${MED[i] || `\`${i + 1}.\``}${S}<@${x.id}> — obrót \`${pln(x.m.obrot)}\` • \`${odmianaZlecen(x.m.zlecenia)}\` • do zapłaty \`${pln(x.all.doZaplaty)}\``).join('\n')
            : `> ${OE.info}${S}W tym miesiącu jeszcze **nic nie wpadło**.`),
      ],
      'Finanse',
    ),
    flags: EPH,
  };
}

const etapKrotko = (t) => (t.completed ? 'Zrealizowane' : ETAPY()[t.etap || 0]?.nazwa || ETAPY()[t.etap || 0] || 'W kolejce');
function buildZleceniaOwnera(guildId) {
  const zl = otwarteZlecenia(guildId).sort((a, b) => Boolean(a.claimedBy) - Boolean(b.claimedBy) || a.createdAt - b.createdAt);
  return {
    ...msPanel(
      `${LOGO}${S}${SHOP}™ × Zlecenia`,
      [
        `> ${OE.ticket}${S}Otwarte \`${zl.length}\` • wolne \`${zl.filter((t) => !t.claimedBy).length}\` • w realizacji \`${zl.filter((t) => t.claimedBy).length}\``,
        zl.length
          ? zl
              .slice(0, 15)
              .map((t) => `> • <#${t.channelId}> — \`${ticketLabel(t)}\` • \`${etapKrotko(t)}\` • ${t.claimedBy ? `obsługuje <@${t.claimedBy}>` : '`wolne`'}${t.price ? ` • \`${pln(t.price)}\`` : ''}`)
              .join('\n')
          : `> ${OE.check}${S}**Brak otwartych zleceń** – czas na promkę?`,
      ],
      'Zlecenia',
    ),
    flags: EPH,
  };
}

// „Wyślij zlecenie” → wybór otwartego zlecenia dla pracownika
function buildWyborZlecenia(guildId, userId) {
  const zl = otwarteZlecenia(guildId)
    .filter((t) => t.claimedBy !== userId)
    .sort((a, b) => Boolean(a.claimedBy) - Boolean(b.claimedBy) || a.createdAt - b.createdAt)
    .slice(0, 25);
  if (!zl.length) return notice('Nie ma teraz **otwartych zleceń**, które można wysłać.');
  const c = newContainer();
  c.addTextDisplayComponents(text(`${OE.ticket}${S}Które zlecenie wysłać <@${userId}> na **PV**?`));
  c.addActionRowComponents(
    wiersz(
      new StringSelectMenuBuilder()
        .setCustomId(`nown_zlsel:${userId}`)
        .setPlaceholder(`🎫${S}Wybierz zlecenie`)
        .addOptions(zl.map((t) => ({ label: `#${t.id} • ${ticketLabel(t)}`.slice(0, 100), value: t.channelId, description: `${t.claimedBy ? 'ktoś już obsługuje' : 'wolne'} • ${t.ownerName || 'klient'}`.slice(0, 100) }))),
    ),
  );
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

// ╭──────────────── FORMULARZE ────────────────╮
const poleTekst = (id, label, placeholder, { styl = TextInputStyle.Short, wymagane = true, max = 100, wartosc } = {}) => {
  const input = new TextInputBuilder().setCustomId(id).setStyle(styl).setPlaceholder(placeholder).setRequired(wymagane).setMaxLength(max);
  if (wartosc != null) input.setValue(String(wartosc));
  return new LabelBuilder().setLabel(label).setTextInputComponent(input);
};
const modalProwizji = (userId, obecna) => new ModalBuilder().setCustomId(`nown_m_prow:${userId}`).setTitle('Prowizja studia').addLabelComponents(poleTekst('proc', 'Ile % od zlecenia oddaje studiu?', 'np. 20', { max: 5, wartosc: obecna }));
const modalOstrzezenia = (userId) => new ModalBuilder().setCustomId(`nown_m_ostr:${userId}`).setTitle('Ostrzeżenie').addLabelComponents(poleTekst('powod', 'Za co?', 'np. Brak odpowiedzi klientowi przez 2 dni', { max: 200 }));
const modalDropu = () =>
  new ModalBuilder()
    .setCustomId('nown_m_drop')
    .setTitle('Nowy drop')
    .addLabelComponents(
      poleTekst('procent', 'Rabat w kodzie (%)', 'np. 15', { max: 3, wartosc: config.dropy?.auto?.procent || 10 }),
      poleTekst('ilosc', 'Ile osób wygrywa?', 'np. 3', { max: 2, wartosc: 1 }),
      poleTekst('minut', 'Ile minut trwa drop?', 'np. 30', { max: 4, wartosc: 30 }),
      poleTekst('nagroda', 'Inna nagroda zamiast kodu (opcjonalnie)', 'np. Darmowy baner – odbiór na tickecie', { wymagane: false, max: 80 }),
    );
const modalOgloszeniaZespolu = () =>
  new ModalBuilder()
    .setCustomId('nown_m_ogl')
    .setTitle('Ogłoszenie do zespołu')
    .addLabelComponents(poleTekst('tytul', 'Tytuł', 'np. Zmiana prowizji od grudnia', { max: 60 }), poleTekst('tresc', 'Treść (każda linia = osobny punkt)', 'Co chcesz przekazać ekipie?', { styl: TextInputStyle.Paragraph, max: 1500 }));
const modalNowegoPracownika = () =>
  new ModalBuilder()
    .setCustomId('nown_m_dodaj')
    .setTitle('Dodaj pracownika')
    .addLabelComponents(
      new LabelBuilder().setLabel('Kto?').setUserSelectMenuComponent(new UserSelectMenuBuilder().setCustomId('kto').setMaxValues(1)),
      poleTekst('stanowisko', 'Stanowisko', 'np. Bot Developer', { max: 60 }),
      poleTekst('prowizja', 'Prowizja studia (%) – puste = domyślna', `np. ${FIN().prowizja}`, { wymagane: false, max: 5 }),
    );

// ogłoszenie do zespołu: PV do całej kadry + post w panelu twórców
function buildOgloszenieZespolu(tytul, tresc, autorId) {
  return msPanel(
    `${LOGO}${S}${SHOP}™ × ${tytul}`,
    [String(tresc).split('\n').filter((l) => l.trim()).map((l, i) => `> ${i ? strzalka() : OE.dzwonek}${S}${l.trim()}`), [`-# ${OE.osoba}${S}Od: <@${autorId}>`]],
    'Ogłoszenie dla zespołu',
  );
}

Object.assign(global, {
  kadraSerwera,
  otwarteZlecenia,
  liczDostepnosc,
  buildOwnerPanel,
  ocenaObslugi,
  buildKartaPracownika,
  buildFinanseOwnera,
  etapKrotko,
  buildZleceniaOwnera,
  buildWyborZlecenia,
  modalProwizji,
  modalOstrzezenia,
  modalDropu,
  modalOgloszeniaZespolu,
  modalNowegoPracownika,
  buildOgloszenieZespolu,
});
