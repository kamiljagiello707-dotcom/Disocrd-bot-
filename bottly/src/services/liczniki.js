// Kolejka zmian nazw kanałów (Discord pozwala na 2 zmiany / 10 min na kanał).
const ODSTEP = 5.5 * 60 * 1000;
const kolejka = new Map(); // channelId → { nazwa, ostatnio, timer }

async function wykonaj(kanal) {
  const w = kolejka.get(kanal.id);
  if (!w) return;
  w.timer = null;
  if (kanal.name === w.nazwa) return;
  try {
    await kanal.setName(w.nazwa);
    w.ostatnio = Date.now();
  } catch (err) {
    console.warn(`[liczniki] ${kanal.id}: ${err.message}`);
  }
}

/** Ustaw nazwę kanału „kiedy się da” – ostatnia wartość wygrywa. */
function ustaw(kanal, nazwa) {
  if (!kanal) return;
  const w = kolejka.get(kanal.id) || { ostatnio: 0, timer: null };
  w.nazwa = nazwa;
  kolejka.set(kanal.id, w);
  if (w.timer) return;
  const za = Math.max(0, w.ostatnio + ODSTEP - Date.now());
  w.timer = setTimeout(() => wykonaj(kanal), za || 1500);
}

function stop() {
  for (const w of kolejka.values()) clearTimeout(w.timer);
  kolejka.clear();
}

module.exports = { ustaw, stop };
