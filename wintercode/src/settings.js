// ❄️ WinterCode︲ustawienia zmieniane z Discorda (panel „Ustawienia Bota”, „Kody Rabatowe”) – data/settings.json.
// Każda sekcja = wartości z config.js + to, co zmieniłeś na serwerze (zmiany z Discorda wygrywają).
const config = require('./config.js');
const db = require('./db.js');

const DOMYSLNE = {
  welcomeCode: () => ({ enabled: false, proc: 10, godz: 48, ...(config.codes?.welcome || {}) }),
  boost: () => ({ enabled: true, rola: '', proc: 10, dni: 30, zabierz: true, newMinutes: 15, ...(config.boosts || {}) }),
  invites: () => ({ fakeDays: 7, showUnknown: false, top: 10, rewards: [], stickyDelay: 3, ...(config.invites || {}) }),
  update: () => ({ auto: config.update?.auto !== false }),
  ideas: () => ({ onlyClients: true, cooldownMin: 30, dmAuthor: true, stickyDelay: 3, ...(config.ideas || {}) }),
};

function get(sekcja) {
  return { ...(DOMYSLNE[sekcja] ? DOMYSLNE[sekcja]() : {}), ...(db.load('settings')[sekcja] || {}) };
}
function set(sekcja, zmiany) {
  const d = db.load('settings');
  d[sekcja] = { ...(d[sekcja] || {}), ...zmiany };
  db.save('settings');
  return get(sekcja);
}

module.exports = { get, set };
