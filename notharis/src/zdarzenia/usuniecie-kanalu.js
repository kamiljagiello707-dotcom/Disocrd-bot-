// 🌙 Notharis Studio ︲ usunięty kanał ticketu
// (część bota – index.js ładuje wszystkie pliki po kolei, nazwy są wspólne)

client.on('channelDelete', (ch) => {
  const t = rkdb.tickets[ch.id];
  if (t && !t.closed) {
    t.closed = true;
    t.closedAt = now();
    saveRk();
  }
  const st = sys.tickets[ch.id];
  if (st && !st.closed) {
    st.closed = true;
    st.closedAt = now();
    saveSys();
  }
});
