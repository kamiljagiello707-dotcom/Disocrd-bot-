// 🌙 Notharis Studio ︲ przypomnienia „Zespół nie odpisuje?”
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// „Sprzedawca nie odpisuje?” – po X min bez wiadomości zespołu panel z przyciskiem „Powiadom sprzedawców”
async function checkReminders() {
  const after = (TK().remindAfterMinutes || 30) * 60;
  const lists = [
    ...Object.values(sys.tickets).map((t) => ['t', t]),
    ...Object.values(rkdb.tickets).map((t) => ['rk', t]),
  ];
  for (const [kind, t] of lists) {
    // tylko gdy sprzedawca nie napisał jeszcze ANI JEDNEJ wiadomości (samo przejęcie się nie liczy)
    if (t.closed || t.reminded || t.lastStaffReplyAt || now() - t.createdAt < after) continue;
    t.reminded = true;
    kind === 'rk' ? saveRk() : saveSys();
    const ch = await client.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    const p = buildReminder(kind);
    await ch.send(p).catch(() => {});
  }
}

Object.assign(global, { checkReminders });
