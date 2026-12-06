// ❄️ WinterCode︲gdzie wiszą panele (data/panels.json) – wysyłka bez dublowania i odświeżanie po zmianach
const db = require('../db.js');
const ui = require('../style/ui.js');

const builders = {}; // klucz → (guild) => payload  (rejestrują je moduły)
const register = (klucz, build) => (builders[klucz] = build);

// odcisk wiadomości: customId przycisków/menu + nagłówek – po nim /setup poznaje stare kopie panelu
function odcisk(components) {
  const ids = new Set();
  let naglowek = null;
  const idz = (j) => {
    if (!j || typeof j !== 'object') return;
    if (j.custom_id) ids.add(j.custom_id);
    if (j.type === 10 && naglowek === null && typeof j.content === 'string') naglowek = j.content;
    for (const x of j.components || []) idz(x);
    if (j.accessory) idz(j.accessory);
  };
  for (const c of components || []) idz(typeof c?.toJSON === 'function' ? c.toJSON() : c);
  return { ids, naglowek };
}

// stare kopie panelu: zapisana wiadomość (też z innego kanału) + wiadomości bota z tym samym menu albo nagłówkiem
async function usunStare(channel, zapis, payload, nowyId) {
  const botId = channel.client?.user?.id;
  const wzor = odcisk(payload.components);
  const stare = new Map();
  if (zapis?.messageId && zapis.messageId !== nowyId) {
    const ch = zapis.channelId === channel.id ? channel : await channel.client?.channels?.fetch(zapis.channelId).catch(() => null);
    const m = ch && (await ch.messages.fetch(zapis.messageId).catch(() => null));
    if (m) stare.set(m.id, m);
  }
  const ostatnie = await channel.messages.fetch({ limit: 100 }).catch(() => null);
  for (const m of ostatnie?.values?.() || []) {
    if (m.id === nowyId || stare.has(m.id) || !botId || m.author?.id !== botId) continue;
    const o = odcisk(m.components);
    if ((wzor.naglowek && o.naglowek === wzor.naglowek) || [...o.ids].some((x) => wzor.ids.has(x))) stare.set(m.id, m);
  }
  let ile = 0;
  for (const m of stare.values()) if (await m.delete().then(() => true).catch(() => false)) ile += 1;
  return ile;
}

// wyślij panel na kanał: jak już tam wisi – podmień treść, jak nie – wyślij nowy
// czysto (z /setup): zawsze nowy panel, a stare kopie znikają same
async function sendPanel(channel, klucz, { czysto = false } = {}) {
  const panele = db.load('panels');
  const zapis = panele[klucz];
  const payload = await builders[klucz](channel.guild);
  if (!czysto && zapis?.channelId === channel.id) {
    const stara = await channel.messages.fetch(zapis.messageId).catch(() => null);
    if (stara) {
      await stara.edit({ ...payload, attachments: [] });
      return stara;
    }
  }
  const msg = await channel.send(payload);
  panele[klucz] = { channelId: channel.id, messageId: msg.id };
  db.save('panels');
  if (czysto) msg.usuniete = await usunStare(channel, zapis, payload, msg.id).catch((e) => (console.error(`⚠️ Stare panele ${klucz}:`, e.message), 0));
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

module.exports = { register, sendPanel, odcisk, usunStare, refresh, refreshAll, reset, przyklej, builders };
