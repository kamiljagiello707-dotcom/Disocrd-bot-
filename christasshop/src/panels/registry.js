// 🎄 ChristasShop ˈ gdzie wiszą panele (data/panels.json) – wysyłka bez dublowania i odświeżanie po zmianach
const db = require('../db.js');
const ui = require('../style/ui.js');

const builders = {}; // klucz → (guild) => payload  (rejestrują je moduły)
const register = (klucz, build) => (builders[klucz] = build);

// wyślij panel na kanał: jak już tam wisi – podmień treść, jak nie – wyślij nowy
async function sendPanel(channel, klucz) {
  const panele = db.load('panels');
  const zapis = panele[klucz];
  const payload = await builders[klucz](channel.guild);
  if (zapis?.channelId === channel.id) {
    const stara = await channel.messages.fetch(zapis.messageId).catch(() => null);
    if (stara) {
      await stara.edit({ ...payload, attachments: [] });
      return stara;
    }
  }
  const msg = await channel.send(payload);
  panele[klucz] = { channelId: channel.id, messageId: msg.id };
  db.save('panels');
  return msg;
}

// odśwież treść panelu (np. po nowej promocji) – bez ponownego wysyłania banera
async function refresh(client, klucz) {
  const zapis = db.load('panels')[klucz];
  if (!zapis || !builders[klucz]) return;
  const ch = await client.channels.fetch(zapis.channelId).catch(() => null);
  const msg = ch && (await ch.messages.fetch(zapis.messageId).catch(() => null));
  if (msg) await msg.edit(ui.forEdit(await builders[klucz](ch.guild))).catch((e) => console.error(`⚠️ Panel ${klucz}:`, e.message));
}

// po wyborze w menu panelu – przywróć panel, żeby placeholder wrócił i dało się wybrać tę samą opcję jeszcze raz
async function reset(interaction, klucz) {
  if (!builders[klucz] || !interaction.message) return;
  await interaction.message.edit(ui.forEdit(await builders[klucz](interaction.guild))).catch(() => {});
}

// odśwież za chwilę (kilka zmian pod rząd = jedna edycja wiadomości)
const czeka = {};
function refreshSoon(client, klucz, ms = 5000) {
  if (!client || czeka[klucz]) return;
  czeka[klucz] = setTimeout(() => {
    czeka[klucz] = null;
    refresh(client, klucz).catch(() => {});
  }, ms);
  czeka[klucz].unref?.();
}

module.exports = { register, sendPanel, refresh, refreshSoon, reset, builders };
