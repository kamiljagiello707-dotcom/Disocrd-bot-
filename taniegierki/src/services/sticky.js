// 🎮 TanieGierki︲panele „przyklejone” – po każdej nowej wiadomości na kanale wracają na sam dół
// (np. wzór LC pod legit checkami). Kilka wiadomości pod rząd = jedno przeklejenie.
const state = require('../state.js');
const registry = require('../panels/registry.js');

const czeka = new Map();

async function przyklej(channel, klucz) {
  const zapis = state.get(channel.guild.id).panels[klucz];
  if (zapis?.channelId !== channel.id || !registry.builders[klucz]) return null;
  if (channel.lastMessageId === zapis.messageId) return null; // już jest na dole
  const stara = await channel.messages.fetch(zapis.messageId).catch(() => null);
  const payload = await registry.builders[klucz](channel.guild);
  const msg = await channel.send(payload);
  await state.ustaw(channel.guild.id, 'panels', klucz, { channelId: channel.id, messageId: msg.id });
  if (stara) await stara.delete().catch(() => {});
  return msg;
}

// po nowej wiadomości – przeklej za chwilę
function poWiadomosci(channel, klucz, ms = 4000) {
  const id = `${channel.id}:${klucz}`;
  if (czeka.has(id)) return;
  const t = setTimeout(() => {
    czeka.delete(id);
    przyklej(channel, klucz).catch((e) => console.error(`⚠️ Przyklejenie ${klucz}:`, e.message));
  }, ms);
  t.unref?.();
  czeka.set(id, t);
}

module.exports = { przyklej, poWiadomosci };
