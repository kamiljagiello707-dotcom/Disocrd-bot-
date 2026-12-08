// „Przyklejony” panel – zawsze ostatnia wiadomość na kanale.
// Po każdej nowej wiadomości bota (np. opinii) stary panel jest usuwany, a nowy wysyłany na dół.

async function resendSticky(channel, db, send) {
  const key = `sticky:${channel.id}`;
  const oldId = db.get(key, null);
  if (oldId) await channel.messages.delete(oldId).catch(() => {});
  const message = await send(channel);
  db.set(key, message.id);
  return message;
}

// Zapamiętuje wiadomość jako panel kanału (np. po /opinie panel).
function rememberSticky(db, message) {
  db.set(`sticky:${message.channelId}`, message.id);
}

module.exports = { resendSticky, rememberSticky };
