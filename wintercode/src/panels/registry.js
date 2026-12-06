// ❄️ WinterCode︲gdzie wiszą panele (data/panels.json) – wysyłka bez dublowania i odświeżanie po zmianach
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

// odśwież treść panelu (np. po zmianie ceny) – bez ponownego wysyłania banera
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

// po starcie: wszystkie wysłane panele dostają aktualny wygląd i ceny (bez ręcznego wysyłania od nowa)
async function refreshAll(client) {
  for (const klucz of Object.keys(db.load('panels'))) if (builders[klucz]) await refresh(client, klucz);
}

// panel „przyklejony” na dół kanału (opinie, legit check): po nowej wiadomości wraca pod spód, stary znika
const timery = {};
function przyklej(channel, klucz, opoznienie = 3) {
  clearTimeout(timery[klucz]);
  timery[klucz] = setTimeout(async () => {
    try {
      const panele = db.load('panels');
      const zapis = panele[klucz];
      const stary = zapis?.channelId === channel.id && (await channel.messages.fetch(zapis.messageId).catch(() => null));
      const nowy = await channel.send(await builders[klucz](channel.guild)).catch(() => null);
      if (!nowy) return;
      if (stary) await stary.delete().catch(() => {});
      panele[klucz] = { channelId: channel.id, messageId: nowy.id };
      db.save('panels');
    } catch (e) {
      console.error(`⚠️ Panel ${klucz} (na dół):`, e.message);
    }
  }, opoznienie * 1000);
}

module.exports = { register, sendPanel, refresh, refreshAll, reset, przyklej, builders };
