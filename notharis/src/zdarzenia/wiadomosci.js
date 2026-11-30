// 🌙 Notharis Studio ︲ wiadomości (legit checki, odpowiedzi zespołu)
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

client.on('messageCreate', (msg) => {
  if (msg.author.bot) return;
  // kanał legit checków: tylko „+rep …” (inne wiadomości znikają), ✅ + licznik + auto-zamknięcie ticketu
  if (isId(config.channels.legit) && msg.channelId === config.channels.legit) {
    const staff = msg.member?.permissions?.has(PermissionFlagsBits.ManageMessages);
    if (msg.content && !/^\s*\+\s*rep\b/i.test(msg.content) && !staff) {
      msg.delete().catch(() => {});
      msg.channel
        .send({ content: `<@${msg.author.id}> na tym kanale wystawiasz tylko **legit checki** – wzór: \`+rep @realizator Usługa [Kwota PLN] [Metoda]\``, allowedMentions: { users: [msg.author.id] } })
        .then((m) => setTimeout(() => m.delete().catch(() => {}), 8000))
        .catch(() => {});
      return;
    }
    if (!staff || /^\s*\+\s*rep\b/i.test(msg.content || '')) {
      msg.react('✅').catch(() => {});
      bumpCounter(msg.channel, 'legit');
      dodajLcDnia(); // do raportu Dzienne LC
      repostLegit(msg.channel); // panel ze wzorem pod nowym legit checkiem (jak przy opiniach)
      autoCloseAfterLegit(msg).catch((e) => console.error('Auto-zamknięcie:', e.message));
    }
  }
  // odpowiedź zespołu w tickecie (wyłącza „Sprzedawca nie odpisuje?”) + aktywność (auto-zamykanie martwych ticketów)
  const t = sys.tickets[msg.channelId];
  if (t && !t.closed) aktywnoscTicketu(t);
  if (t && !t.closed && msg.author.id !== t.ownerId && canHandleTicket(msg.member, t)) {
    t.lastStaffReplyAt = now();
    saveSys();
  }
  const r = rkdb.tickets[msg.channelId];
  if (r && !r.closed && msg.author.id !== r.userId && isRecruiter(msg.member)) {
    r.lastStaffReplyAt = now();
    saveRk();
  }
});
