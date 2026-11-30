// 🌙 Notharis Studio ︲ przypomnienia „Zespół nie odpisuje?”
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

// przypomnienia „Zespół nie odpisuje?” w ticketach i rekrutacji
async function checkReminders() {
  const after = (TK().remindAfterMinutes || 30) * 60;
  const lists = [
    ...Object.values(sys.tickets).map((t) => ['t', t]),
    ...Object.values(rkdb.tickets).map((t) => ['rk', t]),
  ];
  for (const [kind, t] of lists) {
    if (t.closed || t.reminded || t.claimedBy || t.lastStaffReplyAt || now() - t.createdAt < after) continue;
    t.reminded = true;
    kind === 'rk' ? saveRk() : saveSys();
    const ch = await client.channels.fetch(t.channelId).catch(() => null);
    if (!ch) continue;
    const p = buildReminder(kind);
    await ch.send(p).catch(() => {});
  }
}

Object.assign(global, { checkReminders });
