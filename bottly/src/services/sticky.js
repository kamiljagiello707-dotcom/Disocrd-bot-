// Panel „przyklejony” na dole kanału: po nowych wiadomościach wraca na sam dół.
const registry = require('../panels/registry');
const state = require('../state');

const timery = new Map();

function bump(guild, klucz, ms = 3000) {
  const k = `${guild.id}:${klucz}`;
  clearTimeout(timery.get(k));
  timery.set(
    k,
    setTimeout(async () => {
      timery.delete(k);
      try {
        const zapis = state.get(guild.id).panele[klucz];
        const kanal = zapis && guild.channels.cache.get(zapis.channelId);
        if (kanal && kanal.lastMessageId === zapis.messageId) return; // już jest na dole
        await registry.sendPanel(guild, klucz, { nowy: true });
      } catch (err) {
        console.warn(`[sticky] ${klucz}: ${err.message}`);
      }
    }, ms),
  );
}

function stop() {
  for (const t of timery.values()) clearTimeout(t);
  timery.clear();
}

module.exports = { bump, stop };
