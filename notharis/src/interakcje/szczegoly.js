// 🌙 Notharis Studio ︲ interakcje: panel „Wypisz funkcje” w tickecie (zaznacz z listy / dopisz własnymi słowami)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

async function zapiszSzczegoly(interaction, t, zmiana) {
  t.szczegoly = { wybrane: [], opis: '', ...t.szczegoly, ...zmiana, at: now(), by: interaction.user.id };
  saveSys();
  refreshSummary(interaction.channel, t).catch(() => {}); // podsumowanie ticketa
  aktualizujGielde(t).catch(() => {}); // karta w giełdzie zleceń i na PV
}

async function iSzczegoly(interaction) {
  const id = interaction.customId || '';
  if (!id.startsWith('nsz_')) return DALEJ; // nie moja interakcja
  const t = sys.tickets[interaction.channelId];
  if (!t || t.closed || !szczegolyDla(t)) return interaction.reply(notice('To nie jest aktywny ticket zlecenia.'));
  if (interaction.user.id !== t.ownerId && !canHandleTicket(interaction.member, t)) return interaction.reply(notice('To może zmienić **klient** albo zespół.'));
  if (t.completed) return interaction.reply(notice('Zlecenie jest już **zrealizowane** – nowe rzeczy dopisz w nowym tickecie 😉'));

  if (interaction.isStringSelectMenu() && id === 'nsz_wybor') {
    await zapiszSzczegoly(interaction, t, { wybrane: [...interaction.values] });
    return interaction.update(forEdit(buildPanelSzczegolow(t)));
  }
  if (interaction.isButton() && id === 'nsz_dopisz') return interaction.showModal(modalSzczegolow(t));
  if (interaction.isModalSubmit() && id === 'nsz_dopiszm') {
    await zapiszSzczegoly(interaction, t, { opis: (interaction.fields.getTextInputValue('opis') || '').trim() });
    if (interaction.isFromMessage?.()) return interaction.update(forEdit(buildPanelSzczegolow(t)));
    if (t.szczegolyMsg) await interaction.channel.messages.edit(t.szczegolyMsg, forEdit(buildPanelSzczegolow(t))).catch(() => {});
    return interaction.reply(notice('Zapisane – zespół już to widzi 👌', true));
  }
  return DALEJ;
}

// po „Zrealizowano” panel się blokuje (żeby nikt nie dopisywał do zamkniętego zlecenia)
async function zablokujPanelSzczegolow(channel, t) {
  if (t.szczegolyMsg) await channel.messages.edit(t.szczegolyMsg, forEdit(buildPanelSzczegolow(t))).catch(() => {});
}

Object.assign(global, { iSzczegoly, zablokujPanelSzczegolow });
