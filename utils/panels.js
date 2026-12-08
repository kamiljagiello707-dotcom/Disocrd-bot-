// Panele funkcji: bot sam wysyła panel na kanał z config i odświeża go przy starcie (bez komend).
const db = require('../database');

// Przy edycji nie wgrywamy ponownie załączników, które wiadomość już ma (np. lokalny baner).
function forMessageEdit(message, payload) {
  if (!payload.files?.length) return payload;
  const existing = new Set([...(message.attachments?.values?.() ?? [])].map((a) => a.name));
  const files = payload.files.filter((f) => !existing.has(f.name));
  const next = { ...payload };
  if (files.length) next.files = files; else delete next.files;
  return next;
}

async function ensurePanel(client, { key, channelId, payload }) {
  if (!channelId) {
    console.warn(`[panel:${key}] Brak ID kanału w config – panel nie został wysłany.`);
    return null;
  }
  const channel = await client.channels.fetch(channelId).catch(() => null);
  if (!channel?.isTextBased?.()) {
    console.warn(`[panel:${key}] Nie znaleziono kanału ${channelId} albo nie jest tekstowy.`);
    return null;
  }
  const saved = db.get(`panel:${key}`);
  const data = payload(channel.guild);
  if (saved?.channelId === channelId) {
    const message = await channel.messages.fetch(saved.messageId).catch(() => null);
    if (message) return message.edit(forMessageEdit(message, data));
  }
  const message = await channel.send(data);
  db.set(`panel:${key}`, { channelId, messageId: message.id });
  return message;
}

module.exports = { ensurePanel, forMessageEdit };
