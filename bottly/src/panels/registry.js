// Rejestr paneli stałych: register / sendPanel / refresh / refreshSoon / refreshAll.
// ID wiadomości siedzą w bazie, więc po restarcie panel jest edytowany, a nie dublowany.
const state = require('../state');
const ids = require('../ids');
const ui = require('../style/ui');

const panele = new Map(); // klucz → { kanal, build(guild) }
const timery = new Map();

/** register('tickety', { kanal: 'tickety', build: async (guild) => payload }) */
function register(klucz, def) {
  panele.set(klucz, def);
}

async function pobierzWiadomosc(guild, klucz) {
  const zapis = state.get(guild.id).panele[klucz];
  if (!zapis?.messageId) return null;
  const kanal = guild.channels.cache.get(zapis.channelId);
  if (!kanal) return null;
  return kanal.messages.fetch(zapis.messageId).catch(() => null);
}

/** Wysyła panel albo edytuje istniejący (bez dublowania). */
async function sendPanel(guild, klucz, { nowy = false } = {}) {
  const def = panele.get(klucz);
  if (!def) throw new Error(`Nie ma panelu ${klucz}`);
  const kanal = ids.kanal(guild, def.kanal);
  if (!kanal) return null;
  const payload = await def.build(guild);
  const stara = await pobierzWiadomosc(guild, klucz);
  if (stara && stara.channelId === kanal.id && !nowy) {
    // pełna edycja z banerem (pliki podmieniamy, żeby się nie mnożyły)
    await stara.edit({ ...ui.doEdycji(payload), files: payload.files, attachments: [] });
    return stara;
  }
  if (stara) await stara.delete().catch(() => {});
  const msg = await kanal.send(payload);
  await state.set(guild.id, 'panele', klucz, { channelId: kanal.id, messageId: msg.id });
  return msg;
}

/** Odświeża treść istniejącego panelu (baner zostaje, bez wysyłania plików). */
async function refresh(guild, klucz) {
  const def = panele.get(klucz);
  if (!def) return null;
  const msg = await pobierzWiadomosc(guild, klucz);
  if (!msg) return null;
  const payload = await def.build(guild);
  await msg.edit(ui.doEdycji(payload)).catch((err) => console.warn(`[panele] ${klucz}: ${err.message}`));
  return msg;
}

/** Odświeżenie z opóźnieniem – zlewa wiele zmian w jedną edycję. */
function refreshSoon(guild, klucz, ms = 2500) {
  const k = `${guild.id}:${klucz}`;
  clearTimeout(timery.get(k));
  timery.set(
    k,
    setTimeout(() => {
      timery.delete(k);
      refresh(guild, klucz).catch(() => {});
    }, ms),
  );
}

async function refreshAll(guild, { wyslij = false } = {}) {
  let ok = 0;
  for (const klucz of panele.keys()) {
    try {
      const msg = wyslij ? await sendPanel(guild, klucz) : await refresh(guild, klucz);
      if (msg) ok++;
    } catch (err) {
      console.warn(`[panele] ${klucz}: ${err.message}`);
    }
  }
  return ok;
}

const lista = () => [...panele.keys()];
const def = (klucz) => panele.get(klucz);

/** Zatrzymuje oczekujące odświeżenia (stop bota / testy). */
function stop() {
  for (const t of timery.values()) clearTimeout(t);
  timery.clear();
}

module.exports = { register, sendPanel, refresh, refreshSoon, refreshAll, lista, def, pobierzWiadomosc, stop };
