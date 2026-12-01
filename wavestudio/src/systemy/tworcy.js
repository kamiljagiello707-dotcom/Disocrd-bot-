// 🌊 WaveStudio ︲ Panel Twórców i adminów: moje statystyki, moje i wolne zlecenia, ranking, rozliczenie, urlop, dostępność
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// twórca = ktoś z kadry, z rolą twórcy albo z zespołu (staff)
const jestTworca = (member) =>
  Boolean(member) && (Boolean(kadra.members[kluczGU(member.guild?.id, member.id)]) || jestZespol(member) || (config.zespol?.tworcyRoleIds || []).some((r) => member.roles?.cache?.has(r)));

function buildPanelTworcow(guildId) {
  const zl = otwarteZlecenia(guildId);
  const d = liczDostepnosc(guildId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Panel Twórców`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(`> ${OE.ustawienia}${S}**Wszystko do pracy w jednym miejscu** – zlecenia, statystyki i rozliczenia.`),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> **Wolne zlecenia**${S}\`${zl.filter((t) => !t.claimedBy).length}\`\n` +
        `> **W realizacji**${S}\`${zl.filter((t) => t.claimedBy).length}\`\n` +
        `> **Zespół dostępny**${S}\`${d.dostepni}/${d.razem}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('ntw_menu')
        .setPlaceholder(`💡${S}Wybierz opcję`)
        .addOptions(
          { label: `Moje statystyki`, value: 'staty', description: 'Zlecenia, obrót, zarobek, oceny', emoji: ce(OE.statystyki) },
          { label: `Moje zlecenia`, value: 'moje', description: 'Tickety, które obsługujesz', emoji: ce(OE.ticket) },
          { label: `Wolne zlecenia`, value: 'wolne', description: 'Weź zlecenie jednym kliknięciem', emoji: ce(OE.koszyk) },
          { label: `Ranking zespołu`, value: 'ranking', description: 'Kto robi najwięcej w tym miesiącu', emoji: ce(OE.medal) },
          { label: `Moje rozliczenie`, value: 'rozliczenie', description: 'Ile oddajesz studiu + zgłoś wpłatę', emoji: ce(OE.kasa) },
          { label: `Zgłoś urlop`, value: 'urlop', description: 'Nie dostaniesz zleceń na PV', emoji: ce(OE.kalendarz) },
        ),
    ),
  );
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(
      new StringSelectMenuBuilder()
        .setCustomId('ntw_dost')
        .setPlaceholder(`🟢${S}Ustaw swoją dostępność`)
        .addOptions(Object.entries(DOSTEPNOSC).map(([v, [label, kropka]]) => ({ label: `${label}`, value: v, emoji: ce(kropka) }))),
    ),
  );
  const files = addBanner(c, 'tworcy');
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Panel Twórców'));
  return { components: [c], files, flags: V2, allowedMentions: { parse: [] } };
}

const prywatnie = (p) => ({ ...p, flags: EPH });

function buildMojeStaty(guildId, userId) {
  const mies = bilans(guildId, userId, poczatekMiesiaca());
  const all = bilans(guildId, userId);
  const prace = Object.values(pfdb.items).filter((p) => p.guildId === guildId && !p.removed && p.creatorId === userId).length;
  return prywatnie(
    msPanel(
      `${LOGO}${S}${SHOP}™ × Moje Statystyki`,
      [
        `### ${OE.kalendarz}${S}Ten miesiąc\n> **Zlecenia**${S}\`${mies.zlecenia}\` • **Obrót**${S}\`${pln(mies.obrot)}\`\n> **Twój zarobek**${S}\`${pln(mies.zarobek)}\` (po prowizji \`${mies.prowizja}%\`)`,
        `### ${OE.statystyki}${S}Od początku\n> **Zlecenia**${S}\`${all.zlecenia}\` • **Obrót**${S}\`${pln(all.obrot)}\`\n> **Twój zarobek**${S}\`${pln(all.zarobek)}\``,
        `### ${OE.gwiazda}${S}Jakość\n> **Ocena obsługi**${S}${ocenaObslugi(guildId, userId)}\n> **Opinie**${S}\`${opinionsOf(userId).count}\` • **Portfolio**${S}\`${prace}\` • **Ostrzeżenia**${S}\`${ostrzezeniaOf(guildId, userId).length}\``,
      ],
      'Moje Statystyki',
    ),
  );
}

function buildMojeZlecenia(guildId, userId) {
  const moje = otwarteZlecenia(guildId).filter((t) => t.claimedBy === userId);
  return prywatnie(
    msPanel(
      `${LOGO}${S}${SHOP}™ × Moje Zlecenia`,
      [
        moje.length
          ? moje.map((t) => `> • <#${t.channelId}> — \`${ticketLabel(t)}\` • \`${etapKrotko(t)}\`${t.price ? ` • \`${pln(t.price)}\`` : ''}`).join('\n')
          : `> ${OE.info}${S}Nie masz teraz **żadnych zleceń** – zajrzyj do __wolnych__!`,
      ],
      'Moje Zlecenia',
    ),
  );
}

function buildWolneZlecenia(guildId) {
  const wolne = otwarteZlecenia(guildId)
    .filter((t) => !t.claimedBy)
    .sort((a, b) => a.createdAt - b.createdAt)
    .slice(0, 5);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Wolne Zlecenia`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      wolne.length
        ? wolne.map((t) => `> • \`#${t.id}\` — \`${ticketLabel(t)}\` • budżet \`${t.answers?.budzet ? `${t.answers.budzet} PLN` : 'brak'}\`${t.price ? ` • \`${pln(t.price)}\`` : ''} • <t:${t.createdAt}:R>`).join('\n')
        : `> ${OE.check}${S}**Wszystko rozebrane** – nowe zlecenia wpadną na kanał zleceń i na PV.`,
    ),
  );
  if (wolne.length) {
    c.addSeparatorComponents(sep());
    c.addActionRowComponents(
      new ActionRowBuilder().addComponents(
        wolne.map((t) => new ButtonBuilder().setCustomId(`nzl_biore:${t.channelId}`).setStyle(ButtonStyle.Success).setEmoji(ce(OE.koszyk)).setLabel(`#${t.id}`)),
      ),
    );
  }
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Wolne Zlecenia'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

function buildRankingZespolu(guildId) {
  const od = poczatekMiesiaca();
  const top = pracownicy(guildId)
    .map((id) => ({ id, b: bilans(guildId, id, od) }))
    .filter((x) => x.b.zlecenia)
    .sort((a, b) => b.b.obrot - a.b.obrot)
    .slice(0, 10);
  const MED = ['🥇', '🥈', '🥉'];
  return prywatnie(
    msPanel(
      `${LOGO}${S}${SHOP}™ × Ranking Zespołu`,
      [
        `> ${OE.medal}${S}**Kto robi najwięcej** w tym miesiącu – liczy się obrót ze zrealizowanych zleceń.`,
        top.length ? top.map((x, i) => `> ${MED[i] || `\`${i + 1}.\``}${S}<@${x.id}> — \`${pln(x.b.obrot)}\` • \`${odmianaZlecen(x.b.zlecenia)}\``).join('\n') : `> ${OE.info}${S}W tym miesiącu jeszcze **nic nie wpadło** – bądź pierwszy!`,
      ],
      'Ranking Zespołu',
    ),
  );
}

function buildMojeRozliczenie(guildId, userId) {
  const b = bilans(guildId, userId);
  const c = newContainer();
  c.addTextDisplayComponents(head(`${LOGO}${S}${SHOP}™ × Moje Rozliczenie`));
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(
      `> **Prowizja studia**${S}\`${b.prowizja}%\` od każdego zlecenia\n` +
        `> **Należne studiu**${S}\`${pln(b.naleznosc)}\` (z \`${odmianaZlecen(b.zlecenia)}\`)\n` +
        `> **Wpłacone**${S}\`${pln(b.wplaty)}\` • **Premie**${S}\`${pln(b.premie)}\`\n` +
        `> **Do zapłaty**${S}\`${pln(b.doZaplaty)}\``,
    ),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(
    text(b.doZaplaty > 0 ? `> ${OE.arrow}${S}Przelałeś kasę ownerowi? **Zgłoś wpłatę** – po potwierdzeniu saldo spadnie samo.` : `> ${OE.check}${S}**Jesteś rozliczony** – dzięki!`),
  );
  c.addSeparatorComponents(sep());
  c.addActionRowComponents(
    new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('ntw_zglos').setStyle(ButtonStyle.Success).setEmoji(ce(OE.kasa)).setLabel(`Zgłoś wpłatę`).setDisabled(b.doZaplaty <= 0)),
  );
  c.addSeparatorComponents(sep());
  c.addTextDisplayComponents(foot('Moje Rozliczenie'));
  return { components: [c], flags: EPH, allowedMentions: { parse: [] } };
}

const modalUrlopu = () =>
  new ModalBuilder()
    .setCustomId('ntw_urlopm')
    .setTitle('Zgłoś urlop')
    .addLabelComponents(
      new LabelBuilder().setLabel('Do kiedy?').setTextInputComponent(new TextInputBuilder().setCustomId('do').setStyle(TextInputStyle.Short).setPlaceholder('np. 15.12').setMaxLength(30)),
      new LabelBuilder().setLabel('Powód (opcjonalnie)').setTextInputComponent(new TextInputBuilder().setCustomId('powod').setStyle(TextInputStyle.Short).setPlaceholder('np. Sesja').setRequired(false).setMaxLength(100)),
    );

Object.assign(global, { jestTworca, buildPanelTworcow, buildMojeStaty, buildMojeZlecenia, buildWolneZlecenia, buildRankingZespolu, buildMojeRozliczenie, modalUrlopu });
